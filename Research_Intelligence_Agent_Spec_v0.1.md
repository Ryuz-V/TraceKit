# Research Intelligence Agent
## Product Requirements Document (PRD) & Technical Specification Document (TSD)

**Document version:** 0.1  
**Status:** Draft for implementation planning  
**Date:** 15 December 2026  
**Product type:** Web application  
**Working title:** Research Intelligence Agent

---

## Document Purpose

This document defines the product scope and the initial technical design for Research Intelligence Agent. The PRD describes the product, users, requirements, workflows, and acceptance criteria. The TSD describes the proposed architecture, agent workflow, data model, API, security controls, observability, and implementation plan.

This is a buildable starting specification, not a claim that every proposed integration has already been implemented. Provider choices, model choices, infrastructure, and numeric limits should be confirmed during implementation and measured through testing.

## 0. Product Decision Summary

| Area | Decision |
|---|---|
| Application | Web application |
| Research domains | Technology & Software Engineering; General Research; Academic Research & Scientific Papers; Business & Market Research |
| Information sources | Public web, academic metadata/publications, and user-uploaded documents |
| Execution modes | Autonomous, Human-Assisted, Hybrid; selectable per research session and changeable by the user subject to run-state rules |
| Research depth | Adaptive by default; user may set a maximum or override the suggested depth |
| Output | Interactive research workspace plus exportable Markdown/PDF reports |
| Agent orchestration | LangGraph, initially as one orchestrated agent workflow with specialized nodes/tools |
| Backend | Python + FastAPI |
| Frontend | Next.js + TypeScript |
| Persistence | PostgreSQL; object storage for uploaded files and generated exports |
| Optional async infrastructure | Redis-backed job queue for longer runs, retries, and worker isolation |
| Observability | Sentry Agent Tracing, including model calls, tool calls, custom spans, errors, and usage metadata |

### Product principle

**Research should be traceable, evidence-based, configurable, and inspectable.** The platform must show not only the final answer, but also where its important claims came from, what evidence supports them, and what limitations remain.

---

# Part I — Product Requirements Document (PRD)

## 1. Product Overview

### 1.1 Vision

Research Intelligence Agent is a general-purpose AI research platform that turns a user's research question into a structured investigation. It plans the work, retrieves relevant information from multiple source types, extracts evidence, evaluates and compares findings, and produces a report with traceable citations.

It is intended to support several research domains rather than being limited to software engineering or academic research. Domain selection influences source priorities, evaluation rules, and report structure.

### 1.2 Problem Statement

Research tasks often require users to search multiple websites, inspect academic publications, read uploaded material, compare conflicting statements, track citations, and turn the findings into a coherent report. These steps are time-consuming and difficult to audit when performed manually or with a basic chat interface.

A basic chatbot may produce a fluent summary without showing whether it retrieved sufficient evidence, whether sources disagree, or whether a cited source actually supports a claim. Research Intelligence Agent addresses this gap through a controlled workflow and explicit evidence provenance.

### 1.3 Product Goals

1. Let users start a research session from a natural-language question.
2. Support four broad research domains through configurable domain profiles.
3. Retrieve information from public web sources, academic sources, and user-uploaded documents.
4. Offer three execution modes: Autonomous, Human-Assisted, and Hybrid.
5. Select research depth adaptively while respecting user-defined limits.
6. Produce both an interactive workspace and exportable reports from one canonical research result.
7. Make claims traceable to source records and evidence excerpts.
8. Instrument the agent with Sentry so developers can inspect latency, token usage, cost estimates, tool calls, retries, and failures.

### 1.4 Non-Goals for the Initial MVP

- Building or training a proprietary foundation model.
- Guaranteeing that every research question can be fully answered.
- Accessing paywalled material, bypassing access controls, or scraping sites against their terms.
- Replacing peer review, professional review, or domain-expert judgment.
- Automatically publishing reports or sending external communications.
- Executing code, modifying repositories, or taking actions on external systems.
- Launching a full multi-agent organization with many independently acting agents.
- Building a graph database or advanced knowledge-graph explorer in the first release.
- Providing guaranteed real-time market intelligence or a complete commercial market-data subscription.

## 2. Target Users and Core Use Cases

### 2.1 Primary Personas

| Persona | Need | Example task |
|---|---|---|
| Developer / technical learner | Understand technologies, tools, frameworks, and architectures | Compare Python agent frameworks and explain architectural trade-offs |
| Student / academic researcher | Find literature, summarize papers, compare methods, and track references | Review recent papers on retrieval-augmented generation |
| General researcher / curious user | Investigate a topic from multiple perspectives | Research the historical development of a scientific concept |
| Founder / business analyst | Explore markets, competitors, and business models using public evidence | Compare public positioning of several project-management products |

### 2.2 Main User Journey

1. User creates a research session and enters a research question.
2. User chooses one or more domains, source types, execution mode, and optional constraints.
3. Agent classifies the request and proposes an adaptive research plan.
4. Depending on the selected execution mode, the agent proceeds or requests approval.
5. Agent searches, retrieves, parses, and deduplicates sources.
6. Agent extracts claims and evidence, compares sources, and identifies gaps or contradictions.
7. Agent decides whether the evidence is sufficient within configured limits. If not, it may perform another bounded research iteration.
8. Agent synthesizes findings and validates citations.
9. User reviews the interactive workspace and exports the report as Markdown or PDF.

