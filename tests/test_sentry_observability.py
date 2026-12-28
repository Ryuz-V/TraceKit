"""Automated test suite for Sentry Agent Tracing and observability."""

from __future__ import annotations

from dataclasses import replace
import os
from typing import Any
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient
import httpx
from langchain_core.messages import AIMessage
import pytest
import sentry_sdk
from sentry_sdk.transport import Transport

# Importing api.py initializes Sentry; keep the real DSN in .env out of test runs.
os.environ["SENTRY_DSN"] = ""

from research_intelligence.agent import graph as graph_module
from research_intelligence.config import Settings, is_valid_sentry_dsn
from research_intelligence.observability import sentry as sentry_obs


VALID_TEST_DSN = "https://publickey@o123456.ingest.sentry.io/7654321"


class _RecordingTransport(Transport):
    """In-memory transport. The SDK ignores plain callables and would use the network."""

    def __init__(self) -> None:
        super().__init__()
        self.envelopes: list[Any] = []

    def capture_envelope(self, envelope: Any) -> None:
        self.envelopes.append(envelope)


class _FakeLLM:
    def __init__(self, response: Any = None, exc: Exception | None = None):
        self._response = response
        self._exc = exc
        self.calls: list[Any] = []

    def invoke(self, messages: Any) -> Any:
        self.calls.append(messages)
        if self._exc is not None:
            raise self._exc
        return self._response


@pytest.fixture(autouse=True)
def _clean_sentry():
    """Ensure every test starts with a clean Sentry state."""
    sentry_obs.reset_sentry_state()
    sentry_sdk.init(dsn="")  # None falls back to the SENTRY_DSN env var
    yield
    sentry_obs.reset_sentry_state()
    sentry_sdk.init(dsn="")  # None falls back to the SENTRY_DSN env var


# ---------------------------------------------------------------------------
# 1. Sentry Initialization & Configuration
# ---------------------------------------------------------------------------


def test_dsn_validation():
    assert is_valid_sentry_dsn(VALID_TEST_DSN) is True
    assert is_valid_sentry_dsn("") is False
    assert is_valid_sentry_dsn("https://...") is False
    assert is_valid_sentry_dsn("not-a-url") is False
    assert is_valid_sentry_dsn("https://example.com/123") is False  # missing public key


def test_sentry_disabled_when_flag_false():
    cfg = Settings(
        sentry_dsn=VALID_TEST_DSN,
        sentry_enabled_flag=False,
        sentry_environment="test",
    )
    status = sentry_obs.init_sentry(cfg, force=True)
    assert status.enabled is False
    assert status.reason == "disabled_by_env"


def test_sentry_disabled_when_missing_dsn():
    cfg = Settings(sentry_dsn="", sentry_enabled_flag=True)
    status = sentry_obs.init_sentry(cfg, force=True)
    assert status.enabled is False
    assert status.reason == "missing_dsn"


def test_sentry_disabled_when_invalid_dsn():
    cfg = Settings(sentry_dsn="invalid-dsn", sentry_enabled_flag=True)
    status = sentry_obs.init_sentry(cfg, force=True)
    assert status.enabled is False
    assert status.reason == "invalid_dsn"


def test_sentry_enabled_initializes_integrations_and_is_idempotent():
    cfg = Settings(
        sentry_dsn=VALID_TEST_DSN,
        sentry_enabled_flag=True,
        sentry_environment="test",
        sentry_traces_sample_rate=1.0,
        sentry_capture_prompts=False,
    )
    status = sentry_obs.init_sentry(cfg, force=True, transport=_RecordingTransport())
    assert status.enabled is True
    assert status.reason == "initialized"
    assert status.failed_integrations == {}
    for expected in ("fastapi", "starlette", "langchain", "langgraph", "httpx"):
        assert expected in status.active_integrations

    # Privacy-first data_collection defaults verified on live client
    client = sentry_sdk.get_client()
    dc = client.options["data_collection"]
    assert dc["user_info"] is False
    assert dc["http_bodies"] == []
    assert dc["gen_ai"]["inputs"] is False
    assert dc["gen_ai"]["outputs"] is False

    # Calling init_sentry again without force=True does not re-initialize
    second = sentry_obs.init_sentry(
        replace(cfg, sentry_environment="production"), force=False
    )
    assert second is status
    assert second.environment == "test"


