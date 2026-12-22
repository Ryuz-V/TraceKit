"""Application configuration loaded from environment variables."""

from dataclasses import dataclass
import os
from dotenv import load_dotenv

load_dotenv()


def _is_configured(value: str | None, placeholders: tuple[str, ...]) -> bool:
    if not value:
        return False
    stripped = value.strip()
    return bool(stripped) and stripped not in placeholders


@dataclass(frozen=True)
class Settings:
    """Runtime settings for the Research Intelligence backend."""

    ollama_base_url: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
    ollama_api_key: str = os.getenv("OLLAMA_API_KEY", "")
    ollama_model: str = os.getenv("OLLAMA_MODEL", "deepseek-r1:1.5b")
    tavily_api_key: str = os.getenv("TAVILY_API_KEY", "")
    sentry_dsn: str = os.getenv("SENTRY_DSN", "")
    sentry_environment: str = os.getenv("SENTRY_ENVIRONMENT", "development")
    frontend_origin: str = os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")

    @property
    def ollama_api_key_configured(self) -> bool:
        return _is_configured(
            self.ollama_api_key,
            ("your_ollama_api_key_here", "ollama-..."),
        )

    @property
    def sentry_enabled(self) -> bool:
        return _is_configured(self.sentry_dsn, ("https://...", "http://..."))

    @property
    def tavily_enabled(self) -> bool:
        return _is_configured(self.tavily_api_key, ("tvly-...",))


settings = Settings()

