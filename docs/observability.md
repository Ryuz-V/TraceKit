# Observability & Sentry Agent Tracing

This document describes the Sentry Agent Tracing architecture implemented for **TraceKit — Research Intelligence Agent**.

## 1. SDK & Integration Overview

- **SDK:** `sentry-sdk` (`>= 2.20.0`, verified on `3.1.0`)
- **Centralized Entry Point:** `src/research_intelligence/observability/sentry.py` (`init_sentry`)
- **Application Startup Hook:** Initialized once at module startup in `src/research_intelligence/api.py` before workflow/route execution.
- **Official Integrations Enabled:**
  - `StarletteIntegration` (`starlette`)
  - `FastApiIntegration` (`fastapi`)
  - `LangchainIntegration` (`langchain`)
  - `LanggraphIntegration` (`langgraph`)
  - `HttpxIntegration` (`httpx`)

If any integration fails to load, the failure is logged with a warning and recorded in `SentryInitStatus.failed_integrations` without crashing startup. Fallback manual spans (`gen_ai.invoke_agent` and `gen_ai.chat`) automatically activate if `langgraph` or `langchain` integrations are inactive.

## 2. Trace Structure & Span Hierarchy

Every `POST /api/v1/chat` request produces a single distributed trace with the following hierarchy:

```text
http.server — /api/v1/chat (FastApiIntegration)
└── gen_ai.invoke_agent — invoke_agent research_intelligence_agent (LanggraphIntegration)
    ├── research.plan — Research Planning
    ├── research.retrieve_sources — Source Retrieval
    │   ├── gen_ai.execute_tool — Tavily Search
    │   └── research.process_sources — Source Processing
    ├── research.retrieve_passages — Document Retrieval (only with text attachments)
    │   └── gen_ai.embeddings — embeddings <embed_model>
    ├── research.synthesize — Information Synthesis
    │   └── gen_ai.chat — chat <model_name> (LangchainIntegration + Ollama metadata enrichment)
    │       └── http.client — POST <ollama_base_url>/api/chat (HttpxIntegration)
    └── research.finalize — Final Research Response
```

### Duplicate Span Prevention
- `LanggraphIntegration` automatically emits `gen_ai.invoke_agent` on `research_graph.invoke(...)` using the compiled graph name (`research_intelligence_agent`). `api.py` only emits a manual `gen_ai.invoke_agent` span when `LanggraphIntegration` is not active.
- `LangchainIntegration` automatically emits `gen_ai.chat` on `ChatOllama.invoke(...)`. `_synthesize_node` only emits a manual `gen_ai.chat` span when `LangchainIntegration` is not active, and uses `llm_span_context` + `before_send_span` to enrich the auto-generated `gen_ai.chat` span with Ollama's `gen_ai.request.model`, `gen_ai.system`, `gen_ai.provider.name`, `gen_ai.cost.status`, and `gen_ai.conversation.id` (which `langchain-ollama 1.2.0` otherwise leaves unset).

## 3. Captured Metadata

