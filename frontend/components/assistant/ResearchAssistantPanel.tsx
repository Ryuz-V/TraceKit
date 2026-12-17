"use client";

import { useMindmapStore, useUIStore } from "@/stores";
import { ResearchChat } from "./ResearchChat";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/cn";

export function ResearchAssistantPanel() {
  const activeRail = useUIStore((s) => s.activeRail);
  const setRail = useUIStore((s) => s.setRail);
  const selectedNodeId = useMindmapStore((s) => s.selectedNodeId);
  const nodes = useMindmapStore((s) => s.nodes);
  const citations = useMindmapStore((s) => s.citations);
  const setAssistantOpen = useUIStore((s) => s.setAssistantOpen);
  const assistantOpen = useUIStore((s) => s.assistantOpen);
  const selectedNode = nodes.find((n) => n.id === selectedNodeId);
  const selectedCitations = selectedNode
    ? citations.filter((c) => selectedNode.citationIds.includes(c.id))
    : [];

  return (
    <aside
      className={cn(
        "flex w-[420px] shrink-0 flex-col border-l border-line bg-panel",
        !assistantOpen && "hidden lg:flex",
        activeRail !== "assistant" && activeRail !== "chat" && "hidden xl:flex",
      )}
    >
      <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
        <button
          onClick={() => setAssistantOpen(false)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-secondary hover:bg-line/40 hover:text-primary"
          aria-label="Back"
        >
          <ArrowLeft size={15} />
        </button>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-[13px] font-semibold text-primary">
            Research Assistant
          </div>
          <div className="text-[11px] text-secondary">
            {selectedNode ? `Focused: ${selectedNode.title}` : "No node selected"}
          </div>
        </div>
      </div>

      {selectedNode && (
        <div className="border-b border-line px-3 py-2.5">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-secondary/70">
            Selected node · AI insight
          </div>
          <div className="rounded-md bg-canvas/40 p-2.5 text-[12px] leading-relaxed text-secondary">
            <div className="font-medium text-primary">{selectedNode.title}</div>
            <p className="mt-1">
              {selectedNode.description ??
                "No summary yet. Ask the assistant to expand this branch or verify this claim."}
            </p>
            {selectedCitations.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {selectedCitations.map((c) => (
                  <span
                    key={c.id}
                    className="rounded-sm bg-evidence/15 px-1.5 py-0.5 text-[10px] text-evidence"
                  >
                    {c.authors[0]} {c.publishedAt ?? ""}
                  </span>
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
