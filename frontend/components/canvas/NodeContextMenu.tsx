"use client";

import { useState } from "react";
import { useChatStore, useMindmapStore, useUIStore } from "@/stores";
import { useReactFlow } from "@xyflow/react";
import {
  ContextMenuItem,
  GROUPS,
  type ActionId,
} from "./NodeContextMenuItems";
import { ARCHIVE_SWATCHES } from "@/lib/nodeHelpers";
import { X, Trash2 } from "lucide-react";

/** Full menu height plus margin; shorter windows scroll the menu instead. */
const MENU_HEIGHT = 616;

export function NodeContextMenu() {
  const ctx = useUIStore((s) => s.contextMenu);
  const closeContextMenu = useUIStore((s) => s.closeContextMenu);
  const setRail = useUIStore((s) => s.setRail);
  const setContextMenuItem = useUIStore((s) => s.setContextMenuItem);
  const nodes = useMindmapStore((s) => s.nodes);
  const select = useMindmapStore((s) => s.select);
  const updateNode = useMindmapStore((s) => s.updateNode);
  const addNode = useMindmapStore((s) => s.addNode);
  const removeNode = useMindmapStore((s) => s.removeNode);
  const duplicateNode = useMindmapStore((s) => s.duplicateNode);
  const setCollapsed = useMindmapStore((s) => s.setCollapsed);
  const isolate = useMindmapStore((s) => s.isolate);
  const reactFlow = useReactFlow();

  const [showColor, setShowColor] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!ctx.open || !ctx.nodeId) return null;

  const node = nodes.find((n) => n.id === ctx.nodeId);
  if (!node) return null;

  const isRoot = node.parentId === null;
  const hasChildren = nodes.some((n) => n.parentId === node.id);

  const perform = (action: ActionId) => {
    switch (action) {
      case "edit":
      case "properties":
        select(node.id);
        setRail("properties");
        closeContextMenu();
        break;
      case "citations":
        select(node.id);
        setRail("citations");
        closeContextMenu();
        break;
      case "bold":
        updateNode(node.id, { bold: !node.bold });
        closeContextMenu();
        break;
      case "color":
        setShowColor((prev) => !prev);
        break;
      case "addChild":
        addNew(node, node.id, "finding", "New clue");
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
        updateNode(node.id, {
          verificationStatus: "verified",
          confidence: 0.9,
        });
        closeContextMenu();
        break;
      case "addContext":
        useChatStore.getState().addContext({
          id: `ctx-${node.id}`,
          label: node.title,
          kind: "node",
          refId: node.id,
        });
        closeContextMenu();
        break;
      case "toggleCollapse":
        setCollapsed(node.id, !node.collapsed);
        closeContextMenu();
        break;
      case "zoomTo": {
        const rfNode = reactFlow.getNode(node.id);
        const cx = rfNode?.position.x ?? 0;
        const cy = rfNode?.position.y ?? 0;
        reactFlow.setCenter(cx, cy, { zoom: 1.2, duration: 300 });
        closeContextMenu();
        break;
      }
      case "isolate":
        isolate(node.id);
        setContextMenuItem(node.id);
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

  const addNew = (
    parent: (typeof nodes)[number],
    parentId: string | null,
    type: import("@/types").NodeType,
    title: string,
  ) => {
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
    setConfirmDelete(false);
    closeContextMenu();
  };

  const safeTop =
    typeof window !== "undefined"
      ? Math.max(8, Math.min(ctx.y, window.innerHeight - MENU_HEIGHT))
      : ctx.y;
  const safeLeft =
    typeof window !== "undefined"
      ? Math.max(8, Math.min(ctx.x, window.innerWidth - 250))
      : ctx.x;

  return (
    <div
      className="fixed z-50 min-w-[228px] overflow-y-auto rounded-lg border border-line bg-overlay p-1 shadow-xl"
      style={{
        top: safeTop,
        left: safeLeft,
        maxHeight: `calc(100vh - ${safeTop + 8}px)`,
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {GROUPS.map((group) => (
        <div key={group.label} className="mb-0.5">
          <div className="px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
            {group.label}
          </div>
          {group.actions.map((action) => {
            const disabled =
              (action === "delete" && isRoot) ||
              (action === "addSibling" && isRoot) ||
              (action === "duplicate" && isRoot);
            if (disabled) return null;
            return (
              <ContextMenuItem
                key={action}
                action={action}
                disabled={Boolean(disabled)}
                onClick={() => perform(action)}
                showColor={showColor}
                setShowColor={setShowColor}
                colors={[...ARCHIVE_SWATCHES]}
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
          <div className="mb-2">
            This node has children. Delete the whole subtree?
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="flex items-center gap-1 rounded bg-disputed/20 px-2 py-1 text-disputed hover:bg-disputed/30"
            >
              <Trash2 size={12} /> Delete
            </button>
            <button
              type="button"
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