# ---------------------------------------------------------------------------
# 2. Privacy & Security Scrubbing
# ---------------------------------------------------------------------------


def test_before_send_scrubs_sensitive_event_fields():
    scrubber = sentry_obs._make_before_send()
    event = {
        "request": {
            "data": {"text": "private prompt", "attachments": [{"dataUrl": "data:image/png;base64,AAAA"}]},
            "cookies": {"session": "secret"},
            "headers": {"Authorization": "Bearer secret-jwt", "User-Agent": "pytest"},
        },
        "extra": {
            "api_key": "tvly-1234567890",
            "safe_count": 3,
            "note": f"leaked {VALID_TEST_DSN} and Bearer abc.def",
        },
        "exception": {
            "values": [{"value": "Failed with tvly-supersecretkey"}]
        },
    }
    cleaned = scrubber(event, {})
    assert "data" not in cleaned["request"]
    assert "cookies" not in cleaned["request"]
    assert cleaned["request"]["headers"]["Authorization"] == "[Filtered]"
    assert cleaned["request"]["headers"]["User-Agent"] == "pytest"
    assert cleaned["extra"]["api_key"] == "[Filtered]"
    assert cleaned["extra"]["safe_count"] == 3
    assert VALID_TEST_DSN not in cleaned["extra"]["note"]
    assert "abc.def" not in cleaned["extra"]["note"]
    assert "tvly-supersecretkey" not in cleaned["exception"]["values"][0]["value"]


def test_before_send_span_scrubs_prompts_and_secrets_but_keeps_tokens():
    scrubber = sentry_obs._make_before_send_span(capture_prompts=False)
    span = {
        "name": "chat deepseek-r1:1.5b",
        "attributes": {
            "gen_ai.request.messages": "[{\"role\":\"user\",\"content\":\"secret\"}]",
            "gen_ai.response.text": "private answer",
            "gen_ai.usage.input_tokens": 42,
            "gen_ai.usage.output_tokens": 18,
            "gen_ai.usage.total_tokens": 60,
            "research.attachment_count": 2,
            "api_key": "tvly-xyz",
            "dataUrl": "data:image/png;base64,QUFBQQ==",
            "some_text": "prefix data:image/png;base64,QUFBQQ== suffix",
        },
    }
    cleaned = scrubber(span, {})
    attrs = cleaned["attributes"]
    assert "gen_ai.request.messages" not in attrs
    assert "gen_ai.response.text" not in attrs
    assert attrs["gen_ai.usage.input_tokens"] == 42
    assert attrs["gen_ai.usage.output_tokens"] == 18
    assert attrs["gen_ai.usage.total_tokens"] == 60
    assert attrs["research.attachment_count"] == 2
    assert attrs["api_key"] == "[Filtered]"
    assert attrs["dataUrl"] == "[Filtered]"
    assert "QUFBQQ==" not in attrs["some_text"]


def test_before_send_span_enriches_ollama_gen_ai_chat_span():
    scrubber = sentry_obs._make_before_send_span(capture_prompts=False)
    with sentry_obs.llm_span_context(
        model="llama3.2:1b",
        provider="ollama_local",
        system="ollama",
        cost_status="not_applicable_local",
        agent_name="research_intelligence_agent",
        conversation_id="conv-enrich-1",
    ):
        span = {
            "name": "chat",
            "attributes": {
                "sentry.op": "gen_ai.chat",
                "gen_ai.usage.input_tokens": 100,
                "gen_ai.usage.output_tokens": 50,
            },
        }
        cleaned = scrubber(span, {})

    assert cleaned["name"] == "chat llama3.2:1b"
    attrs = cleaned["attributes"]
    assert attrs["gen_ai.request.model"] == "llama3.2:1b"
    assert attrs["gen_ai.system"] == "ollama"
    assert attrs["gen_ai.provider.name"] == "ollama_local"
    assert attrs["gen_ai.cost.status"] == "not_applicable_local"
    assert attrs["gen_ai.conversation.id"] == "conv-enrich-1"


