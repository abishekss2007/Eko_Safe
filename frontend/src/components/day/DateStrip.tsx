import { CalendarDays } from "lucide-react";
import { useEffect, useRef } from "react";
import { useAsync } from "../../hooks/useAsync";
import { fetchHistory } from "../../lib/api";
import { fmt } from "../../lib/format";
import { bandStyle } from "../../lib/naqi";
import type { AirReport, DaySummary, Place } from "../../types";
import { MAX_DAYS_BACK, addDays, browserToday, shortDate, weekday } from "../../lib/dates";

const STRIP_DAYS = 7;

function NaqiDot({ value, category }: { value: number | null | undefined; category: string | null | undefined }) {
  if (value === null || value === undefined || !category)
    return <span className="text-xs text-slate-700">No air data</span>;
  const { className, Icon } = bandStyle(category);
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-bold ${className}`}>
      <Icon aria-hidden="true" size={11} />
      {value}
      <span className="sr-only">, {category}</span>
    </span>
  );
}

interface StripProps {
  place: Place;
  report: AirReport | null;
  /** The picked past day, or null for today. */
  selected: string | null;
  onSelect: (day: string | null) => void;
}

/** A weather-app style row of days (the last week and today) plus a calendar for any day in the last 90. */
export function DateStrip({ place, report, selected, onSelect }: StripProps) {
  const week = useAsync(`${place.latitude},${place.longitude}`, (signal) =>
    fetchHistory(place.latitude, place.longitude, STRIP_DAYS, signal),
  );
  const last = week.data?.daily.at(-1)?.date;
  // "Today" is the place's own date: the day after its last completed day.
  const today = last ? addDays(last, 1) : browserToday();
  const byDate = new Map<string, DaySummary>((week.data?.daily ?? []).map((d) => [d.date, d]));
  const days = Array.from({ length: STRIP_DAYS }, (_, i) => addDays(today, i - STRIP_DAYS));
  const current = selected ?? today;
  const todayRef = useRef<HTMLButtonElement>(null);

  // Keep today in view on narrow screens, where the strip scrolls sideways.
  useEffect(() => {
    // Scroll only the strip sideways; scrollIntoView would also jump the whole page down to it.
    const strip = todayRef.current?.closest("ul");
    if (strip) strip.scrollLeft = strip.scrollWidth;
  }, [today]);

  const chip = (active: boolean) =>
    `pill !w-full min-w-[5.25rem] snap-end !gap-1 !py-3 text-center transition ${active ? "pill-active" : "hover:brightness-110"}`;

  return (
    <section aria-labelledby="days-title" className="card p-3 sm:p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="days-title"
          className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700"
        >
          <CalendarDays aria-hidden="true" size={16} /> Pick a day
        </h2>
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          Calendar
          <input
            type="date"
            value={current}
            min={addDays(today, -MAX_DAYS_BACK)}
            max={today}
            onChange={(e) => {
              const value = e.target.value;
              if (!value) return;
              onSelect(
                value >= today ? null : value < addDays(today, -MAX_DAYS_BACK) ? addDays(today, -MAX_DAYS_BACK) : value,
              );
            }}
            className="input !w-auto !py-1"
          />
        </label>
      </div>
      <ul className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1" aria-label="Recent days">
        {days.map((d) => {
          const s = byDate.get(d);
          const active = current === d;
          return (
            <li key={d} className="shrink-0 grow basis-[5.25rem]">
              <button type="button" aria-pressed={active} onClick={() => onSelect(d)} className={chip(active)}>
                <span className="text-xs font-semibold uppercase">
                  {d === addDays(today, -1) ? "Yest." : weekday(d)}
                </span>
                <span className="text-sm font-bold">{shortDate(d)}</span>
                <span className="text-xs tabular-nums opacity-80">
                  {s ? `${fmt(s.temp_max_c)}° / ${fmt(s.temp_min_c)}°` : week.loading ? "…" : "–"}
                </span>
                {s && <NaqiDot value={s.naqi} category={s.naqi_category} />}
              </button>
            </li>
          );
        })}
        <li className="shrink-0 grow basis-[5.25rem]">
          <button
            ref={todayRef}
            type="button"
            aria-pressed={selected === null}
            onClick={() => onSelect(null)}
            className={chip(selected === null)}
          >
            <span className="text-xs font-semibold uppercase">Today</span>
            <span className="text-sm font-bold">{shortDate(today)}</span>
            <span className="text-xs tabular-nums opacity-80">
              {report ? `Now ${fmt(report.current.temperature_c)}°` : "Live"}
            </span>
            {report && <NaqiDot value={report.naqi.value} category={report.naqi.category} />}
          </button>
        </li>
      </ul>
      {week.error && !week.data && (
        <p className="mt-1 text-sm text-slate-700">Past days could not be loaded right now.</p>
      )}
    </section>
  );
}
