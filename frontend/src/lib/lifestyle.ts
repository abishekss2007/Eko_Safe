import type { Lifestyle, Mode } from "../types";

/** "About your day": kept only in this browser and sent with a routine or chat request. */
export const DEFAULT_LIFESTYLE: Lifestyle = {
  commute_mode: null,
  commute_km: 0,
  commute_days: 5,
  departure: "09:00",
  exercise: "none",
  cooking_fuel: "lpg",
  has_purifier: false,
  incense_or_coil: false,
  diesel_generator_hours_week: 0,
  burns_waste: false,
};

const MODES: readonly Mode[] = [
  "car_petrol_solo",
  "two_wheeler",
  "auto_rickshaw",
  "bus",
  "metro",
  "carpool",
  "walk",
  "cycle",
];
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

const clamp = (value: unknown, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(0, value)) : fallback;

function pick<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

/** Validate whatever was stored; unknown or out-of-range values fall back to defaults. */
export function parseLifestyle(raw: unknown): Lifestyle {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_LIFESTYLE;
  return {
    commute_mode: MODES.includes(r.commute_mode as Mode) ? (r.commute_mode as Mode) : null,
    commute_km: clamp(r.commute_km, 100, d.commute_km),
    commute_days: Math.round(clamp(r.commute_days, 7, d.commute_days)),
    departure: typeof r.departure === "string" && HHMM.test(r.departure) ? r.departure : d.departure,
    exercise: pick(r.exercise, ["none", "morning", "evening"] as const, d.exercise),
    cooking_fuel: pick(r.cooking_fuel, ["lpg", "induction", "solid_fuel"] as const, d.cooking_fuel),
    has_purifier: r.has_purifier === true,
    incense_or_coil: r.incense_or_coil === true,
    diesel_generator_hours_week: clamp(r.diesel_generator_hours_week, 100, 0),
    burns_waste: r.burns_waste === true,
  };
}

/** True once the family has told us anything beyond the defaults. */
export function isCustomized(life: Lifestyle): boolean {
  return JSON.stringify(life) !== JSON.stringify(DEFAULT_LIFESTYLE);
}