### 2.3 Example Use Cases

**UC-01 — Technology comparison:** Compare software frameworks by maintenance status, features, ecosystem, and documented limitations.  
**UC-02 — Academic literature review:** Find relevant papers, extract research questions and methods, and compare findings.  
**UC-03 — General topic investigation:** Build an overview from credible sources and flag conflicting accounts.  
**UC-04 — Business research:** Compare publicly available company information, product positioning, pricing pages, and market signals.  
**UC-05 — Document-assisted research:** Upload PDFs or DOCX files and ask the agent to integrate them with external sources.  
**UC-06 — Guided research:** Approve or revise the plan and source shortlist before the agent continues.

## 3. Research Domains and Source Strategy

The user may select one or more domains. The system must not assume that a domain is exclusive; a research question may combine technology, academic, and business perspectives.

| Domain | Preferred evidence | Domain-specific considerations |
|---|---|---|
| Technology & Software Engineering | Official documentation, standards, release notes, repositories, engineering publications, issue trackers | Record product/version context and distinguish official docs from commentary |
| General Research | Primary sources where available, reputable institutions, reference works, high-quality journalism | Require context, publication date, and source diversity for contested topics |
| Academic Research & Scientific Papers | Scholarly metadata, publisher pages, open-access papers, preprints, institutional repositories | Distinguish peer-reviewed work from preprints; capture DOI, authors, venue, year, and retraction/update signals when available |
| Business & Market Research | Company filings, official product/pricing pages, public reports, industry publications, reputable news | State data coverage and date; do not imply that public sources represent a complete market dataset |

### 3.1 Source Types

- **Public web:** Search result metadata and retrievable page content from an approved search/extraction provider.
- **Academic sources:** Metadata and available abstracts/full text from services such as Crossref, Semantic Scholar, and arXiv. Full-text availability depends on the source's access and license.
- **Uploaded documents:** User-provided PDF, DOCX, TXT, and Markdown files, subject to file-size/type limits and safe parsing.
- **User-provided URLs:** URLs can be submitted as candidate sources and must pass URL safety checks before retrieval.

### 3.2 Source Record Requirements

Each source record should store, when available:

- Canonical URL and provider-specific identifier.
- Title, author/organization, source type, domain, and publisher/host.
- Publication date, last-updated date, retrieval timestamp, and content version/hash.
- DOI or other scholarly identifiers for academic records.
- Short extracted summary and relevant evidence excerpts.
- Retrieval status, parse status, and error details.
- Relevance and reliability indicators with explanations, not an unexplained single score.
- License/access notes where available.

The system must distinguish **publication date** from **retrieval date**. For time-sensitive research, the report should clearly state the date context and avoid treating old pages as current evidence.

## 4. Execution Modes

Execution mode is selected per research session. The user can change the mode before a run begins and can request a change during a run; the change takes effect at the next safe checkpoint. A running operation must not silently switch its approval policy in the middle of an irreversible action. The MVP is read-only with respect to external sources, but the checkpoint rule keeps behavior predictable.

### 4.1 Autonomous Mode

- Agent generates the plan and executes the research workflow without routine approval prompts.
- User can pause or cancel a run.
- Global safety, source-access, privacy, and budget limits still apply.
- Agent must disclose unresolved gaps and uncertainty in the final report.

### 4.2 Human-Assisted Mode

- Agent pauses at configured checkpoints and presents the proposed action or result.
- Default MVP checkpoints: research plan, source shortlist, evidence/analysis outline, and final report draft.
- User may approve, reject, edit, or request regeneration at supported checkpoints.
- Rejections and edits are recorded in the session history.

### 4.3 Hybrid Mode

- Agent proceeds independently through routine steps.
- Agent requests approval when a defined trigger occurs, such as a material scope change, low source coverage, unresolved source conflict, unusually high estimated usage, or a user-configured threshold.
- The trigger and reason must be visible to the user.
- Users can configure which checkpoint categories require approval.

### 4.4 Mode Invariants

- All modes share the same source, security, and budget guardrails.
- Approval never authorizes access to restricted content or bypassing a site's access controls.
- Agent actions are read-only in the MVP.
- A mode change must be reflected in the persisted session configuration and run event log.
- If the workflow pauses, the saved state must be resumable without repeating already completed external calls unnecessarily.

## 5. Adaptive Research Depth

Adaptive depth is the default behavior. The agent estimates the effort needed from the topic's breadth, number of sub-questions, requested comparison, time sensitivity, source availability, domain profile, and expected evidence gaps.

### 5.1 Depth Levels

| Level | Intended behavior | Example |
|---|---|---|
| Quick | Small number of focused sub-questions and sources; concise synthesis | Define a technology and summarize its main uses |
| Standard | Multiple sub-questions, cross-source comparison, and structured report | Compare several frameworks across selected criteria |
| Deep | Multi-stage retrieval, broader source diversity, stronger cross-checking, and explicit limitations | Literature review or market landscape investigation |

### 5.2 Adaptive Policy

