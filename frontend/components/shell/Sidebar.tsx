"use client";

import { useState } from "react";
import {
  BrainCircuit,
  BookMarked,
  FileStack,
  FolderOpen,
  Plus,
  Settings2,
  FileText,
} from "lucide-react";
import { sampleProjects } from "@/mocks/sample";
import { WorkspaceSelector } from "./WorkspaceSelector";
import { cn } from "@/lib/cn";

const NAV = [
  { id: "projects", label: "Projects", icon: FolderOpen },
  { id: "knowledge", label: "Knowledge Bases", icon: BookMarked },
  { id: "sources", label: "Research Sources", icon: FileStack },
  { id: "reports", label: "Research Reports", icon: FileText },
] as const;

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function Sidebar({
  activeProjectId,
  onSelectProject,
}: {
  activeProjectId: string;
  onSelectProject: (id: string) => void;
}) {
  const [activeNav, setActiveNav] = useState<string>("projects");

  return (
    <aside className="flex w-[264px] shrink-0 flex-col bg-surface">
      <div className="flex items-center gap-2 px-4 pb-4 pt-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 text-accent">
          <BrainCircuit size={18} />
        </div>
        <div className="leading-tight">
          <div className="text-[15px] font-semibold text-primary">
            Research Intelligence
          </div>
          <div className="text-[11px] text-secondary">Workspace</div>
        </div>
      </div>

      <nav className="px-3">
        <ul className="space-y-0.5">
          {NAV.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => setActiveNav(item.id)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition-colors",
                  activeNav === item.id
                    ? "bg-line/50 text-primary"
                    : "text-secondary hover:bg-line/30 hover:text-primary",
                )}
              >
                <item.icon size={15} />
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="px-3 pt-4">
        <WorkspaceSelector />
      </div>

      <div className="px-3 pt-3">
        <button
          type="button"
          className="flex w-full items-center justify-center gap-2 rounded-md bg-accent px-3 py-2 text-[13px] font-medium text-white transition-colors hover:bg-accent/85"
        >
          <Plus size={15} /> New Research
        </button>
      </div>

      <div className="mt-4 flex-1 overflow-y-auto px-3">
        <div className="px-1 pb-1 text-[10px] font-semibold uppercase tracking-wider text-secondary/70">
          Projects
        </div>
        <ul className="space-y-0.5">
          {sampleProjects.map((p) => (
            <li key={p.id}>
              <button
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
                <span className="text-[11px] text-secondary/70">
                  {formatDate(p.lastUpdated)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-center gap-2.5 border-t border-line px-3 py-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-accent/30 to-accent/10 text-[13px] font-semibold text-primary">
          RI
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-[13px] text-primary">Researcher</div>
          <div className="truncate text-[11px] text-secondary">ri@example.com</div>
        </div>
        <button
          type="button"
          aria-label="Workspace settings"
          className="flex h-7 w-7 items-center justify-center rounded-md text-secondary hover:bg-line/40 hover:text-primary"
        >
          <Settings2 size={15} />
        </button>
      </div>
    </aside>
  );
}
