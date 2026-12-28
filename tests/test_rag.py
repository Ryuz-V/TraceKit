"""RAG tests with a fake embedder: no Ollama and no network."""

from __future__ import annotations

import os

import pytest

os.environ["SENTRY_DSN"] = ""

from langchain_core.messages import AIMessage

from research_intelligence import api
from research_intelligence.agent import graph as graph_module
from research_intelligence.agent import rag

WORDS = ("cat", "tax", "moon")


class _FakeEmbedder:
    calls = 0

    def _vector(self, text: str) -> list[float]:
        return [float(word in text.lower()) for word in WORDS]

    def embed_query(self, text: str) -> list[float]:
        return self._vector(text)

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        type(self).calls += 1
        return [self._vector(t) for t in texts]


@pytest.fixture(autouse=True)
def _fake_embedder(monkeypatch):
    rag._embed_chunks.cache_clear()
    _FakeEmbedder.calls = 0
    monkeypatch.setattr(rag, "_create_embedder", _FakeEmbedder)


def _long_document() -> str:
    filler = "Nothing relevant here. " * 200
    return f"{filler}\nThe tax rate is 11 percent.\n{filler}"


def _ask(monkeypatch, attachments, question="What is the tax rate?"):
    prompts: list[str] = []

    class _LLM:
        def invoke(self, messages):
            prompts.append(messages[1].content)
            return AIMessage(content="ok")

    monkeypatch.setattr(graph_module, "_create_chat_ollama", lambda _model: _LLM())
    monkeypatch.setattr(
        graph_module, "_execute_tavily_search", lambda _q: ([], "skipped", 0.0, 0)
    )
    result = graph_module.research_graph.invoke(
        {"question": question, "attachments": attachments}
    )
    return result, prompts[0]


def test_split_text_keeps_everything_and_respects_limit():
    text = " ".join(f"word{i}" for i in range(1000))
    chunks = rag.split_text(text)
    assert max(map(len, chunks)) <= rag.CHUNK_CHARS
    assert {w for c in chunks for w in c.split()} >= set(text.split())
    assert "".join(rag.split_text("x" * 5000)).count("x") >= 5000
    assert rag.split_text("  \n ") == []


def test_answer_uses_matching_passage_instead_of_whole_file(monkeypatch):
    document = _long_document()
    result, prompt = _ask(
        monkeypatch, [{"name": "law.txt", "kind": "file", "textContent": document}]
    )
    assert "11 percent" in result["passages"][0]["text"]
    assert result["passages"][0]["source"] == "law.txt"
    assert len(result["passages"]) == rag.TOP_K
    assert "11 percent" in prompt
    assert len(prompt) < len(document) / 2


def test_same_document_is_embedded_once():
    documents = rag.chunk_documents([{"name": "a", "textContent": _long_document()}])
    rag.search("tax", documents)
    rag.search("moon", documents)
    assert _FakeEmbedder.calls == 1


def test_embedding_failure_falls_back_to_file_text(monkeypatch):
    def _broken():
        raise ConnectionError("model not found")

    monkeypatch.setattr(rag, "_create_embedder", _broken)
    result, prompt = _ask(
        monkeypatch, [{"name": "a.txt", "kind": "file", "textContent": "tax is 11"}]
    )
    assert "passages" not in result
    assert "tax is 11" in prompt


def test_no_documents_skips_retrieval(monkeypatch):
    result, _ = _ask(monkeypatch, [])
    assert "passages" not in result
    assert _FakeEmbedder.calls == 0


def test_answer_length_is_capped():
    assert graph_module._create_chat_ollama("m").num_predict == 1024


def test_briefing_only_claims_what_the_agent_did():
    clue = {"source": "law.txt", "text": "t", "score": 0.5}
    attachment = api.AttachmentIn(id="a", name="law.txt", textContent="t")
    image = api.AttachmentIn(id="b", name="b.png", kind="image")
    pdf = api.AttachmentIn(id="c", name="c.pdf")
    assert "law.txt and pinned 2 clues" in api._briefing({"passages": [clue, clue]}, [attachment])
    assert "1 lead from the web" in api._briefing({"sources": [{}]}, [])
    assert "looked over" in api._briefing({}, [attachment])
    assert "can't see" in api._briefing({"llm_response_status": "fallback_text_only"}, [image])
    assert "couldn't open c.pdf" in api._briefing({}, [pdf])
    assert "from memory" in api._briefing({"passages": [], "sources": []}, [])


def test_only_a_bare_greeting_is_rewritten(monkeypatch):
    assert _ask(monkeypatch, [], "Halo!")[1].endswith("User question: Hello!")
    assert _ask(monkeypatch, [], "What is Halo?")[1].endswith("User question: What is Halo?")
