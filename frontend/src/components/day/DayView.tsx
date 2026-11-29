import { ArrowLeft } from "lucide-react";
import { useAsync } from "../../hooks/useAsync";
import { fetchDay } from "../../lib/api";
import { dayLabel } from "../../lib/format";
import type { Place } from "../../types";
import { DayCard } from "../history/DayCard";
import { ErrorNote } from "../ErrorNote";
import { HourlyChart } from "./HourlyChart";

/** A past day picked on the home page: its summary and every hour. */
export function DayView({ place, day, onBack }: { place: Place; day: string; onBack: () => void }) {
  const detail = useAsync(`${place.latitude},${place.longitude},${day}`, (signal) =>
    fetchDay(place.latitude, place.longitude, day, signal),
  );
  const data = detail.data?.summary.date === day ? detail.data : null;

  return (
    <section aria-labelledby="day-view-title" className="card space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="day-view-title" className="text-xl font-bold text-slate-900">
          {dayLabel(day, true)} in {place.name}
        </h2>
        <button type="button" className="btn-secondary" onClick={onBack}>
          <ArrowLeft aria-hidden="true" size={18} /> Back to today
        </button>
      </div>
      <div aria-live="polite" aria-busy={detail.loading} className="space-y-5">
        {detail.error && !data && <ErrorNote className="p-4">{detail.error}</ErrorNote>}
        {!data && detail.loading && <p className="text-slate-700">Loading that day…</p>}
        {data && (
          <>
            <DayCard day={data.summary} title="Weather and air" />
            <HourlyChart hours={data.hours} />
            <p className="text-xs text-slate-700">
              Times are local to {place.name}. Sources: {data.sources.join("; ")}.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