# ---------------------------------------------------------------------------
# 3. LLM Observability & Token Extraction
# ---------------------------------------------------------------------------


def test_extract_llm_usage_from_usage_metadata():
    msg = AIMessage(
        content="answer",
        usage_metadata={"input_tokens": 100, "output_tokens": 45, "total_tokens": 145},
        response_metadata={"model": "deepseek-r1:1.5b", "done_reason": "stop"},
    )
    usage = graph_module.extract_llm_usage(msg)
    assert usage["usage_available"] is True
    assert usage["input_tokens"] == 100
    assert usage["output_tokens"] == 45
    assert usage["total_tokens"] == 145
    assert usage["response_model"] == "deepseek-r1:1.5b"
    assert usage["finish_reason"] == "stop"


def test_extract_llm_usage_from_ollama_response_metadata_fallback():
    msg = AIMessage(
        content="answer",
        response_metadata={"prompt_eval_count": 30, "eval_count": 12, "model": "llama3.2:1b"},
    )
    usage = graph_module.extract_llm_usage(msg)
    assert usage["usage_available"] is True
    assert usage["input_tokens"] == 30
    assert usage["output_tokens"] == 12
    assert usage["total_tokens"] == 42


def test_extract_llm_usage_missing_does_not_fabricate_zero():
    msg = AIMessage(content="answer without usage")
    usage = graph_module.extract_llm_usage(msg)
    assert usage["usage_available"] is False
    assert usage["input_tokens"] is None
    assert usage["output_tokens"] is None
    assert usage["total_tokens"] is None


# ---------------------------------------------------------------------------
# 4. Agent Span Hierarchy & Tool Observability
# ---------------------------------------------------------------------------


def _run_traced_graph(monkeypatch, *, tavily_response=None, tavily_exc=None, llm_response=None, llm_exc=None, tavily_key="tvly-realtestkey"):
    captured_spans: list[dict[str, Any]] = []
    captured_exceptions: list[BaseException] = []

    cfg = Settings(
        sentry_dsn=VALID_TEST_DSN,
        sentry_enabled_flag=True,
        sentry_environment="test",
        sentry_traces_sample_rate=1.0,
        sentry_capture_prompts=False,
        tavily_api_key=tavily_key,
        tavily_max_retries=1,
        ollama_base_url="http://localhost:11434",
        ollama_model="deepseek-r1:1.5b",
    )
    sentry_obs.init_sentry(
        cfg,
        force=True,
        transport=_RecordingTransport(),
        before_send_span_hook=lambda span, _hint: (captured_spans.append(span), span)[1],
    )
    monkeypatch.setattr(graph_module, "settings", cfg)

    orig_capture = sentry_sdk.capture_exception

    def spy_capture(exc=None, *args, **kwargs):
        if exc is not None:
            captured_exceptions.append(exc)
        return orig_capture(exc, *args, **kwargs)

    monkeypatch.setattr(sentry_sdk, "capture_exception", spy_capture)

    fake_llm = _FakeLLM(
        response=llm_response
        or AIMessage(
            content="Structured answer.",
            usage_metadata={"input_tokens": 55, "output_tokens": 25, "total_tokens": 80},
            response_metadata={"model": "deepseek-r1:1.5b", "done_reason": "stop"},
        ),
        exc=llm_exc,
    )
    monkeypatch.setattr(graph_module, "_create_chat_ollama", lambda _model: fake_llm)

    class _FakeHttpClient:
        def __init__(self, *args, **kwargs):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def post(self, *args, **kwargs):
            if tavily_exc is not None:
                raise tavily_exc
            resp = MagicMock()
            resp.raise_for_status.return_value = None
            resp.json.return_value = tavily_response if tavily_response is not None else {"results": []}
            return resp

    monkeypatch.setattr(graph_module.httpx, "Client", _FakeHttpClient)

    result = None
    raised = None
    with sentry_sdk.start_span(name="test.request", attributes={"sentry.op": "http.server"}):
        try:
            result = graph_module.research_graph.invoke(
                {
                    "question": "Compare LangGraph and CrewAI",
                    "context_items": [{"id": "n1", "label": "Agents", "kind": "node"}],
                    "attachments": [],
                    "execution_mode": "hybrid",
                    "requested_model": "local",
                    "conversation_id": "conv-test-1",
                    "project_id": "proj-test-1",
                }
            )
        except Exception as exc:
            raised = exc

    sentry_sdk.flush(timeout=2.0)
    return result, raised, captured_spans, captured_exceptions


