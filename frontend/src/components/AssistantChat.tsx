import { Bot, Send, ShieldCheck, Sparkles, User } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { askAssistant } from "../lib/api";
import { pretty } from "../lib/format";
import type { AssistantReply, AssistantRequest, ChatTurn, Lifestyle, MemberPayload, NarrativeSource } from "../types";
import { ReadAloudButton } from "./ReadAloudButton";
import { ErrorNote } from "./ErrorNote";

/** Starter questions offered before the first message. */
export const STARTERS = [
  "What should my family do today?",
  "What's a low-emission way to get to work today?",
  "Cheap indoor air hacks for the kids' bedroom?",
  "Which sustainable switch would cut the most pollution at home?",
  "How can my neighbourhood cut smoke together?",
] as const;

const MAX_HISTORY = 8;
const MAX_MESSAGE = 500;

type Message =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "assistant"; reply: AssistantReply; source: NarrativeSource };

interface Props {
  context: Pick<AssistantRequest, "latitude" | "longitude" | "simulate" | "language">;
  placeName: string;
  lifestyle: Lifestyle | null;
  /** Tokenized family (Member_N), only for signed-in accounts. */
  members: MemberPayload[];
  /** Turns Member_N back into names for display. */
  show: (text: string) => string;
}

/** A chat with the AI assistant. Every answer is grounded in today's air, the plan and the routine. */
export function AssistantChat({ context, placeName, lifestyle, members, show }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [messages, busy]);

  const ask = async (question: string) => {
    const text = question.trim().slice(0, MAX_MESSAGE);
    if (!text || busy) return;
    const history: ChatTurn[] = messages
      .map((m): ChatTurn =>
        m.role === "user" ? { role: "user", text: m.text } : { role: "assistant", text: m.reply.answer },
      )
      .slice(-MAX_HISTORY);
    setMessages((all) => [...all, { id: crypto.randomUUID(), role: "user", text }]);
    setDraft("");
    setError("");
    setBusy(true);
    try {
      const data = await askAssistant({
        ...context,
        message: text,
        history,
        lifestyle,
        members,
        place_name: placeName,
      });
      setMessages((all) => [
        ...all,
        { id: crypto.randomUUID(), role: "assistant", reply: data.reply, source: data.source },
      ]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "The assistant could not answer. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void ask(draft);
  };

  return (
    <div className="flex flex-col gap-4">
      {messages.length === 0 && (
        <div className="rounded-2xl bg-iris/10 p-4">
          <p className="mb-3 flex items-center gap-2 font-semibold text-slate-950">
            <Sparkles aria-hidden="true" size={18} className="text-iris" />
            Ask about routines, indoor air, cleaner travel or greener choices. Answers use today's air in {placeName}
            {lifestyle ? ", your day" : ""}
            {members.length ? " and your family" : ""}.
          </p>
          <div role="group" aria-label="Suggested questions" className="flex flex-wrap gap-2">
            {STARTERS.map((q) => (
              <button key={q} type="button" className="chip text-left" onClick={() => void ask(q)} disabled={busy}>
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      <div role="log" aria-live="polite" aria-label="Conversation with the assistant" className="space-y-4">
        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="flex justify-end gap-2">
              <p className="max-w-[85%] rounded-3xl rounded-br-md bg-iris px-4 py-2.5 text-snow">
                <span className="sr-only">You: </span>
                {m.text}
              </p>
              <User aria-hidden="true" size={20} className="mt-2 shrink-0 text-slate-700" />
            </div>
          ) : (
            <AssistantMessage key={m.id} reply={m.reply} source={m.source} show={show} onAsk={ask} busy={busy} />
          ),
        )}
        {busy && (
          <p className="flex items-center gap-2 text-slate-700" role="status">
            <Bot aria-hidden="true" size={20} className="animate-pulse text-iris" /> Thinking about today's air…
          </p>
        )}
        <div ref={endRef} />
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}

      <form onSubmit={submit} className="flex items-end gap-2">
        <label htmlFor="assistant-input" className="sr-only">
          Ask the EkoSafe assistant
        </label>
        <textarea
          id="assistant-input"
          rows={1}
          maxLength={MAX_MESSAGE}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void ask(draft);
            }
          }}
          placeholder="Ask about today's air…"
          className="input min-h-[48px] resize-none"
        />
        <button type="submit" className="btn-primary h-12 shrink-0" disabled={busy || !draft.trim()}>
          <Send aria-hidden="true" size={18} />
          <span className="sr-only sm:not-sr-only">Ask</span>
        </button>
      </form>
      <p className="text-sm text-slate-700">
        General guidance, not medical advice. In an emergency call 108 or 112. Names stay on your device; the AI sees
        family members only as codes like Member_1.
      </p>
    </div>
  );
}

function AssistantMessage({
  reply,
  source,
  show,
  onAsk,
  busy,
}: {
  reply: AssistantReply;
  source: NarrativeSource;
  show: (text: string) => string;
  onAsk: (q: string) => void;
  busy: boolean;
}) {
  const answer = show(reply.answer);
  return (
    <div className="flex gap-2">
      <Bot aria-hidden="true" size={22} className="mt-2 shrink-0 text-iris" />
      <div className="max-w-[92%] space-y-3 rounded-3xl rounded-bl-md border border-slate-900/10 bg-white/70 p-4 text-slate-950">
        <p>
          <span className="sr-only">Assistant: </span>
          {pretty(answer)}
        </p>
        {reply.actions.length > 0 && (
          <ul className="space-y-2">
            {reply.actions.map((a) => (
              <li key={a.title} className="rounded-2xl bg-emerald-50 p-3 text-emerald-950">
                <p className="font-semibold">{pretty(show(a.title))}</p>
                <p className="text-sm">
                  <span className="font-semibold">Impact: </span>
                  {pretty(show(a.impact))}
                </p>
              </li>
            ))}
          </ul>
        )}
        {reply.follow_ups.length > 0 && (
          <div role="group" aria-label="Follow-up questions" className="flex flex-wrap gap-2">
            {reply.follow_ups.map((q) => (
              <button
                key={q}
                type="button"
                className="chip !min-h-[40px] text-left text-sm"
                onClick={() => onAsk(q)}
                disabled={busy}
              >
                {q}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <ReadAloudButton text={pretty(answer)} label="Read answer" />
          <p className="flex items-center gap-1 text-xs text-slate-700">
            <ShieldCheck aria-hidden="true" size={14} />
            {source === "gemini"
              ? "Answered by Gemini, every number checked against live data."
              : "Built-in answer from our rules (AI unavailable)."}
          </p>
        </div>
      </div>
    </div>
  );
}
