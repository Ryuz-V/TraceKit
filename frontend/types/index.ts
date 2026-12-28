export type NodeType =
  | "topic"
  | "subtopic"
  | "finding"
  | "evidence"
  | "claim"
  | "question"
  | "source"
  | "conclusion";

export type VerificationStatus = "unverified" | "verified" | "disputed";

export type NodeSide = "left" | "right";

export interface ResearchNode {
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
  side?: NodeSide;
  /** Only set after a manual drag. When present the layout must preserve it. */
  position?: { x: number; y: number };
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

export interface Citation {
  id: string;
  title: string;
  authors: string[];
  url?: string;
  publishedAt?: string;
  locator?: string;
  snippet?: string;
}

export type ExecutionMode = "autonomous" | "human-assisted" | "hybrid";

export type ModelId = "claude-sonnet-4" | "claude-opus-5-5" | "gpt-5" | "local";

export interface Project {
  id: string;
  name: string;
  domain: string;
  lastUpdated: string;
  nodeCount: number;
}

export interface Conversation {
  id: string;
  projectId: string;
  title: string;
  messages: Message[];
  createdAt: string;
}

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: "image" | "file";
  dataUrl?: string;
  textContent?: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  attachments?: ChatAttachment[];
  /** True when the reply was produced by the mock service. */
  mock?: boolean;
  toolActivity?: ToolActivity;
  /** Detective-style opening line, written by the app and not by the model. */
  briefing?: string;
  /** Parts of the attached documents the answer was based on, best first. */
  passages?: { source: string; text: string; score: number }[];
}

export type ToolStatus = "running" | "done" | "error";

export interface ToolActivity {
  title: string;
  status: ToolStatus;
  detail?: string;
}

export interface AgentContextItem {
  id: string;
  label: string;
  kind: "node" | "citation" | "selection";
  refId?: string;
}

export interface ChatSendPayload {
  conversationId: string;
  projectId: string;
  text: string;
  context: AgentContextItem[];
  attachments?: ChatAttachment[];
  executionMode: ExecutionMode;
  model: ModelId;
}

export interface ChatSendResult {
  userMessage: Message;
  assistantMessage: Message;
}
