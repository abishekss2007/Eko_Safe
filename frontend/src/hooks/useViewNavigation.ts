import { useCallback, useEffect, useRef, useState } from "react";
import { isViewId, viewFor, type View } from "../lib/views";

/** Runs after React has painted the newly shown view. */
function afterPaint(fn: () => void): void {
  window.setTimeout(fn, 0);
}

/**
 * The tab the user chose, kept in sync with the address bar (/app#history, /app#sos...).
 *
 * `openView` switches tabs and moves focus to the new view (or to `focusId` inside it) so keyboard and
 * screen-reader users land where the content changed. `register` returns a ref callback for each view.
 */
export function useViewNavigation() {
  const [chosenView, setChosenView] = useState<View>(() => viewFor(window.location.hash));
  const viewRefs = useRef<Partial<Record<View, HTMLElement | null>>>({});

  useEffect(() => {
    const onHash = () => {
      const anchor = window.location.hash.slice(1);
      setChosenView(viewFor(anchor));
      afterPaint(() => {
        const target = anchor && !isViewId(anchor) ? document.getElementById(anchor) : null;
        if (target) target.scrollIntoView?.({ block: "start" });
        else window.scrollTo?.({ top: 0 });
      });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const openView = useCallback((next: View, focusId?: string) => {
    setChosenView(next);
    window.history.replaceState(null, "", `#${next}`);
    afterPaint(() => {
      const target = (focusId && document.getElementById(focusId)) || viewRefs.current[next];
      target?.focus({ preventScroll: true });
      if (focusId) target?.scrollIntoView?.({ block: "start" });
      else window.scrollTo?.({ top: 0 });
    });
  }, []);

  const register = useCallback(
    (view: View) => (el: HTMLElement | null) => {
      viewRefs.current[view] = el;
    },
    [],
  );

  return { chosenView, openView, register };
}
