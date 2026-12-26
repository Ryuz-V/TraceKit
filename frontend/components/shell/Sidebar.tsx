"use client";

import { Plus } from "lucide-react";
import type { Project } from "@/types";
import { cn } from "@/lib/cn";

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function Sidebar({
  projects,
  activeProjectId,
  onSelectProject,
  onNewResearch,
}: {
  projects: Project[];
  activeProjectId: string;
  onSelectProject: (id: string) => void;
  onNewResearch?: () => void;
}) {
  return (
    <aside className="flex w-[264px] shrink-0 flex-col border-r border-line bg-surface pt-3">
      <div className="px-3">
        <button
          type="button"
          onClick={onNewResearch}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-accent px-3 py-2 text-[13px] font-semibold text-canvas transition-colors hover:bg-accent/85"
        >
          <Plus size={15} /> New Research
        </button>
      </div>

      <div className="mt-4 flex-1 overflow-y-auto px-3">
        <div className="px-1 pb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
          Projects
        </div>
        {projects.length === 0 ? (
          <div className="px-2 py-4 text-[12px] leading-relaxed text-muted">
            No projects yet. Click{" "}
            <span className="text-secondary">+ New Research</span> to create
            one.
          </div>
        ) : (
          <ul className="space-y-0.5">
            {projects.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onSelectProject(p.id)}
                  className={cn(
                    "group flex w-full flex-col rounded-md px-2.5 py-1.5 text-left transition-colors",
                    p.id === activeProjectId
                      ? "bg-line/50"
                      : "hover:bg-line/30",
                  )}
                >
                  <span
                    className={cn(
                      "truncate text-[13px]",
                      p.id === activeProjectId
                        ? "text-primary"
                        : "text-secondary group-hover:text-primary",
                    )}
                  >
                    {p.name}
                  </span>
                  <span className="text-[11px] text-muted">
                    {formatDate(p.lastUpdated)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

