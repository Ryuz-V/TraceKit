import * as hierarchy from "d3-hierarchy";
import type { ResearchNode } from "@/types";
import { getSubtreeIds, flattenVisible } from "@/lib/tree";

export interface LayoutNode {
  id: string;
  depth: number;
  x: number;
  y: number;
  side: "left" | "right" | "center";
  width: number;
  hasChildren: boolean;
  isCollapsed: boolean;
}

export interface LayoutResult {
  nodes: LayoutNode[];
  edges: Array<{ source: string; target: string; side: "left" | "right" }>;
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

export const X_SPACING = 300;
export const Y_SPACING = 46;

function isFineNode(node: ResearchNode): boolean {
  if (node.parentId === null) return false;
  return node.type !== "topic" && node.type !== "subtopic";
}

function nodeWidth(node: ResearchNode): number {
  if (node.parentId === null) return 260;
  return isFineNode(node) ? 400 : 240;
}

/** Estimates vertical slot height (in units of Y_SPACING) so rich nodes never overlap. */
function estimateSlots(node: ResearchNode | undefined): number {
  if (!node) return 1;
  if (!isFineNode(node)) return 1.15;

  const hasStamp =
    node.verificationStatus === "verified" ||
    node.verificationStatus === "disputed";
  const titleChars = node.title.length + (hasStamp ? 11 : 0);
  const titleLines = Math.max(1, Math.ceil(titleChars / 44));
  let px = 12 + titleLines * 18;

  if (node.description) {
    const descLines = Math.min(3, Math.max(1, Math.ceil(node.description.length / 54)));
    px += 4 + descLines * 15.5;
  }

  const evCount = Math.min(2, node.evidence.length);
  if (evCount > 0) {
    for (let i = 0; i < evCount; i++) {
      const evLines = Math.min(2, Math.max(1, Math.ceil(node.evidence[i].length / 48)));
      px += 4 + evLines * 14 + 4;
    }
  }

  if (node.citationIds.length > 0) {
    px += 24;
  }

  // Extra vertical breathing room between adjacent dossier entries
  px += 20;
  return Math.max(2.1, px / Y_SPACING);
}

function buildIndex(nodes: ResearchNode[]): Map<string, ResearchNode> {
  return new Map(nodes.map((n) => [n.id, n]));
}

function byParentOf(
  nodes: ResearchNode[],
): Map<string | null, ResearchNode[]> {
  const map = new Map<string | null, ResearchNode[]>();
  for (const n of nodes) {
    const key = n.parentId ?? null;
    const arr = map.get(key) ?? [];
    arr.push(n);
    map.set(key, arr);
  }
  return map;
}

function defaultSide(
  node: ResearchNode,
  bp: Map<string | null, ResearchNode[]>,
  rootId: string,
): "left" | "right" {
  if (node.side) return node.side;
  const siblings = (bp.get(rootId) ?? []).sort((a, b) => a.order - b.order);
  const idx = siblings.findIndex((s) => s.id === node.id);
  return idx % 2 === 0 ? "right" : "left";
}

/** A node is visible if none of its ancestors is collapsed. */
function isVisible(
  node: ResearchNode,
  index: Map<string, ResearchNode>,
): boolean {
  let cursor = node;
  while (cursor.parentId) {
    const parent = index.get(cursor.parentId);
    if (!parent) return false;
    cursor = parent;
    if (cursor.collapsed) return false;
  }
  return true;
}

interface HNode {
  id: string;
  children?: HNode[];
}

function buildBranch(
  node: ResearchNode,
  bp: Map<string | null, ResearchNode[]>,
  index: Map<string, ResearchNode>,
): HNode {
  if (index.get(node.id)?.collapsed) return { id: node.id };
  const kids = (bp.get(node.id) ?? []).sort((a, b) => a.order - b.order);
  const children = kids.map((k) => buildBranch(k, bp, index));
  return { id: node.id, children: children.length ? children : undefined };
}

function buildSideTree(
  branches: ResearchNode[],
  bp: Map<string | null, ResearchNode[]>,
  index: Map<string, ResearchNode>,
): HNode | null {
  if (branches.length === 0) return null;
  const children = branches.map((b) => buildBranch(b, bp, index));
  if (children.length === 1) return children[0];
  return { id: "__side__", children };
}

export function layoutMindmap(nodes: ResearchNode[]): LayoutResult {
  const bp = byParentOf(nodes);
  const index = buildIndex(nodes);
  const roots = (bp.get(null) ?? []).sort((a, b) => a.order - b.order);
  if (roots.length === 0) {
    return { nodes: [], edges: [], bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 } };
  }
  const root = roots[0];

