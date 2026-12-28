"use client";

import { X, ExternalLink, Quote } from "lucide-react";
import { useMindmapStore, useUIStore } from "@/stores";
import { exhibitLetterForCitation } from "@/lib/nodeHelpers";

export function CitationViewer() {
  const activeRail = useUIStore((s) => s.activeRail);
  const selectedNodeId = useMindmapStore((s) => s.selectedNodeId);
  const citations = useMindmapStore((s) => s.citations);
  const nodes = useMindmapStore((s) => s.nodes);

  if (activeRail !== "citations") return null;

  const node = nodes.find((n) => n.id === selectedNodeId);
  const list = node
    ? citations.filter((c) => node.citationIds.includes(c.id))
    : citations;

  return (
    <aside className="flex w-[340px] shrink-0 flex-col border-l border-line bg-panel">
      <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-primary">
          <Quote size={14} className="text-accent" /> Exhibits
        </span>
        <button
          type="button"
          onClick={() => useUIStore.getState().setRail(undefined)}
          aria-label="Close Exhibits"
          className="text-secondary hover:text-primary"
        >
          <X size={15} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {node && (
          <div className="mb-2.5 text-[11px] text-secondary">
            Exhibits for “{node.title}”
          </div>
        )}
        {list.length === 0 ? (
          <div className="mt-6 text-center text-[12px] text-muted">
            No exhibits recorded.
          </div>
        ) : (
          <ul className="space-y-2.5">
            {list.map((c) => {
              const letter = exhibitLetterForCitation(c.id, citations);
              return (
                <li
                  key={c.id}
                  className="rounded-lg border border-line bg-canvas/50 p-3"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="flex shrink-0 flex-col items-center rounded border border-accent/35 bg-accent/[0.08] px-2 py-1">
                      <span className="font-mono text-[8px] font-bold uppercase tracking-widest text-muted">
                        EXH
                      </span>
                      <span className="font-mono text-[18px] font-bold leading-none text-accent">
                        {letter}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium leading-snug text-primary">
                        {c.title}
                      </div>
                      <div className="mt-1 text-[11px] text-secondary">
                        {c.authors.join(", ")}
                        {c.publishedAt ? ` · ${c.publishedAt}` : ""}
                        {c.locator ? ` · ${c.locator}` : ""}
                      </div>
                    </div>
                  </div>

                  {c.snippet && (
                    <blockquote className="mt-2.5 line-clamp-2 border-l-2 border-evidence pl-2 font-mono text-[10px] leading-[1.4] text-secondary">
                      {c.snippet}
                    </blockquote>
                  )}

                  {c.url && (
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-[11px] text-accent hover:underline"
                    >
                      <ExternalLink size={11} /> View source
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
