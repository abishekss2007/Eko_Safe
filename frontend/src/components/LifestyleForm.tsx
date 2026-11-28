import { SlidersHorizontal } from "lucide-react";
import type { Lifestyle, Mode } from "../types";
import { MODE_LABELS } from "./CommutePlanner";
import { Field } from "./Field";

interface Props {
  value: Lifestyle;
  onChange: (next: Lifestyle) => void;
}

/** "About your day": the lifestyle the routine and the assistant tailor their advice to. */
export function LifestyleForm({ value, onChange }: Props) {
  const set = <K extends keyof Lifestyle>(key: K, v: Lifestyle[K]) => onChange({ ...value, [key]: v });
  const commuting = value.commute_mode !== null;

  return (
    <details className="group rounded-2xl border border-slate-900/10 bg-white/40 p-4" open={false}>
      <summary className="flex min-h-[44px] cursor-pointer items-center gap-2 font-semibold text-slate-950">
        <SlidersHorizontal aria-hidden="true" size={18} /> About your day
        <span className="ml-auto text-sm font-normal text-slate-700">Tailors the routine and the AI's answers</span>
      </summary>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field id="life-mode" label="How do you usually travel to work or school?">
          <select
            id="life-mode"
            className="input"
            value={value.commute_mode ?? "none"}
            onChange={(e) => set("commute_mode", e.target.value === "none" ? null : (e.target.value as Mode))}
          >
            <option value="none">I don't commute (work or study from home)</option>
            {(Object.keys(MODE_LABELS) as Mode[]).map((m) => (
              <option key={m} value={m}>
                {MODE_LABELS[m]}
              </option>
            ))}
          </select>
        </Field>
        {commuting && (
          <>
            <Field id="life-km" label="Distance one way (km)">
              <input
                id="life-km"
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                step={0.5}
                className="input"
                value={value.commute_km}
                onChange={(e) => set("commute_km", Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
              />
            </Field>
            <Field id="life-days" label="Commute days a week">
              <input
                id="life-days"
                type="number"
                min={0}
                max={7}
                className="input"
                value={value.commute_days}
                onChange={(e) => set("commute_days", Math.min(7, Math.max(0, Math.round(Number(e.target.value) || 0))))}
              />
            </Field>
            <Field id="life-departure" label="Usual departure time">
              <input
                id="life-departure"
                type="time"
                className="input"
                value={value.departure}
                onChange={(e) => e.target.value && set("departure", e.target.value)}
              />
            </Field>
          </>
        )}
        <Field id="life-exercise" label="Outdoor exercise or walks">
          <select
            id="life-exercise"
            className="input"
            value={value.exercise}
            onChange={(e) => set("exercise", e.target.value as Lifestyle["exercise"])}
          >
            <option value="none">None</option>
            <option value="morning">In the morning</option>
            <option value="evening">In the evening</option>
          </select>
        </Field>
        <Field id="life-fuel" label="Cooking fuel">
          <select
            id="life-fuel"
            className="input"
            value={value.cooking_fuel}
            onChange={(e) => set("cooking_fuel", e.target.value as Lifestyle["cooking_fuel"])}
          >
            <option value="lpg">LPG / gas</option>
            <option value="induction">Induction / electric</option>
            <option value="solid_fuel">Wood, dung or coal</option>
          </select>
        </Field>
        <Field id="life-generator" label="Diesel generator use (hours a week)">
          <input
            id="life-generator"
            type="number"
            min={0}
            max={100}
            className="input"
            value={value.diesel_generator_hours_week}
            onChange={(e) =>
              set("diesel_generator_hours_week", Math.min(100, Math.max(0, Number(e.target.value) || 0)))
            }
          />
        </Field>
        <fieldset className="space-y-2 sm:col-span-2">
          <legend className="mb-1 text-sm font-semibold">At home</legend>
          {(
            [
              ["has_purifier", "We have an air purifier"],
              ["incense_or_coil", "We burn incense, dhoop or mosquito coils"],
              ["burns_waste", "We burn leaves or waste outside"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex min-h-[44px] items-center gap-3">
              <input
                type="checkbox"
                className="h-5 w-5 accent-[#48319d]"
                checked={value[key]}
                onChange={(e) => set(key, e.target.checked)}
              />
              {label}
            </label>
          ))}
        </fieldset>
      </div>
      <p className="mt-3 text-sm text-slate-700">Saved only in this browser. Never linked to your name.</p>
    </details>
  );
}
