"""Typed access to `assumptions.json`, the single source of every engine constant."""

import json
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict

RiskLevel = Literal["low", "moderate", "high", "very_high", "emergency"]
AgeGroup = Literal["infant", "child", "adult", "senior"]
Sensitivity = Literal["asthma", "copd", "heart_disease", "pregnancy", "diabetes"]
Pollutant = Literal["pm2_5", "pm10", "no2"]
CostTier = Literal["zero_rupee", "under_1000", "under_5000"]
Impact = Literal["high", "medium", "low"]
Mode = Literal["car_petrol_solo", "two_wheeler", "auto_rickshaw", "bus", "metro", "carpool", "walk", "cycle"]
FixTrigger = Literal["always", "dry_sweeping", "incense", "solid_fuel", "lpg", "old_filter", "cadr_gap"]

_PATH = Path(__file__).with_name("assumptions.json")


class _Frozen(BaseModel):
    model_config = ConfigDict(frozen=True, extra="ignore")


class NaqiCategory(_Frozen):
    """One CPCB NAQI band: its index range, display colour and health message."""

    name: str
    aqi_low: int
    aqi_high: int
    color: str
    health_impact: str


class NaqiAssumptions(_Frozen):
    """CPCB NAQI breakpoints, index bands and categories used to compute the index."""

    source: str
    min_hours_for_24h_average: int
    categories: tuple[NaqiCategory, ...]
    breakpoints_ug_m3: dict[Pollutant, tuple[tuple[float, float], ...]]
    index_bands: tuple[tuple[int, int], ...]


class InversionAssumptions(_Frozen):
    """Thresholds that flag a likely winter temperature inversion trapping smog."""

    source: str
    max_temperature_c: float
    max_wind_kmh: float
    min_pm2_5_ug_m3: float


class WindowAssumptions(_Frozen):
    """Bounds for searching the cleanest outdoor window in the forecast."""

    source: str
    earliest_start_hour: int
    latest_end_hour: int
    duration_hours: int
    lookahead_hours: int


class RiskAssumptions(_Frozen):
    """Risk levels and the rules that raise them for vulnerable people."""

    source: str
    levels: tuple[RiskLevel, ...]
    general_public_by_category: dict[str, RiskLevel]
    vulnerable_age_groups: frozenset[AgeGroup]
    medical_sensitivities: frozenset[Sensitivity]
    inversion_sensitive_conditions: frozenset[Sensitivity]
    emergency_requires_medical_sensitivity: bool
    alert_threshold: RiskLevel


class RedFlagAssumptions(_Frozen):
    """Symptoms that need urgent medical help, in general and per condition."""

    source: str
    general: tuple[str, ...]
    by_condition: dict[str, tuple[str, ...]]


class EmergencyNumbers(_Frozen):
    """Indian emergency phone numbers shown in SOS."""

    source: str
    ambulance: str
    national_emergency: str


class SimulationAssumptions(_Frozen):
    """The fixed severe-smog scenario used by the simulate switch and the demo."""

    source: str
    pm2_5: float
    pm10: float
    no2: float
    temperature_c: float
    relative_humidity: float
    wind_kmh: float
    afternoon_clean_pm2_5: float


class IndoorFix(_Frozen):
    """One indoor clean-air fix with its cost tier, impact and trigger."""

    id: str
    title: str
    cost_tier: CostTier
    impact: Impact
    when: FixTrigger


class IndoorAssumptions(_Frozen):
    """Purifier sizing targets and the catalogue of indoor fixes."""

    source: str
    target_ach: float
    filter_replace_months: int
    fixes: tuple[IndoorFix, ...]


class ModeFactors(_Frozen):
    """Speed, breathing rate, in-vehicle exposure factor and CO2 per km for one travel mode."""

    label: str
    speed_kmh: float
    breathing_m3h: float
    micro_factor: float
    co2_kg_per_km: float
    low_emission: bool


class CommuteAssumptions(_Frozen):
    """Commute exposure and emission factors, with their sources."""

    source: str
    breathing_rate_source: str
    microenvironment_source: str
    emission_source: str
    speed_source: str
    modes: dict[Mode, ModeFactors]
    max_active_km: dict[Mode, float]
    max_shift_hours: int


class DailyPlanAssumptions(_Frozen):
    """NAQI categories that switch the daily plan to limit, stay in or run a purifier."""

    source: str
    stay_in_categories: frozenset[str]
    limit_categories: frozenset[str]
    purifier_categories: frozenset[str]


class LifestyleAssumptions(_Frozen):
    """Defaults used to estimate the impact of lifestyle routine suggestions."""

    source: str
    trips_per_day: int
    diesel_co2_kg_per_litre: float
    diesel_source: str
    generator_litres_per_hour: float
    generator_source: str
    exercise_rule: str


class CommunityAction(_Frozen):
    """A pledge a community member can make, optionally as a mode switch."""

    id: str
    title: str
    from_mode: Mode | None = None
    to_mode: Mode | None = None


class CommunityAssumptions(_Frozen):
    """Community limits and the catalogue of pledge actions."""

    source: str
    assumed_trip_km: float
    max_communities_per_user: int
    actions: tuple[CommunityAction, ...]


class Assumptions(_Frozen):
    """Every sourced constant the engines use, loaded from assumptions.json."""

    naqi: NaqiAssumptions
    inversion: InversionAssumptions
    outdoor_window: WindowAssumptions
    risk: RiskAssumptions
    red_flags: RedFlagAssumptions
    emergency_numbers: EmergencyNumbers
    simulation: SimulationAssumptions
    indoor: IndoorAssumptions
    commute: CommuteAssumptions
    daily_plan: DailyPlanAssumptions
    lifestyle: LifestyleAssumptions
    community: CommunityAssumptions


@lru_cache
def get_assumptions() -> Assumptions:
    """Parse and validate the assumptions file once."""
    return Assumptions.model_validate(json.loads(_PATH.read_text(encoding="utf-8")))
