import { type ReactNode } from "react";
import { dayLabel, hourLabel } from "../../lib/format";
import { bandStyle } from "../../lib/naqi";

/** When a record was set: the day, plus the hour when known. */
export function when(record: { date: string; time?: string | null }): string {
  return `${dayLabel(record.date)}${record.time ? ` at ${hourLabel(record.time)}` : ""}`;
}

/** A NAQI value coloured by its category, or "No air data" when unknown. */
export function NaqiBadge({ value, category }: { value: number | null; category: string | null }) {
  if (value === null || !category) return <span className="text-slate-700">No air data</span>;
  const { className, Icon } = bandStyle(category);
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-bold ${className}`}>
      <Icon aria-hidden="true" size={14} />
      NAQI {value}, {category}
    </span>
  );
}

/** An icon, a label and a value in one row. */
export function Stat({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
      <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-700">
        {icon}
        {label}
      </dt>
      <dd className="mt-1 text-slate-900">{children}</dd>
    </div>
  );
}

/** One day's weather and air at a glance. Used for yesterday here and for any picked day on the home page. */
