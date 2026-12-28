"""FastAPI server exposing the TraceKit Research Intelligence Agent."""

from __future__ import annotations

from contextlib import nullcontext
from datetime import datetime, timezone
from time import perf_counter
from typing import Any
from uuid import uuid4

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from research_intelligence.config import settings
from research_intelligence.observability.sentry import (
    capture_exception_once,
    get_sentry_status,
    init_sentry,
    is_integration_active,
    set_conversation_context,
    trace_span,
)

# Initialize Sentry early in the application lifecycle before importing/constructing routes.
sentry_status = init_sentry(settings)

from research_intelligence.agent.graph import research_graph  # noqa: E402

app = FastAPI(
    title="TraceKit Research Intelligence API",
    version=settings.agent_version,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_origin,
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ContextItemIn(BaseModel):
    id: str
    label: str
    kind: str = "node"
    refId: str | None = None


class AttachmentIn(BaseModel):
    id: str
    name: str
    mimeType: str = "application/octet-stream"
    size: int = 0
    kind: str = "file"
    dataUrl: str | None = None
    textContent: str | None = None


class ChatRequest(BaseModel):
    projectId: str
    conversationId: str
    text: str = ""
    context: list[ContextItemIn] = Field(default_factory=list)
    attachments: list[AttachmentIn] = Field(default_factory=list)
    executionMode: str = "hybrid"
    model: str = "local"


def _briefing(result: dict[str, Any], attachments: list[AttachmentIn]) -> str:
    """Open the report in a detective's voice, using only what the agent really did."""
    if passages := result.get("passages"):
        names = ", ".join(dict.fromkeys(p["source"] for p in passages))
        count = len(passages)
        return (
            f"I went through {names} and pinned {count} clue{'s' if count > 1 else ''} "
            "to the board. Exhibit 1 is the closest match. Here's my read, partner."
        )
    if sources := result.get("sources"):
        count = len(sources)
        return f"I worked {count} lead{'s' if count > 1 else ''} from the web. Here's my read, partner."
    if result.get("llm_response_status") == "fallback_text_only":
        return "I can't see pictures with this model, partner. Nothing below comes from the image itself."
    if any(a.textContent or a.kind == "image" for a in attachments):
        return "I looked over what you left on my desk. Here's my read, partner."
    if attachments:
        names = ", ".join(a.name for a in attachments)
        return f"I couldn't open {names}, partner. Nothing below comes from it."
    return "No evidence on file for this one, partner. I'm going from memory, so treat it as a hunch."


@app.get("/health")
def health() -> dict[str, Any]:
    status = get_sentry_status()
    return {
        "status": "ok",
        "agent_name": settings.agent_name,
        "agent_version": settings.agent_version,
        "ollama_base_url": settings.ollama_base_url,
        "ollama_model": settings.ollama_model,
        "ollama_cloud_configured": settings.ollama_api_key_configured,
        "sentry_enabled": status.enabled,
        "sentry_reason": status.reason,
        "sentry_environment": status.environment,
        "sentry_integrations": status.active_integrations,
        "tavily_enabled": settings.tavily_enabled,
    }


@app.post("/api/v1/chat")
def chat(payload: ChatRequest) -> dict[str, Any]:
    if not payload.text.strip() and not payload.attachments:
        raise HTTPException(
            status_code=422,
            detail="Either text or at least one attachment is required.",
        )

    now = datetime.now(timezone.utc).isoformat()
    user_msg = {
        "id": f"msg-u-{uuid4().hex[:8]}",
        "role": "user",
        "content": payload.text,
        "createdAt": now,
    }

    set_conversation_context(
        conversation_id=payload.conversationId,
        project_id=payload.projectId,
        execution_mode=payload.executionMode,
        agent_name=settings.agent_name,
        agent_version=settings.agent_version,
    )

    # LanggraphIntegration automatically emits gen_ai.invoke_agent for research_graph.invoke().
    # Only emit a manual root agent span when LanggraphIntegration is unavailable to avoid duplicates.
    root_span_cm = (
        nullcontext(None)
        if is_integration_active("langgraph")
        else trace_span(
            op="gen_ai.invoke_agent",
            name=f"invoke_agent {settings.agent_name}",
            attributes={
                "agent.name": settings.agent_name,
                "agent.version": settings.agent_version,
                "gen_ai.operation.name": "invoke_agent",
                "gen_ai.agent.name": settings.agent_name,
                "research.project_id": payload.projectId,
                "research.conversation_id": payload.conversationId,
                "research.execution_mode": payload.executionMode,
                "research.attachment_count": len(payload.attachments),
            },
        )
    )

    try:
        with root_span_cm:
            result = research_graph.invoke(
                {
                    "question": payload.text or "Analyze the attached files.",
                    "context_items": [c.model_dump() for c in payload.context],
                    "attachments": [a.model_dump() for a in payload.attachments],
                    "execution_mode": payload.executionMode,
                    "requested_model": payload.model,
                    "conversation_id": payload.conversationId,
                    "project_id": payload.projectId,
                    "started_at_perf": perf_counter(),
                }
            )
    except Exception as exc:
        capture_exception_once(
            exc,
            stage="api.chat",
            extra={
                "research.project_id": payload.projectId,
                "research.conversation_id": payload.conversationId,
                "research.execution_mode": payload.executionMode,
            },
        )
        raise HTTPException(
            status_code=502,
            detail=f"Failed to run Ollama/LangGraph agent: {exc}",
        ) from exc

    provider_label = (
        "Ollama Cloud" if settings.ollama_is_cloud else "Ollama Local"
    )
    assistant_msg = {
        "id": f"msg-a-{uuid4().hex[:8]}",
        "role": "assistant",
        "content": result.get("answer", ""),
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "mock": False,
        "briefing": _briefing(result, payload.attachments),
        "passages": result.get("passages", []),
        "toolActivity": {
            "title": "Research synthesis complete",
            "status": "done",
            "detail": (
                f"{provider_label} ({result.get('model_used', settings.ollama_model)}) "
                f"· {payload.executionMode}"
            ),
        },
    }

    telemetry = {
        "model": result.get("model_used", settings.ollama_model),
        "provider": result.get("provider_used"),
        "total_latency_ms": result.get("total_latency_ms"),
        "llm_latency_ms": result.get("llm_latency_ms"),
        "tool_latency_ms": result.get("tool_latency_ms"),
        "tool_status": result.get("tool_status"),
        "source_count": len(result.get("sources", [])),
        "usage_available": result.get("usage_available", False),
        "input_tokens": result.get("input_tokens"),
        "output_tokens": result.get("output_tokens"),
        "total_tokens": result.get("total_tokens"),
        "cost_status": result.get("cost_status"),
    }

    return {"user": user_msg, "assistant": assistant_msg, "telemetry": telemetry}
