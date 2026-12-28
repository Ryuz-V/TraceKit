"""Centralized Sentry Agent Tracing initialization, privacy scrubbing, and span helpers."""

from __future__ import annotations

from contextlib import contextmanager
from contextvars import ContextVar
from dataclasses import dataclass, field
import logging
import re
from typing import Any, Iterator

import sentry_sdk

from research_intelligence.config import Settings

logger = logging.getLogger(__name__)

_SENSITIVE_KEY_TOKENS = (
    "api_key",
    "apikey",
    "authorization",
    "bearer",
    "secret",
    "password",
    "passwd",
    "token",
    "dsn",
    "cookie",
    "dataurl",
    "data_url",
    "textcontent",
    "text_content",
    "attachment",
)

_PROMPT_SPAN_KEYS = (
    "gen_ai.input.messages",
    "gen_ai.request.messages",
    "gen_ai.output.messages",
    "gen_ai.response.text",
    "gen_ai.system_instructions",
    "gen_ai.user.message",
    "ai.input_messages",
    "ai.responses",
    "ai.texts",
)

_SECRET_VALUE_RE = re.compile(
    r"(Bearer\s+[A-Za-z0-9._\-]+|tvly-[A-Za-z0-9_\-]+|sk-[A-Za-z0-9_\-]+|https?://[^@\s]+@[^\s]*sentry\.io/\d+)",
    re.IGNORECASE,
)

_DATA_URI_RE = re.compile(r"data:[a-zA-Z0-9.+/-]+;base64,[A-Za-z0-9+/=]+")

_REDACTED = "[Filtered]"


@dataclass
class SentryInitStatus:
    """Result of centralized Sentry initialization."""

    enabled: bool
    reason: str
    environment: str = "development"
    traces_sample_rate: float = 0.0
    capture_prompts: bool = False
    active_integrations: list[str] = field(default_factory=list)
    failed_integrations: dict[str, str] = field(default_factory=dict)


_init_status: SentryInitStatus | None = None
_active_run_context: ContextVar[dict[str, Any] | None] = ContextVar(
    "tracekit_active_run_context", default=None
)
_active_llm_context: ContextVar[dict[str, Any] | None] = ContextVar(
    "tracekit_active_llm_context", default=None
)


@contextmanager
def llm_span_context(
    *,
    model: str,
    provider: str,
    system: str = "ollama",
    cost_status: str = "unavailable",
    agent_name: str = "research_intelligence_agent",
    conversation_id: str | None = None,
) -> Iterator[None]:
    """Provide Ollama model/provider metadata so auto-generated LangChain gen_ai.chat spans stay enriched."""
    token = _active_llm_context.set(
        {
            "model": model,
            "provider": provider,
            "system": system,
            "cost_status": cost_status,
            "agent_name": agent_name,
            "conversation_id": conversation_id,
        }
    )
    try:
        yield
    finally:
        _active_llm_context.reset(token)


def get_sentry_status() -> SentryInitStatus:
    """Return the last recorded Sentry initialization status."""
    if _init_status is None:
        return SentryInitStatus(enabled=False, reason="not_initialized")
    return _init_status


def reset_sentry_state() -> None:
    """Reset initialization guard (primarily for automated tests)."""
    global _init_status
    _init_status = None


def _is_sensitive_key(key: str) -> bool:
    lowered = key.lower()
    if any(
        allowed in lowered
        for allowed in (
            "input_tokens",
            "output_tokens",
            "total_tokens",
            "reasoning.output_tokens",
            "usage.",
            "attachment_count",
        )
    ):
        return False
    return any(token in lowered for token in _SENSITIVE_KEY_TOKENS)


def _scrub_string(value: str) -> str:
    redacted = _DATA_URI_RE.sub("[Filtered-Media]", value)
    redacted = _SECRET_VALUE_RE.sub(_REDACTED, redacted)
    return redacted


