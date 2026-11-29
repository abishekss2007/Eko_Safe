import { CloudRain, Droplets, Flame, Snowflake, Sparkles, Wind } from "lucide-react";
import { type ReactNode } from "react";
import { fmt } from "../../lib/format";
import type { HistoryReport, PeriodRecord } from "../../types";
import { when } from "./shared";

function RecordCard({
  icon,
  label,
  value,
  record,
  extra,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  record: PeriodRecord;
  extra?: ReactNode;
}) {
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-700">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 sm:text-2xl">{value}</p>
      <p className="text-sm text-slate-700">{when(record)}</p>
      {extra}
    </li>
  );
}

/** The hottest, coldest, wettest, windiest and worst-air moments of the chosen period. */
export function Records({ report }: { report: HistoryReport }) {
  const r = report.records;
  return (
    <ul aria-label="Records for this period" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {r.hottest && (
        <RecordCard
          icon={<Flame aria-hidden="true" size={14} />}
          label="Hottest"
          value={`${fmt(r.hottest.value, 1)} °C`}
          record={r.hottest}
        />
      )}
      {r.coldest && (
        <RecordCard
          icon={<Snowflake aria-hidden="true" size={14} />}
          label="Coldest"
          value={`${fmt(r.coldest.value, 1)} °C`}
          record={r.coldest}
        />
      )}
      {r.worst_air && (
        <RecordCard
          icon={<Wind aria-hidden="true" size={14} />}
          label="Worst air day"
          value={`NAQI ${r.worst_air.value}`}
          record={r.worst_air}
          extra={<p className="text-sm font-semibold text-slate-900">{r.worst_air.category}</p>}
        />
      )}
      {r.pm2_5_peak && (
        <RecordCard
          icon={<Droplets aria-hidden="true" size={14} />}
          label="Peak PM2.5"
          value={`${fmt(r.pm2_5_peak.value)} µg/m³`}
          record={r.pm2_5_peak}
        />
      )}
      {r.cleanest_air && (
        <RecordCard
          icon={<Sparkles aria-hidden="true" size={14} />}
          label="Cleanest air day"
          value={`NAQI ${r.cleanest_air.value}`}
          record={r.cleanest_air}
          extra={<p className="text-sm font-semibold text-slate-900">{r.cleanest_air.category}</p>}
        />
      )}
      {r.wettest && (
        <RecordCard
          icon={<CloudRain aria-hidden="true" size={14} />}
          label="Wettest day"
          value={`${fmt(r.wettest.value, 1)} mm`}
          record={r.wettest}
        />
      )}
      {r.windiest && (
        <RecordCard
          icon={<Wind aria-hidden="true" size={14} />}
          label="Windiest day"
          value={`${fmt(r.windiest.value)} km/h`}
          record={r.windiest}
        />
      )}
    </ul>
  );
}

/** Daily high/low as floating bars and daily NAQI as coloured bars, with a full table for screen readers. */
