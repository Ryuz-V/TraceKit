import type { ResearchNode } from "@/types";

export type NodeMap = Map<string, ResearchNode>;

export interface TreeNode {
  node: ResearchNode;
  children: TreeNode[];
}

export function buildIndex(nodes: ResearchNode[]): NodeMap {
  return new Map(nodes.map((n) => [n.id, n]));
}

export function getRoots(nodes: ResearchNode[]): ResearchNode[] {
  const childrenByParent = groupByParent(nodes);
  const roots = childrenByParent.get(null) ?? [];
  return roots.sort((a, b) => a.order - b.order);
}

export function groupByParent(nodes: ResearchNode[]): Map<string | null, ResearchNode[]> {
  const map = new Map<string | null, ResearchNode[]>();
  for (const n of nodes) {
    const key = n.parentId ?? null;
    const arr = map.get(key) ?? [];
    arr.push(n);
    map.set(key, arr);
  }
  return map;
}

export function getChildren(
  nodes: ResearchNode[],
  parentId: string | null,
): ResearchNode[] {
  return nodes.filter((n) => n.parentId === parentId).sort((a, b) => a.order - b.order);
}

export function buildTree(nodes: ResearchNode[]): TreeNode[] {
  const index = buildIndex(nodes);
  const byParent = groupByParent(nodes);
  const roots = (byParent.get(null) ?? []).sort((a, b) => a.order - b.order);

  function build(node: ResearchNode): TreeNode {
    const children = (byParent.get(node.id) ?? []).sort((a, b) => a.order - b.order);
    void index;
    return { node, children: children.map(build) };
  }

  return roots.map(build);
}

export function isDescendant(
  index: NodeMap,
  ancestorId: string,
  maybeDescendantId: string,
): boolean {
  let cursor = index.get(maybeDescendantId);
  while (cursor && cursor.parentId) {
    if (cursor.parentId === ancestorId) return true;
    cursor = index.get(cursor.parentId);
  }
  return false;
}

export function getAncestorIds(
  index: NodeMap,
  id: string,
): string[] {
  const ids: string[] = [];
  let cursor = index.get(id);
  while (cursor && cursor.parentId) {
    ids.push(cursor.parentId);
    cursor = index.get(cursor.parentId);
  }
  return ids;
}

/** Collects the id of a node and every descendant under it. */
export function getSubtreeIds(nodes: ResearchNode[], id: string): string[] {
  const byParent = groupByParent(nodes);
  const result: string[] = [id];
  const queue = [id];
  while (queue.length) {
    const current = queue.shift() as string;
    const children = byParent.get(current) ?? [];
    for (const child of children) {
      result.push(child.id);
      queue.push(child.id);
    }
  }
  return result;
}

export function hasChildren(
  nodes: ResearchNode[],
  id: string,
): boolean {
  return nodes.some((n) => n.parentId === id);
}

export function countVisible(nodes: ResearchNode[]): number {
  const byParent = groupByParent(nodes);
  const roots = byParent.get(null) ?? [];

  function visible(node: ResearchNode): number {
    if (node.collapsed) return 1;
    const children = byParent.get(node.id) ?? [];
    return 1 + children.reduce((sum, c) => sum + visible(c), 0);
  }

  return roots.reduce((sum, r) => sum + visible(r), 0);
}

/** Flattens the tree into currently visible nodes (respects collapsed). */
export function flattenVisible(nodes: ResearchNode[]): ResearchNode[] {
  const byParent = groupByParent(nodes);
  const roots = (byParent.get(null) ?? []).sort((a, b) => a.order - b.order);
  const result: ResearchNode[] = [];

  function walk(node: ResearchNode) {
    result.push(node);
    if (node.collapsed) return;
    const children = (byParent.get(node.id) ?? []).sort((a, b) => a.order - b.order);
    for (const c of children) walk(c);
  }

  roots.forEach(walk);
  return result;
}

export function nextSiblingOrder(nodes: ResearchNode[], parentId: string): number {
  return nodes.filter((n) => n.parentId === parentId).length;
}

export function findNode(nodes: ResearchNode[], id: string): ResearchNode | undefined {
  return nodes.find((n) => n.id === id);
}
