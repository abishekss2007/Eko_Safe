import { Bike, Home, Leaf, Sparkles } from "lucide-react";
import { fmt, pretty } from "../lib/format";
import type { RoutineResponse, SuggestionKind } from "../types";
import { SourceNote } from "./Field";
import { ReadAloudButton } from "./ReadAloudButton";
import { ErrorNote } from "./ErrorNote";

const KIND: Record<SuggestionKind, { label: string; Icon: typeof Leaf; className: string }> = {
  routine: { label: "Routine", Icon: Bike, className: "bg-sky-100 text-sky-950" },
  indoor: { label: "Indoor hack", Icon: Home, className: "bg-amber-100 text-amber-950" },
  sustainable: { label: "Sustainable switch", Icon: Leaf, className: "bg-emerald-100 text-emerald-950" },
};

/** Today's low-emission routine: decided by the lifestyle engine, explained by Gemini. */
export function RoutineCard({
  data,
  loading,
  error,
}: {
  data: RoutineResponse | null;
  loading: boolean;
  error: string | null;
}) {
  if (!data) {
    return (
      <div aria-busy={loading}>
        {error ? (
          <ErrorNote>{error}</ErrorNote>
        ) : (
          <p>{loading ? "Building your routine…" : "Tell us about your day to get a routine."}</p>
        )}
      </div>
    );
  }
  const { routine, narrative } = data;
  const spoken = [narrative.headline, ...narrative.explanations].map(pretty).join(". ");
  return (
    <div className="space-y-4" aria-busy={loading}>
      <p className="flex gap-2 text-lg font-bold text-slate-950">
        <Sparkles aria-hidden="true" size={22} className="mt-0.5 shrink-0 text-iris" />
        {pretty(narrative.headline)}
      </p>
      {(routine.co2_saved_kg_week > 0 || routine.dose_saved_ug_week > 0) && (
        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-emerald-700 bg-emerald-50 p-3 text-emerald-950">
            <dt className="text-sm">CO₂ you could save a week</dt>
            <dd className="text-2xl font-bold">{fmt(routine.co2_saved_kg_week, 1)} kg</dd>
          </div>
          <div className="rounded-xl border border-sky-700 bg-sky-50 p-3 text-sky-950">
            <dt className="text-sm">PM2.5 you'd avoid breathing a week</dt>
            <dd className="text-2xl font-bold">{fmt(routine.dose_saved_ug_week, 0)} µg</dd>
          </div>
        </dl>
      )}
      <ul className="space-y-3">
        {routine.suggestions.map((s, i) => {
          const kind = KIND[s.kind];
          return (
            <li key={s.id} className="rounded-2xl border border-slate-900/10 bg-white/50 p-4">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${kind.className}`}
                >
                  <kind.Icon aria-hidden="true" size={14} /> {kind.label}
                </span>
                {s.impact === "high" && <span className="text-xs font-bold uppercase text-red-800">High impact</span>}
                {s.when && <span className="text-sm text-slate-700">{s.when}</span>}
              </div>
              <p className="font-semibold text-slate-950">{s.title}</p>
              <p className="text-slate-800">{pretty(narrative.explanations[i] ?? s.reason)}</p>
              {(s.co2_saved_kg_week || s.dose_saved_ug_week) && (
                <p className="mt-1 text-sm font-semibold text-emerald-900">
                  {[
                    s.co2_saved_kg_week ? `−${fmt(s.co2_saved_kg_week, 1)} kg CO₂/week` : null,
                    s.dose_saved_ug_week ? `−${fmt(s.dose_saved_ug_week, 0)} µg PM2.5 inhaled/week` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <ReadAloudButton text={spoken} label="Read routine aloud" />
        <SourceNote source={data.narrative_source} />
      </div>
    </div>
  );
}