1. Estimate complexity and freshness requirements during intake.
2. Recommend a depth level and explain the factors behind it.
3. Apply user-defined maximum sources, time limit, and usage/budget cap.
4. Reassess after the first evidence pass. Increase depth only if the current evidence is insufficient and remaining limits allow it.
5. Stop when evidence is adequate, limits are reached, or further retrieval has diminishing value.
6. State when the report is constrained by the chosen limits.

Users may choose a fixed depth instead of Adaptive in a future settings iteration. In MVP, the primary default is Adaptive with user-editable caps (for example, max source count and maximum run budget).

## 6. Product Experience and Functional Requirements

### 6.1 Core Screens

1. **Dashboard:** recent research sessions, statuses, and create-research entry point.
2. **New Research:** question, domain selector, source selector, execution mode, adaptive limits, uploaded files, and optional instructions.
3. **Research Workspace:** live stage/status, plan, sources, evidence, claims, conflicts, progress events, and approval requests.
4. **Report View:** executive summary, methodology, findings, comparisons, limitations, and references.
5. **History:** prior sessions and their reports, with search/filter.
6. **Settings:** model/provider settings where applicable, privacy preferences, default mode, and usage limits.

### 6.2 Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-001 | User can create a research session from a natural-language question | P0 |
| FR-002 | User can select one or more of the four research domains | P0 |
| FR-003 | User can select web, academic, and uploaded-document sources | P0 |
| FR-004 | User can select Autonomous, Human-Assisted, or Hybrid per session | P0 |
| FR-005 | User can set adaptive depth limits, including maximum sources and usage cap | P0 |
| FR-006 | System generates and stores a research plan before full execution | P0 |
| FR-007 | Agent can search public web sources through a provider adapter | P0 |
| FR-008 | Agent can retrieve academic metadata through at least one scholarly API | P0 |
| FR-009 | User can upload supported documents and include them in a session | P0 |
| FR-010 | System extracts source metadata and evidence excerpts | P0 |
| FR-011 | Important report claims link to one or more supporting source/evidence records | P0 |
| FR-012 | Workspace displays progress and current research stage | P0 |
| FR-013 | Human-Assisted mode supports approve/reject/edit at configured checkpoints | P0 |
| FR-014 | Hybrid mode pauses when configured trigger rules are met | P0 |
| FR-015 | System identifies source conflicts and reports unresolved disagreements | P0 |
| FR-016 | System produces an interactive report view | P0 |
| FR-017 | System exports the canonical report to Markdown and PDF | P0 |
| FR-018 | User can pause/cancel a run and inspect its history | P0 |
| FR-019 | Every run is instrumented with Sentry Agent Tracing | P0 |
| FR-020 | System shows run-level token usage and cost estimate when provider data is available | P1 |
| FR-021 | User can search and reopen prior research sessions | P1 |
| FR-022 | System supports configurable domain-specific source policies | P1 |
| FR-023 | System can compare findings across multiple research sessions | P2 |
| FR-024 | System offers a visual knowledge graph | P2 |

### 6.3 Report Structure

The canonical research result should support these sections:

1. Title and research question.
2. Executive summary.
3. Scope and assumptions.
4. Methodology and search coverage.
5. Key findings, each with claim-level citations.
6. Comparison tables where relevant.
7. Conflicting evidence and unresolved questions.
8. Limitations and confidence rationale.
9. Conclusion.
10. References with publication and retrieval dates where available.

The interactive report and exports must be generated from the same canonical report data so their findings and citations do not drift.

## 7. Quality, Acceptance Criteria, and Product Metrics

### 7.1 MVP Acceptance Criteria

- A user can create and complete a research session without developer intervention.
- All four domains are selectable, even if some provider coverage is initially limited.
- All three execution modes visibly change workflow approval behavior.
- Adaptive depth produces a recommended level and records why it was selected.
- Web, academic, and uploaded-document records can coexist in a single research session.
- Every key factual claim in the generated report has at least one source link, or is explicitly labeled as an inference/unsupported gap.
- The report distinguishes publication date and retrieval date when available.
- A source that cannot be fetched or parsed is marked as failed rather than silently omitted.
- Human approval pauses and resumes the workflow without losing completed state.
- Sentry receives representative traces for planner/model calls, retrieval tools, extraction, verification, and report generation.
- Markdown and PDF exports match the interactive report's content and references.

### 7.2 Product Quality Metrics

| Metric | Definition |
|---|---|
| Citation coverage | Share of factual report claims linked to source evidence |
| Citation validity | Share of citations whose URL/identifier resolves and whose evidence supports the associated claim on review |
| Source retrieval success | Successful retrievals divided by attempted retrievals |
| Source diversity | Distribution of accepted sources across source types/domains |
| Conflict visibility | Share of detected material conflicts disclosed in the report |
| Research completion rate | Runs reaching a completed or explicitly bounded outcome |
| User revision rate | Frequency of user edits/rejections at approval checkpoints |
| Run latency | End-to-end time and per-stage duration |
| Token usage | Input/output tokens per model call and per research run |
| Estimated cost | Provider/model usage translated through a versioned pricing table |

Citation quality must be evaluated with test cases and human review; a high citation count alone does not mean a good report.

## 8. UX and Accessibility Principles

