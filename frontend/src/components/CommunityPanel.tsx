import { Check, Copy, LogIn, LogOut, Megaphone, Plus, Share2, UserPlus, UsersRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useAsync } from "../hooks/useAsync";
import { createCommunity, fetchCommunities, fetchCommunity, joinCommunity, leaveCommunity, pledge } from "../lib/api";
import { fmt, pretty } from "../lib/format";
import { Link } from "../lib/router";
import type { CommunityDetail, Language, Place } from "../types";
import { Field, SourceNote } from "./Field";
import { ErrorNote } from "./ErrorNote";

interface Props {
  signedIn: boolean;
  userId: number | null;
  place: Place;
  language: Language;
  simulate: boolean;
}

/** Neighbourhood clean-air circles: a shared alert, a shared AI bulletin and collective pledges. */
export function CommunityPanel({ signedIn, userId, place, language, simulate }: Props) {
  const [refresh, setRefresh] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const list = useAsync(signedIn ? `${userId}|${refresh}` : null, (signal) => fetchCommunities(signal));

  if (!signedIn) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50/60 p-5">
        <p className="mb-2 flex items-center gap-2 text-lg font-bold text-slate-900">
          <UsersRound aria-hidden="true" size={22} className="shrink-0 text-brand-700" />
          Breathe better together
        </p>
        <p className="mb-4 text-slate-700">
          Start a clean-air circle for your society, street or school. Everyone gets the same smog alert and daily plan,
          and you pledge actions together (no burning, shared trips, wet sweeping) and watch your collective impact
          grow.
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

function CircleView({
  id,
  language,
  simulate,
  onLeft,
}: {
  id: number;
  language: Language;
  simulate: boolean;
  onLeft: () => void;
}) {
  const [version, setVersion] = useState(0);
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState(false);
  const detail = useAsync(`${id}|${language}|${simulate}|${version}`, (signal) =>
    fetchCommunity(id, language, simulate, signal),
  );
  const data: CommunityDetail | null = detail.data;

  if (!data) {
    return detail.error ? <ErrorNote>{detail.error}</ErrorNote> : <p aria-busy="true">Loading your community…</p>;
  }
  const { community, collective } = data;
  const canShare = typeof navigator.share === "function";
  const invite = `Join our clean-air circle "${community.name}" on EkoSafe with code ${community.code}`;

  const toggle = async (actionId: string, done: boolean) => {
    try {
      await pledge(id, { action_id: actionId, day: data.day, done });
      setStatus(done ? "Pledge saved. Thank you!" : "Pledge removed.");
      setVersion((v) => v + 1);
    } catch (err: unknown) {
      setStatus(err instanceof Error ? err.message : "Could not save the pledge.");
    }
  };
  const share = async () => {
    try {
      if (canShare) await navigator.share({ title: "EkoSafe community", text: invite });
      else {
        await navigator.clipboard.writeText(invite);
        setCopied(true);
      }
    } catch {
      /* the user closed the share sheet */
    }
  };
  const leave = async () => {
    try {
      await leaveCommunity(id);
      onLeft();
    } catch (err: unknown) {
      setStatus(err instanceof Error ? err.message : "Could not leave the community.");
    }
  };

  return (
    <article aria-labelledby={`circle-${id}`} className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id={`circle-${id}`} className="text-xl font-bold text-slate-950">
            {community.name}
          </h3>
          <p className="text-slate-700">
            {community.place_name} · {community.members} {community.members === 1 ? "member" : "members"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="rounded-xl bg-slate-900/5 px-3 py-2 font-mono text-lg font-bold tracking-widest text-slate-950">
            <span className="sr-only">Invite code: </span>
            {community.code}
          </p>
          <button type="button" className="btn-secondary" onClick={() => void share()}>
            {copied ? (
              <Check aria-hidden="true" size={18} />
            ) : canShare ? (
              <Share2 aria-hidden="true" size={18} />
            ) : (
              <Copy aria-hidden="true" size={18} />
            )}
            {copied ? "Copied" : "Invite"}
          </button>
        </div>
      </header>

      <div
        className={`rounded-2xl p-4 ${data.alert ? "bg-gradient-to-br from-[#991b1b] to-[#881337] text-snow" : "bg-emerald-50 text-emerald-950"}`}
        role={data.alert ? "alert" : undefined}
      >
        <p className="mb-1 flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
          <Megaphone aria-hidden="true" size={16} /> Shared alert · NAQI {data.naqi} {data.category}
        </p>
        <p className="mb-2 text-lg font-bold">{pretty(data.bulletin.headline)}</p>
        <ul className="list-disc space-y-1 pl-5">
          {data.bulletin.points.map((p) => (
            <li key={p}>{pretty(p)}</li>
          ))}
        </ul>
      </div>
      <SourceNote source={data.bulletin_source} />

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Members", String(collective.members)],
          ["Active today", String(collective.active_today)],
          ["Pledges this week", String(collective.pledges_week)],
          ["CO₂ saved this week", `${fmt(collective.co2_saved_kg_week, 1)} kg`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-emerald-700 bg-emerald-50 p-3 text-emerald-950">
            <dt className="text-sm">{label}</dt>
            <dd className="text-2xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      <div>
        <h4 className="mb-2 font-bold text-slate-950">Today's pledges</h4>
        <ul className="space-y-2">
          {data.actions.map((a) => (
            <li
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-900/10 bg-white/50 p-3"
            >
              <div>
                <p className="font-semibold text-slate-950">{a.title}</p>
                <p className="text-sm text-slate-700">
                  {a.today} today · {a.week} this week
                  {a.co2_kg_per_pledge ? ` · saves ${fmt(a.co2_kg_per_pledge, 1)} kg CO₂ each` : ""}
                </p>
              </div>
              <button
                type="button"
                className="chip"
                aria-pressed={a.mine_today}
                aria-label={`${a.mine_today ? "Undo pledge" : "Pledge"}: ${a.title}`}
                onClick={() => void toggle(a.id, !a.mine_today)}
              >
                {a.mine_today ? <Check aria-hidden="true" size={16} /> : <Plus aria-hidden="true" size={16} />}
                <span className="ml-1">{a.mine_today ? "Done" : "I did this"}</span>
              </button>
            </li>
          ))}
        </ul>
        <p role="status" className="mt-2 text-sm text-slate-700">
          {status}
        </p>
      </div>
      <p className="text-sm text-slate-700">
        Members see only counts, never names or emails. Shared-trip CO₂ uses the commute engine's factors for a 10 km
        round trip by metro instead of a solo petrol car.
      </p>
      <button type="button" className="btn-ghost" onClick={() => void leave()}>
        <LogOut aria-hidden="true" size={18} /> Leave this community
      </button>
    </article>
  );
}

function StartOrJoin({ place, open, onDone }: { place: Place; open: boolean; onDone: (id: number) => void }) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (e: FormEvent, action: () => Promise<{ id: number }>, done: string) => {
    e.preventDefault();
    setBusy(true);
    try {
      const circle = await action();
      setStatus(done);
      setName("");
      setCode("");
      onDone(circle.id);
    } catch (err: unknown) {
      setStatus(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <details open={open} className="rounded-2xl border border-slate-900/10 bg-white/40 p-4">
      <summary className="min-h-[44px] cursor-pointer content-center font-semibold text-slate-950">
        Start or join a community
      </summary>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <form
          onSubmit={(e) =>
            void run(
              e,
              () =>
                createCommunity({
                  name: name.trim(),
                  place_name: place.name,
                  latitude: place.latitude,
                  longitude: place.longitude,
                }),
              "Community created. Share the invite code with your neighbours.",
            )
          }
          className="space-y-3"
        >
          <Field
            id="circle-name"
            label="Start one for your society, street or school"
            hint={`Uses your current place: ${place.name}`}
          >
            <input
              id="circle-name"
              className="input"
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sunrise Apartments Block B"
              aria-describedby="circle-name-hint"
            />
          </Field>
          <button type="submit" className="btn-primary" disabled={busy || name.trim().length < 2}>
            <Plus aria-hidden="true" size={18} /> Start community
          </button>
        </form>
        <form
          onSubmit={(e) => void run(e, () => joinCommunity(code), "You joined the community.")}
          className="space-y-3"
        >
          <Field id="circle-code" label="Have an invite code?">
            <input
              id="circle-code"
              className="input font-mono uppercase tracking-widest"
              required
              minLength={8}
              maxLength={12}
              autoCapitalize="characters"
              autoComplete="off"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="ABCD2345"
            />
          </Field>
          <button type="submit" className="btn-secondary" disabled={busy || code.trim().length < 8}>
            <UsersRound aria-hidden="true" size={18} /> Join
          </button>
        </form>
      </div>
      <p role="status" className="mt-3 text-sm text-slate-700">
        {status}
      </p>
    </details>
  );
}
