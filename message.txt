# Mission: Complete Sentry Agent Tracing Integration for Research Intelligence Agent

## 1. Your Role

You are acting as a Senior AI Engineer, Python Backend Engineer, and Observability Engineer.

Your responsibility is to independently inspect, understand, implement, test, debug, and finalize the Sentry Agent Tracing integration throughout the existing Research Intelligence Agent project.

You have full responsibility for completing this engineering task.

Do not merely provide recommendations, code snippets, or implementation instructions. Work directly with the existing repository and implement the changes.

Do not stop after completing the initial SDK installation. The objective is to achieve a fully instrumented AI Agent with verifiable telemetry in Sentry.

Work autonomously without requiring manual guidance from the user at every stage.

---

## 2. Project Background

Project Name: Research Intelligence Agent

Project Description:

Research Intelligence Agent is an AI-powered research assistant designed to investigate topics, retrieve external sources, analyze information, and generate structured, evidence-oriented research responses.

The agent supports different execution modes:

- Fully Autonomous
- Human-Assisted
- Hybrid

Its workflow is orchestrated using LangGraph.

### Existing Technology Stack

| Component | Technology |
|---|---|
| Programming Language | Python |
| Agent Orchestration | LangGraph |
| LLM Integration | LangChain |
| Local AI Runtime | Ollama |
| Current Default Model | deepseek-r1:1.5b |
| Web Search | Tavily API |
| Backend | FastAPI |
| Observability | Sentry Agent Tracing |

The application is designed to support both local and cloud-based Ollama configurations.

Do not replace the existing architecture or migrate to another agent framework unless absolutely necessary.

---

## 3. Existing Implementation Context

The repository already contains an initial Sentry integration.

### Existing config.py

The Settings configuration already includes:

- `sentry_dsn`
- `sentry_environment`
- `sentry_enabled`
- `ollama_base_url`
- `ollama_api_key`
- `ollama_model`
- `tavily_api_key`

Sentry configuration is loaded through environment variables.

Preserve this configuration and extend it only when necessary.

### Existing graph.py

The current LangGraph workflow contains three primary nodes:

1. `_plan_node()`
   - Creates the research investigation plan.
   - Records the execution mode and research metadata.

2. `_retrieve_sources_node()`
   - Retrieves external sources using Tavily.
   - Tracks source counts and tool execution status.
   - Captures exceptions when retrieval fails.

3. `_synthesize_node()`
   - Initializes ChatOllama.
   - Executes LLM inference.
   - Processes research context, attachments, and retrieved sources.
   - Extracts input and output token usage from `response.usage_metadata`.
   - Tracks model metadata and research execution information.

The workflow is compiled using LangGraph StateGraph.

### Existing sentry.py

The observability module already contains:

- `init_sentry(cfg: Settings)`
- `trace_span(op, name, attributes)`
- `_SpanWrapper`

It currently attempts to configure FastAPI, LangChain, and LangGraph integrations through dynamic imports.

Review this implementation carefully before modifying it.

Do not assume that integrations are available merely because they are listed in the code.

Verify the installed Sentry SDK version and the actual integration support.

---

## 4. Main Objective

Implement complete Sentry Agent Tracing across the Research Intelligence Agent.

Sentry must provide meaningful observability into the agent's execution lifecycle, including:

- Agent execution.
- LangGraph workflow execution.
- Individual research stages.
- LLM calls.
- Model metadata.
- Token usage.
- Tool calls.
- Tool failures.
- Execution latency.
- Exceptions.
- Conversation-level execution context.

The implementation must provide meaningful traces that can be inspected in the Sentry dashboard.

A successful SDK initialization alone does NOT mean this task is complete.

---

## 5. Phase 1 — Repository Inspection

Before making modifications:

1. Inspect the entire repository structure.
2. Read `pyproject.toml`.
3. Inspect all existing dependencies and installed package versions.
4. Inspect the existing Sentry implementation.
5. Inspect FastAPI initialization and application startup.
6. Inspect LangGraph workflow construction and execution entry points.
7. Inspect Ollama initialization and LLM invocation.
8. Inspect Tavily integration.
9. Inspect existing tests.
10. Identify all execution paths that need instrumentation.

