"""The AI assistant: a chat grounded in today's air, the family's plan and their lifestyle routine.

Same path as every feature: engines decide, Gemini explains and answers, and a rule-based reply
built from the same engine output is used when Gemini is off, busy or ungrounded.
"""

import re

from app.data import get_assumptions
from app.engines.lifestyle import lifestyle_routine
from app.engines.plan import daily_plan
from app.engines.risk import assess_household
from app.json_types import JsonObject
from app.prompts.assistant import assistant_prompts, routine_prompts
from app.schemas.air import AirReport
from app.schemas.assistant import (
    AssistantAction,
    AssistantReply,
    AssistantRequest,
    AssistantResponse,
    Lifestyle,
    RoutineNarrative,
    RoutinePlan,
    RoutineRequest,
    RoutineResponse,
    Suggestion,
)
from app.schemas.planner import DailyPlan
from app.services.air_service import AirService
from app.services.narrator import Narrator
from app.services.planner_service import air_facts, window_text

_TOPIC_WORDS = {
    "health": "breath|asthma|cough|chest|wheez|inhaler|copd|heart|pregnan|elder|sick|symptom",
    "commute": (
        r"commut|office|to work|get to|travel|drive|car\b|cab\b|taxi|bike|scooter|metro|train|bus|auto|carpool|"
        r"cycle|walk to"
    ),
    "indoor": "indoor|home|room|purifier|filter|window|cook|kitchen|incense|coil|mop|sweep|hack",
    "sustainable": "sustain|green|eco|carbon|co2|emission|solar|generator|diesel|compost|burn|alternativ",
    "community": "communit|neighbou?r|society|rwa|colony|ward|complain|together",
    "routine": "routine|exercise|run|jog|walk|gym|yoga|school|play|outside|out today|when|morning|evening",
}
# Checked in this order, so "can my asthmatic son walk to school" is a health question first.
TOPICS = tuple((name, re.compile(words, re.IGNORECASE)) for name, words in _TOPIC_WORDS.items())
FOLLOW_UPS = {
    "health": ["Who in my family should stay indoors today?", "What are the warning signs to call a doctor?"],
    "commute": ["When is the cleanest time to travel?", "How much CO2 would carpooling save me?"],
    "indoor": ["What free fixes clean the air at home?", "Do I need a purifier for my bedroom?"],
    "sustainable": ["What is my biggest emission I can cut?", "How can my neighbourhood cut smoke together?"],
    "community": ["What can our society do about burning?", "Draft a note to my RWA"],
    "routine": ["When should the children play outside?", "Can I go for a run today?"],
    "general": ["What should my family do today?", "What is the cleanest time to go out?"],
}


def classify(message: str) -> str:
    """Return the topic a question is about, or 'general'."""
    return next((name for name, pattern in TOPICS if pattern.search(message)), "general")


def _suggestion_text(s: Suggestion) -> str:
    extra = []
    if s.co2_saved_kg_week:
        extra.append(f"saves {s.co2_saved_kg_week:g} kg CO2 a week")
    if s.dose_saved_ug_week:
        extra.append(f"avoids {s.dose_saved_ug_week:g} ug of inhaled PM2.5 a week")
    return s.reason + (f" It {' and '.join(extra)}." if extra else "")


def rules_routine(air: AirReport, routine: RoutinePlan) -> RoutineNarrative:
    """Explain a routine from the engines alone when Gemini is unavailable."""
    if not routine.suggestions:
        headline = f"{air.naqi.category} air today (NAQI {air.naqi.value}): keep your usual routine."
    else:
        top = routine.suggestions[0]
        headline = f"{air.naqi.category} air today (NAQI {air.naqi.value}): start with this: {top.title.lower()}."
        if routine.co2_saved_kg_week:
            headline += f" Together these changes save {routine.co2_saved_kg_week:g} kg CO2 a week."
    return RoutineNarrative(headline=headline, explanations=[_suggestion_text(s) for s in routine.suggestions])


