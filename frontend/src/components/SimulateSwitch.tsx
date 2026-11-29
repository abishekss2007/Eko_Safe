import { CloudFog } from "lucide-react";

/** Turns the fixed severe-smog scenario on or off, so alerts and SOS can be tried any day. */
export function SimulateSwitch({ simulate, onSimulate }: { simulate: boolean; onSimulate: (on: boolean) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-dashed border-red-800 bg-red-50 p-3">
      <button
        type="button"
        role="switch"
        aria-checked={simulate}
        onClick={() => onSimulate(!simulate)}
        className={simulate ? "btn-danger" : "btn-secondary"}
      >
        <CloudFog aria-hidden="true" size={18} />
        {simulate ? "Stop simulation" : "Simulate severe winter smog"}
      </button>
      <p className="text-sm text-red-900">
        Demo mode: NAQI 418 (Severe), 9 °C, 3 km/h wind. Test alerts and SOS any day of the year.
      </p>
    </div>
  );
}