def _scrub_mapping(data: Any) -> Any:
    if isinstance(data, dict):
        cleaned: dict[str, Any] = {}
        for k, v in data.items():
            key_str = str(k)
            if _is_sensitive_key(key_str):
                cleaned[k] = _REDACTED
            else:
                cleaned[k] = _scrub_mapping(v)
        return cleaned
    if isinstance(data, list):
        return [_scrub_mapping(item) for item in data]
    if isinstance(data, str):
        return _scrub_string(data)
    return data


def _make_before_send():
    def before_send(event: dict[str, Any], hint: dict[str, Any]) -> dict[str, Any]:
        request = event.get("request")
        if isinstance(request, dict):
            request.pop("data", None)
            request.pop("cookies", None)
            if isinstance(request.get("headers"), dict):
                request["headers"] = _scrub_mapping(request["headers"])

        for section in ("extra", "contexts", "tags"):
            if section in event and isinstance(event[section], dict):
                event[section] = _scrub_mapping(event[section])

        breadcrumbs = event.get("breadcrumbs")
        if isinstance(breadcrumbs, dict) and isinstance(breadcrumbs.get("values"), list):
            breadcrumbs["values"] = _scrub_mapping(breadcrumbs["values"])

        exception = event.get("exception")
        if isinstance(exception, dict) and isinstance(exception.get("values"), list):
            for exc_val in exception["values"]:
                if isinstance(exc_val, dict) and isinstance(exc_val.get("value"), str):
                    exc_val["value"] = _scrub_string(exc_val["value"])

        return event

    return before_send


def _make_before_send_span(capture_prompts: bool):
    def before_send_span(span: dict[str, Any], hint: dict[str, Any]) -> dict[str, Any]:
        attrs = span.get("attributes")
        if isinstance(attrs, dict):
            op = attrs.get("sentry.op")
            if op == "gen_ai.chat":
                llm_ctx = _active_llm_context.get()
                if llm_ctx:
                    if not attrs.get("gen_ai.request.model") and llm_ctx.get("model"):
                        attrs["gen_ai.request.model"] = llm_ctx["model"]
                    if not attrs.get("gen_ai.system") and llm_ctx.get("system"):
                        attrs["gen_ai.system"] = llm_ctx["system"]
                    if llm_ctx.get("provider"):
                        attrs["gen_ai.provider.name"] = llm_ctx["provider"]
                    if llm_ctx.get("cost_status"):
                        attrs["gen_ai.cost.status"] = llm_ctx["cost_status"]
                    if not attrs.get("gen_ai.agent.name") and llm_ctx.get("agent_name"):
                        attrs["gen_ai.agent.name"] = llm_ctx["agent_name"]
                    if not attrs.get("gen_ai.conversation.id") and llm_ctx.get("conversation_id"):
                        attrs["gen_ai.conversation.id"] = llm_ctx["conversation_id"]
                    if span.get("name") == "chat" and llm_ctx.get("model"):
                        span["name"] = f"chat {llm_ctx['model']}"
            elif op == "gen_ai.invoke_agent":
                run_ctx = _active_run_context.get()
                if run_ctx:
                    for key, value in run_ctx.items():
                        if value is not None and not attrs.get(key):
                            attrs[key] = value

        for container_key in ("attributes", "data"):
            container = span.get(container_key)
            if not isinstance(container, dict):
                continue
            cleaned: dict[str, Any] = {}
            for k, v in container.items():
                key_str = str(k)
                if not capture_prompts and key_str in _PROMPT_SPAN_KEYS:
                    continue
                if _is_sensitive_key(key_str):
                    cleaned[k] = _REDACTED
                elif isinstance(v, str):
                    cleaned[k] = _scrub_string(v)
                else:
                    cleaned[k] = v
            span[container_key] = cleaned
        return span

    return before_send_span


