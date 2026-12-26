"use client";

import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";

export function CreateProjectDialog({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (name: string) => void;
}) {
  const [name, setName] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate(trimmed);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-lg border border-line bg-overlay p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-primary">
              Create New Research Project
            </h2>
            <p className="mt-0.5 text-[12px] text-secondary">
              Starts a new conversation with a blank canvas.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md p-1 text-secondary hover:bg-line/40 hover:text-primary"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="new-project-name"
              className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-muted"
            >
              Project Name
            </label>
            <input
              id="new-project-name"
              autoFocus
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. AI Agent Tracing Benchmark"
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-[13px] text-primary placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-line px-3 py-1.5 text-[13px] text-secondary transition-colors hover:bg-line/30 hover:text-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-1.5 text-[13px] font-semibold text-canvas transition-colors hover:bg-accent/85 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus size={14} />
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

