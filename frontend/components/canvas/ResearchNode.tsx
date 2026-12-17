"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { useMindmapStore, useUIStore } from "@/stores";
import { citationForNode, citationChip } from "@/lib/nodeHelpers";
import type { Citation } from "@/types";
import { cn } from "@/lib/cn";

/**
 * Renders node text sitting on a thin connector line, not a filled card.
 * Topic / subtopic nodes show a short label; finding / evidence / claim /
 * question nodes show the label plus 1-3 lines of summary and, when a
 * citation is attached, a small green citation chip.
 */
export function ResearchNode(props: NodeProps) {
  const node = useMindmapStore((s) =>
    s.nodes.find((n) => n.id === props.id),
  );
  const selectedId = useMindmapStore((s) => s.selectedNodeId);
  const citations = useMindmapStore((s) => s.citations);
  const select = useMindmapStore((s) => s.select);
  const openContextMenu = useUIStore((s) => s.openContextMenu);

  if (!node) return null;

  const isSelected =
    "selected" in props && (props as { selected?: boolean }).selected ||
    selectedId === node.id;
  const isTopic = node.type === "topic" || node.type === "subtopic";
  const citation = citationForNode(node, citations);
  const side = (props.data as { side?: "left" | "right" | "center" }).side;

  const handleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    openContextMenu(rect.left, rect.bottom + 4, node.id);
  };

  return (
    <div
      data-nodeid={node.id}
      onMouseDown={() => select(node.id)}
      onContextMenu={handleOpen}
      className={cn(
        "relative select-none rounded-md px-2 py-1 transition-colors",
        isSelected ? "bg-accent/15 ring-1 ring-accent/40" : "",
      )}
    >
      {/* Invisible anchors so edges can attach; source ids match the edge's side. */}
      {side !== "left" && (
        <Handle type="source" id="right" position={Position.Right} isConnectable={false} style={HIDDEN_HANDLE} />
      )}
      {side !== "right" && (
        <Handle type="source" id="left" position={Position.Left} isConnectable={false} style={HIDDEN_HANDLE} />
      )}
      {side !== "center" && (
        <Handle
          type="target"
          position={side === "left" ? Position.Right : Position.Left}
          isConnectable={false}
          style={HIDDEN_HANDLE}
        />
      )}
      <div
        className={cn(
          "text-center",
          isTopic ? "text-[13px]" : "text-[12px]",
          node.bold ? "font-semibold" : "font-medium",
          isSelected ? "text-primary" : "text-primary/90",
        )}
        style={{ color: node.color ?? "var(--color-text-primary)" }}
      >
        {node.title}
      </div>

      {isTopic && (
        <div
          className={cn(
            "mt-1 h-px w-full",
            isSelected ? "bg-accent/60" : "bg-line",
          )}
        />
      )}

      {!isTopic && (
        <div className="mt-1 max-w-[400px]">
          {node.description && (
            <p className="line-clamp-3 text-[11px] leading-snug text-secondary">
              {node.description}
            </p>
          )}
          {node.evidence.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {node.evidence.slice(0, 2).map((ev, i) => (
                <div
                  key={i}
                  className="rounded-sm border-l-2 border-evidence/60 bg-evidence/10 px-1.5 py-0.5 text-[10px] italic text-evidence"
                >
                  {ev.length > 60 ? ev.slice(0, 60) + "…" : ev}
                </div>
              ))}
            </div>
          )}
          {citation && (
            <div className="mt-1">
              <CitationChip citation={citation} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const HIDDEN_HANDLE = { opacity: 0, pointerEvents: "none" } as const;

export function CitationChip({ citation }: { citation: Citation }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-sm bg-evidence/15 px-1.5 py-0.5 text-[10px] font-medium text-evidence">
      <span className="h-1.5 w-1.5 rounded-full bg-evidence" />
      {citationChip(citation)}
    </span>
  );
}

