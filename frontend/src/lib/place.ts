import type { GeocodeResult, Place } from "../types";

/** One-tap picks for India's most-searched cities. Any other place on Earth is a search away. */
export const QUICK_PICKS: Place[] = [
  { name: "Delhi", latitude: 28.6139, longitude: 77.209 },
  { name: "Mumbai", latitude: 19.076, longitude: 72.8777 },
  { name: "Kolkata", latitude: 22.5726, longitude: 88.3639 },
  { name: "Chennai", latitude: 13.0827, longitude: 80.2707 },
  { name: "Bengaluru", latitude: 12.9716, longitude: 77.5946 },
  { name: "Hyderabad", latitude: 17.385, longitude: 78.4867 },
  { name: "Ahmedabad", latitude: 23.0225, longitude: 72.5714 },
  { name: "Pune", latitude: 18.5204, longitude: 73.8567 },
  { name: "Jaipur", latitude: 26.9124, longitude: 75.7873 },
  { name: "Lucknow", latitude: 26.8467, longitude: 80.9462 },
  { name: "Patna", latitude: 25.5941, longitude: 85.1376 },
  { name: "Chandigarh", latitude: 30.7333, longitude: 76.7794 },
  { name: "Ghaziabad", latitude: 28.6692, longitude: 77.4538 },
  { name: "Noida", latitude: 28.5355, longitude: 77.391 },
  { name: "Gurugram", latitude: 28.4595, longitude: 77.0266 },
];

/** How many recent places are remembered. */
export const MAX_RECENT = 5;

/** "Connaught Place, New Delhi, Delhi, India" for the list; "Connaught Place, New Delhi" as the place name. */
export function placeLabel(r: GeocodeResult): string {
  return [r.name, r.area, r.admin1, r.country].filter((part, i, all) => part && all.indexOf(part) === i).join(", ");
}

/** Turn a search result into a saved place with a readable name. */
export function toPlace(r: GeocodeResult): Place {
  const context = r.area ?? r.admin1 ?? r.country;
  const name = context && context !== r.name ? `${r.name}, ${context}` : r.name;
  return { name: name.slice(0, 80), latitude: r.latitude, longitude: r.longitude };
}

/** Validate recent places read from storage, dropping malformed ones. */
export function parseRecent(raw: unknown): Place[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (p): p is Place =>
        typeof p?.name === "string" &&
        typeof p.latitude === "number" &&
        typeof p.longitude === "number" &&
        Math.abs(p.latitude) <= 90 &&
        Math.abs(p.longitude) <= 180,
    )
    .slice(0, MAX_RECENT)
    .map((p) => ({ name: p.name.slice(0, 80), latitude: p.latitude, longitude: p.longitude }));
}

/** True if two places are the same spot (same name, within about 1 km). */
export const samePlace = (a: Place, b: Place) =>
  a.name === b.name && Math.abs(a.latitude - b.latitude) < 0.01 && Math.abs(a.longitude - b.longitude) < 0.01;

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
