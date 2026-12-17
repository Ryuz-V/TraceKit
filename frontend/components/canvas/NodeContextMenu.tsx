"use client";

import { useState } from "react";
import { useMindmapStore, useUIStore } from "@/stores";
import { useReactFlow } from "@xyflow/react";
import {
  ContextMenuItem,
  GROUPS,
  type ActionId,
} from "./NodeContextMenuItems";
import { X, Trash2 } from "lucide-react";

export function NodeContextMenu() {
  const ctx = useUIStore((s) => s.contextMenu);
  const closeContextMenu = useUIStore((s) => s.closeContextMenu);
  const nodes = useMindmapStore((s) => s.nodes);
  const updateNode = useMindmapStore((s) => s.updateNode);
  const addNode = useMindmapStore((s) => s.addNode);
  const removeNode = useMindmapStore((s) => s.removeNode);
  const duplicateNode = useMindmapStore((s) => s.duplicateNode);
  const setCollapsed = useMindmapStore((s) => s.setCollapsed);
  const isolate = useMindmapStore((s) => s.isolate);
  const setContextMenuItem = useUIStore((s) => s.setContextMenuItem);
  const reactFlow = useReactFlow();

  const [showColor, setShowColor] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!ctx.open || !ctx.nodeId) return null;

  const node = nodes.find((n) => n.id === ctx.nodeId);
  if (!node) return null;

  const isRoot = node.parentId === null;
  const hasChildren = nodes.some((n) => n.parentId === node.id);

  const COLORS = [
    "#3B82F6",
    "#2F9E6E",
    "#F59E0B",
    "#EF4444",
    "#8B5CF6",
    "#06B6D4",
  ];

  const perform = (action: ActionId) => {
    switch (action) {
      case "edit":
      case "properties":
      case "citations":
        closeContextMenu();
        break;
      case "bold":
        updateNode(node.id, { bold: !node.bold });
        closeContextMenu();
        break;
      case "color":
        setShowColor(true);
        break;
      case "addChild":
        addNew(node, node.id, "finding", "New finding");
        closeContextMenu();
        break;
      case "addSibling":
        if (!isRoot && node.parentId)
          addNew(node, node.parentId, node.type, `New ${node.type}`);
        closeContextMenu();
        break;
      case "duplicate":
        duplicateNode(node.id);
        closeContextMenu();
        break;
      case "verify":
        updateNode(node.id, { verificationStatus: "verified", confidence: 0.9 });
        closeContextMenu();
        break;
      case "addContext":
        setContextMenuItem(node.id);
        closeContextMenu();
        break;
      case "toggleCollapse":
        setCollapsed(node.id, !node.collapsed);
        closeContextMenu();
        break;
      case "zoomTo":
        reactFlow.setCenter(0, 0, { zoom: 1.2, duration: 300 });
        closeContextMenu();
        break;
      case "isolate":
        isolate(node.id);
        closeContextMenu();
        break;
      case "delete":
        if (isRoot || hasChildren) setConfirmDelete(true);
        else {
          removeNode(node.id);
          closeContextMenu();
        }
        break;
    }
  };

  const addNew = (parent: (typeof nodes)[number], parentId: string | null, type: import("@/types").NodeType, title: string) => {
    void parent;
    const now = new Date().toISOString();
    addNode({
      id: `node-${Date.now().toString(36)}`,
      projectId: parent.projectId,
      parentId: parentId === null ? null : parentId,
      order: nodes.filter((n) => n.parentId === parentId).length,
      type,
      title,
      evidence: [],
      citationIds: [],
      confidence: 0.5,
      verificationStatus: "unverified",
      collapsed: false,
      createdAt: now,
      updatedAt: now,
    });
  };

  const handleConfirmDelete = () => {
    if (isRoot) return;
    removeNode(node.id);
    closeContextMenu();
  };

  return (
    <div
      className="fixed z-50 min-w-[220px] rounded-lg border border-line bg-overlay p-1 shadow-xl"
      style={{
        top: Math.min(ctx.y, window.innerHeight - 360),
        left: Math.min(ctx.x, window.innerWidth - 240),
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {GROUPS.map((group) => (
        <div key={group.label} className="mb-0.5">
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-secondary/60">
            {group.label}
          </div>
          {group.actions.map((action) => {
            const disabled =
              (action === "delete" && isRoot) ||
              (action === "addSibling" && isRoot);
            if (disabled) return null;
            return (
              <ContextMenuItem
                key={action}
                action={action}
                disabled={!!disabled}
                onClick={() => perform(action)}
                showColor={showColor}
                setShowColor={setShowColor}
                colors={COLORS}
                onPickColor={(color) => {
                  updateNode(node.id, {
                    color: color === "clear" ? undefined : color,
                  });
                  setShowColor(false);
                  closeContextMenu();
                }}
              />
            );
          })}
        </div>
      ))}

      {confirmDelete && !isRoot && hasChildren && (
        <div className="mt-1 border-t border-line px-2 py-2 text-[12px] text-secondary">
          <div className="mb-2">This node has children. Delete the whole subtree?</div>
          <div className="flex gap-2">
            <button
              onClick={handleConfirmDelete}
              className="flex items-center gap-1 rounded bg-red-500/20 px-2 py-1 text-red-300 hover:bg-red-500/30"
            >
              <Trash2 size={12} /> Delete
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className="flex items-center gap-1 rounded bg-line/30 px-2 py-1 text-secondary hover:bg-line/40"
            >
              <X size={12} /> Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