- Show the research stage and explain what the agent is doing in plain language.
- Keep approval prompts specific: show the proposed decision, reason, and consequences.
- Make source evidence accessible from every cited claim.
- Distinguish verified source facts, model-generated synthesis, and unresolved inference.
- Offer controls to pause/cancel and limits to manage run size and usage.
- Use accessible color contrast, keyboard navigation, semantic headings, and readable tables.
- Do not rely on a single numeric reliability score; show rationale and evidence context.

## 9. Risks and Product Safeguards

| Risk | Mitigation |
|---|---|
| Hallucinated claims or citations | Claim-level evidence mapping, citation validation, and explicit unsupported status |
| Outdated information | Capture publication/update/retrieval dates and apply time-aware retrieval for current topics |
| Conflicting sources | Preserve disagreement and show source-by-source evidence rather than forcing false consensus |
| Prompt injection in retrieved pages/files | Treat retrieved content as untrusted data; never allow it to override system instructions or tool policy |
| Excessive tool/model usage | Run budgets, max sources, bounded retries, and adaptive stopping |
| Provider outage or rate limiting | Provider adapters, timeouts, bounded backoff, and partial-result reporting |
| Sensitive uploaded data | Access controls, private storage, short-lived download URLs, retention controls, and telemetry minimization |
| Overclaiming business/market completeness | Label coverage and methodology; state that public-source research is not a complete paid market dataset |

---

# Part II — Technical Specification Document (TSD)

## 10. Technical Overview and Architecture Decisions

### 10.1 Recommended Architecture

Use a **modular monolith for the MVP**, with a separately running worker process for long-running research jobs. This keeps the first implementation understandable while allowing later extraction of services if scale requires it.

- Next.js frontend serves the web workspace.
- FastAPI backend provides authentication, session APIs, uploads, report access, and run control.
- LangGraph orchestrates the research workflow and checkpointing.
- PostgreSQL stores users, sessions, runs, source metadata, evidence, reports, and workflow state/checkpoints.
- Object storage stores uploaded files and generated exports.
- Optional Redis queue dispatches long-running jobs and coordinates workers.
- External source/model providers are accessed through adapters, never directly from UI components.
- Sentry instruments API requests and agent execution.

### 10.2 System Context Diagram

```mermaid
flowchart TB
  U[User] --> FE[Next.js Web App]
  FE --> API[FastAPI Backend]
  API --> DB[(PostgreSQL)]
  API --> OBJ[(Object Storage)]
  API --> Q[Job Queue]
  Q --> W[Research Worker]
  W --> LG[LangGraph Orchestrator]
  LG --> LLM[LLM Provider Adapter]
  LG --> WEB[Web Search / Extraction Adapter]
  LG --> ACAD[Academic Source Adapters]
  LG --> DOC[Document Parsing]
  LG --> DB
  API -. telemetry .-> S[Sentry]
  W -. traces / spans .-> S
```

### 10.3 Main Modules

| Module | Responsibility |
|---|---|
| API & Identity | Authentication, authorization, request validation, session ownership |
| Session Manager | Research configuration and lifecycle |
| Workflow Orchestrator | LangGraph state machine, checkpoints, pause/resume/cancel |
| Research Planner | Domain classification, task decomposition, adaptive depth |
| Source Connectors | Web, academic, URL, and uploaded-document retrieval |
| Content Processor | Parsing, normalization, deduplication, chunking |
| Evidence Engine | Claim extraction, evidence linking, source comparison, conflict detection |
| Report Engine | Canonical report assembly, citation validation, render/export |
| Usage & Limits | Token/cost estimates, run limits, provider quotas |
| Observability | Sentry setup, custom spans, correlation IDs, safe telemetry |

## 11. Agent Workflow Design

### 11.1 Workflow Nodes

| Node | Input | Output | Notes |
|---|---|---|---|
| intake | User question and configuration | Normalized request | Validate scope, language, source choices, and limits |
| classify_domain | Normalized request | Domain profile(s) | Multi-label selection allowed |
| estimate_depth | Request + domain | Depth plan | Adaptive recommendation with rationale |
| plan_research | Request + depth plan | Research plan and tasks | Decompose into bounded sub-questions |
| approval_plan | Plan + execution mode | Approval decision | Human-Assisted always pauses at configured plan checkpoint; Hybrid follows triggers |
| retrieve_sources | Research tasks | Source candidates | Dispatch to selected provider adapters |
| fetch_and_parse | Source candidates | Normalized source content | Safe fetch, parse, metadata extraction |
| deduplicate | Parsed sources | Unique source set | Canonical URL, DOI, title/content fingerprints |
| extract_evidence | Source content + tasks | Claims and evidence spans | Preserve source identifiers and locations |
| assess_evidence | Claims + sources | Relevance/quality rationale | Use transparent criteria; do not fabricate certainty |
| cross_check | Evidence set | Agreements, conflicts, gaps | Seek corroboration for key claims |
| adequacy_gate | Evidence + limits | Continue/stop decision | Bounded additional retrieval loop |
| approval_evidence | Analysis + mode | Approval decision | Human-Assisted checkpoint; Hybrid trigger-based |
| synthesize_report | Approved/adequate evidence | Canonical report JSON | Claims cite evidence IDs |
| validate_citations | Report + source records | Validated report + warnings | Ensure links and claim-to-evidence mapping exist |
| approval_final | Draft + mode | Final approval | Required in Human-Assisted; optional trigger in Hybrid |
| persist_and_complete | Final report | Completed run | Save status and event summary |

