import type { Citation, Message, Project, ResearchNode } from "@/types";

const STORAGE_KEY = "tracekit.workspace.v1";

export interface PersistedWorkspace {
  projects: Project[];
  activeProjectId: string | null;
  canvasByProject: Record<
    string,
    { nodes: ResearchNode[]; citations: Citation[] }
  >;
  messagesByProject: Record<string, Message[]>;
}

const EMPTY_WORKSPACE: PersistedWorkspace = {
  projects: [],
  activeProjectId: null,
  canvasByProject: {},
  messagesByProject: {},
};

export function loadWorkspace(): PersistedWorkspace {
  if (typeof window === "undefined") return EMPTY_WORKSPACE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_WORKSPACE;
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
    return {
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      activeProjectId:
        typeof parsed.activeProjectId === "string"
          ? parsed.activeProjectId
          : null,
      canvasByProject:
        parsed.canvasByProject && typeof parsed.canvasByProject === "object"
          ? parsed.canvasByProject
          : {},
      messagesByProject:
        parsed.messagesByProject && typeof parsed.messagesByProject === "object"
          ? parsed.messagesByProject
          : {},
    };
  } catch {
    return EMPTY_WORKSPACE;
  }
}

export function saveWorkspace(data: PersistedWorkspace): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

