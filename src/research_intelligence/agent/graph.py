"""LangGraph research workflow backed by Ollama and optional Tavily search."""

from __future__ import annotations

from typing import Any, TypedDict

import httpx
import sentry_sdk
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_ollama import ChatOllama
from langgraph.graph import END, START, StateGraph

from research_intelligence.config import settings
from research_intelligence.observability.sentry import trace_span


class ResearchState(TypedDict, total=False):
    question: str
    context_items: list[dict[str, Any]]
    execution_mode: str
    requested_model: str
    conversation_id: str
    project_id: str
    plan: str
    sources: list[dict[str, str]]
    answer: str
    model_used: str
    input_tokens: int
    output_tokens: int


def _resolve_ollama_model(requested_model: str) -> str:
    """Map UI model selection to a local Ollama model name."""
    if requested_model and requested_model not in {
        "local",
        "claude-opus-5-5",
        "claude-sonnet-4",
        "gpt-5",
    }:
        return requested_model
    return settings.ollama_model


def _plan_node(state: ResearchState) -> ResearchState:
    with trace_span(
        op="research.plan",
        name="Plan research investigation",
        attributes={
            "agent.name": "research_intelligence_agent",
            "research.stage": "plan",
            "research.execution_mode": state.get("execution_mode", "hybrid"),
            "research.project_id": state.get("project_id"),
        },
    ):
        question = state["question"]
        mode = state.get("execution_mode", "hybrid")
        return {
            "plan": f"Investigate '{question}' in {mode} mode using attached case context and available sources."
        }


def _retrieve_sources_node(state: ResearchState) -> ResearchState:
    with trace_span(
        op="research.retrieve_sources",
        name="Retrieve web sources",
        attributes={
            "agent.name": "research_intelligence_agent",
            "research.stage": "retrieve_sources",
            "tool.name": "tavily_search",
        },
    ) as span:
        if not settings.tavily_enabled:
            span.set_data("tool.status", "skipped_no_api_key")
            return {"sources": []}

        try:
            with httpx.Client(timeout=15.0) as client:
                resp = client.post(
                    "https://api.tavily.com/search",
                    json={
                        "api_key": settings.tavily_api_key,
                        "query": state["question"],
                        "max_results": 4,
                    },
                )
                resp.raise_for_status()
                results = resp.json().get("results", [])
                sources = [
                    {
                        "title": item.get("title", "Untitled"),
                        "url": item.get("url", ""),
                        "content": (item.get("content") or "")[:500],
                    }
                    for item in results
                ]
                span.set_data("research.source_count", len(sources))
                span.set_data("tool.status", "ok")
                return {"sources": sources}
        except Exception as exc:
            span.set_data("tool.status", "error")
            sentry_sdk.capture_exception(exc)
            return {"sources": []}


def _synthesize_node(state: ResearchState) -> ResearchState:
    model_name = _resolve_ollama_model(state.get("requested_model", "local"))
    is_cloud = "ollama.com" in settings.ollama_base_url
    if is_cloud and not settings.ollama_api_key_configured:
        raise ValueError(
            "OLLAMA_API_KEY belum diisi di .env. Buat API key di https://ollama.com/settings/keys."
        )

    with trace_span(
        op="gen_ai.chat",
        name=f"Ollama chat ({model_name})",
        attributes={
            "agent.name": "research_intelligence_agent",
            "research.stage": "synthesize",
            "gen_ai.system": "ollama",
            "gen_ai.request.model": model_name,
            "gen_ai.server.address": settings.ollama_base_url,
            "research.conversation_id": state.get("conversation_id"),
        },
    ) as span:
        ollama_kwargs: dict[str, Any] = {
            "model": model_name,
            "base_url": settings.ollama_base_url,
            "temperature": 0.2,
        }
        if is_cloud:
            ollama_kwargs["client_kwargs"] = {
                "headers": {
                    "Authorization": f"Bearer {settings.ollama_api_key}",
                }
            }
        llm = ChatOllama(**ollama_kwargs)

        context_lines = [
            f"- [{item.get('kind', 'node')}] {item.get('label', '')}"
            for item in state.get("context_items", [])
            if item.get("label")
        ]
        sources_lines = [
            f"- {src['title']} ({src['url']}): {src['content']}"
            for src in state.get("sources", [])
        ]

        system_prompt = (
            "You are TraceKit, a helpful Research Intelligence Agent. "
            "If the user greets you (e.g. 'halo', 'hi'), reply warmly and ask what they want to research. "
            "For research questions, give clear, structured, evidence-oriented answers. "
            "If you reference attached case nodes or retrieved sources, cite them explicitly. "
            "Do not fabricate citations or URLs that were not provided. "
            "Reply in the same language as the user's question."
        )

        parts = [f"Execution mode: {state.get('execution_mode', 'hybrid')}"]
        if context_lines:
            parts.append("Attached case context:\n" + "\n".join(context_lines))
        if sources_lines:
            parts.append("Retrieved web sources:\n" + "\n".join(sources_lines))
        parts.append(f"User question: {state['question']}")

        response = llm.invoke(
            [
                SystemMessage(content=system_prompt),
                HumanMessage(content="\n\n".join(parts)),
            ]
        )

        usage = getattr(response, "usage_metadata", None) or {}
        in_tokens = int(usage.get("input_tokens", 0) or 0)
        out_tokens = int(usage.get("output_tokens", 0) or 0)
        if in_tokens:
            span.set_data("gen_ai.usage.input_tokens", in_tokens)
        if out_tokens:
            span.set_data("gen_ai.usage.output_tokens", out_tokens)

        content = response.content if isinstance(response.content, str) else str(response.content)
        return {
            "answer": content,
            "model_used": model_name,
            "input_tokens": in_tokens,
            "output_tokens": out_tokens,
        }


def build_research_graph():
    """Compile the LangGraph workflow."""
    builder = StateGraph(ResearchState)
    builder.add_node("plan_research", _plan_node)
    builder.add_node("retrieve_sources", _retrieve_sources_node)
    builder.add_node("synthesize_answer", _synthesize_node)

    builder.add_edge(START, "plan_research")
    builder.add_edge("plan_research", "retrieve_sources")
    builder.add_edge("retrieve_sources", "synthesize_answer")
    builder.add_edge("synthesize_answer", END)
    return builder.compile()


research_graph = build_research_graph()

