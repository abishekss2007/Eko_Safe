import type { AirReport } from "../types";
import { fmt } from "./format";

/** Indian emergency lines, kept client-side so SOS works offline (source: assumptions.json). */
export const AMBULANCE = "108";
export const EMERGENCY = "112";

const OPENING = "I am calling about a family member who is having trouble breathing.";

/** A short script to read to a doctor or ambulance when no family assessment is available. */
export function basicHandoff(air: AirReport | null): string {
  if (!air) return `${OPENING} Please tell us what to do now.`;
  return (
    `${OPENING} Outdoor air here is NAQI ${air.naqi.value} ` +
    `(${air.naqi.category}), PM2.5 ${fmt(air.current.pm2_5)} µg/m³, temperature ${fmt(air.current.temperature_c)} °C. ` +
    "Please tell us what to do right now."
  );
}
