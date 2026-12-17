# TraceKit — Research Intelligence Agent

Workspace riset berbasis AI. Kamu kasih pertanyaan riset, agent menyusun rencana, mencari sumber (web, paper akademik, dokumen upload), mengekstrak bukti, membandingkan sumber, lalu menghasilkan laporan yang **setiap klaimnya bisa ditelusuri ke sumbernya** (citation tracking). Hasil riset ditampilkan sebagai **mindmap interaktif**.

Prinsip produknya: riset harus *traceable, evidence-based, configurable, dan inspectable*.

## Status

| Bagian | Status |
|---|---|
| Frontend (Next.js) — Milestone 1 | ✅ Jalan, pakai **data mock** |
| Backend (FastAPI + LangGraph + Tavily + LLM) | ⏳ Belum dibuat |
| Database (PostgreSQL/Supabase), auth, Sentry | ⏳ Belum dibuat |

Saat ini belum ada pemanggilan LLM atau pencarian sungguhan. Balasan chat di panel assistant selalu berlabel **Mock response**, dan semua data di `frontend/mocks/sample.ts` adalah contoh ilustratif, bukan fakta.

## Fitur yang sudah ada (frontend)

- Mindmap kanvas (`@xyflow/react`): root di tengah, cabang kiri-kanan, auto-layout, pan/zoom, drag, collapse/expand, minimap, isolation mode
- Edit node: tambah child/sibling, duplikat, hapus (subtree), ubah warna/bold, **undo/redo** semua perubahan
- Context menu klik kanan + keyboard shortcut (lihat [frontend/README.md](frontend/README.md#keyboard-shortcuts))
- Pencarian node lewat kolom search di toolbar: membuka ancestor node lalu memfokuskannya (shortcut `Ctrl/⌘+K` belum dipasang)
- Panel assistant: chat, context item untuk agent, pilihan execution mode (Autonomous / Human-Assisted / Hybrid) dan model
- Panel properti node dan viewer sitasi

## Instalasi

**Prasyarat:** Node.js 18.17 atau lebih baru (dites dengan Node 24) dan npm.

```bash
git clone <url-repo-ini>
cd TraceKit/frontend
npm install
npm run dev
```

Buka http://localhost:3000.

### Script lain (jalankan dari `frontend/`)

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Dev server dengan hot reload |
| `npm run build` | Build production |
| `npm run start` | Jalankan hasil build (`npm run build` dulu) |
| `npm run lint` | ESLint |
| `npm run typecheck` | Cek tipe TypeScript (`tsc --noEmit`) |

Belum ada variabel environment yang dibutuhkan.

## Struktur repo

```
TraceKit/
├── frontend/                                  # Aplikasi Next.js (satu-satunya kode yang ada)
│   ├── app/                                   # Layout & halaman (App Router)
│   ├── components/                            # shell, canvas, assistant, details, ui
│   ├── stores/                                # Zustand: mindmap (undo/redo), ui, chat
│   ├── services/                              # Interface ResearchService + MockResearchService
│   ├── lib/                                   # Layout tree, shortcut, util
│   ├── mocks/                                 # Data contoh
│   └── types/                                 # Tipe TypeScript bersama
├── Research_Intelligence_Agent_Spec_v0.1.md   # PRD + spesifikasi teknis lengkap
├── implemantion.md                            # Brief implementasi frontend Milestone 1
└── brainstrom.md                              # Catatan ide awal
```

Komponen UI tidak pernah mengimpor data mock langsung: komponen → store → `ResearchService`. Untuk menyambungkan backend nanti, cukup buat implementasi baru dari interface di `frontend/services/researchService.ts`, tanpa mengubah komponen.

## Stack

**Sekarang:** Next.js 14 (App Router), React 18, TypeScript strict, Tailwind CSS, `@xyflow/react`, `d3-hierarchy`, Zustand + Zundo, Radix UI, lucide-react.

**Rencana:** Python + FastAPI, LangGraph (orkestrasi agent), Tavily (web search), LLM provider yang bisa diganti, PostgreSQL/Supabase, Sentry (agent tracing).

## Roadmap singkat

Detail di bagian 19 dari [spesifikasi](Research_Intelligence_Agent_Spec_v0.1.md).

1. Fondasi: auth, database, sesi riset
2. Alur end-to-end: plan → search → report, satu domain
3. Model klaim/bukti dan validasi sitasi
4. Tiga execution mode dan adaptive depth
5. Sumber akademik (Crossref, Semantic Scholar, arXiv) dan upload dokumen
6. Export Markdown/PDF dan riwayat riset
7. Sentry tracing, keamanan, dan evaluasi
