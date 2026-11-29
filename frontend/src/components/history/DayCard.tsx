import { CloudRain, Flame, Snowflake, Wind } from "lucide-react";
import { dayLabel, fmt, hourLabel } from "../../lib/format";
import type { DaySummary } from "../../types";
import { NaqiBadge, Stat } from "./shared";

/** One day's weather and air at a glance, with how far it was from normal. */
export function DayCard({ day, title, anomaly = null }: { day: DaySummary; title: string; anomaly?: number | null }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold text-slate-900">
          {title} <span className="font-medium text-slate-700">({dayLabel(day.date)})</span>
        </h3>
        <NaqiBadge value={day.naqi} category={day.naqi_category} />
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat icon={<Flame aria-hidden="true" size={14} />} label="High">
          <span className="text-2xl font-bold tabular-nums">{fmt(day.temp_max_c, 1)}</span> °C
          {day.temp_max_time && <span className="block text-sm text-slate-700">at {hourLabel(day.temp_max_time)}</span>}
        </Stat>
        <Stat icon={<Snowflake aria-hidden="true" size={14} />} label="Low">
          <span className="text-2xl font-bold tabular-nums">{fmt(day.temp_min_c, 1)}</span> °C
          {day.temp_min_time && <span className="block text-sm text-slate-700">at {hourLabel(day.temp_min_time)}</span>}
        </Stat>
        <Stat icon={<CloudRain aria-hidden="true" size={14} />} label="Rain">
          <span className="text-2xl font-bold tabular-nums">{fmt(day.precipitation_mm, 1)}</span> mm
        </Stat>
        <Stat icon={<Wind aria-hidden="true" size={14} />} label="Top wind">
          <span className="text-2xl font-bold tabular-nums">{fmt(day.wind_max_kmh)}</span> km/h
        </Stat>
      </dl>
      <p className="text-sm text-slate-700">
        {day.pm2_5_mean !== null && (
          <>
            Average PM2.5 {fmt(day.pm2_5_mean)} µg/m³, peak {fmt(day.pm2_5_peak)} µg/m³. Humidity{" "}
            {fmt(day.humidity_mean)}%.{" "}
          </>
        )}
        {anomaly !== null &&
          (Math.abs(anomaly) < 0.5
            ? "The high was about normal for this date."
            : `The high was ${fmt(Math.abs(anomaly), 1)} °C ${anomaly > 0 ? "warmer" : "cooler"} than usual for this date.`)}
      </p>
    </div>
  );
}