def _build_integrations() -> tuple[list[Any], dict[str, str]]:
    """Instantiate official Sentry integrations and record any load errors explicitly."""
    specs = (
        ("starlette", "sentry_sdk.integrations.starlette", "StarletteIntegration"),
        ("fastapi", "sentry_sdk.integrations.fastapi", "FastApiIntegration"),
        ("langchain", "sentry_sdk.integrations.langchain", "LangchainIntegration"),
        ("langgraph", "sentry_sdk.integrations.langgraph", "LanggraphIntegration"),
        ("httpx", "sentry_sdk.integrations.httpx", "HttpxIntegration"),
    )
    loaded: list[Any] = []
    failed: dict[str, str] = {}

    for label, module_path, cls_name in specs:
        try:
            mod = __import__(module_path, fromlist=[cls_name])
            cls = getattr(mod, cls_name)
            # api.py reports the original error itself; without this its 502 is reported again.
            kwargs = {"failed_request_status_codes": set()} if label == "starlette" else {}
            loaded.append(cls(**kwargs))
        except Exception as exc:
            reason = f"{type(exc).__name__}: {exc}"
            failed[label] = reason
            logger.warning(
                "Sentry integration '%s' could not be loaded (%s). Continuing with fallback instrumentation.",
                label,
                reason,
            )

    return loaded, failed


def init_sentry(
    cfg: Settings,
    *,
    force: bool = False,
    transport: Any | None = None,
    before_send_span_hook: Any | None = None,
) -> SentryInitStatus:
    """Initialize Sentry SDK once with privacy-safe defaults and AI Agent Tracing integrations."""
    global _init_status

    if _init_status is not None and not force:
        return _init_status

    if not cfg.sentry_enabled_flag:
        _init_status = SentryInitStatus(
            enabled=False,
            reason="disabled_by_env",
            environment=cfg.sentry_environment,
        )
        return _init_status

    if not cfg.sentry_dsn_valid:
        reason = "missing_dsn" if not cfg.sentry_dsn.strip() else "invalid_dsn"
        if reason == "invalid_dsn":
            logger.warning(
                "Sentry disabled: SENTRY_DSN is not a valid DSN URL format."
            )
        _init_status = SentryInitStatus(
            enabled=False,
            reason=reason,
            environment=cfg.sentry_environment,
        )
        return _init_status

    integrations, failed_integrations = _build_integrations()

    base_span_scrubber = _make_before_send_span(cfg.sentry_capture_prompts)

    def combined_before_send_span(
        span: dict[str, Any], hint: dict[str, Any]
    ) -> dict[str, Any] | None:
        scrubbed = base_span_scrubber(span, hint)
        if before_send_span_hook is not None and scrubbed is not None:
            return before_send_span_hook(scrubbed, hint)
        return scrubbed

    init_kwargs: dict[str, Any] = {
        "dsn": cfg.sentry_dsn.strip(),
        "environment": cfg.sentry_environment,
        "release": f"{cfg.agent_name}@{cfg.agent_version}",
        "integrations": integrations,
        "traces_sample_rate": cfg.sentry_traces_sample_rate,
        "before_send": _make_before_send(),
        "before_send_span": combined_before_send_span,
        "data_collection": {
            "user_info": False,
            "cookies": {"mode": "off"},
            "http_headers": {"request": {"mode": "denylist"}},
            "http_bodies": [],
            "gen_ai": {
                "inputs": cfg.sentry_capture_prompts,
                "outputs": cfg.sentry_capture_prompts,
            },
        },
    }
    if transport is not None:
        init_kwargs["transport"] = transport

    try:
        sentry_sdk.init(**init_kwargs)
    except Exception as exc:
        logger.warning(
            "Sentry initialization failed (%s). Application will continue without Sentry.",
            type(exc).__name__,
        )
        _init_status = SentryInitStatus(
            enabled=False,
            reason=f"init_error:{type(exc).__name__}",
            environment=cfg.sentry_environment,
            failed_integrations=failed_integrations,
        )
        return _init_status

    client = sentry_sdk.get_client()
    active_integrations = sorted(getattr(client, "integrations", {}).keys())

    _init_status = SentryInitStatus(
        enabled=True,
        reason="initialized",
        environment=cfg.sentry_environment,
        traces_sample_rate=cfg.sentry_traces_sample_rate,
        capture_prompts=cfg.sentry_capture_prompts,
        active_integrations=active_integrations,
        failed_integrations=failed_integrations,
    )
    return _init_status


