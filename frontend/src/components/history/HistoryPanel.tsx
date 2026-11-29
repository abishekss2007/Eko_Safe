import { CalendarDays, History, Thermometer } from "lucide-react";
import { useEffect, useState } from "react";
import { useAsync } from "../../hooks/useAsync";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { fetchHistory } from "../../lib/api";
import { STORAGE_KEYS } from "../../lib/storage";
import type { Place } from "../../types";
import { ErrorNote } from "../ErrorNote";
import { DayCard } from "./DayCard";
import { LongTerm } from "./LongTerm";
import { Records } from "./Records";
import { TrendChart } from "./TrendChart";

const ARCHIVE_POLL_MS = 6000;
const ARCHIVE_POLLS = 20;

/** Periods (in days) the history view can show. */
export const PERIODS = [7, 30, 90] as const;
type Period = (typeof PERIODS)[number];

function parsePeriod(raw: unknown): Period {
  return PERIODS.find((p) => p === raw) ?? 30;
}

export function HistoryPanel({ place }: { place: Place }) {
  const [period, setPeriod] = useLocalStorage<Period>(STORAGE_KEYS.historyDays, parsePeriod, 30);
  // The all-time records load in the background on the server; ask again until they arrive.
  const key = `${place.latitude},${place.longitude},${period}`;
  const [poll, setPoll] = useState({ key, n: 0 });
  const refresh = poll.key === key ? poll.n : 0;
  const history = useAsync(`${key}#${refresh}`, (signal) =>
    fetchHistory(place.latitude, place.longitude, period, signal),
  );
  const report = history.data;
  const pending = Boolean(report?.long_term_pending) && !history.loading;
  useEffect(() => {
    if (!pending || refresh >= ARCHIVE_POLLS) return;
    const timer = window.setTimeout(() => setPoll({ key, n: refresh + 1 }), ARCHIVE_POLL_MS);
    return () => window.clearTimeout(timer);
  }, [pending, refresh, key]);

  return (
    <div className="space-y-6">
      <fieldset className="flex flex-wrap items-center gap-2">
        <legend className="sr-only">Period to look back over</legend>
        <span className="mr-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900" aria-hidden="true">
          <CalendarDays size={16} /> Look back
        </span>
        {PERIODS.map((p) => (
          <label
            key={p}
            className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-600 ${
              p === period
                ? "border-white/50 bg-iris text-snow"
                : "border-slate-900/15 bg-slate-900/5 text-slate-800 hover:bg-slate-900/10"
            }`}
          >
            <input
              type="radio"
              name="history-period"
              value={p}
              checked={p === period}
              onChange={() => setPeriod(p)}
              className="sr-only"
            />
            {p} days
          </label>
        ))}
      </fieldset>

      <div aria-live="polite" aria-busy={history.loading} className="space-y-6">
        {history.error && !report && <ErrorNote className="p-4">{history.error}</ErrorNote>}
        {!report && history.loading && <p className="text-slate-700">Loading past weather and air…</p>}
        {report && (
          <>
            {report.yesterday ? (
              <DayCard
                day={report.yesterday}
                title={`Yesterday in ${place.name}`}
                anomaly={report.long_term?.yesterday_vs_average_c ?? null}
              />
            ) : (
              <p className="text-slate-700">Yesterday&apos;s readings are not available yet.</p>
            )}

            <div>
              <h3 className="mb-1 flex items-center gap-2 text-lg font-bold text-slate-900">
                <Thermometer aria-hidden="true" size={18} /> Highs and lows of the last {report.days} days
              </h3>
              <p className="mb-3 text-sm text-slate-700">
                {report.records.average_naqi !== null
                  ? `Average NAQI ${report.records.average_naqi}. ${report.records.days_poor_or_worse} of ${report.daily.length} days were Poor or worse.`
                  : "Air-quality history is not available for this place right now; weather is shown."}
              </p>
              <Records report={report} />
            </div>

            {report.daily.length > 1 && (
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-lg font-bold text-slate-900">
                  <History aria-hidden="true" size={18} /> Day by day
                </h3>
                <TrendChart days={report.daily} hottest={report.records.hottest?.date ?? null} />
              </div>
            )}

            <LongTerm report={report} />
            {report.long_term_pending && (
              <p role="status" className="rounded-2xl border border-dashed border-amber-400 p-4 text-amber-950">
                {refresh >= ARCHIVE_POLLS
                  ? "All-time records are taking longer than usual. Open this tab again in a minute."
                  : "Loading all-time records since 1991… this can take up to a minute the first time for a place."}
              </p>
            )}

            <p className="text-xs text-slate-700">
              Times are local to {place.name}. Daily NAQI is the CPCB index of 24-hour averages and needs at least 16
              hourly readings. Sources: {report.sources.join("; ")}.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
