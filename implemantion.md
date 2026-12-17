# Build Research Intelligence Agent: Frontend UI (Milestone 1)

Act as a senior frontend engineer and product UI/UX designer.

Build the frontend for **Research Intelligence Agent**, an AI-powered research workspace centered on an interactive mindmap. The attached screenshot is the primary visual reference. Match its layout, density, proportions and interaction patterns, but use an original identity. Do not copy the Agent Bayes name, logo or content.

Read `IMPLEMENTATION_PLAN.md` first if it is available. This brief covers **Milestone 1 only**.

## 1. Scope

**Build now:** complete frontend with local state and mock data.

**Do not build yet:** FastAPI endpoints, LangGraph workflows, Tavily search, LLM calls, Supabase, Sentry, authentication. Prepare clean interfaces so these can be connected later without rewriting UI components.

## 2. Product Context

The agent investigates a topic, gathers sources, analyzes evidence, finds relationships and generates structured reports.

- Research domains: Technology & Software Engineering, General, Academic & Scientific, Business & Market
- Execution modes: Autonomous, Human-Assisted, Hybrid

## 3. Technology Stack

Full product:

| Layer | Technology |
|---|---|
| Frontend | React via Next.js (App Router), TypeScript |
| Backend API | Python, FastAPI |
| Agent orchestration | LangGraph |
| Web search | Tavily |
| Planning, extraction, analysis | LLM provider (configurable) |
| Database | Supabase (Postgres) |
| Tracing and observability | Sentry |

Used in this milestone:

- Next.js, React, TypeScript (strict), Tailwind CSS
- `@xyflow/react` for the canvas
- `d3-flextree` for tree layout with variable node heights
- `zustand` + `zundo` for state and undo/redo
- Radix UI for menus, dropdowns, tooltips, dialogs
- `lucide-react` for icons, Inter via `next/font`

Inspect the existing project first. Reuse its configuration and dependencies. Put the frontend in `frontend/`; reserve `backend/` for later.

## 4. Layout

Desktop first, optimized for 1440px and 1920px. Four columns, as in the screenshot:

```
┌────────────┬──────────────────────────────┬──────────────┬────┐
│            │ Top toolbar (full width)                         │
│  Sidebar   ├──────────────────────────────┬──────────────┬────┤
│  260-330px │                              │  Assistant   │Icon│
│            │       Mindmap canvas         │  380-470px   │rail│
│            │          (flexible)          │              │56px│
└────────────┴──────────────────────────────┴──────────────┴────┘
```

### A. Left sidebar
- Logo + "Research Intelligence"
- Navigation: Projects, Knowledge Bases, Research Sources, Research Reports
- Workspace selector dropdown
- Full-width blue **+ New Research** button
- Scrollable project list (title + date): Open-Source AI Coding Agents, Evolution of Large Language Models, Software Architecture Research, AI Market Analysis, Academic Research: Agent Systems
- Bottom: user profile with workspace settings dropdown

### B. Top toolbar
Project title, last updated, search (`Cmd/Ctrl+K`), keyboard shortcuts button, sync status pill, undo, preview, redo, save, share, zoom out, zoom %, zoom in, fit to screen, fullscreen. Compact icon buttons with tooltips.

### C. Mindmap canvas
This is the most important part.

- Root in the center, branches split **left and right**
- Automatic tree layout with no overlapping nodes
- Nodes are **text sitting on a thin connector line, not cards**. No filled box by default
- Topic nodes: short labels at branch points
- Finding/evidence nodes: 2-4 lines of text, max width about 400px, muted green underline, small green citation chip (`Author Year: page`)
- Selected node: subtle blue background
- Curved bezier edges, 1-1.5px
- Pan, zoom, drag, collapse/expand, minimap (toggleable)
- A manually dragged node keeps its position until the user chooses "Re-layout"

### D. Assistant panel
- Header: back button, conversation title
- Selected node context and AI insight
- Conversation: assistant text rendered directly on the panel (no chat bubble), user messages in a subtle surface
- Collapsible tool-activity cards, e.g. "Applying mindmap edits" with a status icon
- Suggested follow-ups as chevron rows: expand branch, find academic sources, verify claim, compare findings, find contradictory evidence
- Composer box: removable context items, multiline input, attach context, execution mode selector, model selector, send

### E. Right icon rail
Vertical icons that switch or toggle the panel: Chat, Assistant Settings, Citations, Edit/Properties, Sources, Tags. Show a count badge on Citations. Clicking the active icon collapses the panel.

## 5. Sample Data

Root: **Open-Source AI Coding Agents**

Primary branches: Agent Architectures, Frameworks & Ecosystem, Underlying Models, Tools & Capabilities, Evaluation & Performance, Limitations & Challenges, Future Developments.