def test_agent_tracing_full_span_hierarchy_and_dedup(monkeypatch):
    tavily_payload = {
        "results": [
            {"title": "Doc A", "url": "https://example.com/a/", "content": "Details A"},
            {"title": "Doc A Dup", "url": "https://example.com/a", "content": "Duplicate"},
            {"title": "Doc B", "url": "https://example.com/b", "content": "Details B"},
        ]
    }
    result, raised, spans, exceptions = _run_traced_graph(
        monkeypatch, tavily_response=tavily_payload
    )
    assert raised is None
    assert exceptions == []
    assert result is not None
    assert len(result["sources"]) == 2
    assert result["tool_status"] == "ok"
    assert result["usage_available"] is True
    assert result["input_tokens"] == 55
    assert result["output_tokens"] == 25
    assert result["total_tokens"] == 80
    assert result["cost_status"] == "not_applicable_local"

    by_op = {s["attributes"].get("sentry.op"): s for s in spans}
    for required_op in (
        "gen_ai.invoke_agent",
        "research.plan",
        "research.retrieve_sources",
        "gen_ai.execute_tool",
        "research.process_sources",
        "research.synthesize",
        "research.finalize",
    ):
        assert required_op in by_op, f"Missing span op: {required_op}"

    # Verify exact single root invoke_agent span (no duplicates)
    invoke_spans = [s for s in spans if s["attributes"].get("sentry.op") == "gen_ai.invoke_agent"]
    assert len(invoke_spans) == 1
    root_id = invoke_spans[0]["span_id"]

    # Verify stage spans are children of invoke_agent
    for stage_op in ("research.plan", "research.retrieve_sources", "research.synthesize", "research.finalize"):
        assert by_op[stage_op]["parent_span_id"] == root_id

    # Verify Tavily tool & processing spans are children of retrieve_sources
    retrieve_id = by_op["research.retrieve_sources"]["span_id"]
    assert by_op["gen_ai.execute_tool"]["parent_span_id"] == retrieve_id
    assert by_op["research.process_sources"]["parent_span_id"] == retrieve_id
    assert by_op["gen_ai.execute_tool"]["attributes"]["tool.status"] == "ok"
    assert by_op["research.process_sources"]["attributes"]["research.source_duplicates_removed"] == 1

    # Verify LLM metadata on synthesize span
    synth_attrs = by_op["research.synthesize"]["attributes"]
    assert synth_attrs["gen_ai.system"] == "ollama"
    assert synth_attrs["gen_ai.provider.name"] == "ollama_local"
    assert synth_attrs["gen_ai.request.model"] == "deepseek-r1:1.5b"
    assert synth_attrs["gen_ai.usage.input_tokens"] == 55
    assert synth_attrs["gen_ai.usage.output_tokens"] == 25
    assert synth_attrs["gen_ai.usage.total_tokens"] == 80
    assert synth_attrs["gen_ai.cost.status"] == "not_applicable_local"


