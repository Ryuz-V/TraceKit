"use client";

import {
  Bold,
  Palette,
  Plus,
  CopyPlus,
  Sparkles,
  PlusCircle,
  ChevronsDownUp,
  Maximize,
  Trash2,
  Sliders,
  Quote,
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
  { label: "Edit", actions: ["edit", "bold", "color"] },
  { label: "Structure", actions: ["addChild", "addSibling", "duplicate"] },
  { label: "AI", actions: ["verify", "addContext"] },
  { label: "View", actions: ["toggleCollapse", "zoomTo", "isolate"] },
  { label: "Danger", actions: ["delete"] },
  { label: "Info", actions: ["properties", "citations"] },
];

const LABELS: Record<ActionId, string> = {
  edit: "Edit Node",
  bold: "Toggle Bold",
  color: "Change Node Color",
  addChild: "Add Child",
  addSibling: "Add Sibling",
  duplicate: "Duplicate",
  verify: "AI Verify Selected Node",
  addContext: "Add to Agent Context",
  toggleCollapse: "Toggle Collapse",
  zoomTo: "Zoom to Node",
  isolate: "Enter Isolation Mode",
  delete: "Delete",
  properties: "Properties",
  citations: "Citations",
};

const ICONS: Record<
  ActionId,
  React.ComponentType<{ size?: number | string; className?: string }>
> = {
  edit: PlusCircle,
  bold: Bold,
  color: Palette,
  addChild: Plus,
  addSibling: Plus,
  duplicate: CopyPlus,
  verify: Sparkles,
  addContext: PlusCircle,
  toggleCollapse: ChevronsDownUp,
  zoomTo: Maximize,
  isolate: Maximize,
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
  setShowColor,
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
          onClick={onClick}
          className={cn(
            "flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px]",
            disabled
              ? "opacity-40"
              : "text-secondary hover:bg-line/30 hover:text-primary",
          )}
        >
          <Icon size={13} />
          {LABELS[action]}
        </button>
        {showColor && (
          <div className="ml-6 mt-1 flex flex-wrap gap-1.5 rounded-md border border-line bg-canvas/40 p-2">
            {colors.map((color) => (
              <button
                key={color}
                onClick={() => onPickColor(color)}
                className="h-5 w-5 rounded"
                style={{ background: color }}
                aria-label={`color ${color}`}
              />
            ))}
            <button
              onClick={() => onPickColor("clear")}
              className="flex h-5 w-5 items-center justify-center rounded border border-line text-secondary"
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
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px]",
        disabled
          ? "opacity-40"
          : action === "delete"
            ? "text-secondary hover:bg-red-500/15 hover:text-red-300"
            : "text-secondary hover:bg-line/30 hover:text-primary",
      )}
    >
      <Icon size={13} />
      <span className="flex-1">{LABELS[action]}</span>
      {shortcut && (
        <span className="text-[10px] text-secondary/50">{shortcut}</span>
      )}
    </button>
  );
}
