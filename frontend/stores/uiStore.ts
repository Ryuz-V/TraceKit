import { create } from "zustand";

export type RailTab =
  | "chat"
  | "assistant"
  | "citations"
  | "properties"
  | "sources"
  | "tags";

export interface UIState {
  activeRail: RailTab | undefined;
  assistantOpen: boolean;
  minimapVisible: boolean;
  isolatedNodeId: string | null;
  fullscreen: boolean;
  contextMenu: {
    open: boolean;
    x: number;
    y: number;
    nodeId: string | null;
  };
  setRail: (tab: RailTab | undefined) => void;
  toggleRail: (tab: RailTab) => void;
  setAssistantOpen: (open: boolean) => void;
  toggleMinimap: () => void;
  setFullscreen: (v: boolean) => void;
  openContextMenu: (x: number, y: number, nodeId: string | null) => void;
  closeContextMenu: () => void;
  setContextMenuItem: (id: string | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeRail: "assistant",
  assistantOpen: true,
  minimapVisible: false,
  isolatedNodeId: null,
  fullscreen: false,
  contextMenu: { open: false, x: 0, y: 0, nodeId: null },
  setRail: (tab) => set({ activeRail: tab }),
  toggleRail: (tab) =>
    set((s) => ({
      activeRail: s.activeRail === tab ? undefined : tab,
      assistantOpen: tab === "assistant" ? s.activeRail !== "assistant" : s.assistantOpen,
    })),
  setAssistantOpen: (open) => set({ assistantOpen: open }),
  toggleMinimap: () => set((s) => ({ minimapVisible: !s.minimapVisible })),
  setFullscreen: (v) => set({ fullscreen: v }),
  openContextMenu: (x, y, nodeId) =>
    set({ contextMenu: { open: true, x, y, nodeId } }),
  closeContextMenu: () =>
    set((s) => ({ ...s, contextMenu: { ...s.contextMenu, open: false } })),
  setContextMenuItem: (id) => set({ isolatedNodeId: id }),
}));
