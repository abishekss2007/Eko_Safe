import type { ReactNode } from "react";
import type { View } from "../lib/views";

interface Props {
  view: View;
  /** The view currently on screen; every other panel is hidden. */
  current: View;
  label: string;
  /** Ref callback from `useViewNavigation().register(view)`, used to move focus here. */
  panelRef: (el: HTMLElement | null) => void;
  id?: string;
  /** Layout classes applied while the panel is visible. */
  className?: string;
  children: ReactNode;
}

/** One tab's content: a focusable, labelled region that is hidden unless its view is open. */
export function ViewPanel({ view, current, label, panelRef, id, className = "", children }: Props) {
  const open = view === current;
  return (
    <div
      hidden={!open}
      ref={panelRef}
      role="region"
      tabIndex={-1}
      aria-label={label}
      id={id}
      className={`view-enter ${open ? className : "hidden"}`}
    >
      {children}
    </div>
  );
}
