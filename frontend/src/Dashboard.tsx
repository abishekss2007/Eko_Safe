import { History, Home, Leaf, MessageCircleQuestion, TrainFront, UsersRound } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { AppHeader } from "./components/AppHeader";
import { AppNav } from "./components/AppNav";
import { AssistantChat } from "./components/AssistantChat";
import { CivicDrafter } from "./components/CivicDrafter";
import { CommunityPanel } from "./components/community/CommunityPanel";
import { CommutePlanner } from "./components/CommutePlanner";
import { DemoBar } from "./components/DemoBar";
import { HistoryPanel } from "./components/history/HistoryPanel";
import { ImpactTracker } from "./components/ImpactTracker";
import { IndoorPlanner } from "./components/IndoorPlanner";
import { LifestyleForm } from "./components/LifestyleForm";
import { RoutineCard } from "./components/RoutineCard";
import { Section } from "./components/Section";
import { ViewPanel } from "./components/ViewPanel";
import { useAsync } from "./hooks/useAsync";
import { useDebounced } from "./hooks/useDebounced";
import { useDemo } from "./hooks/useDemo";
import { useFamily } from "./hooks/useFamily";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { useSmogNotification } from "./hooks/useSmogNotification";
import { useViewNavigation } from "./hooks/useViewNavigation";
import { fetchAir, fetchDemoShield, fetchPlan, fetchRoutine, fetchShield } from "./lib/api";
import { useAuth } from "./lib/auth";
import { DEMO_HOUSEHOLD } from "./lib/demoFamily";
import { AMBULANCE, EMERGENCY, basicHandoff } from "./lib/emergency";
import { pretty } from "./lib/format";
import { tokenize, untokenize } from "./lib/household";
import { parseImpact, today, type ImpactEntry } from "./lib/impact";
import { LANGUAGES, useLanguage } from "./lib/language";
import { DEFAULT_LIFESTYLE, isCustomized, parseLifestyle } from "./lib/lifestyle";
import { isAlertLevel } from "./lib/naqi";
import { DEFAULT_PLACE, parsePlace, placeKey as keyOf } from "./lib/place";
import { speak, stopSpeaking } from "./lib/speech";
import { viewFor, viewInfo, type View } from "./lib/views";
import type { Lifestyle, Place } from "./types";
import { FamilyView } from "./views/FamilyView";
import { TodayView } from "./views/TodayView";
import { STORAGE_KEYS } from "./lib/storage";

/** Wait this long after the last change before refetching family-specific advice. */
const REFETCH_DELAY_MS = 600;

/**
 * The signed-in (or guest) app: seven tabs that share one place, language and family.
 *
 * Data flow: the place and the simulate switch drive the air report; the family (as anonymous
 * Member_N codes) adds today's plan and the Health Shield; the Ask tab adds the lifestyle routine.
 */