def is_integration_active(identifier: str) -> bool:
    """Check whether a specific Sentry integration is active on the current client."""
    client = sentry_sdk.get_client()
    integrations = getattr(client, "integrations", None)
    return isinstance(integrations, dict) and identifier in integrations


def set_conversation_context(
    *,
    conversation_id: str | None,
    project_id: str | None = None,
    execution_mode: str | None = None,
    agent_name: str = "research_intelligence_agent",
    agent_version: str = "0.1.0",
) -> None:
    """Bind conversation and research metadata to the current Sentry isolation scope."""
    scope = sentry_sdk.get_current_scope()
    if conversation_id:
        if hasattr(sentry_sdk, "ai") and hasattr(sentry_sdk.ai, "set_conversation_id"):
            sentry_sdk.ai.set_conversation_id(conversation_id)
        elif hasattr(scope, "set_conversation_id"):
            scope.set_conversation_id(conversation_id)
        scope.set_tag("research.conversation_id", conversation_id)

    scope.set_tag("agent.name", agent_name)
    scope.set_tag("agent.version", agent_version)
    if project_id:
        scope.set_tag("research.project_id", project_id)
    if execution_mode:
        scope.set_tag("research.execution_mode", execution_mode)

    _active_run_context.set(
        {
            "agent.name": agent_name,
            "agent.version": agent_version,
            "gen_ai.conversation.id": conversation_id,
            "research.conversation_id": conversation_id,
            "research.project_id": project_id,
            "research.execution_mode": execution_mode,
        }
    )


def capture_exception_once(
    exc: BaseException,
    *,
    stage: str | None = None,
    tool_name: str | None = None,
    extra: dict[str, Any] | None = None,
) -> bool:
    """Capture an exception in Sentry at most once across workflow/API boundaries."""
    if getattr(exc, "_sentry_captured", False):
        return False

    try:
        setattr(exc, "_sentry_captured", True)
    except (AttributeError, TypeError):
        pass

    with sentry_sdk.new_scope() as scope:
        if stage:
            scope.set_tag("research.stage", stage)
        if tool_name:
            scope.set_tag("tool.name", tool_name)
        if extra:
            for k, v in _scrub_mapping(extra).items():
                scope.set_extra(k, v)
        sentry_sdk.capture_exception(exc)

    return True


class _SpanWrapper:
    """Compatibility wrapper for setting span attributes and status cleanly."""

    def __init__(self, span: Any) -> None:
        self._span = span

    def set_data(self, key: str, value: Any) -> None:
        if value is None:
            return
        if _is_sensitive_key(key):
            value = _REDACTED
        elif isinstance(value, str):
            value = _scrub_string(value)
        if hasattr(self._span, "set_attribute"):
            self._span.set_attribute(key, value)
        elif hasattr(self._span, "set_data"):
            self._span.set_data(key, value)

    def set_status(self, status: str) -> None:
        if hasattr(self._span, "set_attribute"):
            self._span.set_attribute("sentry.status", status)
        try:
            self._span.status = status
        except Exception:
            pass


@contextmanager
def trace_span(
    op: str,
    name: str,
    attributes: dict[str, Any] | None = None,
) -> Iterator[_SpanWrapper]:
    """Create a Sentry span with semantic op and privacy-safe attributes."""
    attrs: dict[str, Any] = {"sentry.op": op}
    if attributes:
        for key, value in attributes.items():
            if value is None:
                continue
            if _is_sensitive_key(key):
                attrs[key] = _REDACTED
            elif isinstance(value, str):
                attrs[key] = _scrub_string(value)
            else:
                attrs[key] = value

    with sentry_sdk.start_span(name=name, attributes=attrs) as span:
        wrapper = _SpanWrapper(span)
        try:
            yield wrapper
        except Exception as exc:
            wrapper.set_data("error.type", type(exc).__name__)
            wrapper.set_status("internal_error")
            raise
