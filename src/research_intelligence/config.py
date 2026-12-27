"""Application configuration loaded from environment variables."""

from __future__ import annotations

from dataclasses import dataclass
import os
from urllib.parse import urlparse

from dotenv import load_dotenv

load_dotenv()

_DSN_PLACEHOLDERS = ("https://...", "http://...", "your_sentry_dsn_here")
_TAVILY_PLACEHOLDERS = ("tvly-...", "your_tavily_api_key_here")
_OLLAMA_KEY_PLACEHOLDERS = ("your_ollama_api_key_here", "ollama-...")


def _is_configured(value: str | None, placeholders: tuple[str, ...]) -> bool:
    if not value:
        return False
    stripped = value.strip()
    return bool(stripped) and stripped not in placeholders


def _parse_bool(value: str | None, default: bool) -> bool:
    if value is None or not value.strip():
        return default
    lowered = value.strip().lower()
    if lowered in ("1", "true", "yes", "on"):
        return True
    if lowered in ("0", "false", "no", "off"):
        return False
    return default


def _parse_sample_rate(value: str | None, default: float) -> float:
    if value is None or not value.strip():
        return default
    try:
        parsed = float(value.strip())
    except ValueError:
        return default
    return max(0.0, min(1.0, parsed))


def _parse_positive_float(value: str | None, default: float) -> float:
    if value is None or not value.strip():
        return default
    try:
        parsed = float(value.strip())
        return parsed if parsed > 0 else default
    except ValueError:
        return default


def _parse_non_negative_int(value: str | None, default: int) -> int:
    if value is None or not value.strip():
        return default
    try:
        parsed = int(value.strip())
        return parsed if parsed >= 0 else default
    except ValueError:
        return default


def is_valid_sentry_dsn(dsn: str | None) -> bool:
    """Validate basic Sentry DSN URL structure without logging the DSN."""
    if not _is_configured(dsn, _DSN_PLACEHOLDERS):
        return False
    assert dsn is not None
    try:
        parsed = urlparse(dsn.strip())
    except ValueError:
        return False
    return (
        parsed.scheme in ("http", "https")
        and bool(parsed.netloc)
        and bool(parsed.username)
        and bool(parsed.path and parsed.path != "/")
    )


@dataclass(frozen=True)
class Settings:
    """Runtime settings for the Research Intelligence backend."""

    agent_name: str = "research_intelligence_agent"
    agent_version: str = "0.1.0"

    # Not localhost: on Windows it tries IPv6 first and adds about 2 s to every request.
    ollama_base_url: str = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
    ollama_api_key: str = os.getenv("OLLAMA_API_KEY", "")
    ollama_model: str = os.getenv("OLLAMA_MODEL", "deepseek-r1:1.5b")
    ollama_embed_model: str = os.getenv("OLLAMA_EMBED_MODEL", "all-minilm")

    tavily_api_key: str = os.getenv("TAVILY_API_KEY", "")
    tavily_timeout_seconds: float = _parse_positive_float(
        os.getenv("TAVILY_TIMEOUT_SECONDS"), 15.0
    )
    tavily_max_retries: int = _parse_non_negative_int(
        os.getenv("TAVILY_MAX_RETRIES"), 1
    )

    sentry_dsn: str = os.getenv("SENTRY_DSN", "")
    sentry_environment: str = os.getenv("SENTRY_ENVIRONMENT", "development")
    sentry_enabled_flag: bool = _parse_bool(os.getenv("SENTRY_ENABLED"), True)
    sentry_traces_sample_rate: float = _parse_sample_rate(
        os.getenv("SENTRY_TRACES_SAMPLE_RATE"), 1.0
    )
    sentry_capture_prompts: bool = _parse_bool(
        os.getenv("SENTRY_CAPTURE_PROMPTS"), False
    )

    frontend_origin: str = os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")

    @property
    def ollama_is_cloud(self) -> bool:
        return "ollama.com" in self.ollama_base_url.lower()

    @property
    def ollama_api_key_configured(self) -> bool:
        return _is_configured(self.ollama_api_key, _OLLAMA_KEY_PLACEHOLDERS)

    @property
    def sentry_dsn_valid(self) -> bool:
        return is_valid_sentry_dsn(self.sentry_dsn)

    @property
    def sentry_enabled(self) -> bool:
        return self.sentry_enabled_flag and self.sentry_dsn_valid

    @property
    def tavily_enabled(self) -> bool:
        return _is_configured(self.tavily_api_key, _TAVILY_PLACEHOLDERS)


settings = Settings()
