"use client";

import {
  Bold,
  Palette,
  Plus,
  CopyPlus,
  FileCheck2,
  PlusCircle,
  ChevronsDownUp,
  Maximize,
  Focus,
  Trash2,
  Sliders,
  Quote,
  PenLine,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";

export type ActionId =
  | "edit"
  | "bold"
  | "color"
  | "addChild"
  | "addSibling"
  | "duplicate"
  | "verify"
  | "addContext"
  | "toggleCollapse"
  | "zoomTo"
  | "isolate"
  | "delete"
  | "properties"
  | "citations";

export const GROUPS: Array<{ label: string; actions: ActionId[] }> = [
  { label: "EDIT", actions: ["edit", "bold", "color"] },
  { label: "STRUCTURE", actions: ["addChild", "addSibling", "duplicate"] },
  { label: "AI", actions: ["verify", "addContext"] },
  { label: "VIEW", actions: ["toggleCollapse", "zoomTo", "isolate"] },
  { label: "DANGER", actions: ["delete"] },
  { label: "INFO", actions: ["properties", "citations"] },
];

const LABELS: Record<ActionId, string> = {
  edit: "Edit Node",
  bold: "Toggle Bold",
  color: "Change Node Color",
  addChild: "Add Child",
  addSibling: "Add Sibling",
  duplicate: "Duplicate",
  verify: "Cross-examine",
  addContext: "Add to Case Notes",
  toggleCollapse: "Toggle Collapse",
  zoomTo: "Zoom to Node",
  isolate: "Isolate Lead",
  delete: "Delete",
  properties: "Case Details",
  citations: "View Exhibits",
};

const ICONS: Record<
  ActionId,
  React.ComponentType<{ size?: number | string; className?: string }>
> = {
  edit: PenLine,
  bold: Bold,
  color: Palette,
  addChild: Plus,
  addSibling: Plus,
  duplicate: CopyPlus,
  verify: FileCheck2,
  addContext: PlusCircle,
  toggleCollapse: ChevronsDownUp,
  zoomTo: Maximize,
  isolate: Focus,
  delete: Trash2,
  properties: Sliders,
  citations: Quote,
};

const SHORTCUTS: Partial<Record<ActionId, string>> = {
  edit: "F2",
  bold: "Ctrl+B",
  addChild: "Tab",
  addSibling: "Enter",
  duplicate: "D",
  verify: "F3",
  addContext: "A",
  toggleCollapse: "Space",
  zoomTo: "Z",
  isolate: "I",
  delete: "Del",
};

export function ContextMenuItem({
  action,
  disabled,
  onClick,
  showColor,
  colors,
  onPickColor,
}: {
  action: ActionId;
  disabled?: boolean;
  onClick: () => void;
  showColor: boolean;
  setShowColor: (v: boolean) => void;
  colors: string[];
  onPickColor: (color: string) => void;
}) {
  const Icon = ICONS[action];

  if (action === "color") {
    return (
      <div>
        <button
          type="button"
          onClick={onClick}
          className={cn(
            "flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px]",
            disabled
              ? "opacity-40"
              : "text-secondary hover:bg-line/40 hover:text-primary",
          )}
        >
          <Icon size={13} />
          {LABELS[action]}
        </button>
        {showColor && (
          <div className="ml-6 mt-1 flex flex-wrap gap-1.5 rounded-md border border-line bg-canvas/60 p-2">
            {colors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => onPickColor(color)}
                className="h-5 w-5 rounded-[3px] border border-line/60"
                style={{ background: color }}
                aria-label={`Set node color ${color}`}
              />
            ))}
            <button
              type="button"
              onClick={() => onPickColor("clear")}
              aria-label="Clear node color"
              className="flex h-5 w-5 items-center justify-center rounded-[3px] border border-line text-secondary hover:text-primary"
            >
              <X size={10} />
            </button>
          </div>
        )}
      </div>
    );
  }

  const shortcut = SHORTCUTS[action];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px]",
        disabled
          ? "opacity-40"
          : action === "delete"
            ? "text-secondary hover:bg-disputed/15 hover:text-disputed"
            : "text-secondary hover:bg-line/40 hover:text-primary",
      )}
    >
      <Icon size={13} />
      <span className="flex-1">{LABELS[action]}</span>
      {shortcut && (
        <span className="font-mono text-[10px] text-muted">{shortcut}</span>
      )}
    </button>
  );
}
