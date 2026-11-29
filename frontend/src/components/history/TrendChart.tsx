import { dayLabel, fmt, hourLabel } from "../../lib/format";
import { bandStyle } from "../../lib/naqi";
import type { DaySummary } from "../../types";

/** Daily highs, lows and air quality over the period, with a daily data table. */
export function TrendChart({ days, hottest }: { days: DaySummary[]; hottest: string | null }) {
  const highs = days.flatMap((d) => (d.temp_max_c === null ? [] : [d.temp_max_c]));
  const lows = days.flatMap((d) => (d.temp_min_c === null ? [] : [d.temp_min_c]));
  const top = Math.ceil(Math.max(...highs, 1));
  const bottom = Math.floor(Math.min(...lows, top - 1));
  const span = Math.max(1, top - bottom);
  const naqiMax = Math.max(100, ...days.map((d) => d.naqi ?? 0));
  const rated = days.some((d) => d.naqi !== null);
  const first = days[0];
  const last = days.at(-1);

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-1 text-sm font-semibold text-slate-900">Daily high and low (°C)</p>
        <div className="flex gap-2">
          <div className="flex h-40 flex-col justify-between text-xs tabular-nums text-slate-700" aria-hidden="true">
            <span>{top}°</span>
            <span>{bottom}°</span>
          </div>
          <div
            role="img"
            aria-label={`Daily temperature range for ${days.length} days, from ${fmt(Math.min(...lows), 1)} to ${fmt(Math.max(...highs), 1)} °C.`}
            className="flex h-40 flex-1 items-stretch gap-[2px] border-b border-l border-slate-400 px-1"
          >
            {days.map((d) => {
              const hi = d.temp_max_c ?? bottom;
              const lo = d.temp_min_c ?? hi;
              const isHottest = d.date === hottest;
              return (
                <div
                  key={d.date}
                  className="relative flex-1"
                  title={`${dayLabel(d.date)}: ${fmt(lo, 1)}–${fmt(hi, 1)} °C`}
                >
                  <div
                    className={`absolute inset-x-0 rounded ${isHottest ? "bg-orange-600" : "bg-sky-500"}`}
                    style={{
                      bottom: `${((lo - bottom) / span) * 100}%`,
                      height: `${Math.max(2, ((hi - lo) / span) * 100)}%`,
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {rated && (
        <div>
          <p className="mb-1 text-sm font-semibold text-slate-900">Daily NAQI</p>
          <div
            role="img"
            aria-label={`Daily NAQI for ${days.length} days, highest ${Math.max(...days.map((d) => d.naqi ?? 0))}.`}
            className="ml-8 flex h-24 items-end gap-[2px] border-b border-l border-slate-400 px-1"
          >
            {days.map((d) => (
              <div
                key={d.date}
                className={`flex-1 rounded-t ${d.naqi_category ? bandStyle(d.naqi_category).className : "bg-slate-200"}`}
                style={{ height: `${Math.max(2, ((d.naqi ?? 0) / naqiMax) * 100)}%` }}
                title={`${dayLabel(d.date)}: ${d.naqi === null ? "no data" : `NAQI ${d.naqi}, ${d.naqi_category}`}`}
              />
            ))}
          </div>
        </div>
      )}

      <div className="ml-8 flex justify-between text-xs text-slate-700" aria-hidden="true">
        <span>{first ? dayLabel(first.date) : ""}</span>
        <span>
          <span className="mr-1 inline-block h-3 w-3 rounded-sm bg-orange-600" />
          Hottest day
        </span>
        <span>{last ? dayLabel(last.date) : ""}</span>
      </div>

      <details className="rounded-lg border border-slate-200 p-3">
        <summary className="cursor-pointer font-semibold">Show daily data table</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <caption className="sr-only">Daily weather and air quality</caption>
            <thead>
              <tr>
                <th scope="col" className="py-1">
                  Date
                </th>
                <th scope="col" className="py-1">
                  High °C
                </th>
                <th scope="col" className="py-1">
                  Low °C
                </th>
                <th scope="col" className="py-1">
                  Rain mm
                </th>
                <th scope="col" className="py-1">
                  Wind km/h
                </th>
                <th scope="col" className="py-1">
                  PM2.5 µg/m³
                </th>
                <th scope="col" className="py-1">
                  NAQI
                </th>
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.date} className="border-t border-slate-100">
                  <th scope="row" className="py-1 font-medium">
                    {dayLabel(d.date)}
                  </th>
                  <td className="py-1 tabular-nums">
                    {fmt(d.temp_max_c, 1)}
                    {d.temp_max_time && <span className="text-slate-700"> ({hourLabel(d.temp_max_time)})</span>}
                  </td>
                  <td className="py-1 tabular-nums">{fmt(d.temp_min_c, 1)}</td>
                  <td className="py-1 tabular-nums">{fmt(d.precipitation_mm, 1)}</td>
                  <td className="py-1 tabular-nums">{fmt(d.wind_max_kmh)}</td>
                  <td className="py-1 tabular-nums">{fmt(d.pm2_5_mean)}</td>
                  <td className="py-1">{d.naqi === null ? "–" : `${d.naqi} (${d.naqi_category})`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
