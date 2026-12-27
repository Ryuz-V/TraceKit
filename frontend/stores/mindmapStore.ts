import { create, type StoreApi } from "zustand";
import { temporal } from "zundo";
import type { Citation, ResearchNode } from "@/types";

export interface MindmapStore {
  projectId: string;
  nodes: ResearchNode[];
  citations: Citation[];
  selectedNodeId: string | null;
  isolatedNodeId: string | null;
  searchQuery: string;
  searchResultId: string | null;
  dirty: boolean;

  setProject: (
    id: string,
    nodes: ResearchNode[],
    citations: Citation[],
  ) => void;
  select: (id: string | null) => void;
  isolate: (id: string | null) => void;
  setSearch: (q: string) => void;
  clearSearch: () => void;
  focusSearchResult: (id: string | null) => void;

  updateNode: (id: string, patch: Partial<ResearchNode>) => void;
  addNode: (node: ResearchNode) => void;
  removeNode: (id: string) => void;
  duplicateNode: (id: string) => void;
  setCollapsed: (id: string, collapsed: boolean) => void;
  setNodePosition: (id: string, pos: { x: number; y: number } | undefined) => void;
  clearAllPositions: () => void;
  markSaved: () => void;
}

function subtreeIds(nodes: ResearchNode[], id: string): Set<string> {
  const byParent = new Map<string | null, ResearchNode[]>();
  for (const n of nodes) {
    const k = n.parentId ?? null;
    byParent.set(k, [...(byParent.get(k) ?? []), n]);
  }
  const set = new Set<string>([id]);
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const c of byParent.get(cur) ?? []) {
      if (!set.has(c.id)) {
        set.add(c.id);
        stack.push(c.id);
      }
    }
  }
  return set;
}

const useMindmapInternal = (
  set: StoreApi<MindmapStore>["setState"],
  get: StoreApi<MindmapStore>["getState"],
): MindmapStore =>
  ({
    projectId: "",
    nodes: [],
    citations: [],
    selectedNodeId: null,
    isolatedNodeId: null,
    searchQuery: "",
    searchResultId: null,
    dirty: false,

    setProject: (id, nodes, citations) =>
      set({
        projectId: id,
        nodes,
        citations,
        selectedNodeId: null,
        isolatedNodeId: null,
        searchQuery: "",
        searchResultId: null,
        dirty: false,
      }),
    select: (id) => set({ selectedNodeId: id, dirty: false }),
    isolate: (id) => set({ isolatedNodeId: id, selectedNodeId: id }),
    setSearch: (q) => set({ searchQuery: q, searchResultId: null }),
    clearSearch: () => set({ searchQuery: "", searchResultId: null }),
    focusSearchResult: (id) => set({ searchResultId: id }),

    updateNode: (id, patch) =>
      set((s) => ({
        nodes: s.nodes.map((n) =>
          n.id === id
            ? { ...n, ...patch, updatedAt: new Date().toISOString() }
            : n,
        ),
        dirty: true,
      })),
    addNode: (node) =>
      set((s) => ({ nodes: [...s.nodes, node], dirty: true })),
    removeNode: (id) =>
      set((s) => {
        const remove = subtreeIds(s.nodes, id);
        return {
          nodes: s.nodes.filter((n) => !remove.has(n.id)),
          selectedNodeId:
            s.selectedNodeId && remove.has(s.selectedNodeId)
              ? null
              : s.selectedNodeId,
          dirty: true,
        };
      }),
    duplicateNode: (id) =>
      set((s) => {
        const original = s.nodes.find((n) => n.id === id);
        // A second root is never laid out, so the case itself cannot be duplicated.
        if (!original || original.parentId === null) return {};
        const remove = subtreeIds(s.nodes, id);
        const idMap = new Map<string, string>();
        const now = new Date().toISOString();
        for (const nid of remove) {
          idMap.set(nid, `${nid}-c${Math.random().toString(36).slice(2, 7)}`);
        }
        const added: ResearchNode[] = [];
        for (const nid of remove) {
          const src = s.nodes.find((n) => n.id === nid)!;
          added.push({
            ...src,
            id: idMap.get(nid)!,
            parentId:
              nid === id ? src.parentId : (idMap.get(src.parentId!) ?? null),
            title: nid === original.id ? `${src.title} (copy)` : src.title,
            position: undefined,
            createdAt: now,
            updatedAt: now,
          });
        }
        return {
          nodes: [...s.nodes, ...added],
          selectedNodeId: idMap.get(original.id) ?? s.selectedNodeId,
          dirty: true,
        };
      }),
    setCollapsed: (id, collapsed) =>
      set((s) => ({
        nodes: s.nodes.map((n) =>
          n.id === id
            ? { ...n, collapsed, updatedAt: new Date().toISOString() }
            : n,
        ),
        dirty: true,
      })),
    setNodePosition: (id, pos) =>
      set((s) => ({
        nodes: s.nodes.map((n) =>
          n.id === id ? { ...n, position: pos } : n,
        ),
        dirty: true,
      })),
    clearAllPositions: () =>
      set((s) => ({
        nodes: s.nodes.map((n) => ({ ...n, position: undefined })),
        dirty: true,
      })),
    markSaved: () => set({ dirty: false }),
  });

export const useMindmapStore = create<MindmapStore>()(
  temporal(useMindmapInternal, {
    // Only node changes are history; autosave and selection must not add steps.
    partialize: (state) => ({ nodes: state.nodes }),
    equality: (past, current) => past.nodes === current.nodes,
    limit: 100,
  }),
);

export { subtreeIds };