Create 3-6 children per branch (60-90 nodes total) with realistic findings, evidence summaries, sources and dates. Use real, well-known sources where possible (ReAct, SWE-bench, SWE-agent, OpenHands, Aider). Mark all data as sample data in the code and do not invent quotations or statistics attributed to real authors.

## 6. Data Model

```ts
type NodeType =
  | "topic" | "subtopic" | "finding" | "evidence"
  | "claim" | "question" | "source" | "conclusion";

type VerificationStatus = "unverified" | "verified" | "disputed";

interface ResearchNode {
  id: string;
  projectId: string;
  parentId: string | null;
  order: number;
  type: NodeType;
  title: string;
  description?: string;
  evidence: string[];
  citationIds: string[];
  confidence?: number; // 0..1
  verificationStatus: VerificationStatus;
  color?: string;
  bold?: boolean;
  collapsed: boolean;
  side?: "left" | "right";
  position?: { x: number; y: number }; // only set after manual drag
  createdAt: string; // ISO 8601
  updatedAt: string;
}

interface Citation {
  id: string;
  title: string;
  authors: string[];
  url?: string;
  publishedAt?: string;
  locator?: string;
  snippet?: string;
}
```

Derive React Flow nodes and edges from `ResearchNode[]`. The research tree is the single source of truth. Also define interfaces for `Project`, `Conversation` and `Message`.

## 7. Context Menu

Right-click a node:

| Group | Action | Shortcut |
|---|---|---|
| Edit | Edit Node | F2 |
| | Toggle Bold | Ctrl+B |
| | Change Node Color (6 inline swatches + Clear) | |
| Structure | Add Child | Tab |
| | Add Sibling | Enter |
| | Duplicate | D |
| AI | AI Verify Selected Node | F3 |
| | Add to Agent Context | A |
| View | Toggle Collapse | Space |
| | Zoom to Node | Z |
| | Enter Isolation Mode | I |
| Danger | Delete | Del |
| Info | Properties | |
| | Citations | |

Rules:
- Shortcuts are disabled while typing in an input or textarea
- The root cannot be deleted or given a sibling
- Deleting a node with children asks for confirmation
- `Esc` closes the menu, then exits isolation mode, then deselects
- The menu stays inside the viewport

## 8. Design Tokens

| Token | Value |
|---|---|
| App / canvas background | `#171717` |
| Sidebar | `#202020` |
| Toolbar | `#1D1D1D` |
| Panel | `#1C1C1C` |
| Menu / composer surface | `#222222` |
| Border | `#303030` |
| Primary text | `#E5E7EB` |
| Secondary text | `#9CA3AF` |
| Accent | `#3B82F6` |
| Evidence line and chip | `#2F9E6E` |

Font: Inter. UI text 13-15px, node text 12-13px, radius 6-10px. No heavy gradients, no glassmorphism, no oversized cards.

## 9. Architecture

```
frontend/
  app/
  components/
    shell/       AppShell, Sidebar, WorkspaceSelector, ProjectList, TopToolbar, IconRail
    canvas/      ResearchCanvas, ResearchNode, ResearchEdge, NodeContextMenu, ZoomControls
    assistant/   ResearchAssistantPanel, ResearchChat, ResearchContextList, ExecutionModeSelector
    details/     NodePropertiesPanel, CitationViewer
  stores/        mindmap, ui, chat
  services/      ResearchService interface + MockResearchService
  lib/           layout, shortcuts, tree utils
  mocks/
  types/
```

Components never import mock data directly. They read from stores, and stores call `ResearchService`. In Milestone 2 only the service implementation changes.

## 10. Responsive Behavior

- `>= 1440px`: all columns visible
- `1024-1439px`: sidebar collapses to icons, assistant panel is a drawer
- `< 1024px`: sidebar and assistant are both drawers, canvas is full width

## 11. Acceptance Criteria

- [ ] Select and deselect nodes
- [ ] Drag and reposition nodes
- [ ] Pan, zoom, fit to screen, fullscreen
- [ ] Collapse and expand branches
- [ ] Add child and sibling
- [ ] Edit title and description
- [ ] Delete and duplicate (including subtree)
- [ ] Undo and redo every tree change
- [ ] Open and close the assistant panel
- [ ] All context menu actions respond
- [ ] Search finds a node, expands its ancestors and centers it
- [ ] Switch between the three execution modes
- [ ] Send a message and get a mock reply clearly labeled **Mock response**
- [ ] Add and remove agent context items
- [ ] View mock citation details
- [ ] `npm run lint` and `npm run build` pass

## 12. Working Method

1. Inspect the existing project and report what you found.
2. Propose the file plan.
3. Build in order: shell, canvas, node interactions, context menu, assistant, responsive polish.
4. Compare the result against the screenshot at 1920x1080 and fix visual differences.
5. Run through every acceptance criterion and report anything unfinished.