import { Trophy } from "lucide-react";
import { dayLabel, fmt } from "../../lib/format";
import type { HistoryReport } from "../../types";

/** All-time records at this place since 1991, loaded in the background. */
export function LongTerm({ report }: { report: HistoryReport }) {
  const lt = report.long_term;
  if (!lt) return null;
  const sinceYear = lt.since.slice(0, 4);
  const today = lt.today;
  return (
    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
      <h3 className="flex items-center gap-2 text-lg font-bold">
        <Trophy aria-hidden="true" size={18} /> All-time records since {sinceYear}
      </h3>
      <ul className="mt-2 space-y-1">
        {lt.hottest_day && (
          <li>
            Hottest day: <strong>{fmt(lt.hottest_day.value, 1)} °C</strong> on {dayLabel(lt.hottest_day.date, true)}
          </li>
        )}
        {lt.coldest_day && (
          <li>
            Coldest night: <strong>{fmt(lt.coldest_day.value, 1)} °C</strong> on {dayLabel(lt.coldest_day.date, true)}
          </li>
        )}
        {today && (
          <li>
            On{" "}
            {new Date(2000, today.month - 1, today.day).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
            :
            {today.record_high && (
              <>
                {" "}
                record high <strong>{fmt(today.record_high.value, 1)} °C</strong> in{" "}
                {today.record_high.date.slice(0, 4)}
              </>
            )}
            {today.record_low && (
              <>
                , record low <strong>{fmt(today.record_low.value, 1)} °C</strong> in {today.record_low.date.slice(0, 4)}
              </>
            )}
            {today.average_high_c !== null && <>, usual high {fmt(today.average_high_c, 1)} °C</>} ({today.years}{" "}
            years).
          </li>
        )}
      </ul>
      <p className="mt-2 text-xs">
        Daily highs and lows from the ERA5 reanalysis (about a 9 km grid), {sinceYear} to {dayLabel(lt.until, true)}. A
        local weather station may read a little differently.
      </p>
    </div>
  );
}

/** Past weather and air for the chosen place: yesterday, a 7/30/90-day trend, and records with dates. */
