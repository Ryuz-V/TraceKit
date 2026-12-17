import { create } from "zustand";
import type {
  AgentContextItem,
  ExecutionMode,
  Message,
  ModelId,
  ToolStatus,
} from "@/types";

export interface ChatStore {
  messages: Message[];
  busy: boolean;
  executionMode: ExecutionMode;
  model: ModelId;
  context: AgentContextItem[];
  toolActivities: Array<{ id: string; title: string; status: ToolStatus }>;

  setMode: (mode: ExecutionMode) => void;
  setModel: (model: ModelId) => void;
  appendUser: (msg: Message) => void;
  appendAssistant: (msg: Message) => void;
  setBusy: (b: boolean) => void;
  addContext: (item: AgentContextItem) => void;
  removeContext: (id: string) => void;
  updateToolActivity: (id: string, patch: Partial<{ title: string; status: ToolStatus }>) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  messages: [],
  busy: false,
  executionMode: "hybrid",
  model: "claude-opus-5-5",
  context: [],
  toolActivities: [],

  setMode: (executionMode) => set({ executionMode }),
  setModel: (model) => set({ model }),
  appendUser: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  appendAssistant: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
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