  const allTop = (bp.get(root.id) ?? []).sort((a, b) => a.order - b.order);
  const leftBranches = allTop.filter(
    (b) => defaultSide(b, bp, root.id) === "left",
  );
  const rightBranches = allTop.filter(
    (b) => defaultSide(b, bp, root.id) === "right",
  );

  const positions = new Map<
    string,
    { x: number; y: number; side: "left" | "right" }
  >();

  function placeSide(branches: ResearchNode[], side: "left" | "right") {
    const tree = buildSideTree(branches, bp, index);
    if (!tree) return;
    const hr = hierarchy.hierarchy<HNode>(tree);
    const slots = (h: hierarchy.HierarchyPointNode<HNode>) =>
      estimateSlots(index.get(h.data.id));

    const layout = hierarchy
      .tree<HNode>()
      .nodeSize([1, 1])
      .separation(
        (a, b) => (slots(a) + slots(b)) / 2 + (a.parent === b.parent ? 0 : 0.65),
      );
    layout(hr);

    const raw: Array<{ id: string; y: number; width: number; depth: number }> =
      [];
    hr.each((lNode: hierarchy.HierarchyNode<HNode>) => {
      const rawId = lNode.data.id;
      if (rawId === "__side__") return;
      const node = index.get(rawId);
      if (!node) return;
      raw.push({
        id: rawId,
        y: lNode.x ?? 0,
        width: nodeWidth(node),
        depth: lNode.depth === 0 ? 1 : lNode.depth,
      });
    });
    if (raw.length === 0) return;
    const minY = Math.min(...raw.map((r) => r.y));
    const maxY = Math.max(...raw.map((r) => r.y));
    const center = (minY + maxY) / 2;
    for (const r of raw) {
      const yOffset =
        side === "left"
          ? -X_SPACING * r.depth - r.width / 2
          : X_SPACING * r.depth + r.width / 2;
      positions.set(r.id, {
        x: yOffset,
        y: (r.y - center) * Y_SPACING,
        side,
      });
    }
  }

  placeSide(leftBranches, "left");
  placeSide(rightBranches, "right");

  const result: LayoutResult = {
    nodes: [],
    edges: [],
    bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 },
  };

  result.nodes.push({
    id: root.id,
    depth: 0,
    x: 0,
    y: 0,
    side: "center",
    width: nodeWidth(root),
    hasChildren: allTop.length > 0,
    isCollapsed: root.collapsed,
  });

  for (const [id, p] of positions) {
    const node = index.get(id) as ResearchNode;
    result.nodes.push({
      id,
      depth: 1,
      x: p.x,
      y: p.y,
      side: p.side,
      width: nodeWidth(node),
      hasChildren: (bp.get(id) ?? []).length > 0,
      isCollapsed: node.collapsed,
    });
  }

  for (const n of nodes) {
    if (!n.parentId) continue;
    if (!isVisible(n, index)) continue;
    const parent = index.get(n.parentId);
    if (!parent || !isVisible(parent, index)) continue;
    const side = positions.get(n.id)?.side ?? "right";
    result.edges.push({ source: n.parentId, target: n.id, side });
  }

  for (const n of nodes) {
    if (n.position) {
      const found = result.nodes.find((r) => r.id === n.id);
      if (found) {
        found.x = n.position.x;
        found.y = n.position.y;
      }
    }
  }

  for (const n of result.nodes) {
    result.bounds.minX = Math.min(result.bounds.minX, n.x - n.width / 2);
    result.bounds.maxX = Math.max(result.bounds.maxX, n.x + n.width / 2);
    result.bounds.minY = Math.min(result.bounds.minY, n.y - 30);
    result.bounds.maxY = Math.max(result.bounds.maxY, n.y + 60);
  }

  return result;
}

export function clearManualPositions(nodes: ResearchNode[]): ResearchNode[] {
  return nodes.map((n) => ({ ...n, position: undefined }));
}

export { getSubtreeIds, flattenVisible };