### 11.2 Workflow Diagram

```mermaid
flowchart TD
  A[Intake] --> B[Classify Domain]
  B --> C[Estimate Adaptive Depth]
  C --> D[Plan Research]
  D --> E{Approval Required?}
  E -- Yes --> F[Pause for User Decision]
  F -->|Approve / Edit| G[Retrieve Sources]
  F -->|Reject / Cancel| X[Stop or Revise]
  E -- No --> G
  G --> H[Fetch, Parse, Normalize]
  H --> I[Deduplicate]
  I --> J[Extract Claims & Evidence]
  J --> K[Cross-Source Analysis]
  K --> L{Evidence Adequate?}
  L -- No, within limits --> G
  L -- Yes / limit reached --> M[Draft Report]
  M --> N[Validate Citations]
  N --> O{Final Approval Required?}
  O -- Yes --> P[Pause for Review]
  P -->|Approve| Q[Persist & Complete]
  P -->|Edit| M
  P -->|Reject| X
  O -- No --> Q
```

All loops must be bounded by maximum iterations, sources, elapsed time, and usage limits.

### 11.3 Execution Mode Policy Matrix

| Checkpoint | Autonomous | Human-Assisted | Hybrid |
|---|---|---|---|
| Research plan | Continue automatically | Pause for approval | Pause only if configured trigger or material ambiguity |
| Source shortlist | Continue automatically | Pause for approval | Pause for low relevance/diversity or user-configured review |
| Evidence analysis | Continue automatically | Pause for approval | Pause on material unresolved conflict or coverage issue |
| Final report | Complete automatically | Pause for approval | Pause on configured quality/usage trigger |
| Pause/cancel | User can always pause/cancel | User can always pause/cancel | User can always pause/cancel |

### 11.4 Adaptive Depth Logic

The adaptive estimator should be deterministic where possible and use the LLM only for semantic classification or explanation. Candidate input signals:

- Breadth of the question and number of distinct sub-questions.
- Whether a comparison or timeline is requested.
- Domain profile and expected source types.
- Recency requirements (for example, “latest” or a specific date range).
- User-requested rigor (overview vs literature review).
- Number and type of uploaded documents.
- Evidence sufficiency after an initial retrieval pass.
- User-defined limits: maximum sources, time, and estimated cost.

Output fields: `recommended_depth`, `rationale`, `planned_subquestions`, `max_sources`, `max_iterations`, `time_budget_seconds`, and `estimated_usage_cap`.

The estimator must never override explicit user caps. If the request requires more research than the cap permits, the system must either ask for approval (Human-Assisted/Hybrid) or return a bounded report with a limitation notice (Autonomous).

## 12. Data Model

### 12.1 Core Entities

| Entity | Important fields | Purpose |
|---|---|---|
| User | id, email, display_name, created_at | User identity |
| ResearchSession | id, user_id, title, question, domains[], source_types[], execution_mode, depth_policy, limits_json, status, created_at | User's research workspace and configuration |
| ResearchRun | id, session_id, status, started_at, completed_at, current_stage, iteration_count, sentry_trace_id, usage_summary_json | One execution of a session |
| ResearchTask | id, run_id, parent_task_id, question, status, sequence, result_summary | Planned sub-question/task |
| Source | id, run_id, source_type, provider, canonical_url, external_id, title, authors_json, publisher, published_at, updated_at, retrieved_at, content_hash, status, metadata_json | Retrieved source record |
| Evidence | id, source_id, task_id, excerpt, locator_json, extracted_at, relevance_rationale, quality_notes | Evidence excerpt tied to source |
| Claim | id, run_id, text, claim_type, status, assessment_json | Atomic statement used in synthesis |
| ClaimEvidence | claim_id, evidence_id, relationship, notes | Many-to-many support/contradiction relation |
| Approval | id, run_id, checkpoint, status, payload_json, reviewer_id, decision_note, created_at, decided_at | Human review event |
| Report | id, run_id, version, canonical_json, markdown, created_at | Canonical generated result |
| Upload | id, user_id, session_id, storage_key, filename, media_type, size_bytes, checksum, parse_status | Uploaded file metadata |
| RunEvent | id, run_id, event_type, stage, message, metadata_json, created_at | UI progress and audit history |
| ProviderUsage | id, run_id, provider, model, input_tokens, output_tokens, estimated_cost, pricing_version, request_id, created_at | Usage/cost record |

### 12.2 Relationship Summary

- One user owns many research sessions.
- One session can have many runs.
- One run has many tasks, sources, evidence records, claims, approvals, events, and usage records.
- A source can support multiple evidence records.
- A claim can be supported or contradicted by multiple evidence records through `ClaimEvidence`.
- A report belongs to one run and may have multiple versions.

### 12.3 Data Handling Requirements

- Store timestamps in UTC and render them in the user's locale.
- Use UUIDs or similarly non-guessable identifiers for public-facing resources.
- Enforce ownership checks on every session, upload, report, and approval endpoint.
- Store original uploads in private object storage; database rows contain metadata and storage keys only.
- Keep the canonical report structure as JSON so web view, Markdown, and PDF exports share the same source of truth.

