"use client";

import { X, ExternalLink, Quote } from "lucide-react";
import { useMindmapStore, useUIStore } from "@/stores";
import { citationForNode } from "@/lib/nodeHelpers";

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
          <Quote size={14} /> Citations
        </span>
        <button
          onClick={() => useUIStore.getState().setRail(undefined)}
          className="text-secondary hover:text-primary"
        >
          <X size={15} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {node && <div className="mb-2 text-[11px] text-secondary/70">
          Citations for “{node.title}”
        </div>}
        {list.length === 0 ? (
          <div className="mt-6 text-center text-[12px] text-secondary/60">
            No citations found.
          </div>
        ) : (
          <ul className="space-y-2.5">
            {list.map((c) => (
              <li
                key={c.id}
                className="rounded-lg border border-line bg-canvas/40 p-3"
              >
                <div className="text-[13px] font-medium text-primary">
                  {c.title}
                </div>
                <div className="mt-0.5 text-[11px] text-secondary">
                  {c.authors.join(", ")}
                  {c.publishedAt ? ` · ${c.publishedAt}` : ""}
                  {c.locator ? ` · ${c.locator}` : ""}
                </div>
                {c.snippet && (
                  <blockquote className="mt-2 border-l-2 border-evidence/50 pl-2 text-[11px] italic leading-relaxed text-secondary">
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
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
