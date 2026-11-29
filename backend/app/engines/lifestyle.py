"""Lifestyle-aware routine: low-emission habits, indoor hacks and sustainable switches for one family.

Code decides what to suggest and computes every number (weekly CO2 and inhaled PM2.5 from the
commute factors, generator diesel from cited constants). Gemini only explains the result.
"""

from app.data import Impact, get_assumptions
from app.engines.exposure import optimize_commute, option
from app.engines.plan import daily_plan
from app.schemas.air import AirReport
from app.schemas.assistant import Lifestyle, RoutinePlan, Suggestion
from app.schemas.planner import CommuteRequest

IMPACT_ORDER: dict[Impact, int] = {"high": 0, "medium": 1, "low": 2}
KIND_ORDER = {"routine": 0, "indoor": 1, "sustainable": 2}


def _window(air: AirReport) -> str | None:
    w = air.best_window
    return f"{w.start:%H:%M}-{w.end:%H:%M}" if w else None


def _exercise(air: AirReport, life: Lifestyle, stance: str) -> Suggestion | None:
    if life.exercise == "none":
        return None
    w = air.best_window
    if stance == "stay_in" or w is None:
        return Suggestion(
            id="exercise_indoors",
            kind="routine",
            title=f"Move your {life.exercise} workout indoors today",
            impact="high",
            reason=f"Exercise doubles how much air you breathe, and outdoor air is {air.naqi.category} "
            f"(NAQI {air.naqi.value}) with no clean window.",
        )
    if stance == "normal":
        return None
    window = f"{w.start:%H:%M}-{w.end:%H:%M}"
    return Suggestion(
        id="exercise_window",
        kind="routine",
        title=f"Shift your {life.exercise} workout to {window}",
        when=window,
        impact="high",
        reason=f"Exercise doubles how much air you breathe; PM2.5 is lowest from {window} "
        f"(about {w.mean_pm2_5:g} ug/m3).",
    )


def _commute(air: AirReport, life: Lifestyle) -> list[Suggestion]:
    if life.commute_mode is None or life.commute_km <= 0 or life.commute_days == 0:
        return []
    rules = get_assumptions()
    trips = rules.lifestyle.trips_per_day * life.commute_days
    pm_now = air.current.pm2_5 or air.naqi.sub_indices[0].concentration
    plan = optimize_commute(
        CommuteRequest(
            latitude=air.location.latitude,
            longitude=air.location.longitude,
            distance_km=life.commute_km,
            current_mode=life.commute_mode,
            departure=life.departure,
        ),
        air.forecast,
        pm_now,
    )
    out: list[Suggestion] = []
    dose_week = round(plan.dose_saved_ug * trips, 1)
    co2_week = round(plan.co2_saved_kg * trips, 2)
    if plan.dose_saved_ug > 0 or plan.co2_saved_kg > 0:
        r = plan.recommended
        out.append(
            Suggestion(
                id="commute_switch",
                kind="sustainable" if r.mode != life.commute_mode else "routine",
                title=f"Go by {r.label.lower()} at {r.departure}"
                if r.mode != life.commute_mode
                else f"Leave at {r.departure} instead of {life.departure}",
                when=r.departure,
                impact="high" if plan.dose_saved_pct >= 30 or co2_week >= 5 else "medium",
                reason=f"Your {life.commute_km:g} km trip by {plan.baseline.label.lower()} at {life.departure} "
                f"means {plan.baseline.inhaled_dose_ug:g} ug of PM2.5 and {plan.baseline.co2_kg:g} kg CO2; "
                f"this choice means {r.inhaled_dose_ug:g} ug and {r.co2_kg:g} kg.",
                co2_saved_kg_week=co2_week or None,
                dose_saved_ug_week=dose_week or None,
            )
        )
    modes = rules.commute.modes
    if not modes[life.commute_mode].low_emission and plan.recommended.mode == life.commute_mode:
        # Already the lowest dose (e.g. a closed car), but a cleaner mode still cuts emissions.
        reachable = rules.commute.max_active_km
        greener = min(
            (m for m, f in modes.items() if f.low_emission and life.commute_km <= reachable.get(m, 1e9)),
            key=lambda m: (option(m, life.commute_km, pm_now, life.departure).inhaled_dose_ug, modes[m].co2_kg_per_km),
        )
        alt = option(greener, life.commute_km, pm_now, life.departure)
        base = option(life.commute_mode, life.commute_km, pm_now, life.departure)
        saved = round((base.co2_kg - alt.co2_kg) * trips, 2)
        if saved > 0:
            out.append(
                Suggestion(
                    id="greener_mode",
                    kind="sustainable",
                    title=f"Try the {alt.label.lower()} on some commute days",
                    impact="medium",
                    reason=f"A {life.commute_km:g} km trip emits {base.co2_kg:g} kg CO2 by "
                    f"{base.label.lower()} and {alt.co2_kg:g} kg by {alt.label.lower()}.",
                    co2_saved_kg_week=saved,
                )
            )
    return out


