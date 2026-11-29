import { Bot, Clock, Leaf, MapPin, MessageCircleQuestion, Sparkles } from "lucide-react";
import { AirDashboard } from "../components/AirDashboard";
import { BestWindowChart } from "../components/BestWindowChart";
import { DateStrip } from "../components/day/DateStrip";
import { DayView } from "../components/day/DayView";
import { ErrorNote } from "../components/ErrorNote";
import { ForecastSheet } from "../components/ForecastSheet";
import { LocationBar } from "../components/LocationBar";
import { Section } from "../components/Section";
import { TodayPlan } from "../components/TodayPlan";
import { WeatherHero } from "../components/WeatherHero";
import type { AsyncState } from "../hooks/useAsync";
import type { Member } from "../lib/household";
import type { AirReport, PlanResponse, Place } from "../types";

interface Props {
  place: Place;
  onPlace: (place: Place) => void;
  simulate: boolean;
  onSimulate: (on: boolean) => void;
  /** Latest air report (from the family check when available, else the plain air request). */
  report: AirReport | null;
  air: AsyncState<AirReport>;
  plan: AsyncState<PlanResponse>;
  members: Member[];
  /** A past day picked on the date strip, or null for today. */
  pickedDay: string | null;
  onPickDay: (day: string | null) => void;
  /** Scrolls to and focuses the place search. */
  onChangePlace: () => void;
  onAsk: () => void;
  onRoutine: () => void;
}

function AirNow({
  report,
  air,
  placeName,
}: {
  report: AirReport | null;
  air: AsyncState<AirReport>;
  placeName: string;
}) {
  return (
    <section aria-labelledby="air-now-title">
      <h2 id="air-now-title" className="sr-only">
        Air right now{report?.simulated ? " (simulated)" : ""}
      </h2>
      <div aria-live="polite" aria-busy={air.loading}>
        {air.error && !report && <ErrorNote className="p-4">{air.error}</ErrorNote>}
        {!report && air.loading && (
          <div className="card grid h-72 place-items-center text-slate-700">
            <p>Loading air quality…</p>
          </div>
        )}
        {report && <AirDashboard report={report} placeName={placeName} />}
      </div>
    </section>
  );
}

function AskTeaser({ onAsk, onRoutine }: { onAsk: () => void; onRoutine: () => void }) {
  return (
    <section aria-labelledby="ask-teaser-title" className="card p-5">
      <h2 id="ask-teaser-title" className="mb-2 flex items-center gap-2 text-lg font-semibold text-slate-950">
        <Bot aria-hidden="true" size={20} className="text-iris" /> Ask EkoSafe AI
      </h2>
      <p className="mb-3 text-slate-700">
        Personal answers for your place, family and lifestyle, with the impact of every choice.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={onAsk}>
          <MessageCircleQuestion aria-hidden="true" size={18} /> Ask a question
        </button>
        <button type="button" className="btn-secondary" onClick={onRoutine}>
          <Leaf aria-hidden="true" size={18} /> My low-emission routine
        </button>
      </div>
    </section>
  );
}

/** The home tab: weather hero, forecast, place search, date strip, air details, today's plan and best window. */
export function TodayView(props: Props) {
  const { place, report, air, plan, pickedDay } = props;
  return (
    <>
      {/* Phones: hero, forecast and place search stacked. PC: the hero on the left, forecast and search beside it. */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
        {!pickedDay && (
          <>
            <div className="mx-auto w-full max-w-2xl lg:card lg:sticky lg:top-24 lg:row-span-2 lg:max-w-none lg:overflow-hidden lg:px-6 lg:pb-6">
              <WeatherHero
                report={report}
                placeName={place.name}
                loading={air.loading}
                onChangePlace={props.onChangePlace}
              />
            </div>
            {report && (
              <div className="mx-auto w-full min-w-0 max-w-2xl lg:max-w-none">
                <ForecastSheet report={report} />
              </div>
            )}
          </>
        )}

        <section
          id="place-card"
          aria-labelledby="location-title"
          className={`card scroll-mt-24 p-4 sm:p-5 ${pickedDay ? "lg:col-span-2" : "lg:col-start-2"}`}
        >
          <h2
            id="location-title"
            className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700"
          >
            <MapPin aria-hidden="true" size={16} /> Where are you?
          </h2>
          <LocationBar place={place} onPlace={props.onPlace} simulate={props.simulate} onSimulate={props.onSimulate} />
        </section>
      </div>

      <DateStrip place={place} report={report} selected={pickedDay} onSelect={props.onPickDay} />

      {pickedDay && <DayView place={place} day={pickedDay} onBack={() => props.onPickDay(null)} />}

      <div
        hidden={pickedDay !== null}
        className={`${pickedDay ? "hidden" : "grid"} gap-6 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]`}
      >
        <div id="air" className="scroll-mt-24">
          <AirNow report={report} air={air} placeName={place.name} />
        </div>

        <div id="today" className="scroll-mt-24 space-y-6">
          <Section id="today-plan" title="Today's plan" icon={<Sparkles aria-hidden="true" />}>
            <TodayPlan data={plan.data} members={props.members} loading={plan.loading} />
            {plan.error && !plan.data && <ErrorNote className="mt-2 p-3">{plan.error}</ErrorNote>}
          </Section>
          <AskTeaser onAsk={props.onAsk} onRoutine={props.onRoutine} />
          {report && (
            <Section id="window" title="Best time to go outside" icon={<Clock aria-hidden="true" />}>
              <BestWindowChart forecast={report.forecast} window={report.best_window} />
            </Section>
          )}
        </div>
      </div>
    </>
  );
}
