import { Bot, History, Home, ShieldCheck, Sparkles, TrainFront, UsersRound } from "lucide-react";

/** The app's tabs, in navigation order. `short` is the label on narrow phone tab bars. */
export const VIEWS = [
  { id: "today", label: "Today", title: "Today", Icon: Sparkles },
  { id: "ask", label: "Ask AI", title: "Ask EkoSafe AI", Icon: Bot },
  { id: "family", label: "Family", title: "Family & SOS", Icon: ShieldCheck },
  { id: "history", label: "History", title: "Weather and air history", Icon: History },
  { id: "commute", label: "Commute", title: "Cleaner commute", Icon: TrainFront },
  { id: "home", label: "Home air", short: "Home", title: "Clean air at home", Icon: Home },
  { id: "impact", label: "Community", short: "Together", title: "Community and impact", Icon: UsersRound },
] as const;

export type View = (typeof VIEWS)[number]["id"];
export type ViewInfo = (typeof VIEWS)[number];

/** Old in-page anchors and demo targets map onto the view that holds them. */
export const VIEW_FOR: Readonly<Record<string, View>> = {
  today: "today",
  air: "today",
  top: "today",
  family: "family",
  shield: "family",
  sos: "family",
  home: "home",
  indoor: "home",
  commute: "commute",
  history: "history",
  records: "history",
  impact: "impact",
  community: "impact",
  ask: "ask",
  assistant: "ask",
  routine: "ask",
};

/** The view an anchor (with or without its leading '#') belongs to; unknown anchors open Today. */
export function viewFor(anchor: string): View {
  return VIEW_FOR[anchor.replace(/^#/, "")] ?? "today";
}

/** True if the anchor names a whole view rather than a section inside one. */
export function isViewId(anchor: string): anchor is View {
  return VIEWS.some((v) => v.id === anchor);
}

/** Metadata for a view; always defined because `View` is derived from `VIEWS`. */
export function viewInfo(view: View): ViewInfo {
  return VIEWS.find((v) => v.id === view) ?? VIEWS[0];
}
