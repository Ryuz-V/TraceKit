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
import { MockResearchService } from "./mockResearchService";
import type { ResearchService } from "./researchService";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/**
 * FastAPI + LangGraph + Ollama-backed ResearchService for chat,
 * while keeping project/node/citation reads on the local sample data.
 */
export class ApiResearchService implements ResearchService {
  private readonly fallback = new MockResearchService();

  listProjects(): Promise<Project[]> {
    return this.fallback.listProjects();
  }

  getProject(id: string): Promise<Project> {
    return this.fallback.getProject(id);
  }

  getNodes(projectId: string): Promise<ResearchNode[]> {
    return this.fallback.getNodes(projectId);
  }

  getCitations(projectId: string): Promise<Citation[]> {
    return this.fallback.getCitations(projectId);
  }

  async sendChat(input: {
    projectId: string;
    conversationId: string;
    text: string;
    context: AgentContextItem[];
    attachments?: ChatAttachment[];
    executionMode: ExecutionMode;
    model: ModelId;
  }): Promise<{ user: Message; assistant: Message }> {
    const res = await fetch(`${API_BASE_URL}/api/v1/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });

    if (!res.ok) {
      let detail = "";
      try {
        const body = await res.json();
        detail = body?.detail ?? JSON.stringify(body);
      } catch {
        detail = await res.text();
      }
      throw new Error(`Backend error (${res.status}): ${detail}`);
    }

    return res.json();
  }
}

export const researchService = new ApiResearchService();

