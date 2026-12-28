"use client";

import { X, Trash2, Bold } from "lucide-react";
import { useMindmapStore, useUIStore } from "@/stores";
import {
  ARCHIVE_SWATCHES,
  NODE_TYPE_LABELS,
  nodeTypeLabel,
} from "@/lib/nodeHelpers";
import { VerificationStamp } from "@/components/canvas/ResearchNode";
import type { NodeType, VerificationStatus } from "@/types";
import { cn } from "@/lib/cn";

const TYPE_OPTIONS = Object.entries(NODE_TYPE_LABELS) as Array<
  [NodeType, string]
>;

const STATUS_OPTIONS: Array<{ id: VerificationStatus; label: string }> = [
  { id: "unverified", label: "Unverified" },
  { id: "verified", label: "Verified" },
  { id: "disputed", label: "Disputed" },
];

export function NodePropertiesPanel() {
  const activeRail = useUIStore((s) => s.activeRail);
  const node = useMindmapStore((s) =>
    s.nodes.find((n) => n.id === s.selectedNodeId),
  );
  const updateNode = useMindmapStore((s) => s.updateNode);
  const removeNode = useMindmapStore((s) => s.removeNode);

  if (activeRail !== "properties") return null;

  if (!node) {
    return (
      <aside className="flex w-[340px] shrink-0 flex-col border-l border-line bg-panel">
        <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
          <span className="text-[13px] font-semibold text-primary">
            Case Details
          </span>
          <button
            type="button"
            onClick={() => useUIStore.getState().setRail(undefined)}
            aria-label="Close Case Details"
            className="text-secondary hover:text-primary"
          >
            <X size={15} />
          </button>
        </div>
        <div className="flex flex-1 items-center justify-center p-6 text-center text-[12px] text-muted">
          Select a lead or clue on the case board to inspect its details.
        </div>
      </aside>
    );
  }

  const isRoot = node.parentId === null;

  return (
    <aside className="flex w-[340px] shrink-0 flex-col border-l border-line bg-panel">
      <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
        <span className="text-[13px] font-semibold text-primary">
          Case Details
        </span>
        <button
          type="button"
          onClick={() => useUIStore.getState().setRail(undefined)}
          aria-label="Close Case Details"
          className="text-secondary hover:text-primary"
        >
          <X size={15} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <Field label="Role in Case">
          {isRoot ? (
            <div className="inline-block rounded border border-accent/40 bg-accent/[0.1] px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-accent">
              {nodeTypeLabel(node)}
            </div>
          ) : (
            <select
              value={node.type}
              onChange={(e) =>
                updateNode(node.id, { type: e.target.value as NodeType })
              }
              className="w-full rounded-md border border-line bg-overlay px-2.5 py-1.5 text-[12px] text-primary focus:border-accent focus:outline-none"
            >
              {TYPE_OPTIONS.map(([type, label]) => (
                <option key={type} value={type}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field label="Title">
          <input
            value={node.title}
            onChange={(e) => updateNode(node.id, { title: e.target.value })}
            className="w-full rounded-md border border-line bg-overlay px-2.5 py-1.5 text-[13px] text-primary focus:border-accent focus:outline-none"
          />
        </Field>

        <Field label="Description">
          <textarea
            value={node.description ?? ""}
            rows={3}
            onChange={(e) =>
              updateNode(node.id, { description: e.target.value })
            }
            className="w-full resize-none rounded-md border border-line bg-overlay px-2.5 py-1.5 text-[12px] text-primary focus:border-accent focus:outline-none"
          />
        </Field>

        <Field label="Marker & Style">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateNode(node.id, { bold: !node.bold })}
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-md border border-line",
                node.bold
                  ? "border-accent bg-accent/15 text-accent"
                  : "text-secondary hover:text-primary",
              )}
              title="Toggle bold"
              aria-label="Toggle bold"
            >
              <Bold size={13} />
            </button>
            <div className="flex items-center gap-1.5">
              {ARCHIVE_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => updateNode(node.id, { color: c })}
                  className="h-5 w-5 rounded-[3px] border border-line/60"
                  style={{
                    background: c,
                    outline:
                      node.color === c
                        ? "2px solid rgb(var(--color-primary))"
                        : "none",
                    outlineOffset: 1,
                  }}
                  aria-label={`Set color ${c}`}
                />
              ))}
              <button
                type="button"
                onClick={() => updateNode(node.id, { color: undefined })}
                className="ml-0.5 text-[11px] text-secondary hover:text-primary"
              >
                Clear
              </button>
            </div>
          </div>
        </Field>

        <div className="mb-3">
          <div className="mb-1.5 flex items-center justify-between">
            <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
              Verification Stamp
            </label>
            <VerificationStamp
              status={node.verificationStatus}
              nodeId={node.id}
              showUnverified
            />
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {STATUS_OPTIONS.map((opt) => {
              const active = node.verificationStatus === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    updateNode(node.id, { verificationStatus: opt.id })
                  }
                  className={cn(
                    "rounded-md border px-2 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors",
                    active && opt.id === "verified"
                      ? "border-verified bg-verified/15 text-verified"
                      : active && opt.id === "disputed"
                        ? "border-disputed bg-disputed/15 text-disputed"
                        : active
                          ? "border-muted bg-overlay text-primary"
                          : "border-line bg-overlay/50 text-muted hover:text-primary",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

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
            style={{ accentColor: "rgb(var(--color-accent))" }}
          />
        </Field>

        {!isRoot && (
          <button
            type="button"
            onClick={() => {
              removeNode(node.id);
              useMindmapStore.getState().select(null);
            }}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-disputed/35 px-3 py-1.5 text-[12px] text-disputed transition-colors hover:bg-disputed/15"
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
      <label className="mb-1 block font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
        {label}
      </label>
      {children}
    </div>
  );
}
