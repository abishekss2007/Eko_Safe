import { Bot } from "lucide-react";
import { Link } from "../lib/router";
import { VIEWS, type View, type ViewInfo } from "../lib/views";
import { BrandMark } from "./BrandMark";
import { InstallButton } from "./InstallButton";

/** Index in the phone tab bar where the round Ask AI button sits (between the 4th and 5th tabs). */
const FAB_SLOT = 4;

interface Props {
  view: View;
  onOpen: (view: View) => void;
  /** Opens the AI assistant with its input focused. */
  onAsk: () => void;
}

function TabLabel({ info }: { info: ViewInfo }) {
  if (!("short" in info)) return <>{info.label}</>;
  return (
    <>
      <span className="lg:hidden">{info.short}</span>
      <span className="hidden lg:inline">{info.label}</span>
    </>
  );
}

function TabButton({ info, active, onOpen }: { info: ViewInfo; active: boolean; onOpen: (view: View) => void }) {
  const { id, Icon } = info;
  return (
    <li className={id === "ask" ? "hidden lg:block" : undefined}>
      <button
        type="button"
        aria-current={active ? "page" : undefined}
        onClick={() => onOpen(id)}
        className={`group flex min-h-[60px] w-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition duration-200 ease-out lg:min-h-[44px] lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:text-base lg:hover:translate-x-1 ${
          active
            ? "text-slate-950 lg:bg-iris/30 lg:shadow-md lg:shadow-black/10"
            : "text-slate-600 hover:text-slate-950 lg:hover:bg-slate-900/10"
        }`}
      >
        <span
          className={`grid h-8 w-10 place-items-center rounded-full transition duration-200 ease-out group-hover:-translate-y-0.5 lg:h-auto lg:w-auto lg:group-hover:translate-y-0 ${active ? "-translate-y-1 bg-iris text-snow shadow-lg shadow-iris/50 lg:translate-y-0 lg:bg-transparent lg:text-current lg:shadow-none" : ""}`}
        >
          <Icon aria-hidden="true" size={20} />
        </span>
        <TabLabel info={info} />
      </button>
    </li>
  );
}

function AskFab({ active, onAsk }: { active: boolean; onAsk: () => void }) {
  return (
    <li className="flex justify-center lg:hidden">
      <button
        type="button"
        onClick={onAsk}
        aria-current={active ? "page" : undefined}
        className="float-bob -mt-8 mb-2 grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-[#f5f5f9] to-[#dadfe7] text-iris shadow-[0_8px_20px_rgba(0,0,0,0.35),inset_0_2px_0_rgba(255,255,255,0.9)] ring-[3px] ring-white/40 transition active:scale-95"
      >
        <Bot aria-hidden="true" size={30} strokeWidth={2.25} />
        <span className="sr-only">Ask EkoSafe AI</span>
      </button>
    </li>
  );
}

/** App navigation: a floating bottom tab bar on phones, a sidebar on desktop. */
export function AppNav({ view, onOpen, onAsk }: Props) {
  return (
    <nav
      aria-label="App sections"
      className="tabbar nav-float fixed inset-x-3 z-30 mx-auto max-w-xl rounded-[30px] border lg:inset-y-4 lg:left-4 lg:right-auto lg:mx-0 lg:flex lg:w-64 lg:max-w-none lg:flex-col lg:overflow-y-auto lg:rounded-[28px] lg:px-4 lg:py-6"
    >
      <Link
        href="/"
        className="mb-8 hidden items-center gap-2 px-3 text-xl font-black text-slate-950 lg:flex"
        aria-label="EkoSafe home"
      >
        <BrandMark />
        EkoSafe
      </Link>
      <ul className="relative mx-auto grid max-w-xl grid-cols-7 items-end px-1 pb-1 lg:mx-0 lg:max-w-none lg:grid-cols-1 lg:gap-1 lg:px-0 lg:pb-0">
        {VIEWS.map((info, i) => [
          i === FAB_SLOT && <AskFab key="ask-fab" active={view === "ask"} onAsk={onAsk} />,
          <TabButton key={info.id} info={info} active={view === info.id} onOpen={onOpen} />,
        ])}
      </ul>
      <InstallButton variant="menu" className="mt-4 hidden border-t border-slate-900/10 pt-4 lg:block" />
      <div className="card mt-auto hidden p-4 text-sm text-slate-700 lg:block">
        <p className="mb-1 font-bold text-slate-950">Private by design</p>
        Your family is saved to your account. The AI only ever sees codes like Member_1, never names.
      </div>
    </nav>
  );
}
