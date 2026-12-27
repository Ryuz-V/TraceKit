"""Retrieval over the user's attached documents, using Ollama embeddings."""

from __future__ import annotations

from functools import lru_cache
from operator import mul
from typing import Any

from langchain_ollama import OllamaEmbeddings

from research_intelligence.config import settings

# Best of the sizes tried on this repo's docs; all-minilm also cuts text at about 256 tokens.
CHUNK_CHARS = 400
CHUNK_OVERLAP = 80
TOP_K = 8


def split_text(text: str) -> list[str]:
    """Split into overlapping chunks, breaking at whitespace where possible."""
    chunks: list[str] = []
    start = 0
    while start < len(text):
        end = start + CHUNK_CHARS
        if end < len(text):
            breaks = [text.rfind(sep, start + CHUNK_CHARS // 2, end) for sep in "\n "]
            end = next((pos for pos in breaks if pos > 0), end)
        if chunk := text[start:end].strip():
            chunks.append(chunk)
        if end >= len(text):
            break
        start = end - CHUNK_OVERLAP
    return chunks


def _create_embedder() -> OllamaEmbeddings:
    kwargs: dict[str, Any] = {}
    if settings.ollama_is_cloud:
        kwargs["client_kwargs"] = {
            "headers": {"Authorization": f"Bearer {settings.ollama_api_key}"}
        }
    return OllamaEmbeddings(
        model=settings.ollama_embed_model, base_url=settings.ollama_base_url, **kwargs
    )


@lru_cache(maxsize=32)
def _embed_chunks(chunks: tuple[str, ...]) -> list[list[float]]:
    """Cached because follow-up questions send the same documents again."""
    return _create_embedder().embed_documents(list(chunks))


def chunk_documents(attachments: list[dict[str, Any]]) -> list[tuple[str, list[str]]]:
    return [
        (str(att.get("name", "unnamed")), split_text(att["textContent"]))
        for att in attachments
        if att.get("textContent")
    ]


def search(question: str, documents: list[tuple[str, list[str]]]) -> list[dict[str, Any]]:
    """Return the TOP_K chunks closest to the question, best first."""
    query = _create_embedder().embed_query(question)
    # Ollama returns unit-length vectors, so the dot product is the cosine similarity.
    passages = [
        {"source": name, "text": chunk, "score": round(sum(map(mul, query, vector)), 3)}
        for name, chunks in documents
        if chunks
        for chunk, vector in zip(chunks, _embed_chunks(tuple(chunks)))
    ]
    return sorted(passages, key=lambda p: p["score"], reverse=True)[:TOP_K]