def _home(air: AirReport, life: Lifestyle, stance: str) -> list[Suggestion]:
    window = _window(air)
    out: list[Suggestion] = []
    if stance != "normal":
        out.append(
            Suggestion(
                id="air_in_window",
                kind="indoor",
                title=f"Keep windows shut; air the home only from {window}" if window else "Keep windows shut today",
                when=window,
                impact="high",
                reason=f"Outdoor PM2.5 is {air.current.pm2_5:g} ug/m3 now and leaks in through open windows."
                if air.current.pm2_5 is not None
                else "Outdoor smog leaks in through open windows.",
            )
        )
    if life.incense_or_coil:
        out.append(
            Suggestion(
                id="no_incense",
                kind="indoor",
                title="Skip incense, dhoop and mosquito coils; use a net or plug-in repellent",
                impact="high",
                reason="Incense and coils release fine particles right inside the room you breathe in.",
            )
        )
    if life.cooking_fuel == "solid_fuel":
        out.append(
            Suggestion(
                id="switch_fuel",
                kind="sustainable",
                title="Move from wood, dung or coal to LPG or induction (check PM Ujjwala Yojana)",
                impact="high",
                reason="Solid-fuel smoke is one of the largest PM2.5 sources inside Indian homes.",
            )
        )
    elif life.cooking_fuel == "lpg" and stance != "normal":
        out.append(
            Suggestion(
                id="lid_and_exhaust",
                kind="indoor",
                title="Cook with lids on and run the exhaust fan",
                impact="medium",
                reason="Frying and high-heat cooking release fine particles even on LPG.",
            )
        )
    if not life.has_purifier and stance != "normal":
        out.append(
            Suggestion(
                id="clean_room",
                kind="indoor",
                title="Make one clean room: shut it, seal gaps with towels, and build a box-fan filter",
                impact="medium",
                reason="A sealed bedroom with a DIY Corsi-Rosenthal box cleans the air you sleep in at low cost.",
            )
        )
    return out


def _sustainable(life: Lifestyle) -> list[Suggestion]:
    rules = get_assumptions().lifestyle
    out: list[Suggestion] = []
    if life.diesel_generator_hours_week > 0:
        litres = life.diesel_generator_hours_week * rules.generator_litres_per_hour
        co2 = round(litres * rules.diesel_co2_kg_per_litre, 2)
        out.append(
            Suggestion(
                id="generator",
                kind="sustainable",
                title="Replace diesel generator hours with an inverter battery or rooftop solar",
                impact="high",
                reason=f"{life.diesel_generator_hours_week:g} hours a week of a small diesel generator burns about "
                f"{round(litres, 1):g} litres "
                "and its exhaust sits at street level.",
                co2_saved_kg_week=co2,
            )
        )
    if life.burns_waste:
        out.append(
            Suggestion(
                id="compost",
                kind="sustainable",
                title="Compost leaves and kitchen waste instead of burning them",
                impact="high",
                reason="Open burning sends smoke straight into the air your family and neighbours breathe.",
            )
        )
    return out


def lifestyle_routine(air: AirReport, life: Lifestyle) -> RoutinePlan:
    """Build today's low-emission routine for a family's lifestyle, most useful suggestions first."""
    stance = daily_plan(air, None).stance
    suggestions = [
        s
        for s in (_exercise(air, life, stance), *_commute(air, life), *_home(air, life, stance), *_sustainable(life))
        if s is not None
    ]
    suggestions.sort(key=lambda s: (KIND_ORDER[s.kind], IMPACT_ORDER[s.impact]))
    return RoutinePlan(
        stance=stance,
        suggestions=suggestions,
        co2_saved_kg_week=round(sum(s.co2_saved_kg_week or 0 for s in suggestions), 2),
        dose_saved_ug_week=round(sum(s.dose_saved_ug_week or 0 for s in suggestions), 1),
    )
