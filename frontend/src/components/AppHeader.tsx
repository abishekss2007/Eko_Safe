import { PhoneCall, PlayCircle } from "lucide-react";
import { LANGUAGES, useLanguage } from "../lib/language";
import { Link } from "../lib/router";
import { ThemeToggle } from "../lib/theme";
import type { Language } from "../types";
import { AccountMenu } from "./AccountMenu";
import { BrandMark } from "./BrandMark";
import { InstallButton } from "./InstallButton";

interface Props {
  /** Title of the open view, shown on desktop. */
  title: string;
  demoActive: boolean;
  onToggleDemo: () => void;
  /** Opens the SOS panel. */
  onSos: () => void;
}

/** Sticky top bar: brand, language, guided demo, install, theme, SOS and account. */
export function AppHeader({ title, demoActive, onToggleDemo, onSos }: Props) {
  const { language, setLanguage } = useLanguage();
  return (
    <header
      id="top"
      className="safe-top sticky top-0 z-20 border-b border-slate-900/10 bg-slate-50/60 backdrop-blur-xl"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2.5 sm:px-4 2xl:max-w-[1480px]">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-black text-slate-950 lg:hidden max-[420px]:[header:has(.install-icon)_&]:hidden"
          aria-label="EkoSafe home"
        >
          <BrandMark size={18} className="h-8 w-8" />
          <span className="hidden sm:inline">EkoSafe</span>
        </Link>
        <p className="hidden text-2xl font-bold text-slate-900 lg:block" aria-hidden="true">
          {title}
        </p>
        <div className="ml-auto flex min-w-0 items-center gap-1 sm:gap-2">
          <label htmlFor="language" className="sr-only">
            Language for advice and read-aloud
          </label>
          <select
            id="language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as Language)}
            className="min-h-[44px] w-[5.5rem] rounded-2xl border border-slate-900/15 bg-white/60 px-2 text-sm font-medium text-slate-950 sm:w-auto"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
          <button type="button" className="btn-secondary !px-2.5" onClick={onToggleDemo}>
            <PlayCircle aria-hidden="true" size={18} />
            <span className="sr-only sm:not-sr-only">{demoActive ? "Stop demo" : "60-second demo"}</span>
          </button>
          <InstallButton variant="icon" className="install-icon lg:hidden" />
          <ThemeToggle />
          <a
            href="#sos"
            className="btn-danger !px-2.5 sm:!px-4"
            onClick={(e) => {
              e.preventDefault();
              onSos();
            }}
          >
            <PhoneCall aria-hidden="true" size={18} /> SOS
          </a>
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
