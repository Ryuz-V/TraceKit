"""Sentry Agent Tracing setup and span helpers."""

from __future__ import annotations

from contextlib import contextmanager
from typing import Any, Iterator

import sentry_sdk

from research_intelligence.config import Settings


def init_sentry(cfg: Settings) -> bool:
    """Initialize Sentry SDK with FastAPI and LangChain/LangGraph integrations."""
    if not cfg.sentry_enabled:
        return False

    integrations: list[Any] = []
    for module_path, cls_name in (
        ("sentry_sdk.integrations.fastapi", "FastApiIntegration"),
        ("sentry_sdk.integrations.langchain", "LangchainIntegration"),
        ("sentry_sdk.integrations.langgraph", "LanggraphIntegration"),
    ):
        try:
            mod = __import__(module_path, fromlist=[cls_name])
            integrations.append(getattr(mod, cls_name)())
        except (ImportError, AttributeError):
            continue

    sentry_sdk.init(
        dsn=cfg.sentry_dsn,
        environment=cfg.sentry_environment,
        integrations=integrations,
        traces_sample_rate=1.0,
        send_default_pii=False,
    )
    return True


@contextmanager
def trace_span(
    op: str,
    name: str,
    attributes: dict[str, Any] | None = None,
) -> Iterator[Any]:
    """Create a Sentry span with privacy-safe attributes."""
    attrs: dict[str, Any] = {"sentry.op": op}
    if attributes:
        for key, value in attributes.items():
            if value is not None:
                attrs[key] = value
    with sentry_sdk.start_span(name=name, attributes=attrs) as span:
        yield _SpanWrapper(span)


class _SpanWrapper:
    """Compatibility wrapper for setting span attributes across sentry-sdk versions."""

    def __init__(self, span: Any) -> None:
        self._span = span

    def set_data(self, key: str, value: Any) -> None:
        if hasattr(self._span, "set_attribute"):
            self._span.set_attribute(key, value)
        elif hasattr(self._span, "set_data"):
            self._span.set_data(key, value)

