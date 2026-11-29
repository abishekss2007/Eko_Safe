import { PhoneCall, ShieldCheck } from "lucide-react";
import { ErrorNote } from "../components/ErrorNote";
import { FamilySignInPrompt } from "../components/FamilySignInPrompt";
import { HouseholdEditor } from "../components/HouseholdEditor";
import { Section } from "../components/Section";
import { ShieldResults } from "../components/ShieldResults";
import { SosPanel } from "../components/SosPanel";
import type { AsyncState } from "../hooks/useAsync";
import type { FamilyStatus } from "../hooks/useFamily";
import { AMBULANCE, EMERGENCY } from "../lib/emergency";
import type { Household } from "../lib/household";
import type { ShieldResponse } from "../types";

const SAVE_STATUS: Record<FamilyStatus, string> = {
  idle: "",
  loading: "Loading your family…",
  saving: "Saving to your account…",
  saved: "Saved to your account.",
  error: "",
};

interface Props {
  household: Household;
  /** True while the guided demo shows its sample family (read-only). */
  demoFamily: boolean;
  signedIn: boolean;
  family: { update: (next: Household) => void; status: FamilyStatus; error: string };
  /** Number of members sent for assessment. */
  memberCount: number;
  shield: AsyncState<ShieldResponse>;
  /** The current assessment, or null when there are no members. */
  result: ShieldResponse | null;
  notifications: { permission: NotificationPermission | "unsupported"; request: () => void };
  /** Script read to the doctor or ambulance. */
  handoff: string;
  /** True when anyone is at an alert-level risk, so SOS is highlighted. */
  urgent: boolean;
}

function EmptyShield({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="grid h-full min-h-[10rem] place-items-center rounded-2xl border-2 border-dashed border-slate-300 p-6 text-center text-slate-700">
      <p>
        {signedIn
          ? "Add your family members to get personal smog alerts and stay-safe steps."
          : "Personal smog alerts for each family member appear here once you sign in and add them."}
      </p>
    </div>
  );
}

/** Family Health Shield (who is at risk and what to do) and the offline-ready Emergency SOS panel. */
export function FamilyView(props: Props) {
  const { household, demoFamily, signedIn, family, shield, result } = props;
  return (
    <>
      <div id="shield" className="scroll-mt-24">
        <Section
          id="shield-panel"
          title="Family Health Shield"
          description="Personal smog risk and stay-safe steps for each person at home."
          icon={<ShieldCheck aria-hidden="true" />}
        >
          <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div>
              {demoFamily && (
                <p className="mb-3 rounded-2xl bg-amber-100 p-3 text-amber-950">
                  Showing a demo family. Your own family details are untouched.
                </p>
              )}
              {demoFamily || signedIn ? (
                <HouseholdEditor household={household} onChange={family.update} readOnly={demoFamily} />
              ) : (
                <FamilySignInPrompt />
              )}
              {signedIn && !demoFamily && (
                <p role="status" className="mt-3 text-sm text-slate-700">
                  {SAVE_STATUS[family.status]}
                </p>
              )}
              {family.error && !demoFamily && <ErrorNote className="mt-3 p-3">{family.error}</ErrorNote>}
            </div>
            <div aria-live="polite" aria-busy={shield.loading}>
              {props.memberCount === 0 && <EmptyShield signedIn={signedIn} />}
              {shield.loading && props.memberCount > 0 && <p>Checking your family&apos;s risk…</p>}
              {shield.error && <ErrorNote>{shield.error}</ErrorNote>}
              {result && (
                <ShieldResults
                  result={result}
                  members={household.members}
                  notificationPermission={props.notifications.permission}
                  onEnableNotifications={props.notifications.request}
                />
              )}
            </div>
          </div>
        </Section>
      </div>

      <div
        id="sos"
        tabIndex={-1}
        className={`scroll-mt-24 rounded-3xl ${props.urgent ? "ring-4 ring-red-600 ring-offset-2 ring-offset-transparent" : ""}`}
      >
        <Section
          id="sos-panel"
          title="Emergency SOS"
          description="Works offline. Tap to call, then read the script to the doctor."
          icon={<PhoneCall aria-hidden="true" />}
        >
          <SosPanel
            doctorPhone={household.doctorPhone}
            hospitalPhone={household.hospitalPhone}
            ambulance={result?.emergency_numbers.ambulance ?? AMBULANCE}
            emergency={result?.emergency_numbers.national_emergency ?? EMERGENCY}
            handoff={props.handoff}
            redFlags={result?.risk.red_flag_symptoms ?? []}
          />
        </Section>
      </div>
    </>
  );
}
