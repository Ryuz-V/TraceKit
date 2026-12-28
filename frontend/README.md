# Research Intelligence Agent — Frontend (Milestone 1)

AI-powered research chat. The mindmap canvas code is kept but not shown. This
milestone ships the complete frontend with local state and mock data. No
backend, no auth, no LLM calls yet — the service interface is the seam for
Milestone 2.

## Quick start

```bash
cd frontend
npm install
npm run dev        # http://localhost:3000
```

Other scripts:

| Command             | What it does                                  |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Dev server with hot reload                    |
| `npm run build`     | Production build                              |
| `npm run start`     | Serve the production build                    |
| `npm run lint`      | ESLint (next/core-web-vitals)                 |
| `npm run typecheck` | `tsc --noEmit`                                |

## Stack

- Next.js 14 (App Router) + React 18 + TypeScript (strict)
- Tailwind CSS (design tokens in `app/globals.css` + `tailwind.config.ts`)
- `@xyflow/react` for the mindmap canvas
- `d3-hierarchy` for tidy tree layout (variable vertical spacing)
- `zustand` + `zundo` for state and undo/redo
- Radix UI (tooltips) + `lucide-react` icons + `next/font` (Inter)

## Architecture

Components never import mock data directly. They read from stores, and stores
call the `ResearchService`. In Milestone 1 a `MockResearchService` implements
the interface locally; in Milestone 2 a FastAPI-backed implementation swaps in
without touching any UI component.

```
frontend/
  app/
    layout.tsx        root layout, Inter font, globals.css
    page.tsx          mounts AppShell + global keyboard shortcuts
    globals.css       design tokens + React Flow dark-theme overrides
  components/
    shell/            AppShell, Sidebar, WorkspaceSelector, TopToolbar,
                      IconRail, SearchDialog
    canvas/           ResearchCanvas, ResearchNode, ResearchEdge,
                      NodeContextMenu(+Items), ZoomControls
    assistant/        ResearchAssistantPanel, ResearchChat,
                      ResearchContextList, ExecutionModeSelector,
                      ModelSelector
    details/          NodePropertiesPanel, CitationViewer
    ui/               primitives (Tooltip, IconBtn, Divider)
  stores/             mindmapStore (zundo undo/redo), uiStore, chatStore
  services/           ResearchService interface + MockResearchService
  lib/                layout, shortcuts, tree, cn, nodeHelpers,
                      useKeyboardShortcuts
  mocks/              sample data (projects, citations, nodes)
  types/              shared TypeScript types
```

## Sample data

All data is clearly marked as sample in `mocks/sample.ts`. The tree is built
around the root topic **Open-Source AI Coding Agents** with seven primary
branches (architectures, frameworks, models, tools, evaluation, limitations,
future). Evidence snippets are original, short paraphrases that reference real,
well-known works (ReAct, SWE-bench, SWE-agent, OpenHands, Aider, LangGraph) so
the tree reads as plausible — but they are **illustrative placeholder text, not
citations of fact**. Do not treat any snippet as a published quote or statistic.

## Keyboard shortcuts

Disabled while typing in an input/textarea. `Esc` closes the context menu, then
exits isolation mode, then deselects.

| Action            | Shortcut        |
| ----------------- | --------------- |
| Add child         | `Tab`           |
| Add sibling       | `Enter`         |
| Duplicate         | `D`             |
| Delete            | `Del` / `Backspace` |
| Toggle collapse   | `Space`         |
| Zoom to node      | `Z`             |
| Isolation mode    | `I`             |
| Toggle bold       | `Ctrl/⌘+B`      |
| Undo              | `Ctrl/⌘+Z`      |
| Redo              | `Ctrl/⌘+Shift+Z` or `Ctrl/⌘+Y` |
