import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import App from "../App";
import { AssistantChat } from "../components/AssistantChat";
import { CommunityPanel } from "../components/community/CommunityPanel";
import { LifestyleForm } from "../components/LifestyleForm";
import { RoutineCard } from "../components/RoutineCard";
import { AuthProvider } from "../lib/auth";
import { LanguageProvider } from "../lib/language";
import { DEFAULT_LIFESTYLE, isCustomized, parseLifestyle } from "../lib/lifestyle";
import { navigate } from "../lib/router";
import { COMMUNITY, ROUTINE, stubFetch } from "./fixtures";

vi.mock("../lib/speech", () => ({ canSpeak: () => false, speak: vi.fn(), stopSpeaking: vi.fn() }));

const CONTEXT = { latitude: 28.61, longitude: 77.21, simulate: true, language: "en" as const };
const PLACE = { name: "New Delhi", latitude: 28.61, longitude: 77.21 };
const bodyOf = (fetchMock: ReturnType<typeof vi.fn>, path: string) =>
  JSON.parse(String((fetchMock.mock.calls.find(([url]) => String(url) === path)?.[1] as RequestInit).body));

describe("AssistantChat", () => {
  it("asks a starter question with history, lifestyle and place, and shows a grounded answer", async () => {
    const fetchMock = stubFetch();
    const life = { ...DEFAULT_LIFESTYLE, commute_mode: "car_petrol_solo" as const, commute_km: 12 };
    const { container } = render(
      <AssistantChat context={CONTEXT} placeName="New Delhi" lifestyle={life} members={[]} show={(t) => t} />,
    );
    expect(await axe(container)).toHaveNoViolations();
    await userEvent.click(screen.getByRole("button", { name: "What's a low-emission way to get to work today?" }));
    const log = screen.getByRole("log");
    expect(await within(log).findByText(/Take the metro at 11:00/)).toBeInTheDocument();
    expect(within(log).getByText(/Saves 12 kg CO₂ a week/)).toBeInTheDocument();
    expect(within(log).getByText(/Answered by Gemini/)).toBeInTheDocument();
    const body = bodyOf(fetchMock, "/api/assistant");
    expect(body).toMatchObject({
      message: "What's a low-emission way to get to work today?",
      place_name: "New Delhi",
      history: [],
    });
    expect(body.lifestyle.commute_km).toBe(12);

    // A follow-up chip sends the earlier turns as history.
    await userEvent.click(within(log).getByRole("button", { name: "When is the cleanest time to go out?" }));
    await waitFor(() => expect(fetchMock.mock.calls.filter(([u]) => String(u) === "/api/assistant")).toHaveLength(2));
    const second = JSON.parse(
      String((fetchMock.mock.calls.filter(([u]) => String(u) === "/api/assistant")[1]?.[1] as RequestInit).body),
    );
    expect(second.history.map((t: { role: string }) => t.role)).toEqual(["user", "assistant"]);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("types a question and shows a readable error when the service fails", async () => {
    stubFetch({ "/api/assistant": { status: 503 } });
    render(<AssistantChat context={CONTEXT} placeName="New Delhi" lifestyle={null} members={[]} show={(t) => t} />);
    await userEvent.type(screen.getByLabelText("Ask the EkoSafe assistant"), "Can I run today?{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent(/temporarily unavailable/);
    expect(screen.getByText("Can I run today?")).toBeInTheDocument();
  });
});

describe("RoutineCard and LifestyleForm", () => {
  it("shows weekly impact and per-suggestion savings", async () => {
    const { container } = render(<RoutineCard data={ROUTINE} loading={false} error={null} />);
    expect(screen.getByText(/save 12 kg CO₂ a week/)).toBeInTheDocument();
    expect(screen.getByText("559 µg")).toBeInTheDocument();
    expect(screen.getByText(/−12.0 kg CO₂\/week/)).toBeInTheDocument();
    expect(screen.getByText("Sustainable switch")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("edits the lifestyle and shows commute fields only for commuters", async () => {
    const onChange = vi.fn();
    const { rerender, container } = render(<LifestyleForm value={DEFAULT_LIFESTYLE} onChange={onChange} />);
    await userEvent.click(screen.getByText("About your day"));
    expect(screen.queryByLabelText(/Distance one way/)).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText(/How do you usually travel/), "metro");
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_LIFESTYLE, commute_mode: "metro" });
    rerender(<LifestyleForm value={{ ...DEFAULT_LIFESTYLE, commute_mode: "metro" }} onChange={onChange} />);
    expect(screen.getByLabelText(/Distance one way/)).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText(/burn incense/));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_LIFESTYLE, commute_mode: "metro", incense_or_coil: true });
    expect(await axe(container)).toHaveNoViolations();
  });

  it("parses stored lifestyles defensively", () => {
    expect(parseLifestyle("junk")).toEqual(DEFAULT_LIFESTYLE);
    const parsed = parseLifestyle({
      commute_mode: "rocket",
      commute_km: 900,
      departure: "25:00",
      exercise: "evening",
      burns_waste: "yes",
    });
    expect(parsed).toMatchObject({
      commute_mode: null,
      commute_km: 100,
      departure: "09:00",
      exercise: "evening",
      burns_waste: false,
    });
    expect(isCustomized(DEFAULT_LIFESTYLE)).toBe(false);
    expect(isCustomized({ ...DEFAULT_LIFESTYLE, exercise: "morning" })).toBe(true);
  });
});

