import type {
  Citation,
  ExecutionMode,
  Message,
  ModelId,
  Project,
  ResearchNode,
  AgentContextItem,
} from "@/types";
import { ResearchService } from "./researchService";
import {
  SAMPLE_PROJECT_ID,
  sampleCitations,
  sampleNodes,
  sampleProjects,
} from "@/mocks/sample";

const MODE_LABEL: Record<ExecutionMode, string> = {
  autonomous: "Autonomous",
  "human-assisted": "Human-Assisted",
  hybrid: "Hybrid",
};

const MODEL_LABEL: Record<ModelId, string> = {
  "claude-sonnet-4": "Claude Sonnet 4",
  "claude-opus-5-5": "Claude Opus 5.5",
  "gpt-5": "GPT-5",
  local: "Local model",
};

/** Local, mock-backed implementation of the ResearchService. */
export class MockResearchService implements ResearchService {
  async listProjects(): Promise<Project[]> {
    return sampleProjects;
  }

  async getProject(id: string): Promise<Project> {
    const found = sampleProjects.find((p) => p.id === id);
    if (found) return found;
    return sampleProjects[0];
  }

  async getNodes(projectId: string): Promise<ResearchNode[]> {
    // Only the sample project has node data in Milestone 1.
    return projectId === SAMPLE_PROJECT_ID
      ? sampleNodes.map((n) => ({ ...n }))
      : [];
  }

  async getCitations(projectId: string): Promise<Citation[]> {
    return projectId === SAMPLE_PROJECT_ID
      ? sampleCitations.map((c) => ({ ...c }))
      : [];
  }

  async sendChat(input: {
    projectId: string;
    conversationId: string;
    text: string;
    context: AgentContextItem[];
    executionMode: ExecutionMode;
    model: ModelId;
  }): Promise<{ user: Message; assistant: Message }> {
    const now = new Date().toISOString();
    const user: Message = {
      id: `msg-u-${Date.now()}`,
      role: "user",
      content: input.text,
      createdAt: now,
    };

    const contextLines = input.context
      .map((c) => `• ${c.label}`)
      .join("\n");

    const body =
      `This is a **Mock response** produced by the local sample service — no ` +
      `real model or search was called.\n\n` +
      `You asked: “${input.text}”. Running in **${MODE_LABEL[input.executionMode]}** mode ` +
      `using **${MODEL_LABEL[input.model]}**.\n\n` +
      (contextLines
        ? `Agent context attached:\n${contextLines}\n\n`
        : "") +
      `I focused on the selected nodes and surrounding branches. The most ` +
      `useful next step would be to verify the highest-impact claims against a ` +
      `primary source and record the locator in a citation. In Milestone 2 this ` +
      `panel will be backed by the LangGraph agent and live retrieval.`;

    const assistant: Message = {
      id: `msg-a-${Date.now()}`,
      role: "assistant",
      content: body,
      createdAt: now,
      mock: true,
      toolActivity: {
        title: "Applying mindmap edits",
        status: "done",
        detail: `Mode ${MODE_LABEL[input.executionMode]} · ${MODEL_LABEL[input.model]}`,
      },
    };

    return { user, assistant };
  }
}

export const researchService = new MockResearchService();
