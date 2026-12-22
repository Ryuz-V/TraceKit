"use client";

import { useMindmapStore, useUIStore } from "@/stores";
import { ResearchChat } from "./ResearchChat";
import { VerificationStamp } from "@/components/canvas/ResearchNode";
import { citationChip, nodeTypeLabel } from "@/lib/nodeHelpers";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/cn";

export function ResearchAssistantPanel() {
  const activeRail = useUIStore((s) => s.activeRail);
  const setRail = useUIStore((s) => s.setRail);
  const assistantOpen = useUIStore((s) => s.assistantOpen);
  const setAssistantOpen = useUIStore((s) => s.setAssistantOpen);

  const selectedNodeId = useMindmapStore((s) => s.selectedNodeId);
  const nodes = useMindmapStore((s) => s.nodes);
  const citations = useMindmapStore((s) => s.citations);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);
  const selectedCitations = selectedNode
    ? citations.filter((c) => selectedNode.citationIds.includes(c.id))
    : [];

  const isVisible =
    assistantOpen && (activeRail === "assistant" || activeRail === "chat");

  if (!isVisible) return null;

  return (
    <aside
      className={cn(
        "flex w-[420px] shrink-0 flex-col border-l border-line bg-panel",
      )}
    >
      <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
        <button
          type="button"
          onClick={() => {
            setAssistantOpen(false);
            setRail(undefined);
          }}
          className="flex h-7 w-7 items-center justify-center rounded-md text-secondary hover:bg-line/40 hover:text-primary"
          aria-label="Collapse Case Partner"
        >
          <ArrowLeft size={15} />
        </button>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-[13px] font-semibold text-primary">
            Case Partner
          </div>
          <div className="truncate text-[11px] text-secondary">
            {selectedNode
              ? `On the trail: ${selectedNode.title}`
              : "No lead selected"}
          </div>
        </div>
      </div>

      {selectedNode && (
        <div className="border-b border-line px-3 py-2.5">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
              CASE NOTES · PARTNER&apos;S READ
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
              {nodeTypeLabel(selectedNode)}
            </span>
          </div>
          <div className="rounded-md border border-line/70 bg-canvas/50 p-2.5 text-[12px] leading-relaxed text-secondary">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-primary">
                {selectedNode.title}
              </span>
              <VerificationStamp
                status={selectedNode.verificationStatus}
                nodeId={selectedNode.id}
              />
            </div>
            <p className="mt-1">
              {selectedNode.description ??
                "No read on this yet. Ask your partner to follow this lead or cross-examine it."}
            </p>
            {selectedCitations.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedCitations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setRail("citations")}
                    className="border-l-2 border-evidence bg-evidence/[0.08] px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.04em] text-evidence transition-colors hover:bg-evidence/15"
                  >
                    {citationChip(c, citations)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <ResearchChat />
    </aside>
  );
}
