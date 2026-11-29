"""Models for verified air-quality and weather data."""

from datetime import date, datetime

from pydantic import BaseModel, Field

from app.data import Pollutant


class Location(BaseModel):
    """Coordinates and time zone of a report."""

    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    timezone: str | None = Field(default=None, max_length=64)


class CurrentConditions(BaseModel):
    """The latest pollutant and weather readings."""

    time: datetime = Field(description="Local time of the reading.")
    pm2_5: float | None = Field(description="ug/m3")
    pm10: float | None = Field(description="ug/m3")
    no2: float | None = Field(description="ug/m3")
    temperature_c: float | None
    relative_humidity: float | None = Field(description="%")
    wind_kmh: float | None


class SubIndex(BaseModel):
    """The NAQI sub-index for one pollutant."""

    pollutant: Pollutant
    concentration: float = Field(description="Averaged concentration used, ug/m3")
    index: int


class NaqiResult(BaseModel):
    """The overall NAQI, its category and the pollutant that drives it."""

    value: int = Field(ge=0, le=500)
    category: str
    color: str
    health_impact: str
    dominant_pollutant: Pollutant
    sub_indices: list[SubIndex]
    is_24h_average: bool = Field(description="False when fewer than 16 hourly readings were available.")


class InversionCheck(BaseModel):
    """One inversion condition with its reading, threshold and outcome."""

    name: str
    value: float | None
    threshold: float
    met: bool


class InversionResult(BaseModel):
    """Whether a temperature inversion is likely, with each check shown."""

    detected: bool
    checks: list[InversionCheck]


class HourlyPoint(BaseModel):
    """Forecast PM2.5 for one hour."""

    time: datetime
    pm2_5: float | None


class BestWindow(BaseModel):
    """The cleanest stretch of the day for going outside."""

    start: datetime
    end: datetime
    mean_pm2_5: float
    indicative_aqi: int
    category: str


class WeatherHour(BaseModel):
    """Weather for one forecast hour."""

    time: datetime = Field(description="Local time.")
    temperature_c: float | None
    weather_code: int | None = Field(description="WMO weather interpretation code.")
    precipitation_probability: float | None = Field(description="%")
    is_day: bool


class WeatherDay(BaseModel):
    """Weather summary for one forecast day."""

    date: date
    weather_code: int | None = Field(description="WMO weather interpretation code.")
    temp_max_c: float | None
    temp_min_c: float | None
    precipitation_probability: float | None = Field(description="Highest chance of rain that day, %")


class WeatherOutlook(BaseModel):
    """The sky now and the forecast, for the weather-style home screen."""

    weather_code: int | None = Field(description="WMO weather interpretation code for now.")
    condition: str | None = Field(description="Plain words for the weather code, e.g. 'Fog'.")
    is_day: bool
    today_max_c: float | None
    today_min_c: float | None
    hourly: list[WeatherHour] = Field(description="Next 24 hours.")
    daily: list[WeatherDay] = Field(description="Today and the next 6 days.")


class AirReport(BaseModel):
    """Everything the dashboard shows. Every number here is computed by code."""

    location: Location
    current: CurrentConditions
    naqi: NaqiResult
    inversion: InversionResult
    best_window: BestWindow | None
    forecast: list[HourlyPoint] = Field(description="Next 24 hours of PM2.5 for the chart.")
    weather: WeatherOutlook | None = Field(default=None, description="Weather forecast; None if unavailable.")
    simulated: bool
    source: str


class GeocodeResult(BaseModel):
    """One place returned by the place search."""

    name: str
    area: str | None = Field(default=None, description="City or district a locality belongs to.")
    admin1: str | None = None
    country: str | None = None
    latitude: float
    longitude: float
