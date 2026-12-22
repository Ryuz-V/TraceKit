"""FastAPI server exposing the TraceKit Research Intelligence Agent."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import sentry_sdk

from research_intelligence.agent.graph import research_graph
from research_intelligence.config import settings
from research_intelligence.observability.sentry import init_sentry, trace_span

sentry_active = init_sentry(settings)

app = FastAPI(title="TraceKit Research Intelligence API", version="0.1.0")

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


class ChatRequest(BaseModel):
    projectId: str
    conversationId: str
    text: str = Field(min_length=1)
    context: list[ContextItemIn] = Field(default_factory=list)
    executionMode: str = "hybrid"
    model: str = "local"


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "ollama_base_url": settings.ollama_base_url,
        "ollama_model": settings.ollama_model,
        "ollama_cloud_configured": settings.ollama_api_key_configured,
        "sentry_enabled": sentry_active,
        "tavily_enabled": settings.tavily_enabled,
    }


@app.post("/api/v1/chat")
def chat(payload: ChatRequest) -> dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    user_msg = {
        "id": f"msg-u-{uuid4().hex[:8]}",
        "role": "user",
        "content": payload.text,
        "createdAt": now,
    }

    with trace_span(
        op="gen_ai.invoke_agent",
        name="research.run",
        attributes={
            "agent.name": "research_intelligence_agent",
            "research.project_id": payload.projectId,
            "research.conversation_id": payload.conversationId,
            "research.execution_mode": payload.executionMode,
            "research.requested_model": payload.model,
        },
    ):
        try:
            result = research_graph.invoke(
                {
                    "question": payload.text,
                    "context_items": [c.model_dump() for c in payload.context],
                    "execution_mode": payload.executionMode,
                    "requested_model": payload.model,
                    "conversation_id": payload.conversationId,
                    "project_id": payload.projectId,
                }
            )
        except Exception as exc:
            sentry_sdk.capture_exception(exc)
            raise HTTPException(
                status_code=502,
                detail=f"Failed to run Ollama/LangGraph agent: {exc}",
            ) from exc

    assistant_msg = {
        "id": f"msg-a-{uuid4().hex[:8]}",
        "role": "assistant",
        "content": result.get("answer", ""),
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "mock": False,
        "toolActivity": {
            "title": "Research synthesis complete",
            "status": "done",
            "detail": f"{'Ollama Cloud' if 'ollama.com' in settings.ollama_base_url else 'Ollama Local'} ({result.get('model_used', settings.ollama_model)}) · {payload.executionMode}",
        },
    }

    return {"user": user_msg, "assistant": assistant_msg}

