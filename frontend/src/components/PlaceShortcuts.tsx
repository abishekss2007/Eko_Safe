import { History } from "lucide-react";
import { QUICK_PICKS, samePlace } from "../lib/place";
import type { Place } from "../types";

interface Props {
  place: Place;
  recent: Place[];
  /** Called with a recent place (it is moved to the front of the list). */
  onRecent: (place: Place) => void;
  onQuickPick: (place: Place) => void;
}

/** One-tap chips: places searched recently, then India's most-searched cities. */
export function PlaceShortcuts({ place, recent, onRecent, onQuickPick }: Props) {
  return (
    <>
      {recent.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Recent places">
          <History aria-hidden="true" size={16} className="text-slate-600" />
          {recent.map((p) => (
            <button
              key={`${p.name},${p.latitude},${p.longitude}`}
              type="button"
              className="chip"
              aria-pressed={samePlace(place, p)}
              onClick={() => onRecent(p)}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick pick cities">
        {QUICK_PICKS.map((p) => (
          <button
            key={p.name}
            type="button"
            className="chip"
            aria-pressed={place.name === p.name}
            onClick={() => onQuickPick(p)}
          >
            {p.name}
          </button>
        ))}
      </div>
    </>
  );
}
