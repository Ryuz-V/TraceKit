import { create } from "zustand";
import type {
  AgentContextItem,
  ExecutionMode,
  Message,
  ModelId,
  ToolStatus,
} from "@/types";

export interface ChatStore {
  activeProjectId: string | null;
  activeConversationId: string | null;
  messagesByProject: Record<string, Message[]>;
  messages: Message[];
  busy: boolean;
  executionMode: ExecutionMode;
  model: ModelId;
  context: AgentContextItem[];
  toolActivities: Array<{ id: string; title: string; status: ToolStatus }>;

  hydrateMessages: (messagesByProject: Record<string, Message[]>) => void;
  setActiveProjectChat: (projectId: string | null) => void;
  setMode: (mode: ExecutionMode) => void;
  setModel: (model: ModelId) => void;
  appendUser: (msg: Message) => void;
  appendAssistant: (msg: Message) => void;
  setBusy: (b: boolean) => void;
  addContext: (item: AgentContextItem) => void;
  removeContext: (id: string) => void;
  updateToolActivity: (
    id: string,
    patch: Partial<{ title: string; status: ToolStatus }>,
  ) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  activeProjectId: null,
  activeConversationId: null,
  messagesByProject: {},
  messages: [],
  busy: false,
  executionMode: "hybrid",
  model: "claude-opus-5-5",
  context: [],
  toolActivities: [],

  hydrateMessages: (messagesByProject) =>
    set((s) => ({
      messagesByProject,
      messages: s.activeProjectId
        ? (messagesByProject[s.activeProjectId] ?? [])
        : [],
    })),

  setActiveProjectChat: (projectId) =>
    set((s) => {
      if (!projectId) {
        return {
          activeProjectId: null,
          activeConversationId: null,
          messages: [],
          context: [],
          busy: false,
        };
      }
      const existing = s.messagesByProject[projectId] ?? [];
      return {
        activeProjectId: projectId,
        activeConversationId: `conv-${projectId}`,
        messagesByProject: {
          ...s.messagesByProject,
          [projectId]: existing,
        },
        messages: existing,
        context: [],
        busy: false,
      };
    }),

  setMode: (executionMode) => set({ executionMode }),
  setModel: (model) => set({ model }),
  appendUser: (msg) =>
    set((s) => {
      const next = [...s.messages, msg];
      const pid = s.activeProjectId;
      return {
        messages: next,
        messagesByProject: pid
          ? { ...s.messagesByProject, [pid]: next }
          : s.messagesByProject,
      };
    }),
  appendAssistant: (msg) =>
    set((s) => {
      const next = [...s.messages, msg];
      const pid = s.activeProjectId;
      return {
        messages: next,
        messagesByProject: pid
          ? { ...s.messagesByProject, [pid]: next }
          : s.messagesByProject,
      };
    }),
  setBusy: (busy) => set({ busy }),
  addContext: (item) =>
    set((s) => ({
      context: s.context.some((c) => c.id === item.id)
        ? s.context
        : [...s.context, item],
    })),
  removeContext: (id) =>
    set((s) => ({ context: s.context.filter((c) => c.id !== id) })),
  updateToolActivity: (id, patch) =>
    set((s) => ({
      toolActivities: s.toolActivities.map((t) =>
        t.id === id ? { ...t, ...patch } : t,
      ),
    })),
}));
