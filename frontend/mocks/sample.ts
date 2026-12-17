import type { Citation, Project, ResearchNode } from "@/types";

/**
 * SAMPLE DATA ONLY.
 * The evidence snippets below are original, short paraphrases written for this
 * demo. They intentionally do not quote real authors verbatim or assert specific
 * published numbers. Real, well-known works and open-source projects are
 * referenced by name so the tree reads as plausible; treat every snippet as
 * illustrative placeholder text, not a citation of fact.
 */

export const SAMPLE_PROJECT_ID = "prj-open-source-coding-agents";

export const sampleProjects: Project[] = [
  {
    id: SAMPLE_PROJECT_ID,
    name: "Open-Source AI Coding Agents",
    domain: "Technology & Software Engineering",
    lastUpdated: "2026-12-15T09:20:00Z",
    nodeCount: 9,
  },
  {
    id: "prj-llm-evolution",
    name: "Evolution of Large Language Models",
    domain: "Academic & Scientific",
    lastUpdated: "2026-12-11T14:05:00Z",
    nodeCount: 7,
  },
  {
    id: "prj-arch",
    name: "Software Architecture Research",
    domain: "Technology & Software Engineering",
    lastUpdated: "2026-12-08T08:40:00Z",
    nodeCount: 5,
  },
  {
    id: "prj-ai-market",
    name: "AI Market Analysis",
    domain: "Business & Market",
    lastUpdated: "2026-12-05T18:30:00Z",
    nodeCount: 6,
  },
  {
    id: "prj-agent-systems",
    name: "Academic Research: Agent Systems",
    domain: "Academic & Scientific",
    lastUpdated: "2026-11-30T11:00:00Z",
    nodeCount: 4,
  },
];

const NOW = "2026-12-15T09:20:00Z";

interface NodeSeed {
  id: string;
  parentId: string | null;
  order: number;
  type: ResearchNode["type"];
  title: string;
  description?: string;
  evidence?: string[];
  citationIds?: string[];
  confidence?: number;
  verificationStatus?: ResearchNode["verificationStatus"];
  color?: string;
  bold?: boolean;
  collapsed?: boolean;
  side?: "left" | "right";
  position?: { x: number; y: number };
}