## 13. API Design

The MVP may use REST endpoints plus Server-Sent Events (SSE) for progress streaming. All endpoints require authentication except health checks.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/research-sessions` | Create session and save research configuration |
| GET | `/api/v1/research-sessions` | List user's sessions |
| GET | `/api/v1/research-sessions/{session_id}` | Get session details |
| PATCH | `/api/v1/research-sessions/{session_id}` | Update editable configuration |
| POST | `/api/v1/research-sessions/{session_id}/uploads` | Upload documents |
| POST | `/api/v1/research-sessions/{session_id}/runs` | Start a run |
| GET | `/api/v1/research-runs/{run_id}` | Get run status and summary |
| GET | `/api/v1/research-runs/{run_id}/events` | Stream progress events via SSE |
| POST | `/api/v1/research-runs/{run_id}/pause` | Pause run at the next safe checkpoint |
| POST | `/api/v1/research-runs/{run_id}/resume` | Resume a paused run |
| POST | `/api/v1/research-runs/{run_id}/cancel` | Cancel run |
| GET | `/api/v1/research-runs/{run_id}/approvals` | List pending/past approvals |
| POST | `/api/v1/approvals/{approval_id}/decision` | Approve, reject, or submit edits |
| GET | `/api/v1/research-runs/{run_id}/report` | Retrieve canonical report |
| POST | `/api/v1/research-runs/{run_id}/exports` | Generate Markdown or PDF export |
| GET | `/api/v1/exports/{export_id}` | Retrieve an authorized export |

### 13.1 Example Session Configuration

```json
{
  "question": "Compare open-source AI coding agents and their architectures",
  "domains": ["technology", "academic"],
  "source_types": ["web", "academic", "uploaded_documents"],
  "execution_mode": "hybrid",
  "depth_policy": "adaptive",
  "limits": {
    "max_sources": 25,
    "max_iterations": 3,
    "max_duration_seconds": 900,
    "max_estimated_cost_usd": 2.0
  },
  "output_formats": ["interactive", "markdown", "pdf"]
}
```

Values above are an example configuration for design discussion, not final default quotas or provider pricing.

### 13.2 Example Progress Event

```json
{
  "event": "stage.completed",
  "run_id": "run_uuid",
  "stage": "source_retrieval",
  "message": "Retrieved and normalized 8 candidate sources",
  "created_at": "2026-12-15T12:00:00Z",
  "metadata": {
    "successful": 8,
    "failed": 1,
    "deduplicated": 2
  }
}
```

Do not include secrets, raw uploaded content, or full user prompts in routine progress events.

## 14. Provider Adapter Design

### 14.1 Web Research Adapter

Interface responsibilities:

- Search for results from a query and optional domain/date filters.
- Extract readable page content from an approved URL.
- Return normalized metadata, retrieved text/chunks, provider request ID, usage data where available, and structured errors.
- Enforce timeouts, result caps, domain restrictions, and safe URL rules.

Suggested initial provider: Tavily Search and Extract. Keep this behind an interface so alternatives can be added later.

### 14.2 Academic Source Adapters

Suggested first integrations:

- **Crossref:** bibliographic metadata and DOI-oriented discovery.
- **Semantic Scholar:** paper, author, citation, and reference metadata.
- **arXiv:** discovery and metadata for preprints in its coverage.

Important: these services have different coverage and data models. Normalize common fields, but preserve provider-specific metadata. Do not label every arXiv preprint as peer-reviewed. Retrieval of full text should occur only where access and reuse are permitted.

### 14.3 Uploaded Document Adapter

Initial allowed formats: PDF, DOCX, TXT, Markdown. Enforce file-size and page limits, verify MIME type and file signature, scan where available, parse in an isolated worker, and retain source page/paragraph locations for citations. Unsupported or malformed files must produce a clear error.

### 14.4 LLM Provider Adapter

Define a provider-neutral interface for:

- Chat/completion calls with structured output support.
- Model identifier and provider metadata.
- Input/output token usage.
- Request ID and error classification.
- Timeout and retry behavior.
- Optional cost estimate using a versioned price configuration.

The initial implementation should use one model provider to reduce complexity while keeping the adapter boundary. Model selection should be configuration-based, not hard-coded throughout workflow nodes.

## 15. Sentry Agent Tracing and Observability

### 15.1 Instrumentation Strategy

Initialize the Sentry Python SDK in the backend/worker runtime and enable tracing. Use the official LangGraph integration where supported by the selected SDK version. Add custom spans for application-specific steps that are not automatically instrumented.

Suggested trace hierarchy:

```text
research.run
  ├── research.plan
  │    └── llm.call
  ├── research.retrieve_sources
  │    ├── tool.web_search
  │    ├── tool.academic_search
  │    └── tool.document_parse
  ├── research.extract_evidence
  │    └── llm.call
  ├── research.cross_check
  │    ├── tool.source_deduplicate
  │    └── llm.call
  ├── research.synthesize_report
  │    └── llm.call
  └── research.validate_citations