describe("CommunityPanel", () => {
  it("asks guests to sign in", async () => {
    const fetchMock = stubFetch();
    const { container } = render(
      <CommunityPanel signedIn={false} userId={null} place={PLACE} language="en" simulate={false} />,
    );
    expect(screen.getByText("Breathe better together")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("starts a community for the current place", async () => {
    let created = false;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/communities" && init?.method === "POST") {
        created = true;
        return Response.json(COMMUNITY.community, { status: 201 });
      }
      if (url === "/api/communities") return Response.json(created ? [COMMUNITY.community] : []);
      return Response.json(COMMUNITY);
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<CommunityPanel signedIn userId={1} place={PLACE} language="en" simulate={false} />);
    await userEvent.type(await screen.findByLabelText(/Start one for your society/), "Sunrise Apartments");
    await userEvent.click(screen.getByRole("button", { name: /Start community/ }));
    expect(await screen.findByRole("heading", { name: "Sunrise Apartments" })).toBeInTheDocument();
    const post = fetchMock.mock.calls.find(([, i]) => i?.method === "POST");
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({
      name: "Sunrise Apartments",
      place_name: "New Delhi",
      latitude: 28.61,
      longitude: 77.21,
    });
  });

  it("shows the shared alert, collective impact and toggles a pledge", async () => {
    const fetchMock = stubFetch({
      "/api/communities/7/pledges": { status: 204 },
      "/api/communities/7": { status: 200, body: COMMUNITY },
      "/api/communities": { status: 200, body: [COMMUNITY.community] },
    });
    const { container } = render(<CommunityPanel signedIn userId={1} place={PLACE} language="en" simulate={false} />);
    expect(await screen.findByRole("heading", { name: "Sunrise Apartments" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("keep children indoors");
    expect(screen.getByText("ABCD2345")).toBeInTheDocument();
    expect(screen.getByText("10.0 kg")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /^Pledge: Took the metro/ }));
    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([u]) => String(u) === "/api/communities/7/pledges")).toBe(true),
    );
    const call = fetchMock.mock.calls.find(([u]) => String(u) === "/api/communities/7/pledges");
    expect(JSON.parse(String((call?.[1] as RequestInit).body))).toEqual({
      action_id: "shared_trip",
      day: "2026-11-28",
      done: true,
    });
    expect(screen.getByRole("button", { name: /^Undo pledge: No burning/ })).toHaveAttribute("aria-pressed", "true");
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("Ask AI in the app", () => {
  it("opens the assistant from the round middle button and loads the routine", async () => {
    navigate("/app");
    const fetchMock = stubFetch();
    render(
      <AuthProvider>
        <LanguageProvider>
          <App />
        </LanguageProvider>
      </AuthProvider>,
    );
    await userEvent.click(await screen.findByRole("button", { name: "Ask EkoSafe AI" }));
    expect(await screen.findByRole("heading", { name: "Your low-emission routine" })).toBeVisible();
    expect(await screen.findByText(/Switch your commute to save 12 kg CO₂ a week/)).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([u]) => String(u) === "/api/routine")).toBe(true);
    expect(window.location.hash).toBe("#ask");
  });
});

describe("Ask view visibility", () => {
  it("is hidden on other tabs", async () => {
    navigate("/app#impact");
    stubFetch();
    render(
      <AuthProvider>
        <LanguageProvider>
          <App />
        </LanguageProvider>
      </AuthProvider>,
    );
    expect(await screen.findByRole("heading", { name: "Your clean-air community" })).toBeVisible();
    expect(document.getElementById("ask")).not.toBeVisible();
    expect(document.getElementById("ask")?.className).toContain("hidden");
  });
});