Determine how the application currently initializes and executes its agent.

Do not create duplicate initialization logic.

Do not assume that the existing architecture matches this document exactly. The actual source code is authoritative.

---

## 6. Phase 2 — Sentry SDK Integration

Implement a centralized Sentry initialization system.

Requirements:

- Use the official Sentry Python SDK.
- Preserve the existing Settings configuration.
- Support enabling and disabling Sentry through environment variables.
- Support configurable environments such as development and production.
- Enable tracing with an appropriate sampling configuration.
- Enable supported FastAPI, LangChain, and LangGraph instrumentation.
- Verify compatibility with installed SDK versions.
- Avoid duplicate SDK initialization.
- Initialize Sentry early in the application lifecycle.
- Ensure Sentry initialization does not unnecessarily break application startup.

Use official Sentry integrations whenever available.

Do not silently ignore failed integrations.

If an integration is unavailable or incompatible, document the limitation and implement an appropriate alternative.

Keep the observability implementation modular and maintainable.

---

## 7. Phase 3 — Agent Execution Tracing

Instrument the complete lifecycle of every research request.

Create a root-level agent execution span or equivalent Sentry trace structure.

The desired conceptual hierarchy is:

Research Intelligence Agent
|
|-- Research Planning
|
|-- Source Retrieval
|   |
|   |-- Tavily Search
|   |-- Source Processing
|
|-- Information Synthesis
|   |
|   |-- LLM Request
|   |-- Model Response
|
|-- Final Research Response

Every stage should provide meaningful metadata.

Recommended attributes:

- `agent.name`
- `agent.version`
- `research.stage`
- `research.execution_mode`
- `research.conversation_id`
- `research.project_id`
- `research.source_count`
- `gen_ai.system`
- `gen_ai.request.model`
- `gen_ai.usage.input_tokens`
- `gen_ai.usage.output_tokens`
- `tool.name`
- `tool.status`

Use appropriate Sentry span operations and semantic conventions.

Avoid recording unnecessary or sensitive information.

Do not create excessive duplicate spans.

---

## 8. Phase 4 — LLM Observability

This is one of the highest-priority tasks.

The current project uses ChatOllama through LangChain.

Ensure that LLM calls produce meaningful Sentry telemetry.

Capture the following whenever available:

- Model name.
- Provider name.
- LLM invocation duration.
- Input tokens.
- Output tokens.
- Total tokens.
- Model response status.
- LLM exceptions.

Investigate whether the installed LangChain, LangGraph, and Ollama integrations automatically capture this information.

Pay particular attention to Ollama's `usage_metadata` and provider-specific response metadata.

If automatic instrumentation does not capture the required metadata, implement manual instrumentation.

Do not fabricate token counts.

If token usage is unavailable, represent it as unavailable rather than incorrectly reporting zero as an actual measurement.

For local Ollama models, do not invent API costs.

If cost calculation is not supported or pricing is unavailable, report cost as unavailable or not applicable.

Preserve the existing ability to use different models.

---

## 9. Phase 5 — Tool Observability

Instrument external tools independently.

### Tavily Search

Track:

- Tool name.
- Execution duration.
- Search status.
- Number of returned sources.
- Exceptions.
- Retry attempts, if implemented.

### Other Research Tools

Inspect the repository for additional tools and instrument them where appropriate.

Every tool execution should be distinguishable in Sentry.

Ensure failed tool calls are visible and traceable.

Do not expose API keys, authorization headers, or private tool responses in telemetry.

---

## 10. Phase 6 — Privacy and Security

Implement privacy-conscious telemetry.

Requirements:

- Do not send sensitive user information.
- Do not expose API keys or authorization headers.
- Do not expose Sentry DSN in logs.
- Do not automatically transmit complete research prompts and responses unless explicitly required and safely configured.
- Avoid sending private attachment contents.
- Avoid capturing image data or file contents in spans.
- Review FastAPI request data collection.
- Review LangChain and LangGraph input/output collection.
- Use appropriate Sentry data collection settings.

Preserve useful operational metadata without unnecessarily transmitting user content.

