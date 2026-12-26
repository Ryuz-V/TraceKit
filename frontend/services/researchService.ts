import type {
  AgentContextItem,
  ChatAttachment,
  Citation,
  ExecutionMode,
  Message,
  ModelId,
  Project,
  ResearchNode,
} from "@/types";

/**
 * ResearchService is the seam between the UI and the data source.
 * Components and stores never touch mock data directly; they call these
 * methods. In Milestone 1 a MockResearchService implements them locally; in
 * Milestone 2 a FastAPI-backed implementation swaps in behind the same
 * interface without changing any UI component.
 */
export interface ResearchService {
  listProjects(): Promise<Project[]>;
  getProject(id: string): Promise<Project>;
  getNodes(projectId: string): Promise<ResearchNode[]>;
  getCitations(projectId: string): Promise<Citation[]>;
  /**
   * Sends a chat message and returns the user echo plus a mock assistant reply.
   * The mock reply is always labeled so the UI can surface "Mock response".
   */
  sendChat(input: {
    projectId: string;
    conversationId: string;
    text: string;
    context: AgentContextItem[];
    attachments?: ChatAttachment[];
    executionMode: ExecutionMode;
    model: ModelId;
  }): Promise<{ user: Message; assistant: Message }>;
}

export type { ExecutionMode, ModelId };
