import type {
  AirReport,
  AssistantRequest,
  AssistantResponse,
  CommunityDetail,
  CommunitySummary,
  Lifestyle,
  RoutineResponse,
  CivicRequest,
  CivicResponse,
  CommuteRequest,
  CommuteResponse,
  DemoShieldRequest,
  GeocodeResult,
  DayDetail,
  HistoryReport,
  HouseholdDto,
  IndoorRequest,
  IndoorResponse,
  Language,
  PlanRequest,
  PlanResponse,
  ShieldRequest,
  ShieldResponse,
} from "../types";
import { type ProviderRequest, RELAY_WANTED_HEADER, parseRequests, relay, relayHeaders } from "./relay";

/** A provider may need a second round (place search first, then air for it). */
const MAX_RELAY_ROUNDS = 2;

/** An error from the EkoSafe API, carrying the HTTP status. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** A safe, human message: the server's own text for 4xx, generic text otherwise. */
async function errorMessage(response: Response): Promise<string> {
  if (response.status >= 500) return "The service is temporarily unavailable. Please try again.";
  if (response.status === 422) return "Please check the details and try again.";
  const detail = await response
    .json()
    .then((b: { detail?: unknown }) => b.detail)
    .catch(() => undefined);
  if (typeof detail === "string") return detail; // e.g. an account lockout says how long to wait
  if (response.status === 429) return "Too many requests. Please wait a minute and try again.";
  return "The request could not be processed.";
}

/** Provider requests the API asks this browser to make (see lib/relay.ts), if any. */
async function relayRequests(response: Response): Promise<ProviderRequest[]> {
  if (response.status !== 502) return [];
  const body = await response
    .clone()
    .json()
    .catch(() => undefined);
  return parseRequests((body as { relay?: unknown } | undefined)?.relay);
}

async function request<T>(path: string, init: RequestInit = {}, attempt = 0): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...relayHeaders(),
    },
  });
  // Slow, optional data (the long-term archive): fetch it in the background for the next poll.
  const wanted = response.headers.get(RELAY_WANTED_HEADER);
  if (wanted) {
    try {
      void relay(parseRequests(JSON.parse(wanted))).catch(() => undefined);
    } catch {
      /* ignore a malformed header */
    }
  }
  if (!response.ok) {
    const needed = attempt < MAX_RELAY_ROUNDS ? await relayRequests(response) : [];
    if (needed.length > 0 && (await relay(needed, init.signal ?? undefined).catch(() => false))) {
      return request<T>(path, init, attempt + 1);
    }
    throw new ApiError(await errorMessage(response), response.status);
  }
  return (await response.json()) as T;
}

/** Air report (NAQI, forecast, best window, weather) for a place. */
export function fetchAir(lat: number, lon: number, simulate: boolean, signal?: AbortSignal): Promise<AirReport> {
  const params = new URLSearchParams({ lat: lat.toFixed(4), lon: lon.toFixed(4), simulate: String(simulate) });
  return request<AirReport>(`/api/air?${params}`, { signal });
}

/** Recent days and records for a place. */
export function fetchHistory(lat: number, lon: number, days: number, signal?: AbortSignal): Promise<HistoryReport> {
  const params = new URLSearchParams({ lat: lat.toFixed(4), lon: lon.toFixed(4), days: String(days) });
  return request<HistoryReport>(`/api/history?${params}`, { signal });
}

/** Hourly detail for one past day. */
export function fetchDay(lat: number, lon: number, date: string, signal?: AbortSignal): Promise<DayDetail> {
  const params = new URLSearchParams({ lat: lat.toFixed(4), lon: lon.toFixed(4), date });
  return request<DayDetail>(`/api/history/day?${params}`, { signal });
}

/** Places matching a search, worldwide. */
export function searchPlaces(query: string, signal?: AbortSignal): Promise<GeocodeResult[]> {
  return request<GeocodeResult[]>(`/api/geocode?${new URLSearchParams({ q: query })}`, { signal });
}

