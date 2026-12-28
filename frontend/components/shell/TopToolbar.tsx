"use client";

import {
  Undo2,
  Redo2,
  Save,
  Share2,
  Search,
  Eye,
  ZoomIn,
  ZoomOut,
  Maximize,
  RefreshCw,
} from "lucide-react";
import { IconBtn } from "@/components/ui/primitives";

export interface ToolbarHandles {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onSearch: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onRelayout: () => void;
  onSave?: () => void;
  onOpenShortcuts?: () => void;
  canUndo: boolean;
  canRedo: boolean;
  zoomPercent: number;
  synced: boolean;
}

export function TopToolbar({
  project,
  handles,
}: {
  project: { name: string; lastUpdated: string } | null;
  handles: ToolbarHandles;
}) {
  const dateStr = project
    ? new Date(project.lastUpdated).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-toolbar px-3">
      <div className="flex min-w-0 items-baseline gap-2">
        <span className="truncate text-[15px] font-semibold text-primary">
          {project ? project.name : "No project selected"}
        </span>
        {dateStr && (
          <span className="shrink-0 text-[11px] text-secondary">
            Updated {dateStr}
          </span>
        )}
      </div>

      <div className="flex flex-1 justify-center px-2">
        <button
          type="button"
          onClick={handles.onSearch}
          className="group flex w-full max-w-md items-center gap-2 rounded-md border border-line bg-canvas/40 px-3 py-1.5 text-[13px] text-secondary transition-colors hover:border-line hover:bg-line/20"
        >
          <Search size={14} />
          <span className="flex-1 truncate text-left">
            Search nodes, findings, sources…
          </span>
        </button>
      </div>

      <div className="flex items-center gap-1">
        <IconBtn
          icon={<Undo2 size={15} />}
          label="Undo"
          disabled={!handles.canUndo}
          onClick={handles.onUndo}
        />
        <IconBtn
          icon={<Redo2 size={15} />}
          label="Redo"
          disabled={!handles.canRedo}
          onClick={handles.onRedo}
        />

        <div className="mx-1 h-5 w-px bg-line" />

        <IconBtn icon={<Eye size={15} />} label="Preview" />
        <IconBtn
          icon={<Save size={15} />}
          label="Save"
          onClick={handles.onSave}
        />
        <IconBtn icon={<Share2 size={15} />} label="Share" />

        <div className="mx-1 h-5 w-px bg-line" />

        <IconBtn
          icon={<ZoomOut size={15} />}
          label="Zoom out"
          onClick={handles.onZoomOut}
        />
        <button
          type="button"
          onClick={handles.onFit}
          className="min-w-[52px] rounded-md px-1.5 py-1 text-center text-[12px] text-secondary hover:bg-line/40"
          title="Fit to screen"
        >
          {Math.round(handles.zoomPercent * 100)}%
        </button>
        <IconBtn
          icon={<ZoomIn size={15} />}
          label="Zoom in"
          onClick={handles.onZoomIn}
        />
        <IconBtn
          icon={<Maximize size={15} />}
          label="Fit to screen"
          onClick={handles.onFit}
        />
        <IconBtn
          icon={<RefreshCw size={15} />}
          label="Re-layout (reset dragged positions)"
          onClick={handles.onRelayout}
        />
      </div>
    </header>
  );
}