Ensure `.env` and other credential files remain excluded from Git.

---

## 11. Phase 7 — Error Monitoring

Ensure Sentry captures meaningful exceptions throughout the application.

Cover:

- LLM invocation failures.
- Ollama connection failures.
- Tavily API failures.
- Network timeouts.
- Invalid model configurations.
- LangGraph execution failures.
- FastAPI exceptions.

Avoid duplicate exception reporting.

Preserve the application's existing error-handling behavior.

Do not silently convert critical failures into successful responses.

Ensure errors can be associated with their corresponding agent execution traces.

---

## 12. Phase 8 — Testing and Verification

Do not consider the integration complete until it has been tested.

Create or update automated tests where appropriate.

Test the following:

### Sentry Initialization
- Sentry disabled.
- Sentry enabled.
- Missing DSN.
- Invalid configuration.
- Initialization behavior.

### Agent Tracing
- Root execution trace.
- Research planning span.
- Source retrieval span.
- Synthesis span.
- Correct span hierarchy.

### LLM Observability
- Model metadata.
- Input token usage.
- Output token usage.
- Missing usage metadata.
- LLM exceptions.

### Tool Observability
- Successful Tavily search.
- Empty search results.
- Failed Tavily request.
- Network timeout.

### Application Integration
- FastAPI startup.
- Agent execution through the actual application entry point.
- Error propagation.
- Sentry-disabled execution.

Use mocked external services where necessary.

Do not depend on paid external API calls for ordinary unit tests.

---

## 13. Phase 9 — Real Sentry Verification

After implementation and automated testing:

1. Start the application using its actual entry point.
2. Execute a representative research request.
3. Ensure Sentry receives the corresponding telemetry.
4. Inspect the generated traces.
5. Verify that the root agent execution is visible.
6. Verify individual research stages.
7. Verify LLM spans and model metadata.
8. Verify token usage when provided by the model.
9. Verify Tavily tool execution.
10. Verify exception reporting.

Use the configured Sentry project and DSN from the environment.

If credentials are missing, do not fabricate successful verification.

Complete everything that can be tested locally and clearly identify the remaining external verification requirement.

Do not claim that telemetry is visible in Sentry unless this has actually been verified.

---

## 14. Phase 10 — Performance Research and Optimization

Prepare the observability foundation for systematic AI Agent performance research.

The implementation should allow future experiments comparing:

- Different LLM models.
- Different research execution modes.
- Different search configurations.
- Different context sizes.
- Different prompt strategies.

Collect useful performance measurements:

| Metric | Purpose |
|---|---|
| Total execution latency | Overall agent performance |
| LLM latency | Model response performance |
| Tool latency | External tool performance |
| Input tokens | Prompt and context consumption |
| Output tokens | Generated response consumption |
| Total tokens | Overall token consumption |
| Tool failures | Reliability |
| LLM failures | Model reliability |
| Source count | Research retrieval performance |

Do not optimize the agent prematurely.

First establish a reliable baseline.

Preserve enough metadata to compare baseline performance with future optimizations.

---

## 15. Phase 11 — Documentation

Update the project documentation.

Create or update:

### README.md

Include:
- Sentry integration overview.
- Installation instructions.
- Environment configuration.
- How to enable and disable Sentry.
- How to run the agent.
- Where to inspect traces in Sentry.

### observability documentation

Explain:
- Trace structure.
- Span hierarchy.
- Instrumented components.
- Captured metadata.
- Privacy considerations.
- Known limitations.

### implementation.md

Update implementation progress and mark completed tasks.

Do not document features that have not actually been implemented or verified.

---

## 16. Important Engineering Constraints

Follow these rules throughout the task:

1. Work directly with the existing repository.
2. Do not replace the current LangGraph architecture.
3. Do not create unnecessary files or duplicate modules.
4. Do not create a `model.py` merely for organizational purposes; inspect the existing `graph.py` implementation.
5. Preserve existing application functionality.
6. Preserve Ollama local and cloud configuration.
7. Preserve Tavily integration.
8. Avoid unnecessary dependency upgrades.
9. Use compatible APIs from the installed Sentry SDK.
10. Follow existing project coding conventions.
11. Keep changes focused on observability.
12. Never fabricate test results or telemetry.
13. Never expose credentials.
14. Run tests and relevant lint/type checks after implementation.
15. Fix errors introduced by your changes.

