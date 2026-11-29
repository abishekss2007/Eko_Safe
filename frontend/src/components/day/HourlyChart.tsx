import { fmt, hourLabel } from "../../lib/format";
import type { HourPoint } from "../../types";

/** Hour-by-hour temperature (line) and PM2.5 (bars), with a table for screen readers. */
export function HourlyChart({ hours }: { hours: HourPoint[] }) {
  const temps = hours.flatMap((h) => (h.temperature_c === null ? [] : [h.temperature_c]));
  const hi = Math.ceil(Math.max(...temps, 1));
  const lo = Math.floor(Math.min(...temps, hi - 1));
  const span = Math.max(1, hi - lo);
  const width = Math.max(1, hours.length - 1);
  const points = hours
    .map((h, i) =>
      h.temperature_c === null ? null : `${(i / width) * 100},${100 - ((h.temperature_c - lo) / span) * 100}`,
    )
    .filter(Boolean)
    .join(" ");
  const pmMax = Math.max(1, ...hours.map((h) => h.pm2_5 ?? 0));
  const peak = hours.reduce<HourPoint | null>(
    (best, h) => (h.pm2_5 !== null && (best === null || h.pm2_5 > (best.pm2_5 ?? 0)) ? h : best),
    null,
  );
  const hasPm = hours.some((h) => h.pm2_5 !== null);
  const lastHour = hours.at(-1);

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-1 text-sm font-semibold text-slate-900">Temperature through the day (°C)</p>
        <div className="flex gap-2">
          <div className="flex h-32 flex-col justify-between text-xs tabular-nums text-slate-700" aria-hidden="true">
            <span>{hi}°</span>
            <span>{lo}°</span>
          </div>
          <svg
            role="img"
            aria-label={`Temperature from ${fmt(Math.min(...temps), 1)} to ${fmt(Math.max(...temps), 1)} °C over ${hours.length} hours.`}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="h-32 flex-1 border-b border-l border-slate-400 text-orange-600"
          >
            <polyline
              points={points}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
      </div>
      {hasPm && (
        <div>
          <p className="mb-1 text-sm font-semibold text-slate-900">PM2.5 each hour (µg/m³)</p>
          <div
            role="img"
            aria-label={`Hourly PM2.5, highest ${fmt(peak?.pm2_5)} µg/m³${peak ? ` at ${hourLabel(peak.time)}` : ""}.`}
            className="ml-8 flex h-24 items-end gap-[2px] border-b border-l border-slate-400 px-1"
          >
            {hours.map((h) => (
              <div
                key={h.time}
                className={`flex-1 rounded-t ${h === peak ? "bg-red-600" : "bg-slate-400"}`}
                style={{ height: `${Math.max(2, ((h.pm2_5 ?? 0) / pmMax) * 100)}%` }}
                title={`${hourLabel(h.time)}: ${fmt(h.pm2_5)} µg/m³`}
              />
            ))}
          </div>
        </div>
      )}
      <div className="ml-8 flex justify-between text-xs text-slate-700" aria-hidden="true">
        <span>{hours[0] ? hourLabel(hours[0].time) : ""}</span>
        {hasPm && (
          <span>
            <span className="mr-1 inline-block h-3 w-3 rounded-sm bg-red-600" />
            Worst hour
          </span>
        )}
        <span>{lastHour ? hourLabel(lastHour.time) : ""}</span>
      </div>
      <details className="rounded-lg border border-slate-200 p-3">
        <summary className="cursor-pointer font-semibold">Show hourly data table</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[26rem] text-left text-sm">
            <caption className="sr-only">Hourly weather and PM2.5</caption>
            <thead>
              <tr>
                <th scope="col" className="py-1">
                  Time
                </th>
                <th scope="col" className="py-1">
                  Temp °C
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
              </tr>
            </thead>
            <tbody>
              {hours.map((h) => (
                <tr key={h.time} className="border-t border-slate-100">
                  <th scope="row" className="py-1 font-medium">
                    {hourLabel(h.time)}
                  </th>
                  <td className="py-1 tabular-nums">{fmt(h.temperature_c, 1)}</td>
                  <td className="py-1 tabular-nums">{fmt(h.precipitation_mm, 1)}</td>
                  <td className="py-1 tabular-nums">{fmt(h.wind_kmh)}</td>
                  <td className="py-1 tabular-nums">{fmt(h.pm2_5)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