def test_tavily_empty_results(monkeypatch):
    result, raised, spans, exceptions = _run_traced_graph(
        monkeypatch, tavily_response={"results": []}
    )
    assert raised is None
    assert exceptions == []
    assert result["tool_status"] == "empty"
    tool_span = next(s for s in spans if s["attributes"].get("sentry.op") == "gen_ai.execute_tool")
    assert tool_span["attributes"]["tool.status"] == "empty"
    assert tool_span["attributes"]["research.source_count"] == 0


def test_tavily_timeout_retries_and_captures_exception(monkeypatch):
    result, raised, spans, exceptions = _run_traced_graph(
        monkeypatch, tavily_exc=httpx.ReadTimeout("Tavily timed out")
    )
    # Tool failure degrades gracefully so agent can still answer while capturing telemetry
    assert raised is None
    assert result["tool_status"] == "timeout"
    assert result["tool_retry_attempts"] == 1
    assert len(exceptions) == 1
    assert isinstance(exceptions[0], httpx.ReadTimeout)
    tool_span = next(s for s in spans if s["attributes"].get("sentry.op") == "gen_ai.execute_tool")
    assert tool_span["attributes"]["tool.status"] == "timeout"
    assert tool_span["attributes"]["tool.retry_attempts"] == 1


def test_tavily_http_failure_captures_exception(monkeypatch):
    req = httpx.Request("POST", "https://api.tavily.com/search")
    resp = httpx.Response(401, request=req)
    exc = httpx.HTTPStatusError("Unauthorized", request=req, response=resp)
    result, raised, spans, exceptions = _run_traced_graph(
        monkeypatch, tavily_exc=exc
    )
    assert raised is None
    assert result["tool_status"] == "error"
    assert len(exceptions) == 1
    tool_span = next(s for s in spans if s["attributes"].get("sentry.op") == "gen_ai.execute_tool")
    assert tool_span["attributes"]["tool.status"] == "error"


def test_llm_missing_usage_metadata_in_span(monkeypatch):
    result, raised, spans, _ = _run_traced_graph(
        monkeypatch,
        tavily_key="",
        llm_response=AIMessage(content="No token metadata here."),
    )
    assert raised is None
    assert result["usage_available"] is False
    assert result["input_tokens"] is None
    assert result["output_tokens"] is None
    synth_span = next(s for s in spans if s["attributes"].get("sentry.op") == "research.synthesize")
    attrs = synth_span["attributes"]
    assert attrs["gen_ai.usage.available"] is False
    assert "gen_ai.usage.input_tokens" not in attrs
    assert "gen_ai.usage.output_tokens" not in attrs


def test_llm_exception_captured_once_and_propagates(monkeypatch):
    result, raised, spans, exceptions = _run_traced_graph(
        monkeypatch,
        tavily_key="",
        llm_exc=ConnectionError("Cannot connect to Ollama"),
    )
    assert result is None
    assert isinstance(raised, ConnectionError)
    assert len(exceptions) == 1
    synth_span = next(s for s in spans if s["attributes"].get("sentry.op") == "research.synthesize")
    assert synth_span["attributes"]["llm.response_status"] == "error"


# ---------------------------------------------------------------------------
# 5. FastAPI Application Integration
# ---------------------------------------------------------------------------