export default function Dashboard({ startDemo = false }: { startDemo?: boolean }) {
  const { language } = useLanguage();
  const [place, setPlace] = useLocalStorage<Place>(STORAGE_KEYS.place, parsePlace, DEFAULT_PLACE);
  const { user } = useAuth();
  const signedIn = Boolean(user);
  const family = useFamily(user ? user.id : null);
  const [impact, setImpact] = useLocalStorage<ImpactEntry[]>(STORAGE_KEYS.impact, parseImpact, []);
  const [lifestyle, setLifestyle] = useLocalStorage<Lifestyle>(
    STORAGE_KEYS.lifestyle,
    parseLifestyle,
    DEFAULT_LIFESTYLE,
  );
  const [simulate, setSimulate] = useState(false);
  const [demoCommute, setDemoCommute] = useState(0);
  const [demoFamily, setDemoFamily] = useState(false);
  // A past day picked on the home page; it belongs to one place, so a new place starts on today.
  const placeKey = keyOf(place);
  const [picked, setPicked] = useState<{ place: string; day: string | null }>({ place: placeKey, day: null });

  const household = demoFamily ? DEMO_HOUSEHOLD : family.household;
  const members = household.members;
  // Guests can watch the demo family but never send a family of their own; the server enforces this.
  const guestDemo = demoFamily && !signedIn;
  const context = { latitude: place.latitude, longitude: place.longitude, simulate, language };

  const airKey = `${placeKey},${simulate}`;
  const air = useAsync(airKey, (signal) => fetchAir(place.latitude, place.longitude, simulate, signal));

  const payload = useMemo(() => tokenize(members), [members]);
  const familyKey = useDebounced(`${airKey}|${language}|${JSON.stringify(payload)}`, REFETCH_DELAY_MS);
  const plan = useAsync(`${familyKey}|${guestDemo}`, (signal) =>
    fetchPlan({ ...context, members: guestDemo ? [] : payload }, signal),
  );
  const shield = useAsync(payload.length ? `${familyKey}|${guestDemo}` : null, (signal) =>
    guestDemo ? fetchDemoShield(context, signal) : fetchShield({ ...context, members: payload }, signal),
  );

  // The routine loads once the Ask view has been opened, then follows place, language and lifestyle.
  const [askOpened, setAskOpened] = useState(false);
  const routineKey = useDebounced(`${airKey}|${language}|${JSON.stringify(lifestyle)}`, REFETCH_DELAY_MS);
  const routine = useAsync(askOpened ? routineKey : null, (signal) => fetchRoutine({ ...context, lifestyle }, signal));

  const result = payload.length ? shield.data : null;
  const report = result?.air ?? air.data;
  const show = useCallback((text: string) => pretty(untokenize(text, members)), [members]);

  const alert = useMemo(() => {
    if (!result?.risk.should_alert) return null;
    const top = result.risk.members.find((m) => m.risk_level === result.risk.highest_level);
    const text = result.narrative.member_alerts.find((a) => a.member_id === top?.member_id);
    if (!text) return null;
    return {
      key: `${familyKey}|${result.risk.highest_level}`,
      title: show(text.notification_title),
      body: show(text.notification_body),
    };
  }, [result, familyKey, show]);
  const notifications = useSmogNotification(alert);

  const handoff = result ? show(result.narrative.doctor_handoff_summary) : basicHandoff(report);
  const urgent = result?.risk.members.some((m) => isAlertLevel(m.risk_level)) ?? false;

  const demo = useDemo(
    startDemo,
    (action) => {
      if (action === "simulate") {
        setSimulate(true);
        setDemoFamily(true);
      } else if (action === "speak") speak(handoff);
      else if (action === "commute") {
        stopSpeaking();
        setDemoCommute((n) => n + 1);
      }
    },
    () => {
      stopSpeaking();
      setDemoFamily(false);
      setDemoCommute(0);
    },
  );

  const { chosenView, openView, register } = useViewNavigation();
  // During the guided demo the view follows the demo step; afterwards it returns to the user's choice.
  const view: View = demo.current ? viewFor(demo.current.target) : chosenView;
  if (view === "ask" && !askOpened) setAskOpened(true);
  // The round middle button on phones opens the AI assistant.
  const openAsk = () => openView("ask", "assistant-input");
  const pickedDay = picked.place === placeKey && !demo.active ? picked.day : null;
  const pickDay = (day: string | null) => setPicked({ place: placeKey, day });

  const logCommute = (entry: { label: string; dose_ug: number; co2_kg: number }) =>
    setImpact((all) => [...all, { id: crypto.randomUUID(), date: today(), ...entry }]);

  const panel = (id: View) => ({ view: id, current: view, panelRef: register(id) });

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>

      <AppNav view={view} onOpen={openView} onAsk={openAsk} />

      <div className="lg:pl-[18rem]">
        <AppHeader
          title={viewInfo(view).title}
          demoActive={demo.active}
          onToggleDemo={demo.active ? demo.stop : demo.start}
          onSos={() => openView("family", "sos")}
        />

        <main
          id="main"
          tabIndex={-1}
          className={`mx-auto max-w-6xl px-4 pb-36 pt-4 lg:px-6 lg:pb-12 lg:pt-6 2xl:max-w-[1480px] ${demo.active ? "!pb-60" : ""}`}
        >
          <h1 className="sr-only">EkoSafe family smog dashboard</h1>

          <ViewPanel {...panel("today")} label="Today" className="space-y-5">
            <TodayView
              place={place}
              onPlace={setPlace}
              simulate={simulate}
              onSimulate={setSimulate}
              report={report}
              air={air}
              plan={plan}
              members={members}
              pickedDay={pickedDay}
              onPickDay={pickDay}
              onChangePlace={() => openView("today", "place-card")}
              onAsk={openAsk}
              onRoutine={() => openView("ask", "routine-panel-title")}
            />
          </ViewPanel>

          <ViewPanel
            {...panel("ask")}
            label="Ask EkoSafe AI"
            id="ask"
            className="grid gap-6 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:items-start"
          >
            <Section
              id="assistant-panel"
              title="Ask EkoSafe AI"
              description={`A Gemini-powered assistant for ${place.name}: routines, indoor air, cleaner travel and greener choices, with the impact of each.`}
              icon={<MessageCircleQuestion aria-hidden="true" />}
            >
              <AssistantChat
                context={context}
                placeName={place.name}
                lifestyle={isCustomized(lifestyle) ? lifestyle : null}
                members={guestDemo || !signedIn ? [] : payload}
                show={show}
              />
            </Section>
            <Section
              id="routine-panel"
              title="Your low-emission routine"
              description="Tailored to your day: when to go out, indoor hacks and sustainable switches, with weekly impact."
              icon={<Leaf aria-hidden="true" />}
            >
              <div className="space-y-4">
                <LifestyleForm value={lifestyle} onChange={setLifestyle} />
                <RoutineCard data={routine.data} loading={routine.loading} error={routine.error} />
              </div>
            </Section>
          </ViewPanel>

          <ViewPanel {...panel("family")} label="Family and SOS" className="space-y-6">
            <FamilyView
              household={household}
              demoFamily={demoFamily}
              signedIn={signedIn}
              family={family}
              memberCount={payload.length}
              shield={shield}
              result={result}
              notifications={notifications}
              handoff={handoff}
              urgent={urgent}
            />
          </ViewPanel>

          <ViewPanel {...panel("home")} label="Home air" id="indoor">
            <Section
              id="indoor-panel"
              title="Clean air at home"
              description="Size a purifier for your room and find the cheapest fixes first."
              icon={<Home aria-hidden="true" />}
            >
              <IndoorPlanner context={context} />
            </Section>
          </ViewPanel>

          <ViewPanel {...panel("history")} label="Weather and air history" id="history">
            <Section
              id="history-panel"
              title={`Weather and air history: ${place.name}`}
              description="Yesterday's weather and air, the last few weeks day by day, and when the records were set."
              icon={<History aria-hidden="true" />}
            >
              {/* Loaded only once the view is opened, so the dashboard's first load stays light. */}
              {view === "history" && <HistoryPanel place={place} />}
            </Section>
          </ViewPanel>

          <ViewPanel {...panel("commute")} label="Cleaner commute" id="commute">
            <Section
              id="commute-panel"
              title="Cleaner, low-emission commute"
              description="Breathe less PM2.5 and emit less CO₂ on the same trip."
              icon={<TrainFront aria-hidden="true" />}
            >
              <CommutePlanner context={context} onLog={logCommute} demoRun={demoCommute} />
            </Section>
          </ViewPanel>

          <ViewPanel {...panel("impact")} label="Your impact" id="impact" className="space-y-6">
            <Section
              id="community-panel"
              title="Your clean-air community"
              description="A circle for your society, street or school: one shared alert, an AI bulletin and pledges that add up."
              icon={<UsersRound aria-hidden="true" />}
            >
              <CommunityPanel
                signedIn={signedIn}
                userId={user ? user.id : null}
                place={place}
                language={language}
                simulate={simulate}
              />
            </Section>
            <Section id="impact-panel" title="Your clean-air impact" icon={<Leaf aria-hidden="true" />}>
              <ImpactTracker entries={impact} onChange={setImpact} />
            </Section>
            <Section
              id="civic-panel"
              title="Act together"
              description="Draft a note for your neighbours or your ward office."
              icon={<Leaf aria-hidden="true" />}
            >
              <CivicDrafter context={context} />
            </Section>
          </ViewPanel>

          <footer className="mt-10 border-t border-slate-900/10 pt-6">
            <p className="text-sm text-slate-700">
              EkoSafe gives general air-quality guidance, not medical advice. It does not diagnose or prescribe. In an
              emergency call {AMBULANCE} or {EMERGENCY}, or your doctor. Air data: Open-Meteo (CAMS). Index: CPCB NAQI.
              Advice language: {LANGUAGES.find((l) => l.code === language)?.label}.
            </p>
          </footer>
        </main>
      </div>

      {demo.current && <DemoBar step={demo.step} current={demo.current} onNext={demo.next} onStop={demo.stop} />}
    </>
  );
}
