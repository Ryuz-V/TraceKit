import type { Citation, ResearchNode } from "@/types";

/** Returns the first citation attached to a node, if any. */
export function citationForNode(
  node: Pick<ResearchNode, "citationIds">,
  citations: Citation[],
): Citation | undefined {
  if (node.citationIds.length === 0) return undefined;
  return citations.find((c) => node.citationIds.includes(c.id));
}

/** Short display label for a citation used in the chip. */
export function citationChip(
  citation: Citation,
): string {
  const author =
    citation.authors[0] ?? "Source";
  const year = citation.publishedAt ?? "";
  const loc = citation.locator ?? "";
  return [author, year, loc].filter(Boolean).join(" ");
}