def test_fastapi_health_and_chat_with_sentry_disabled(monkeypatch):
    from research_intelligence import api as api_module

    disabled_cfg = Settings(
        sentry_dsn="",
        sentry_enabled_flag=False,
        tavily_api_key="",
        ollama_base_url="http://localhost:11434",
        ollama_model="deepseek-r1:1.5b",
    )
    sentry_obs.init_sentry(disabled_cfg, force=True)
    monkeypatch.setattr(api_module, "settings", disabled_cfg)
    monkeypatch.setattr(graph_module, "settings", disabled_cfg)
    monkeypatch.setattr(
        graph_module,
        "_create_chat_ollama",
        lambda _model: _FakeLLM(
            response=AIMessage(
                content="Hello from mocked Ollama",
                usage_metadata={"input_tokens": 12, "output_tokens": 8, "total_tokens": 20},
            )
        ),
    )

    client = TestClient(api_module.app)

    health_resp = client.get("/health")
    assert health_resp.status_code == 200
    body = health_resp.json()
    assert body["status"] == "ok"
    assert body["sentry_enabled"] is False
    assert "sentry_dsn" not in body

    bad_resp = client.post(
        "/api/v1/chat",
        json={"projectId": "p1", "conversationId": "c1", "text": "   "},
    )
    assert bad_resp.status_code == 422

    chat_resp = client.post(
        "/api/v1/chat",
        json={
            "projectId": "p1",
            "conversationId": "conv-42",
            "text": "Explain Sentry tracing",
            "context": [],
            "executionMode": "autonomous",
            "model": "local",
        },
    )
    assert chat_resp.status_code == 200
    data = chat_resp.json()
    assert data["assistant"]["content"] == "Hello from mocked Ollama"
    assert data["telemetry"]["usage_available"] is True
    assert data["telemetry"]["total_tokens"] == 20
    assert data["telemetry"]["cost_status"] == "not_applicable_local"


def test_fastapi_chat_propagates_error_without_duplicate_capture(monkeypatch):
    from research_intelligence import api as api_module

    cfg = Settings(
        sentry_dsn=VALID_TEST_DSN,
        sentry_enabled_flag=True,
        tavily_api_key="",
        ollama_base_url="https://ollama.com",
        ollama_api_key="",  # missing cloud key triggers ValueError
        ollama_model="deepseek-v4.1-flash",
    )
    sentry_obs.init_sentry(cfg, force=True, transport=_RecordingTransport())
    monkeypatch.setattr(api_module, "settings", cfg)
    monkeypatch.setattr(graph_module, "settings", cfg)

    captured: list[BaseException] = []
    with patch.object(
        sentry_sdk, "capture_exception", side_effect=lambda exc=None, *a, **kw: captured.append(exc)
    ):
        client = TestClient(api_module.app)
        resp = client.post(
            "/api/v1/chat",
            json={
                "projectId": "p1",
                "conversationId": "conv-err",
                "text": "Test cloud config error",
            },
        )
        assert resp.status_code == 502
        assert "OLLAMA_API_KEY" in resp.json()["detail"]
        # Captured once inside _synthesize_node; api.py must NOT duplicate it!
        assert len(captured) == 1



def test_fastapi_chat_failure_sends_exactly_one_error_event(monkeypatch):
    """Counts real outgoing events, so reports made by the SDK integrations are included."""
    from research_intelligence import api as api_module

    cfg = Settings(
        sentry_dsn=VALID_TEST_DSN,
        sentry_enabled_flag=True,
        tavily_api_key="",
        ollama_base_url="https://ollama.com",
        ollama_api_key="",
    )
    transport = _RecordingTransport()
    sentry_obs.init_sentry(cfg, force=True, transport=transport)
    monkeypatch.setattr(api_module, "settings", cfg)
    monkeypatch.setattr(graph_module, "settings", cfg)

    resp = TestClient(api_module.app).post(
        "/api/v1/chat",
        json={"projectId": "p1", "conversationId": "conv-err", "text": "hi"},
    )
    assert resp.status_code == 502
    events = [e for env in transport.envelopes if (e := env.get_event())]
    assert [e["exception"]["values"][-1]["type"] for e in events] == ["ValueError"]


def test_real_dsn_is_never_loaded_in_tests():
    from research_intelligence.config import settings

    assert settings.sentry_dsn == ""
