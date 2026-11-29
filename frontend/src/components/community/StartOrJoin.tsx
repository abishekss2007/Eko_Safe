import { Plus, UsersRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { createCommunity, joinCommunity } from "../../lib/api";
import type { Place } from "../../types";
import { Field } from "../Field";

/** Forms to start a new circle at the current place or join one with an invite code. */
export function StartOrJoin({ place, open, onDone }: { place: Place; open: boolean; onDone: (id: number) => void }) {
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
