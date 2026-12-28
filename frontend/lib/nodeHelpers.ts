import type { Citation, NodeType, Project, ResearchNode } from "@/types";

/** 6-swatch "spidol arsip" palette (WCAG >= 4.5:1 on canvas & selection). */
export const ARCHIVE_SWATCHES = [
  "#C8A46A", // Kraft
  "#6FAE7C", // Hijau
  "#E06A5C", // Merah
  "#7A9CC6", // Biru baja
  "#A98BC2", // Ungu
  "#D9C27A", // Kuning stabilo
] as const;

export const NODE_TYPE_LABELS: Record<NodeType, string> = {
  topic: "Lead",
  subtopic: "Sub-lead",
  finding: "Clue",
  evidence: "Evidence",
  claim: "Claim",
  question: "Open Question",
  source: "Witness",
  conclusion: "Deduction",
};

/** UI role label for a node ("The Case" for root, detective role otherwise). */
export function nodeTypeLabel(
  node: Pick<ResearchNode, "type" | "parentId">,
): string {
  if (node.parentId === null) return "The Case";
  return NODE_TYPE_LABELS[node.type] ?? "Clue";
}

/**
 * Formats a 4-digit case number ordered chronologically from oldest project (#0001).
 * Display-only; does not mutate Project data.
 */
export function getCaseNumber(projectId: string, projects: Project[]): string {
  if (projects.length === 0) return "CASE #0001";
  const sorted = [...projects].sort((a, b) => {
    const diff =
      new Date(a.lastUpdated).getTime() - new Date(b.lastUpdated).getTime();
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  });
  const idx = sorted.findIndex((p) => p.id === projectId);
  const num = idx >= 0 ? idx + 1 : 1;
  return `CASE #${String(num).padStart(4, "0")}`;
}

/** Converts 0-based citation index into A, B, ..., Z, AA, AB, ... */
export function indexToExhibitLetter(index: number): string {
  if (index < 0) return "?";
  let n = index;
  let out = "";
  while (n >= 0) {
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
  }
  return out;
}

/** Deterministic global exhibit letter for a citation within a case's citation list. */
export function exhibitLetterForCitation(
  citationId: string,
  citations: Citation[],
): string {
  const idx = citations.findIndex((c) => c.id === citationId);
  return idx >= 0 ? indexToExhibitLetter(idx) : "?";
}

/** Compact author + year + §locator reference, e.g. "Yao 2022 §3". */
export function citationShortRef(citation: Citation): string {
  const rawAuthor = citation.authors[0] ?? "Source";
  const author = rawAuthor.replace(/\s+et\s+al\.?$/i, "").trim();
  const year = citation.publishedAt ?? "";
  const rawLoc = citation.locator ?? "";
  const loc = rawLoc.replace(/^(?:Sec\.|Section)\s*/i, "§");
  return [author, year, loc].filter(Boolean).join(" ");
}

/** Returns the first citation attached to a node, if any. */
export function citationForNode(
  node: Pick<ResearchNode, "citationIds">,
  citations: Citation[],
): Citation | undefined {
  if (node.citationIds.length === 0) return undefined;
  return citations.find((c) => node.citationIds.includes(c.id));
}

/** Short display label for a single citation as an Exhibit tag. */
export function citationChip(
  citation: Citation,
  citations?: Citation[],
): string {
  const letter = citations
    ? exhibitLetterForCitation(citation.id, citations)
    : "A";
  return `EXHIBIT ${letter} · ${citationShortRef(citation)}`;
}

/**
 * Formats the node's exhibit tag:
 * - 1 citation: "EXHIBIT A · Yao 2022 §3"
 * - 2+ citations: "EXHIBIT B, C"
 */
export function exhibitTagForNode(
  node: Pick<ResearchNode, "citationIds">,
  citations: Citation[],
): string | undefined {
  if (node.citationIds.length === 0) return undefined;
  const matched: Array<{ citation: Citation; letter: string; idx: number }> = [];
  for (const cid of node.citationIds) {
    const idx = citations.findIndex((c) => c.id === cid);
    if (idx >= 0) {
      matched.push({
        citation: citations[idx],
        letter: indexToExhibitLetter(idx),
        idx,
      });
    }
  }
  if (matched.length === 0) return undefined;
  matched.sort((a, b) => a.idx - b.idx);
  if (matched.length === 1) {
    return `EXHIBIT ${matched[0].letter} · ${citationShortRef(matched[0].citation)}`;
  }
  return `EXHIBIT ${matched.map((m) => m.letter).join(", ")}`;
}

/**
 * Deterministic stamp rotation between -6deg and -4deg derived from node ID,
 * keeping stamps stable across re-renders.
 */
export function stampAngle(nodeId: string): number {
  let hash = 2166136261;
  for (let i = 0; i < nodeId.length; i++) {
    hash ^= nodeId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const step = (hash >>> 0) % 21; // 0..20
  return -4 - step * 0.1; // -4.0 .. -6.0
}