function post<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  return request<T>(path, { method: "POST", body: JSON.stringify(body), signal });
}

/** Family Health Shield for the signed-in family. */
export const fetchShield = (body: ShieldRequest, signal?: AbortSignal) =>
  post<ShieldResponse>("/api/shield", body, signal);
/** Guided demo for guests: the server picks the sample family. */
export const fetchDemoShield = (body: DemoShieldRequest, signal?: AbortSignal) =>
  post<ShieldResponse>("/api/shield/demo", body, signal);
/** Today's plan for the family. */
export const fetchPlan = (body: PlanRequest, signal?: AbortSignal) => post<PlanResponse>("/api/plan", body, signal);
/** Indoor air assessment for one room. */
export const fetchIndoor = (body: IndoorRequest) => post<IndoorResponse>("/api/indoor", body);
/** Commute comparison for one trip. */
export const fetchCommute = (body: CommuteRequest) => post<CommuteResponse>("/api/commute", body);
/** Draft a note to neighbours or the ward office. */
export const fetchCivic = (body: CivicRequest) => post<CivicResponse>("/api/civic", body);

/** Low-emission routine for the family's lifestyle. */
export const fetchRoutine = (
  body: { latitude: number; longitude: number; simulate: boolean; language: Language; lifestyle: Lifestyle },
  signal?: AbortSignal,
) => post<RoutineResponse>("/api/routine", body, signal);
/** Ask EkoSafe AI one question. */
export const askAssistant = (body: AssistantRequest) => post<AssistantResponse>("/api/assistant", body);

/** Neighbourhood circles. Guests get a 401: communities need an account. */
export const fetchCommunities = (signal?: AbortSignal) => request<CommunitySummary[]>("/api/communities", { signal });
/** Start a community circle. */
export const createCommunity = (body: { name: string; place_name: string; latitude: number; longitude: number }) =>
  post<CommunitySummary>("/api/communities", body);
/** Join a community by invite code. */
export const joinCommunity = (code: string) => post<CommunitySummary>("/api/communities/join", { code });
/** A community's shared alert, bulletin and pledges. */
export function fetchCommunity(id: number, language: Language, simulate: boolean, signal?: AbortSignal) {
  const params = new URLSearchParams({ language, simulate: String(simulate) });
  return request<CommunityDetail>(`/api/communities/${id}?${params}`, { signal });
}
async function send(path: string, method: "PUT" | "DELETE", body?: unknown): Promise<void> {
  const response = await fetch(path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new ApiError(await errorMessage(response), response.status);
}
/** Mark or clear today's pledge in a community. */
export const pledge = (id: number, body: { action_id: string; day: string; done: boolean }) =>
  send(`/api/communities/${id}/pledges`, "PUT", body);
/** Leave a community. */
export const leaveCommunity = (id: number) => send(`/api/communities/${id}/membership`, "DELETE");

export interface Account {
  id: number;
  name: string;
  email: string;
}

/** Create an account and start a session. */
export const signUp = (body: { name: string; email: string; password: string }) =>
  post<Account>("/api/auth/signup", body);
/** Log in and start a session. */
export const logIn = (body: { email: string; password: string }) => post<Account>("/api/auth/login", body);
/** The signed-in account, or a 401 for guests. */
export const fetchMe = () => request<Account>("/api/auth/me");
/** Public credentials of the shared demo account. */
export const fetchDemoAccount = () => request<{ email: string; password: string }>("/api/auth/demo");

/** The signed-in account's family. Guests get a 401: adding family members needs an account. */
export const fetchFamily = (signal?: AbortSignal) => request<HouseholdDto>("/api/family", { signal });
/** Save the family to the signed-in account. */
export const saveFamily = (body: HouseholdDto) =>
  request<HouseholdDto>("/api/family", { method: "PUT", body: JSON.stringify(body) });
/** End the session. */
export async function logOut(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST" });
}