| Category | Span Attributes / Tags |
|---|---|
| Agent Identity | `agent.name`, `agent.version`, `gen_ai.agent.name`, `gen_ai.pipeline.name` |
| Conversation & Scope | `gen_ai.conversation.id` (via `sentry_sdk.ai.set_conversation_id`), `research.conversation_id`, `research.project_id`, `research.execution_mode` |
| Stage Lifecycle | `research.stage` (`plan`, `retrieve_sources`, `process_sources`, `synthesize`, `finalize`), `research.status` |
| LLM Metadata | `gen_ai.system` (`ollama`), `gen_ai.provider.name` (`ollama_local` / `ollama_cloud`), `gen_ai.request.model`, `gen_ai.response.model`, `gen_ai.response.finish_reasons`, `llm.latency_ms`, `llm.response_status` |
| Token Usage | `gen_ai.usage.available`, `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens`, `gen_ai.usage.total_tokens` (extracted from `usage_metadata` or Ollama's `prompt_eval_count`/`eval_count`; omitted when unavailable rather than fabricated as `0`) |
| Cost Reporting | `gen_ai.cost.status` (`not_applicable_local` for local Ollama; `unavailable` for unpriced cloud models — API costs are never fabricated) |
| Tool Observability | `gen_ai.tool.name`, `tool.name` (`tavily_search`), `tool.status` (`ok`, `empty`, `skipped_not_configured`, `timeout`, `error`), `tool.retry_attempts`, `tool.latency_ms`, `research.source_count`, `research.source_count_raw`, `research.source_duplicates_removed` |
| Performance Baseline | `research.total_latency_ms`, `research.llm_latency_ms`, `research.tool_latency_ms`, `research.context_count`, `research.attachment_count` |

## 4. Privacy & Security Controls

1. **SDK-Level Data Collection Restrictions (`sentry-sdk 3.x`):**
   - `user_info: False`
   - `cookies: {"mode": "off"}`
   - `http_headers: {"request": {"mode": "denylist"}}`
   - `http_bodies: []` (disables raw incoming/outgoing HTTP body capture so prompts, file contents, image base64 payloads, and Tavily JSON request keys are never captured)
   - `gen_ai: {"inputs": SENTRY_CAPTURE_PROMPTS, "outputs": SENTRY_CAPTURE_PROMPTS}` (defaults to `False`)
2. **Defense-in-Depth Scrubbing (`before_send` and `before_send_span`):**
   - Strips `request.data` and `request.cookies` from error events.
   - Redacts sensitive keys (`api_key`, `authorization`, `bearer`, `secret`, `password`, `token`, `dsn`, `dataUrl`, `textContent`, `attachment`) while preserving non-sensitive operational counters (`gen_ai.usage.*_tokens`, `research.attachment_count`).
   - Redacts `Bearer ...`, `tvly-...`, `sk-...`, Sentry DSN URLs, and `data:<mime>;base64,...` data URIs from string values and exception messages.
3. **Environment Isolation:** `.env` is excluded via `.gitignore`, and `/health` never exposes `SENTRY_DSN` or API keys.

## 5. Error Monitoring & Deduplication

- `capture_exception_once()` tracks whether an exception instance has already been reported (`_sentry_captured`), preventing duplicate Sentry error events when an exception bubbles from a LangGraph node up to FastAPI. `StarletteIntegration` runs with `failed_request_status_codes=set()` so the `502` that `api.py` raises for an already reported error is not reported a second time.
- Covered failure modes: Ollama connection/inference errors, missing cloud API key configuration, Tavily HTTP errors and network timeouts (with bounded retries), LangGraph execution failures, and unhandled FastAPI exceptions.
- Tool errors (Tavily) are recorded on the `gen_ai.execute_tool` span with `sentry.status = "internal_error"` and captured via `capture_exception_once`, while degrading gracefully so synthesis can still respond. Critical LLM failures are never hidden and propagate as HTTP `502`.

## 6. Known Limitations

- **Live Tavily Tool Verification:** When `TAVILY_API_KEY` is left as a placeholder (`tvly-...`), live requests record `tool.status = "skipped_not_configured"`. Live Tavily success/empty/timeout/error paths are verified via mocked `httpx.Client` tests in `tests/test_sentry_observability.py`, and require a real `TAVILY_API_KEY` to exercise live network retrieval.
- **Sentry Dashboard Visual Inspection:** Automated tests and local flush verification confirm spans are generated, scrubbed, and flushed to the configured Sentry DSN, but visual inspection in the Sentry Web UI (AI Agents Overview, Models, Tools, AI Spans waterfall, Conversations) must be confirmed in the Sentry dashboard by the project owner.
- **Cost Calculation:** Local Ollama models report `gen_ai.cost.status = "not_applicable_local"`; remote/cloud Ollama models report `"unavailable"` until a versioned pricing table is added.

