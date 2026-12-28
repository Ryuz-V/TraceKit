# TraceKit — Research Intelligence Agent

Asisten riset berbasis AI: ketik pertanyaan, agent menjawab. Dibangun dengan orkestrasi **LangGraph**, inferensi **Ollama** (lokal maupun cloud), pencarian web opsional **Tavily**, dan observabilitas penuh melalui **Sentry Agent Tracing**.

Prinsip produknya: riset harus *traceable, evidence-based, configurable, dan inspectable*.

---

## Status

| Bagian | Status |
|---|---|
| Frontend (Next.js 14) | ✅ Jalan (langsung tanya, riwayat otomatis di `localStorage`, chat + upload gambar/file). Kanvas mindmap sedang tidak ditampilkan; kodenya masih ada di `frontend/components/canvas` |
| Backend (FastAPI + LangGraph + Ollama + Tavily) | ✅ Jalan (`POST /api/v1/chat`, `GET /health`) |
| Observabilitas (Sentry Agent Tracing) | ✅ Terintegrasi (`sentry-sdk 3.x`, FastAPI, LangGraph, LangChain, HTTPX, custom spans & privacy scrubbing) |
| Automated Tests (`pytest`) | ✅ Lulus (`tests/test_sentry_observability.py`) |

---

## Arsitektur Singkat

```text
Frontend (Next.js :3000)
   └── POST /api/v1/chat ──▶ Backend FastAPI (:8000)
                                └── LangGraph Workflow (research_intelligence_agent)
                                     ├── Research Planning (research.plan)
                                     ├── Source Retrieval (research.retrieve_sources)
                                     │    ├── Tavily Search (gen_ai.execute_tool)
                                     │    └── Source Processing (research.process_sources)
                                     ├── Document Retrieval / RAG (research.retrieve_passages)
                                     │    └── Ollama Embeddings (gen_ai.embeddings)
                                     ├── Information Synthesis (research.synthesize)
                                     │    └── Ollama LLM Call (gen_ai.chat)
                                     └── Final Research Response (research.finalize)
                                          │
                                          └── Traces & Errors ──▶ Sentry
```

Detail lengkap mengenai struktur trace, span hierarchy, atribut, dan privasi ada di [docs/observability.md](docs/observability.md).

---

## Instalasi

### Prasyarat
- **Python 3.11+** (dites dengan Python 3.13)
- **Node.js 18.17+** dan `npm`
- **Ollama** lokal (`http://localhost:11434`) atau API key **Ollama Cloud** (`https://ollama.com`)

### 1. Setup Backend Python

```bash
python -m venv .venv

# Windows (Git Bash)
./.venv/Scripts/pip.exe install -r requirements.txt

# Windows (PowerShell)
.\.venv\Scripts\pip.exe install -r requirements.txt
```

### 2. Setup Frontend Next.js

```bash
cd frontend
npm install
```

---

## Konfigurasi Environment (`.env`)

Buat atau sesuaikan file `.env` di root repository (file `.env` sudah dikecualikan oleh `.gitignore`):

```env
# Ollama (default lokal)
# 127.0.0.1, bukan localhost: di Windows localhost menambah ~2 detik per request
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=deepseek-r1:1.5b
# Model embedding untuk RAG; unduh dulu: ollama pull all-minilm
OLLAMA_EMBED_MODEL=all-minilm
# Jika memakai Ollama Cloud:
# OLLAMA_BASE_URL=https://ollama.com
# OLLAMA_API_KEY=your_ollama_cloud_key
# OLLAMA_MODEL=deepseek-v4.1-flash

# Tavily Web Search (opsional)
TAVILY_API_KEY=tvly-...
TAVILY_TIMEOUT_SECONDS=15
TAVILY_MAX_RETRIES=1

# Sentry Agent Tracing
SENTRY_DSN=https://<public_key>@<org>.ingest.sentry.io/<project_id>
SENTRY_ENABLED=true
SENTRY_ENVIRONMENT=development
SENTRY_TRACES_SAMPLE_RATE=1.0
# Default false demi privasi (tidak mengirim isi prompt/response/file mentah)
SENTRY_CAPTURE_PROMPTS=false
```

Di `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### Mengaktifkan & Menonaktifkan Sentry
- **Aktifkan Sentry:** Isi `SENTRY_DSN` dengan DSN valid dari project Sentry kamu dan pastikan `SENTRY_ENABLED=true`.
- **Nonaktifkan Sentry:** Set `SENTRY_ENABLED=false` atau kosongkan `SENTRY_DSN`. Aplikasi tetap berjalan normal tanpa mengirim telemetri.

---

## Cara Menjalankan

### 1. Jalankan Backend FastAPI (Terminal 1)

**Git Bash:**
```bash
PYTHONPATH=src ./.venv/Scripts/uvicorn.exe research_intelligence.api:app --reload --port 8000
```

**PowerShell:**
```powershell
$env:PYTHONPATH="src"
.\.venv\Scripts\uvicorn.exe research_intelligence.api:app --reload --port 8000
```

Cek status backend dan Sentry di `http://localhost:8000/health`.

### 2. Jalankan Frontend Next.js (Terminal 2)

```bash
cd frontend
npm run dev
```

Buka `http://localhost:3000`.

---

## Menjalankan Pengujian

```bash
# Backend unit & integration tests (Sentry, LangGraph, Ollama, Tavily, FastAPI)
./.venv/Scripts/python.exe -m pytest -v

# Frontend TypeScript check
cd frontend && npm run typecheck
```

---

## Memeriksa Trace di Sentry

Setelah mengirim satu atau beberapa pertanyaan riset melalui `http://localhost:3000` (atau `POST /api/v1/chat`), buka dashboard Sentry kamu:

1. **Insights → AI Agents → Overview:** Lihat total run, latensi (p50/p95), penggunaan token, dan tingkat error.
2. **Insights → AI Agents → Models:** Bandingkan performa model Ollama (`llama3.2:1b`, `deepseek-r1:1.5b`, dll.) beserta `input_tokens` / `output_tokens`.
3. **Insights → AI Agents → Tools:** Pantau eksekusi `tavily_search` (`ok`, `empty`, `skipped_not_configured`, `timeout`, `error`) beserta latensi dan jumlah retry.
4. **Trace / AI Spans Waterfall:** Klik salah satu trace `/api/v1/chat` untuk melihat hierarki lengkap dari `invoke_agent research_intelligence_agent` hingga `Research Planning`, `Source Retrieval`, `Information Synthesis` (`gen_ai.chat`), dan `Final Research Response`.
5. **Issues:** Lihat exception yang tertangkap (tanpa duplikasi dan sudah disaring dari kredensial/data sensitif).
