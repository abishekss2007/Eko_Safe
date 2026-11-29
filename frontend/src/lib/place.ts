import { QUICK_PICKS } from "../components/LocationBar";
import type { Place } from "../types";

/** The place shown before the user picks one (the first quick pick). */
export const DEFAULT_PLACE = QUICK_PICKS[0] as Place;

const MAX_NAME_LENGTH = 80;

/** Validate a place read from storage; anything malformed falls back to the default place. */
export function parsePlace(raw: unknown): Place {
  const p = raw as Partial<Place> | null;
  return p &&
    typeof p.name === "string" &&
    typeof p.latitude === "number" &&
    typeof p.longitude === "number" &&
    Math.abs(p.latitude) <= 90 &&
    Math.abs(p.longitude) <= 180
    ? { name: p.name.slice(0, MAX_NAME_LENGTH), latitude: p.latitude, longitude: p.longitude }
    : DEFAULT_PLACE;
}

/** A stable key for a place's coordinates. */
export function placeKey(place: Place): string {
  return `${place.latitude},${place.longitude}`;
}
