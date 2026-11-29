import { LogIn, UserPlus, UsersRound } from "lucide-react";
import { useState } from "react";
import { useAsync } from "../../hooks/useAsync";
import { fetchCommunities } from "../../lib/api";
import { Link } from "../../lib/router";
import type { Language, Place } from "../../types";
import { ErrorNote } from "../ErrorNote";
import { CircleView } from "./CircleView";
import { StartOrJoin } from "./StartOrJoin";

interface Props {
  signedIn: boolean;
  userId: number | null;
  place: Place;
  language: Language;
  simulate: boolean;
}

/** What guests see: why circles help, and links to sign up or log in. */
function JoinPrompt() {
  return (
    <div className="rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50/60 p-5">
      <p className="mb-2 flex items-center gap-2 text-lg font-bold text-slate-900">
        <UsersRound aria-hidden="true" size={22} className="shrink-0 text-brand-700" />
        Breathe better together
      </p>
      <p className="mb-4 text-slate-700">
        Start a clean-air circle for your society, street or school. Everyone gets the same smog alert and daily plan,
        and you pledge actions together (no burning, shared trips, wet sweeping) and watch your collective impact grow.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link href="/signup?next=impact" className="btn-primary">
          <UserPlus aria-hidden="true" size={18} /> Create free account
        </Link>
        <Link href="/login?next=impact" className="btn-secondary">
          <LogIn aria-hidden="true" size={18} /> Log in
        </Link>
      </div>
    </div>
  );
}

/** Neighbourhood clean-air circles: a shared alert, a shared AI bulletin and collective pledges. */
export function CommunityPanel({ signedIn, userId, place, language, simulate }: Props) {
  const [refresh, setRefresh] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const list = useAsync(signedIn ? `${userId}|${refresh}` : null, (signal) => fetchCommunities(signal));

  if (!signedIn) return <JoinPrompt />;

  const circles = list.data ?? [];
  const active = circles.find((c) => c.id === selected) ?? circles[0];
  const reload = (id?: number) => {
    if (id !== undefined) setSelected(id);
    setRefresh((n) => n + 1);
  };

  return (
    <div className="space-y-5">
      {list.error && <ErrorNote>{list.error}</ErrorNote>}
      {!list.data && list.loading && <p>Loading your communities…</p>}
      {circles.length > 1 && (
        <div role="group" aria-label="Your communities" className="flex flex-wrap gap-2">
          {circles.map((c) => (
            <button
              key={c.id}
              type="button"
              className="chip"
              aria-pressed={c.id === active?.id}
              onClick={() => setSelected(c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}
      {active && (
        <CircleView
          key={active.id}
          id={active.id}
          language={language}
          simulate={simulate}
          onLeft={() => {
            setSelected(null);
            reload();
          }}
        />
      )}
      {list.data && <StartOrJoin place={place} open={circles.length === 0} onDone={(id) => reload(id)} />}
    </div>
  );
}