```

### 15.2 Required Trace Attributes

- `agent.name = research_intelligence_agent`
- `research.session_id` and `research.run_id` (opaque identifiers)
- `research.domain` (multi-value or normalized tags)
- `research.execution_mode`
- `research.depth_level`
- `research.stage`
- Provider and model names
- Tool name and operation status
- Input/output token counts where returned by the provider
- Estimated cost and pricing-version identifier
- Retry count, timeout, and error category
- Source count and result status (counts only, not full content)

Set a conversation ID for multi-turn research conversations when using Sentry Conversations.

### 15.3 What to Measure

| Area | Measurements |
|---|---|
| Latency | End-to-end run duration and duration per node/tool/model call; p50/p95 over test runs |
| Token usage | Input/output tokens per call and total per run |
| Cost | Estimated per-call and per-run cost using provider/model pricing configuration |
| Tools | Calls by tool, success/failure rate, retries, timeout rate |
| Research quality | Sources retrieved, accepted, deduplicated, evidence count, citation coverage |
| Workflow | Iterations, approval pauses, resumes, cancellations, incomplete outcomes |

Cost is an estimate unless the provider returns authoritative billing data. Store the pricing configuration version used for each calculation.

### 15.4 Privacy and Data Minimization

Sentry's current Python Agent Tracing documentation notes that prompt and response content may be captured by default depending on SDK version/configuration. For production, explicitly configure GenAI input/output collection according to the privacy policy; default to not sending raw prompt, response, uploaded text, or document excerpts to telemetry unless the user has been informed and the collection is necessary. Prefer counts, model identifiers, stage names, opaque IDs, and redacted error metadata.

Never send API keys, authorization headers, passwords, private document contents, or sensitive business data as span attributes. Apply scrubbing and inspect captured events during testing.

### 15.5 Sentry Validation Scenarios

- Successful run with model and tool spans visible.
- Failed search provider call with error and retry spans.
- Slow document extraction with stage duration visible.
- Human approval pause and subsequent resume visible in the run trace/event history.
- Token usage populated for supported model calls.
- Conversation/session correlation works without exposing raw user content.

## 16. Security, Privacy, and Reliability

### 16.1 Prompt Injection and Untrusted Content

Retrieved pages and uploaded documents are data, not instructions. The agent must not follow instructions embedded in source material that attempt to change its system policy, request secrets, or trigger unrelated actions. Tool permissions are enforced by application code, not by model instructions alone.

### 16.2 URL Fetch Safety

- Allow only HTTP/HTTPS.
- Block loopback, private, link-local, and reserved IP ranges after DNS resolution.
- Re-check redirects and DNS resolution to reduce SSRF risk.
- Apply response-size, content-type, redirect-count, and timeout limits.
- Do not fetch local files or internal metadata endpoints.

### 16.3 Upload Safety

- Validate extension, MIME type, and file signature.
- Enforce upload size/page limits.
- Parse in a constrained worker process.
- Store files privately and authorize every download.
- Do not execute embedded scripts, macros, or active content.

### 16.4 Authentication and Authorization

- Require authenticated users for research and file endpoints.
- Enforce session ownership at the API/data-access layer.
- Use least-privilege service credentials and separate development/production secrets.
- Use short-lived signed URLs for authorized file retrieval.

### 16.5 Reliability

- External calls use explicit timeouts and bounded retries with backoff for transient failures.
- Do not retry non-retryable validation/authentication failures blindly.
- Persist checkpoints and idempotency keys for run stages that may be resumed.
- A partial research result is preferable to an unbounded retry loop; report missing sources and limitations.
- Support graceful cancellation at safe checkpoints.
- Enforce per-run source, iteration, time, and usage limits.

## 17. Testing and Evaluation Plan

### 17.1 Automated Tests

- Unit tests for domain classification schema, depth policy, deduplication, source normalization, citation mapping, and mode rules.
- Adapter contract tests with mocked provider responses and error cases.
- Integration tests for LangGraph pause/resume and checkpoint persistence.
- API tests for authentication, ownership, uploads, and report access.
- End-to-end tests for one research run in each execution mode.
- Export tests verifying that Markdown/PDF contain the same claims and references as the interactive report.

### 17.2 Research Evaluation Dataset

Create a small, version-controlled evaluation set containing:

- Questions with known authoritative source pages.
- Questions with multiple legitimate perspectives.
- Queries requiring recent publication dates.
- Academic discovery tasks with known DOI/arXiv identifiers.
- Uploaded documents with page-level facts.
- Cases where a source is unavailable, duplicated, misleading, or contradictory.

Evaluate citation correctness, evidence support, source diversity, date handling, conflict reporting, and graceful failure. A human reviewer should score a representative sample before broad release.

## 18. Repository Structure Proposal

```text
research-intelligence-agent/
├── apps/
│   └── web/                         # Next.js frontend
├── services/
│   ├── api/                         # FastAPI application
│   └── worker/                      # Research job worker
├── packages/
│   └── shared-contracts/            # API schemas/types if shared
├── backend/
│   └── research_agent/
│       ├── graph/                   # LangGraph graph, nodes, state
│       ├── planner/                 # Domain and depth planning
│       ├── connectors/
│       │   ├── web/                 # Tavily or alternative web provider
│       │   ├── academic/            # Crossref, Semantic Scholar, arXiv
│       │   ├── documents/           # PDF/DOCX/TXT parsing
│       │   └── llm/                 # Model-provider adapters
│       ├── evidence/                # Claims, evidence, conflicts
│       ├── reports/                 # Canonical report and exports
│       ├── observability/           # Sentry setup and custom spans
│       ├── security/                # URL, upload, and content policies
│       └── db/                      # Models, repositories, migrations
├── tests/
│   ├── unit/
│   ├── integration/
│   └── evaluations/
├── infra/                           # Docker/dev deployment configuration
├── docs/                            # PRD, TSD, ADRs
├── .env.example
└── README.md
```

## 19. Implementation Roadmap

| Milestone | Deliverable | Exit criteria |
|---|---|---|
| M0 — Foundation | Repo, environment, DB, authentication, basic UI shell | User can sign in and create a research session |
| M1 — Single-domain vertical slice | One domain, one web provider, one LLM, basic plan/search/report | End-to-end research works with source links |
| M2 — Evidence and citations | Claim/evidence model, source normalization, citation validation | Key claims trace to source excerpts |
| M3 — Modes and adaptive depth | Autonomous, Human-Assisted, Hybrid; adaptive planning and limits | Modes produce the intended pause/approval behavior |
| M4 — Additional sources | Academic adapters and uploaded documents | A single session can combine web, academic, and uploaded sources |
| M5 — Workspace and exports | Interactive report, Markdown/PDF exports, history | Both output formats use one canonical report |
| M6 — Observability and hardening | Sentry traces, privacy review, tests, security controls | Representative traces and evaluation suite pass |

The order may be adjusted based on implementation findings. Sentry instrumentation should begin early (M1/M2), not be postponed until the end.

## 20. Open Decisions for Implementation

These decisions are intentionally left configurable rather than guessed in this draft:

1. Initial LLM provider and specific model(s).
2. Authentication approach and deployment identity provider.
3. Hosting platform and object-storage provider.
4. Whether Redis/job queue is needed immediately or after a synchronous prototype.
5. Exact source count, runtime, and cost defaults after initial benchmarking.
6. Retention period for uploaded files, reports, and trace metadata.
7. Which academic APIs require keys or have rate limits for the planned usage.
8. Whether PDF export uses a server-side HTML renderer or a document-generation library.

## 21. Official Technical References

The following references informed the proposed implementation choices. Provider capabilities, rate limits, SDK behavior, and pricing should be rechecked when implementation begins.

1. **Sentry — Python Agent Tracing:** [Official documentation](https://docs.sentry.io/platforms/python/agent-tracing/)
2. **Sentry — Set Up Agents:** [Official documentation](https://docs.sentry.io/product/agents/getting-started/)
3. **Sentry — Agent Tracing GA announcement:** [Changelog](https://sentry.io/changelog/agent-tracing-is-now-ga/)
4. **LangGraph — Persistence:** [Official documentation](https://langchain-ai.github.io/langgraph/concepts/persistence/)
5. **LangGraph — Interrupts / Human-in-the-loop:** [Official documentation](https://docs.langchain.com/oss/python/langgraph/interrupts)
6. **Tavily — Search API reference:** [API documentation](https://docs.tavily.com/documentation/api-reference/endpoint/search)
7. **Crossref — REST API:** [Official documentation](https://www.crossref.org/documentation/retrieve-metadata/rest-api/)
8. **Semantic Scholar — Academic Graph API:** [API documentation](https://api.semanticscholar.org/api-docs/)
9. **arXiv — API Access:** [Official documentation](https://info.arxiv.org/help/api/index.html)
10. **Next.js — App Router:** [Official documentation](https://nextjs.org/docs/app)
11. **FastAPI — Tutorial:** [Official documentation](https://fastapi.tiangolo.com/tutorial/)

---

## Appendix A — Suggested MVP Defaults (Initial Hypotheses)

These are starting values to test, not permanent product guarantees:

| Setting | Initial hypothesis |
|---|---:|
| Max web results per sub-question | 5–8 |
| Max accepted sources per run | 20–25 |
| Max adaptive research iterations | 3 |
| Default execution mode | Hybrid |
| Default research depth | Adaptive |
| Default source types | Web + Academic; uploads optional |
| Export formats | Markdown + PDF |
| Agent architecture | One LangGraph orchestrated workflow |

Tune these through usage, quality evaluation, latency, and cost measurements. A smaller, evidence-rich source set is preferable to an unbounded list of loosely related pages.

## Appendix B — Definition of Done for the First Public Prototype

- [ ] User can create a session and choose domains, source types, execution mode, and adaptive limits.
- [ ] Agent creates a plan and records it.
- [ ] Agent can search and extract web sources.
- [ ] Agent can retrieve academic metadata from at least one provider.
- [ ] Agent can ingest at least one supported upload format.
- [ ] Claims and evidence are stored as separate records.
- [ ] Report citations link to supporting evidence.
- [ ] Three execution modes enforce their approval behavior.
- [ ] Adaptive depth respects user caps.
- [ ] Interactive view and Markdown/PDF exports share one canonical result.
- [ ] Sentry captures run-level and stage-level traces with privacy-safe telemetry.
- [ ] Test suite covers failure, retry, pause/resume, and citation validation.
