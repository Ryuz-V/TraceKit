"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { useMindmapStore, useUIStore } from "@/stores";
import {
  citationChip,
  exhibitTagForNode,
  nodeTypeLabel,
  stampAngle,
} from "@/lib/nodeHelpers";
import type { Citation, VerificationStatus } from "@/types";
import { cn } from "@/lib/cn";

/**
 * Dossier mindmap node ("Berkas Kasus"):
 * - Root ("The Case"): kraft folder tab with case number + 2px top kraft rule + 14px semibold title.
 * - Lead / Sub-lead: 13px semibold title over a 1px connector rule.
 * - Clue / Evidence / Claim / Open Question / Witness / Deduction:
 *   12px title + rotated verification stamp (verified/disputed only) +
 *   11px description + Courier Prime evidence quotes + clickable Exhibit tag.
 */
export function ResearchNode(props: NodeProps) {
  const node = useMindmapStore((s) =>
    s.nodes.find((n) => n.id === props.id),
  );
  const hasCollapsedChildren = useMindmapStore((s) =>
    s.nodes.some((n) => n.parentId === props.id),
  );
  const selectedId = useMindmapStore((s) => s.selectedNodeId);
  const citations = useMindmapStore((s) => s.citations);
  const select = useMindmapStore((s) => s.select);
  const openContextMenu = useUIStore((s) => s.openContextMenu);
  const setRail = useUIStore((s) => s.setRail);

  if (!node) return null;

  const isSelected =
    ("selected" in props && (props as { selected?: boolean }).selected) ||
    selectedId === node.id;
  const isRoot = node.parentId === null;
  const isLead = !isRoot && (node.type === "topic" || node.type === "subtopic");
  const isDeduction = !isRoot && node.type === "conclusion";
  const exhibitLabel = exhibitTagForNode(node, citations);

  const data = props.data as {
    side?: "left" | "right" | "center";
    caseNumber?: string;
  };
  const side = data.side;
  const caseNumber = data.caseNumber ?? "CASE #0001";

  const handleOpen = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    select(node.id);
    openContextMenu(e.clientX, e.clientY, node.id);
  };

  const titleColorStyle = {
    color: node.color ?? "rgb(var(--color-primary))",
  };

  return (
    <div
      data-nodeid={node.id}
      title={nodeTypeLabel(node)}
      onMouseDown={() => select(node.id)}
      onContextMenu={handleOpen}
      className={cn(
        "relative select-none rounded-[2px] px-2 py-1 transition-colors",
        isSelected
          ? "bg-accent/[0.08] outline outline-1 outline-dashed outline-accent [outline-offset:3px]"
          : "hover:bg-overlay/60",
      )}
    >
      {/* Invisible anchors so edges can attach; source ids match the edge's side. */}
      {side !== "left" && (
        <Handle
          type="source"
          id="right"
          position={Position.Right}
          isConnectable={false}
          style={HIDDEN_HANDLE}
        />
      )}
      {side !== "right" && (
        <Handle
          type="source"
          id="left"
          position={Position.Left}
          isConnectable={false}
          style={HIDDEN_HANDLE}
        />
      )}
      {side !== "center" && (
        <Handle
          type="target"
          position={side === "left" ? Position.Right : Position.Left}
          isConnectable={false}
          style={HIDDEN_HANDLE}
        />
      )}

      {/* Root: The Case folder tab + 2px top kraft rule */}
      {isRoot && (
        <div className="flex max-w-[260px] flex-col items-start text-left">
          <span className="inline-block rounded-t-[3px] bg-accent px-[7px] py-[2px] font-mono text-[9px] font-bold uppercase leading-none tracking-[0.06em] text-canvas">
            {caseNumber}
          </span>
          <div
            className="w-full border-t-2 border-accent pt-1.5 text-[14px] font-semibold leading-snug"
            style={titleColorStyle}
          >
            {node.title}
          </div>
        </div>
      )}

      {/* Lead / Sub-lead: text sitting over 1px rule */}
      {isLead && (
        <div>
          <div className="flex items-center justify-center gap-1.5">
            <div
              className={cn(
                "text-center text-[13px]",
                node.bold ? "font-bold" : "font-semibold",
              )}
              style={titleColorStyle}
            >
              {node.title}
            </div>
            {node.collapsed && hasCollapsedChildren && (
              <span className="rounded-[2px] border border-line bg-overlay px-1 font-mono text-[9px] text-muted">
                +
              </span>
            )}
          </div>
          <div className="mt-1 h-px w-full bg-line" />
        </div>
      )}

      {/* Clue / Evidence / Claim / Open Question / Witness / Deduction */}
      {!isRoot && !isLead && (
        <div className="max-w-[400px] text-left">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <span
              className={cn(
                "text-[12px] leading-snug",
                isDeduction || node.bold ? "font-bold" : "font-medium",
                isDeduction &&
                  "border-b-[3px] border-double border-accent pb-0.5",
              )}
              style={titleColorStyle}
            >
              {node.title}
            </span>
            <VerificationStamp
              status={node.verificationStatus}
              nodeId={node.id}
            />
            {node.collapsed && hasCollapsedChildren && (
              <span className="rounded-[2px] border border-line bg-overlay px-1 font-mono text-[9px] text-muted">
                +
              </span>
            )}
          </div>

          {node.description && (
            <p className="mt-1 line-clamp-3 text-[11px] leading-snug text-secondary">
              {node.description}
            </p>
          )}

          {node.evidence.length > 0 && (
            <div className="mt-1.5 space-y-1">
              {node.evidence.slice(0, 2).map((ev, i) => {
                const trimmed = ev.trim();
                const quoted = /^["“].*["”]$/.test(trimmed)
                  ? trimmed
                  : `“${trimmed}”`;
                return (
                  <div
                    key={i}
                    className="line-clamp-2 border-l-2 border-evidence pl-2 font-mono text-[10px] leading-[1.35] text-evidence"
                  >
                    {quoted}
                  </div>
                );
              })}
            </div>
          )}

          {exhibitLabel && (
            <div className="mt-1.5">
              <button
                type="button"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  select(node.id);
                  setRail("citations");
                }}
                className="inline-flex items-center border-l-2 border-evidence bg-evidence/[0.08] px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.04em] text-evidence transition-colors hover:bg-evidence/15"
              >
                {exhibitLabel}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const HIDDEN_HANDLE = { opacity: 0, pointerEvents: "none" } as const;

export function VerificationStamp({
  status,
  nodeId,
  showUnverified = false,
  tilt = true,
}: {
  status: VerificationStatus;
  nodeId: string;
  showUnverified?: boolean;
  tilt?: boolean;
}) {
  if (status === "unverified" && !showUnverified) return null;

  const styles: Record<VerificationStatus, string> = {
    verified: "border-verified text-verified",
    disputed: "border-disputed text-disputed",
    unverified: "border-muted text-muted",
  };

  const labels: Record<VerificationStatus, string> = {
    verified: "VERIFIED",
    disputed: "DISPUTED",
    unverified: "UNVERIFIED",
  };

  const angle = tilt ? stampAngle(nodeId) : 0;

  return (
    <span
      className={cn(
        "inline-block shrink-0 rounded-[1px] border-[1.5px] px-1 py-0 font-mono text-[9px] font-bold uppercase leading-[1.35] tracking-[0.08em]",
        styles[status],
      )}
      style={tilt ? { transform: `rotate(${angle.toFixed(1)}deg)` } : undefined}
    >
      {labels[status]}
    </span>
  );
}

export function CitationChip({
  citation,
  citations,
}: {
  citation: Citation;
  citations?: Citation[];
}) {
  return (
    <span className="inline-flex items-center border-l-2 border-evidence bg-evidence/[0.08] px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.04em] text-evidence">
      {citationChip(citation, citations)}
    </span>
  );
}
