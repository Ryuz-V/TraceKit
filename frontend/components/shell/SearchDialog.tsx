"use client";

import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { useMindmapStore } from "@/stores";
import { getAncestorIds } from "@/lib/tree";
import { nodeTypeLabel } from "@/lib/nodeHelpers";
import { canvasRef } from "@/components/canvas/ResearchCanvas";
import { VerificationStamp } from "@/components/canvas/ResearchNode";

export function SearchDialog({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const nodes = useMindmapStore((s) => s.nodes);

  const results = q
    ? nodes
        .filter((n) =>
          (n.title + " " + (n.description ?? ""))
            .toLowerCase()
            .includes(q.toLowerCase()),
        )
        .slice(0, 12)
    : [];

  const focusResult = (id: string) => {
    const st = useMindmapStore.getState();
    const index = new Map(nodes.map((n) => [n.id, n]));
    const ancestors = getAncestorIds(index, id);
    for (const a of ancestors) st.setCollapsed(a, false);
    st.focusSearchResult(id);
    st.select(id);
    canvasRef.current?.fit();
    onClose();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="absolute left-1/2 top-4 z-40 w-[520px] -translate-x-1/2 rounded-lg border border-line bg-overlay shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
        <Search size={15} className="text-muted" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results[0]) focusResult(results[0].id);
          }}
          placeholder="Search clues, evidence, witnesses…"
          className="flex-1 bg-transparent text-[14px] text-primary placeholder:text-muted focus:outline-none"
        />
        <button
          type="button"
          onClick={onClose}
          className="text-secondary hover:text-primary"
          aria-label="Close search"
        >
          <X size={14} />
        </button>
      </div>
      <div className="max-h-72 overflow-y-auto p-1">
        {results.length === 0 ? (
          <div className="px-3 py-6 text-center text-[12px] text-muted">
            {q
              ? `No clues or witnesses matching “${q}”.`
              : "Type to search clues, evidence, or witnesses in this case."}
          </div>
        ) : (
          <ul className="space-y-0.5">
            {results.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => focusResult(r.id)}
                  className="w-full rounded-md px-3 py-2 text-left hover:bg-line/40"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                      {nodeTypeLabel(r)}
                    </span>
                    <span className="truncate text-[13px] font-medium text-primary">
                      {r.title}
                    </span>
                    <VerificationStamp
                      status={r.verificationStatus}
                      nodeId={r.id}
                      tilt={false}
                    />
                  </div>
                  {r.description && (
                    <div className="mt-0.5 line-clamp-1 text-[11px] text-secondary">
                      {r.description}
                    </div>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
