"""Runtime settings, read only from environment variables (never hard-coded)."""

from functools import lru_cache
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings. See `.env.example` for every variable."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    gemini_api_key: SecretStr | None = Field(default=None, description="Google AI Studio key; optional.")
    gemini_model: str = Field(
        default="gemini-flash-lite-latest",
        min_length=1,
        max_length=64,
        description="Tried first. Retired names (e.g. gemini-2.5-flash) fall through to the fallbacks.",
    )
    gemini_fallback_models: str = Field(
        default="gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-flash-latest",
        max_length=300,
        description="Comma-separated models tried in order when one is retired, busy or slow.",
    )
    gemini_timeout_s: float = Field(default=10.0, gt=0, le=60, description="Per model attempt.")
    gemini_total_timeout_s: float = Field(default=30.0, gt=0, le=120, description="Whole call, across fallbacks.")
    gemini_temperature: float = Field(default=0.3, ge=0, le=1)
    gemini_thinking_level: Literal["minimal", "low", "medium", "high"] | None = Field(
        default="low", description="Gemini 3 thinking level; low keeps replies around 2 seconds."
    )

    @field_validator("gemini_thinking_level", mode="before")
    @classmethod
    def _blank_level(cls, value: object) -> object:
        return None if isinstance(value, str) and not value.strip() else value

    @property
    def gemini_models(self) -> tuple[str, ...]:
        """The configured model, then the fallbacks, without repeats."""
        names = [self.gemini_model, *self.gemini_fallback_models.split(",")]
        return tuple(dict.fromkeys(n.strip() for n in names if n.strip()))

    air_cache_ttl_s: int = Field(default=20 * 60, ge=0)
    geocode_cache_ttl_s: int = Field(default=24 * 60 * 60, ge=0)
    history_cache_ttl_s: int = Field(default=60 * 60, ge=0)
    archive_cache_ttl_s: int = Field(default=24 * 60 * 60, ge=0)
    archive_timeout_s: float = Field(
        default=120.0, gt=0, le=600, description="The 1991-today archive can take a minute; it loads in the background."
    )
    archive_retry_s: int = Field(
        default=10 * 60, ge=0, description="Wait this long before retrying a failed archive load."
    )
    ai_cache_ttl_s: int = Field(default=15 * 60, ge=0)
    upstream_timeout_s: float = Field(default=8.0, gt=0, le=30)

    ai_rate_limit: str = "20/minute"
    data_rate_limit: str = "60/minute"
    max_body_bytes: int = Field(default=16 * 1024, gt=0)
    max_relay_bytes: int = Field(
        default=3 * 1024 * 1024, gt=0, description="Cap for provider data a browser relays (the archive is large)."
    )

    auth_rate_limit: str = "10/minute"
    # Limits that hold even if a caller fakes or rotates its IP address (services/guards.py).
    login_max_failures: int = Field(default=5, ge=1, description="Wrong passwords per e-mail before a lockout.")
    login_lockout_s: int = Field(default=15 * 60, ge=1, description="Window for counting wrong passwords.")
    signups_per_hour: int = Field(default=300, ge=1, description="New accounts per hour across the whole server.")
    ai_calls_per_minute: int = Field(
        default=60, ge=1, description="Gemini calls per minute across all visitors; beyond it, rules text is used."
    )
    hash_concurrency: int = Field(
        default=2, ge=1, le=16, description="Password hashes at once (each needs 16 MB; Render free has 512 MB)."
    )
    database_url: SecretStr | None = Field(
        default=None, description="Postgres URL (e.g. Supabase). Unset uses the SQLite file below."
    )
    database_path: Path = Field(
        default=Path("data/saanssafe.db"), description="SQLite file for accounts when DATABASE_URL is unset."
    )
    session_days: int = Field(default=7, ge=1, le=90)
    cookie_secure: bool = Field(default=True, description="Send the session cookie over HTTPS only.")
    allowed_origins: str = Field(
        default="",
        max_length=2000,
        description="Comma-separated extra origins allowed to sign in, e.g. a frontend that proxies /api here.",
    )

    @property
    def allowed_origin_hosts(self) -> frozenset[str]:
        """Host[:port] of each ALLOWED_ORIGINS entry."""
        return frozenset(
            urlsplit(origin.strip()).netloc for origin in self.allowed_origins.split(",") if origin.strip()
        )

    # A public, shared demo account (seeded with a sample family at every start) so judges can try
    # the signed-in features without signing up. Its password is shown on the log-in page on purpose.
    demo_account: bool = Field(default=True, description="Create and reset the shared demo account.")
    demo_email: str = Field(default="demo@saanssafe.app", max_length=254)
    demo_password: SecretStr = Field(default=SecretStr("SaansSafe-Demo-2026"), min_length=8)

    enable_api_docs: bool = False
    static_dir: Path | None = Field(default=None, description="Built frontend to serve at '/'.")

    @property
    def gemini_enabled(self) -> bool:
        """True when a non-empty Gemini key is configured."""
        return bool(self.gemini_api_key and self.gemini_api_key.get_secret_value().strip())


@lru_cache
def get_settings() -> Settings:
    """Settings are read once per process."""
    return Settings()