def rules_reply(topic: str, air: AirReport, plan: DailyPlan, routine: RoutinePlan) -> AssistantReply:
    """A useful answer from the engines alone, chosen by the question's topic."""
    head = f"Air near you is {air.naqi.category} today (NAQI {air.naqi.value})."
    window = window_text(air)
    kinds = {
        "commute": {"sustainable", "routine"},
        "indoor": {"indoor"},
        "sustainable": {"sustainable"},
        "routine": {"routine", "indoor"},
    }.get(topic)
    picked = [s for s in routine.suggestions if kinds is None or s.kind in kinds]
    if topic == "commute":
        picked = [s for s in picked if s.id in {"commute_switch", "greener_mode"}] or picked
    actions = [AssistantAction(title=s.title, impact=_suggestion_text(s)) for s in picked[:4]]

    if topic == "health":
        answer = (
            f"{head} If anyone has breathlessness at rest, chest pain, bluish lips or confusion, call 108 or 112 "
            "now. Otherwise follow the doctor's existing advice, keep prescribed supplies within reach, and keep "
            "sensitive family members indoors in the cleanest room."
        )
        actions = [
            AssistantAction(title=a.text, impact="Part of today's plan for your family.") for a in plan.actions[:4]
        ]
    elif topic == "community":
        answer = (
            f"{head} Smoke and dust are shared, so the biggest wins are collective: no burning of leaves or "
            "waste, wet-swept common areas and shared trips. Join or start a neighbourhood circle in the "
            "Community tab to pledge actions together and see your group's impact, or draft a note to your RWA."
        )
    elif topic == "commute" and not actions:
        answer = (
            f"{head} Travel in today's cleanest window ({window}) if you can. Metro, bus or a shared ride emit "
            "far less CO2 per person than driving alone; in a car keep windows shut with air recirculating, and "
            "on a two-wheeler or on foot wear a well-fitted N95. Add your usual trip under 'About your day' "
            "(mode and distance) and I will compare modes and times with numbers."
        )
    elif not actions and topic in {"indoor", "sustainable"}:
        answer = (
            f"{head} Keep windows shut outside {window}, wet-mop instead of sweeping, skip incense and coils, "
            "and cook with lids on and the exhaust running. Tell me about your home and travel under "
            "'About your day' for changes with numbers."
        )
    else:
        best = f" The cleanest time to be outside is {window}." if air.best_window else ""
        answer = f"{head}{best} " + (
            "Here is what will make the most difference for you." if actions else plan.actions[0].text
        )
        if not actions:
            actions = [AssistantAction(title=a.text, impact="Part of today's plan.") for a in plan.actions[1:4]]
    return AssistantReply(answer=answer, actions=actions, follow_ups=FOLLOW_UPS[topic])


def catalogue() -> JsonObject:
    """Cited options the assistant may mention (titles and emission factors only)."""
    rules = get_assumptions()
    return {
        "indoor_fixes": [{"title": f.title, "cost_tier": f.cost_tier, "impact": f.impact} for f in rules.indoor.fixes],
        "commute_co2_kg_per_km": {m: f.co2_kg_per_km for m, f in rules.commute.modes.items()},
        "community_actions": [a.title for a in rules.community.actions],
    }


class AssistantService:
    """Lifestyle routines and the Ask EkoSafe AI chat."""

    def __init__(self, air: AirService, narrator: Narrator) -> None:
        self._air = air
        self._narrator = narrator

    async def routine(self, req: RoutineRequest) -> RoutineResponse:
        """Build a routine for the request and explain it."""
        air = await self._air.report(req.latitude, req.longitude, simulate=req.simulate)
        routine = lifestyle_routine(air, req.lifestyle)
        verified = {"air": air_facts(air), "lifestyle": req.lifestyle.model_dump(), "routine": routine.model_dump()}
        expected = len(routine.suggestions)

        def check(n: RoutineNarrative) -> str | None:
            return None if len(n.explanations) == expected else "explanations do not match suggestions"

        narrative = None
        if expected:
            system, prompt = routine_prompts(verified, req.language)
            narrative = await self._narrator.explain(RoutineNarrative, system, prompt, verified, check)
        return RoutineResponse(
            air=air,
            routine=routine,
            narrative=narrative or rules_routine(air, routine),
            narrative_source="gemini" if narrative else "rules",
        )

    async def ask(self, req: AssistantRequest) -> AssistantResponse:
        """Answer one chat question with grounded, place-specific advice."""
        air = await self._air.report(req.latitude, req.longitude, simulate=req.simulate)
        risk = assess_household(req.members, air.naqi.category, air.inversion.detected) if req.members else None
        plan = daily_plan(air, risk)
        life = req.lifestyle or Lifestyle()
        routine = lifestyle_routine(air, life)
        topic = classify(req.message)
        verified: JsonObject = {
            "place": req.place_name or None,
            "air": air_facts(air),
            "plan": plan.model_dump(),
            "lifestyle": life.model_dump() if req.lifestyle else "not given",
            "routine": routine.model_dump(),
            "family_risk": None
            if risk is None
            else [{"member_id": m.member_id, "risk_level": m.risk_level} for m in risk.members],
            "options": catalogue(),
            "emergency_numbers": {"ambulance": "108", "emergency": "112"},
        }
        user_input = {"question": req.message, "earlier_turns": [t.model_dump() for t in req.history]}
        system, prompt = assistant_prompts(verified, user_input, topic, req.language)

        def check(r: AssistantReply) -> str | None:
            return "empty answer" if not r.answer.strip() else None

        reply = await self._narrator.explain(AssistantReply, system, prompt, {**verified, **user_input}, check)
        if reply is not None:
            reply = AssistantReply(answer=reply.answer, actions=reply.actions[:4], follow_ups=reply.follow_ups[:3])
        return AssistantResponse(
            reply=reply or rules_reply(topic, air, plan, routine),
            source="gemini" if reply else "rules",
            topic=topic,
            naqi=air.naqi.value,
            category=air.naqi.category,
            plan=plan,
        )