function node(seed: NodeSeed): ResearchNode {
  return {
    id: seed.id,
    projectId: SAMPLE_PROJECT_ID,
    parentId: seed.parentId,
    order: seed.order,
    type: seed.type,
    title: seed.title,
    description: seed.description,
    evidence: seed.evidence ?? [],
    citationIds: seed.citationIds ?? [],
    confidence: seed.confidence,
    verificationStatus: seed.verificationStatus ?? "unverified",
    color: seed.color,
    bold: seed.bold,
    collapsed: seed.collapsed ?? false,
    side: seed.side,
    position: seed.position,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

export const sampleCitations: Citation[] = [
  {
    id: "cite-react",
    title: "ReAct: Synergizing Reasoning and Acting in Language Models",
    authors: ["Yao et al."],
    url: "https://arxiv.org/abs/2210.03629",
    publishedAt: "2022",
    locator: "Sec. 3",
    snippet:
      "Illustrative sample note: pairs chain-of-thought-style reasoning steps with a grounded action loop so a model can think and act on the environment.",
  },
  {
    id: "cite-swebench",
    title: "SWE-bench: Can Language Models Resolve Real-World GitHub Issues?",
    authors: ["Jimenez et al."],
    url: "https://arxiv.org/abs/2310.01308",
    publishedAt: "2023",
    locator: "Sec. 5",
    snippet:
      "Illustrative sample note: frames real GitHub issue resolution as a benchmark for measuring autonomous coding capability.",
  },
  {
    id: "cite-sweagent",
    title: "SWE-agent: Agent-Computer Interfaces for Automated Software Engineering",
    authors: ["Yang et al."],
    url: "https://arxiv.org/abs/2405.15743",
    publishedAt: "2024",
    locator: "Sec. 4",
    snippet:
      "Illustrative sample note: explores the role of the agent-to-computer interface in how a coding agent perceives and edits a repository.",
  },
  {
    id: "cite-openhands",
    title: "OpenHands: An Open Platform for AI Software Development Agents",
    authors: ["Xie et al."],
    url: "https://arxiv.org/abs/2407.16101",
    publishedAt: "2024",
    locator: "Sec. 2",
    snippet:
      "Illustrative sample note: describes an open platform plus a coding agent designed for software engineering tasks with a sandboxed runtime.",
  },
  {
    id: "cite-aider",
    title: "Aider: Practical AI-Paired Programming in the Terminal",
    authors: ["McAuliffe"],
    url: "https://aider.chat",
    publishedAt: "2023",
    locator: "docs",
    snippet:
      "Illustrative sample note: documents a terminal-based coding assistant that pairs a language model with a code editor workflow.",
  },
  {
    id: "cite-langgraph",
    title: "LangGraph: Multi-Actor Applications with LLMs (documentation)",
    authors: ["LangChain Team"],
    url: "https://langchain-ai.github.io/langgraph/",
    publishedAt: "2024",
    locator: "concepts",
    snippet:
      "Illustrative sample note: documentation describing graph-based agent orchestration with persistent state and checkpointing.",
  },
  {
    id: "cite-crewai",
    title: "CrewAI: Framework for Coordinating Specialized AI Agents",
    authors: ["CrewAI"],
    url: "https://www.crewai.com",
    publishedAt: "2024",
    locator: "docs",
    snippet:
      "Illustrative sample note: documentation describing roles, crews and process coordination among specialized agents.",
  },
  {
    id: "cite-tavily",
    title: "Tavily Search API Reference",
    authors: ["Tavily"],
    url: "https://docs.tavily.com",
    publishedAt: "2024",
    locator: "api",
    snippet:
      "Illustrative sample note: API reference for web search and content extraction used by retrieval pipelines.",
  },
  {
    id: "cite-sentry",
    title: "Sentry Agent Tracing Documentation",
    authors: ["Sentry"],
    url: "https://docs.sentry.io/platforms/python/agent-tracing/",
    publishedAt: "2025",
    locator: "guide",
    snippet:
      "Illustrative sample note: documentation on tracing agent workflows, model and tool calls, and custom spans.",
  },
  {
    id: "cite-rag",
    title: "Retrieval-Augmented Generation (RAG) overview",
    authors: ["Survey note"],
    url: "https://arxiv.org/abs/2005.11408",
    publishedAt: "2020",
    locator: "Sec. 2",
    snippet:
      "Illustrative sample note: explains combining a parametric generator with a retrieval system grounded on external text.",
  },
];


export const sampleNodes: ResearchNode[] = [
  node({
    id: "root",
    parentId: null,
    order: 0,
    type: "topic",
    title: "Open-Source AI Coding Agents",
    bold: true,
    confidence: 0.9,
    verificationStatus: "verified",
  }),
  node({
    id: "b-arch",
    parentId: "root",
    order: 0,
    type: "subtopic",
    title: "Agent Architectures",
    side: "left",
    confidence: 0.8,
    verificationStatus: "verified",
  }),
  node({
    id: "b-frameworks",
    parentId: "root",
    order: 1,
    type: "subtopic",
    title: "Frameworks & Ecosystem",
    side: "right",
    confidence: 0.85,
    verificationStatus: "verified",
  }),
  node({
    id: "b-models",
    parentId: "root",
    order: 2,
    type: "subtopic",
    title: "Underlying Models",
    side: "left",
    confidence: 0.8,
    verificationStatus: "verified",
  }),
  node({
    id: "b-tools",
    parentId: "root",
    order: 3,
    type: "subtopic",
    title: "Tools & Capabilities",
    side: "right",
    confidence: 0.8,
    verificationStatus: "verified",
  }),
  node({
    id: "b-eval",
    parentId: "root",
    order: 4,
    type: "subtopic",
    title: "Evaluation & Performance",
    side: "left",
    confidence: 0.75,
    verificationStatus: "verified",
  }),
  node({
    id: "b-limit",
    parentId: "root",
    order: 5,
    type: "subtopic",
    title: "Limitations & Challenges",
    side: "right",
    confidence: 0.75,
    verificationStatus: "verified",
  }),
  node({
    id: "b-future",
    parentId: "root",
    order: 6,
    type: "subtopic",
    title: "Future Developments",
    side: "right",
    confidence: 0.7,
    verificationStatus: "unverified",
  }),
  // ===== Agent Architectures =====
  node({
    id: "arch-react",
    parentId: "b-arch",
    order: 0,
    type: "finding",
    title: "Reasoning + Acting Loops (ReAct)",
    description:
      "A common pattern interleaves internal reasoning steps with tool calls, letting the agent plan and react to observations.",
    evidence: [
      "Interleaving thought and action improves grounding versus pure chain-of-thought.",
    ],
    citationIds: ["cite-react"],
    confidence: 0.85,
    verificationStatus: "verified",
  }),
  node({
    id: "arch-reflexion",
    parentId: "b-arch",
    order: 1,
    type: "finding",
    title: "Self-Reflection Loops",
    description:
      "Some agents store verbal self-feedback between attempts, revising actions after failures.",
    evidence: ["Self-critique after each attempt can reduce repeated failures."],
    citationIds: ["cite-sweagent"],
    confidence: 0.7,
    verificationStatus: "unverified",
  }),
  node({
    id: "arch-planner",
    parentId: "b-arch",
    order: 2,
    type: "finding",
    title: "Planner / Executor Split",
    description:
      "Separating a planning model from an execution model is used to keep long-horizon goals coherent.",
    evidence: ["A dedicated planner helps when tasks exceed a single context window."],
    citationIds: ["cite-langgraph"],
    confidence: 0.75,
    verificationStatus: "verified",
  }),
  node({
    id: "arch-aci",
    parentId: "b-arch",
    order: 3,
    type: "claim",
    title: "Agent-Computer Interface Matters",
    description:
      "How the agent perceives and edits files — the ACI — is argued to be as important as the model itself.",
    evidence: ["A well-designed ACI shapes what the agent can reliably do in a repo."],
    citationIds: ["cite-sweagent"],
    confidence: 0.8,
    verificationStatus: "verified",
  }),
  node({
    id: "arch-mem",
    parentId: "b-arch",
    order: 5,
    type: "question",
    title: "Memory Across Sessions",
    description:
      "How should an agent remember conventions and past decisions across long coding sessions?",
    confidence: 0.5,
    verificationStatus: "unverified",
  }),
  // ===== Frameworks & Ecosystem =====
  node({
    id: "fw-openhands",
    parentId: "b-frameworks",
    order: 0,
    type: "finding",
    title: "OpenHands Platform",
    description:
      "An open platform with a coding agent, sandboxed runtime and extension points for tools.",
    evidence: ["Sandboxing keeps generated commands isolated from the host system."],
    citationIds: ["cite-openhands"],
    confidence: 0.85,
    verificationStatus: "verified",
    color: "#2F9E6E",
  }),
  node({
    id: "fw-aider",
    parentId: "b-frameworks",
    order: 1,
    type: "finding",
    title: "Aider Terminal Workflow",
    description:
      "A terminal pairing model that edits real files and commits to git, emphasizing a tight editor loop.",
    evidence: ["File diffs are shown and committed, keeping changes reviewable."],
    citationIds: ["cite-aider"],
    confidence: 0.8,
    verificationStatus: "verified",
  }),
  node({
    id: "fw-langgraph",
    parentId: "b-frameworks",
    order: 2,
    type: "finding",
    title: "LangGraph Orchestration",
    description:
      "Graph-based orchestration with persistent state and checkpointing for longer agent workflows.",
    evidence: ["Checkpointing supports pause/resume across a long-running run."],
    citationIds: ["cite-langgraph"],
    confidence: 0.8,
    verificationStatus: "verified",
  }),
  node({
    id: "fw-crew",
    parentId: "b-frameworks",
    order: 3,
    type: "finding",
    title: "CrewAI Coordination",
    description:
      "Role-based coordination of specialized agents with a process and tool registry.",
    evidence: ["Crews compose agents around shared goals with defined handoffs."],
    citationIds: ["cite-crewai"],
    confidence: 0.7,
    verificationStatus: "verified",
  }),
  node({
    id: "fw-compat",
    parentId: "b-frameworks",
    order: 4,
    type: "claim",
    title: "Ecosystem Interop Is Young",
    description:
      "Tool, model and context formats still vary between frameworks, limiting portability.",
    evidence: ["Agents rarely move cleanly between frameworks today."],
    confidence: 0.6,
    verificationStatus: "disputed",
  }),
  // ===== Underlying Models =====
  node({
    id: "mod-code",
    parentId: "b-models",
    order: 0,
    type: "finding",
    title: "Code-Specialized Backbones",
    description:
      "Agents pair a strong general model with code-tuned capabilities for editing and reasoning.",
    evidence: ["Editing quality tracks the underlying code model's capability."],
    citationIds: ["cite-sweagent"],
    confidence: 0.8,
    verificationStatus: "verified",
  }),
  node({
    id: "mod-context",
    parentId: "b-models",
    order: 1,
    type: "finding",
    title: "Long-Context Trade-offs",
    description:
      "Larger context helps hold a repo together but is slower and more expensive.",
    evidence: ["Context size and retrieval quality interact on large codebases."],
    citationIds: ["cite-rag"],
    confidence: 0.7,
    verificationStatus: "verified",
  }),
  node({
    id: "mod-rag",
    parentId: "b-models",
    order: 2,
    type: "finding",
    title: "Retrieval Grounding",
    description:
      "RAG lets an agent ground edits in relevant files and docs rather than memorized code.",
    evidence: ["Grounded retrieval reduces hallucinated identifiers."],
    citationIds: ["cite-rag"],
    confidence: 0.75,
    verificationStatus: "verified",
  }),
  node({
    id: "mod-local",
    parentId: "b-models",
    order: 3,
    type: "question",
    title: "Local / Open-Weight Models",
    description:
      "How capable are open-weight models for the full loop of planning, editing and testing?",
    confidence: 0.5,
    verificationStatus: "unverified",
  }),
  // ===== Tools & Capabilities =====
  node({
    id: "tool-shell",
    parentId: "b-tools",
    order: 0,
    type: "finding",
    title: "Terminal & Test Execution",
    description:
      "Running builds, tests and linters gives the agent fast, concrete feedback.",
    evidence: ["A test-verify loop is a core capability of coding agents."],
    citationIds: ["cite-openhands", "cite-aider"],
    confidence: 0.85,
    verificationStatus: "verified",
  }),
  node({
    id: "tool-editor",
    parentId: "b-tools",
    order: 1,
    type: "finding",
    title: "File Editing Primitives",
    description: "Patch/diff-based editing keeps changes minimal and reviewable.",
    evidence: ["Minimal diffs are easier for a human to audit."],
    citationIds: ["cite-aider"],
    confidence: 0.8,
    verificationStatus: "verified",
  }),
  node({
    id: "tool-search",
    parentId: "b-tools",
    order: 2,
    type: "finding",
    title: "Code & Web Retrieval Tools",
    description:
      "Repository search and web search extend an agent beyond a session's context.",
    evidence: ["Tool-driven retrieval complements long context."],
    citationIds: ["cite-tavily"],
    confidence: 0.75,
    verificationStatus: "verified",
  }),
  node({
    id: "tool-sandbox",
    parentId: "b-tools",
    order: 3,
    type: "claim",
    title: "Sandboxed Execution",
    description:
      "Isolation is expected so generated commands cannot damage the host.",
    evidence: ["Sandboxing is a baseline safety control for agent tooling."],
    citationIds: ["cite-openhands"],
    confidence: 0.85,
    verificationStatus: "verified",
  }),
  // ===== Evaluation & Performance =====
  node({
    id: "eval-swebench",
    parentId: "b-eval",
    order: 0,
    type: "finding",
    title: "Real-Issue Benchmarks",
    description:
      "Benchmarks built from real repository issues measure autonomous issue resolution.",
    evidence: ["Issue-resolution benchmarks track progress of coding agents."],
    citationIds: ["cite-swebench"],
    confidence: 0.85,
    verificationStatus: "verified",
    color: "#2F9E6E",
  }),
  node({
    id: "eval-metrics",
    parentId: "b-eval",
    order: 1,
    type: "question",
    title: "Which Metrics Matter?",
    description:
      "Beyond pass-rate: cost, latency, safety and human effort to review the change.",
    confidence: 0.5,
    verificationStatus: "unverified",
  }),
  node({
    id: "eval-gap",
    parentId: "b-eval",
    order: 2,
    type: "claim",
    title: "Benchmark-to-Real Gap",
    description:
      "Benchmark scores may not fully predict performance on a team's own codebase.",
    evidence: ["Translating benchmark gains to production tasks remains open."],
    confidence: 0.6,
    verificationStatus: "disputed",
  }),
  node({
    id: "eval-obs",
    parentId: "b-eval",
    order: 3,
    type: "finding",
    title: "Observability of Runs",
    description:
      "Tracing tools and model calls helps diagnose why an agent failed a task.",
    evidence: ["Agent tracing surfaces latency, retries and failures."],
    citationIds: ["cite-sentry"],
    confidence: 0.7,
    verificationStatus: "verified",
  }),
  // ===== Limitations & Challenges =====
  node({
    id: "lim-halluc",
    parentId: "b-limit",
    order: 0,
    type: "finding",
    title: "Hallucinated Edits",
    description:
      "Agents can produce plausible but incorrect identifiers, imports and behavior.",
    evidence: ["Even grounded agents occasionally invent symbols that do not exist."],
    citationIds: ["cite-sweagent"],
    confidence: 0.8,
    verificationStatus: "verified",
  }),
  node({
    id: "lim-long",
    parentId: "b-limit",
    order: 1,
    type: "finding",
    title: "Long-Horizon Consistency",
    description: "Keeping multi-step plans coherent over many edits is hard.",
    evidence: ["Errors accumulate across a long editing sequence."],
    confidence: 0.7,
    verificationStatus: "verified",
  }),
  node({
    id: "lim-safe",
    parentId: "b-limit",
    order: 2,
    type: "claim",
    title: "Safety of Autonomy",
    description: "Broader tool access raises the stakes of a bad autonomous action.",
    evidence: ["Safety controls must grow as tool access grows."],
    citationIds: ["cite-openhands"],
    confidence: 0.8,
    verificationStatus: "verified",
  }),
  node({
    id: "lim-verify",
    parentId: "b-limit",
    order: 3,
    type: "question",
    title: "Verifying the Output",
    description: "How do humans efficiently verify an agent's changes at scale?",
    confidence: 0.5,
    verificationStatus: "unverified",
  }),
  node({
    id: "lim-cost",
    parentId: "b-limit",
    order: 4,
    type: "question",
    title: "Cost & Latency",
    description: "Large models and long loops are expensive and slow for routine work.",
    confidence: 0.5,
    verificationStatus: "unverified",
  }),
  // ===== Future Developments =====
  node({
    id: "fut-autonomy",
    parentId: "b-future",
    order: 0,
    type: "claim",
    title: "More Autonomy, More Review Tooling",
    description:
      "As capability grows, expect richer human review and approval surfaces.",
    evidence: ["Human-assisted checkpoints likely become a standard pattern."],
    confidence: 0.6,
    verificationStatus: "unverified",
  }),
  node({
    id: "fut-special",
    parentId: "b-future",
    order: 1,
    type: "question",
    title: "Specialized Coding Models",
    description:
      "Will purpose-built coding models outdrive general models on the agent loop?",
    confidence: 0.4,
    verificationStatus: "unverified",
  }),
  node({
    id: "fut-std",
    parentId: "b-future",
    order: 2,
    type: "question",
    title: "Standardized Tool Interfaces",
    description:
      "Common agent-tool interfaces could improve cross-framework portability.",
    confidence: 0.4,
    verificationStatus: "unverified",
  }),
  node({
    id: "fut-sources",
    parentId: "b-future",
    order: 3,
    type: "source",
    title: "Primary Sources to Watch",
    description: "Track the open projects and benchmark suites cited in this tree.",
    citationIds: [
      "cite-swebench",
      "cite-sweagent",
      "cite-openhands",
      "cite-aider",
      "cite-langgraph",
    ],
    confidence: 0.7,
    verificationStatus: "verified",
  }),
];