If a test fails, investigate and fix it rather than ignoring it.

If external credentials are unavailable, continue with mocked testing and document the limitation.

Do not stop to ask the user questions unless a genuine blocker requires information or an explicit authorization.

---

## 17. Definition of Done

This task is complete only when:

- [x] Sentry SDK is correctly configured (`sentry-sdk 3.1.0` with `data_collection` privacy controls and `before_send` / `before_send_span` scrubbers).
- [x] Sentry initialization is centralized (`src/research_intelligence/observability/sentry.py`, idempotent `init_sentry()`).
- [x] FastAPI integration is verified (`fastapi` + `starlette` integrations active and emitting `http.server` spans).
- [x] LangGraph instrumentation is verified (`langgraph` integration active, emitting `gen_ai.invoke_agent` for compiled `research_intelligence_agent` without duplicate spans).
- [x] LangChain instrumentation is verified (`langchain` integration active, emitting `gen_ai.chat` enriched with Ollama model/provider/cost metadata).
- [x] Agent execution traces are implemented (root `gen_ai.invoke_agent` + stage children).
- [x] Research stages are instrumented (`research.plan`, `research.retrieve_sources`, `research.process_sources`, `research.synthesize`, `research.finalize`).
- [x] Ollama LLM calls are traceable (`gen_ai.chat` + `http.client` spans).
- [x] Model metadata is captured (`gen_ai.system`, `gen_ai.provider.name`, `gen_ai.request.model`, `gen_ai.response.model`, `gen_ai.cost.status`).
- [x] Token usage is captured when available (`usage_metadata` + Ollama `prompt_eval_count`/`eval_count` fallback; omitted rather than fabricated when absent).
- [x] Tavily tool calls are traceable (`gen_ai.execute_tool` with `tool.name`, `tool.status`, `tool.retry_attempts`, `tool.latency_ms`, `research.source_count`).
- [x] Errors are captured correctly (`capture_exception_once` prevents duplicate reporting; covers Ollama, Tavily, config, LangGraph, and FastAPI errors).
- [x] Sensitive data is protected (`http_bodies=[]`, `gen_ai.inputs/outputs=False` by default, secret/base64/DSN scrubbing, `.env` gitignored).
- [x] Automated tests pass (`pytest -v` — 19 passed in `tests/test_sentry_observability.py`).
- [x] Documentation is updated (`README.md`, `docs/observability.md`, `implemantion.md`).
- [ ] Real Sentry telemetry is verified in Sentry Web UI (live trace flushed to configured `SENTRY_DSN` with 100% span hierarchy & token verification locally; visual inspection in the Sentry dashboard and live Tavily call with a real `TAVILY_API_KEY` remain for the user).

---

## 18. Final Deliverables

After completing the work, provide a comprehensive engineering report containing:

### A. Implementation Summary
Explain everything implemented.

### B. Files Changed
List every created, modified, or removed file and explain why.

### C. Sentry Integration Architecture
Explain how the agent communicates with Sentry and how traces are structured.

### D. Testing Results
Provide actual test commands and their results.

### E. Observability Capabilities
Explain which metrics, spans, and events are currently captured.

### F. Known Limitations
Identify anything that could not be verified or implemented.

### G. Manual Verification Steps
Only include steps that genuinely require access to the user's Sentry dashboard or external credentials.

### H. Recommended Next Experiments
Suggest meaningful experiments for analyzing and optimizing Research Intelligence Agent performance.

---

## Final Instruction

Take ownership of this entire implementation.

Start by inspecting the repository, then proceed through all phases systematically.

Do not stop after producing a plan.

Do not merely explain what should be done.

Implement the changes, run tests, debug problems, update documentation, and verify the integration as far as the available environment permits.

Your ultimate goal is to make Research Intelligence Agent fully observable through Sentry Agent Tracing and establish a reliable foundation for AI Agent performance research.