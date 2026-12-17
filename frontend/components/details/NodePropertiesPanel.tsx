"use client";

import { X, Trash2, Bold } from "lucide-react";
import { useMindmapStore, useUIStore } from "@/stores";
import { cn } from "@/lib/cn";

const SWATCHES = [
  "#3B82F6",
  "#2F9E6E",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#06B6D4",
];

export function NodePropertiesPanel() {
  const activeRail = useUIStore((s) => s.activeRail);
  const selectedNodeId = useMindmapStore((s) => s.selectedNodeId);
  const node = useMindmapStore((s) =>
    s.nodes.find((n) => n.id === s.selectedNodeId),
  );
  const updateNode = useMindmapStore((s) => s.updateNode);
  const removeNode = useMindmapStore((s) => s.removeNode);

  if (activeRail !== "properties" || !node) return null;

  const isRoot = node.parentId === null;

  return (
    <aside className="flex w-[340px] shrink-0 flex-col border-l border-line bg-panel">
      <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
        <span className="text-[13px] font-semibold text-primary">Properties</span>
        <button
          onClick={() => useUIStore.getState().setRail(undefined)}
          className="text-secondary hover:text-primary"
        >
          <X size={15} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <Field label="Title">
          <input
            value={node.title}
            onChange={(e) => updateNode(node.id, { title: e.target.value })}
            className="w-full rounded-md border border-line bg-canvas/40 px-2.5 py-1.5 text-[13px] text-primary focus:border-accent focus:outline-none"
          />
        </Field>

        <Field label="Description">
          <textarea
            value={node.description ?? ""}
            rows={3}
            onChange={(e) => updateNode(node.id, { description: e.target.value })}
            className="w-full resize-none rounded-md border border-line bg-canvas/40 px-2.5 py-1.5 text-[12px] text-primary focus:border-accent focus:outline-none"
          />
        </Field>

        <div className="mb-3 flex items-center gap-2">
          <button
            onClick={() => updateNode(node.id, { bold: !node.bold })}
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-md border border-line",
              node.bold ? "bg-line/50 text-primary" : "text-secondary",
            )}
            title="Toggle bold"
          >
            <Bold size={13} />
          </button>
          <div className="flex items-center gap-1">
            {SWATCHES.map((c) => (
              <button
                key={c}
                onClick={() => updateNode(node.id, { color: c })}
                className="h-5 w-5 rounded"
                style={{
                  background: c,
                  outline: node.color === c ? "2px solid white" : "none",
                  outlineOffset: 1,
                }}
                aria-label={c}
              />
            ))}
            <button
              onClick={() => updateNode(node.id, { color: undefined })}
              className="text-[11px] text-secondary hover:text-primary"
            >
              Clear
            </button>
          </div>
        </div>

        <Field label={`Verification`}>
          <select
            value={node.verificationStatus}
            onChange={(e) =>
              updateNode(node.id, {
                verificationStatus: e.target.value as
                  | "unverified"
                  | "verified"
                  | "disputed",
              })
            }
            className="w-full rounded-md border border-line bg-canvas/40 px-2.5 py-1.5 text-[12px] text-primary"
          >
            <option value="unverified">Unverified</option>
            <option value="verified">Verified</option>
            <option value="disputed">Disputed</option>
          </select>
        </Field>

        <Field label={`Confidence ${Math.round((node.confidence ?? 0) * 100)}%`}>
          <input
            type="range"
            min={0}
            max={100}
            value={(node.confidence ?? 0) * 100}
            onChange={(e) =>
              updateNode(node.id, { confidence: Number(e.target.value) / 100 })
            }
            className="w-full"
          />
        </Field>

        {!isRoot && (
          <button
            onClick={() => {
              removeNode(node.id);
              useMindmapStore.getState().select(null);
            }}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-red-500/30 px-3 py-1.5 text-[12px] text-red-300 hover:bg-red-500/15"
          >
            <Trash2 size={13} /> Delete node
          </button>
        )}
      </div>
    </aside>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-3">
      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-secondary/70">
        {label}
      </label>
      {children}
    </div>
  );
}
