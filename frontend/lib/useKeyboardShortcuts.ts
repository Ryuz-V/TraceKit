"use client";

import { useEffect } from "react";
import { useChatStore, useMindmapStore, useUIStore } from "@/stores";
import { isTypingTarget } from "@/lib/shortcuts";
import { canvasRef } from "@/components/canvas/ResearchCanvas";

/**
 * Global keyboard shortcuts. Disabled while typing in an input/textarea.
 * Handles: Esc (close menu / exit isolation / deselect), undo/redo, and the
 * node actions from the context menu (add child, add sibling, duplicate,
 * delete, toggle collapse, zoom, isolate, bold, edit, cross-examine, case notes).
 */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) {
        if (e.key === "Escape") {
          (e.target as HTMLElement).blur?.();
        }
        return;
      }

      const ui = useUIStore.getState();
      const mind = useMindmapStore.getState();
      const selectedId = mind.selectedNodeId;

      // Escape cascade: close context menu -> exit isolation -> deselect.
      if (e.key === "Escape") {
        if (ui.contextMenu.open) {
          ui.closeContextMenu();
          return;
        }
        if (ui.isolatedNodeId || mind.isolatedNodeId) {
          useMindmapStore.getState().isolate(null);
          useUIStore.getState().setContextMenuItem(null);
          return;
        }
        if (selectedId) {
          mind.select(null);
          return;
        }
      }

      // Undo / redo
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        const t = useMindmapStore.temporal.getState();
        if (e.shiftKey) t.redo();
        else t.undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        useMindmapStore.temporal.getState().redo();
        return;
      }

      const index = new Map(mind.nodes.map((n) => [n.id, n]));

      const addChild = () => {
        const target = selectedId ?? "root";
        const parentNode = index.get(target);
        if (!parentNode) return;
        const now = new Date().toISOString();
        const siblings = mind.nodes.filter((n) => n.parentId === target);
        useMindmapStore.getState().addNode({
          id: `node-${Date.now().toString(36)}`,
          projectId: parentNode.projectId,
          parentId: target,
          order: siblings.length,
          type: "finding",
          title: "New clue",
          evidence: [],
          citationIds: [],
          confidence: 0.5,
          verificationStatus: "unverified",
          collapsed: false,
          createdAt: now,
          updatedAt: now,
        });
      };

      const addSibling = () => {
        if (!selectedId) return;
        const parent = mind.nodes.find((n) => n.id === selectedId);
        if (!parent || parent.parentId === null) return;
        const now = new Date().toISOString();
        const siblings = mind.nodes.filter((n) => n.parentId === parent.parentId);
        useMindmapStore.getState().addNode({
          id: `node-${Date.now().toString(36)}`,
          projectId: parent.projectId,
          parentId: parent.parentId ?? null,
          order: siblings.length,
          type: parent.type,
          title: `New ${parent.type}`,
          evidence: [],
          citationIds: [],
          confidence: 0.5,
          verificationStatus: "unverified",
          collapsed: false,
          createdAt: now,
          updatedAt: now,
        });
      };

      const removeSelected = () => {
        if (!selectedId) return;
        const node = index.get(selectedId);
        if (!node || node.parentId === null) return;
        useMindmapStore.getState().removeNode(selectedId);
      };

      switch (e.key) {
        case "F2":
          if (selectedId) {
            e.preventDefault();
            useUIStore.getState().setRail("properties");
          }
          break;
        case "F3":
          if (selectedId) {
            e.preventDefault();
            useMindmapStore
              .getState()
              .updateNode(selectedId, {
                verificationStatus: "verified",
                confidence: 0.9,
              });
          }
          break;
        case "a":
        case "A":
          if (!e.ctrlKey && !e.metaKey && selectedId) {
            const n = index.get(selectedId);
            if (n) {
              useChatStore.getState().addContext({
                id: `ctx-${n.id}`,
                label: n.title,
                kind: "node",
                refId: n.id,
              });
            }
          }
          break;
        case "Tab":
          e.preventDefault();
          addChild();
          break;
        case "Enter":
          if (selectedId) addSibling();
          break;
        case "d":
        case "D":
          if (!e.ctrlKey && !e.metaKey && selectedId) {
            useMindmapStore.getState().duplicateNode(selectedId);
          }
          break;
        case "Delete":
        case "Backspace":
          e.preventDefault();
          removeSelected();
          break;
        case " ":
          e.preventDefault();
          if (selectedId) {
            const n = index.get(selectedId);
            useMindmapStore.getState().setCollapsed(selectedId, !n?.collapsed);
          }
          break;
        case "z":
        case "Z":
          if (!e.ctrlKey && !e.metaKey) canvasRef.current?.fit();
          break;
        case "i":
        case "I":
          if (!e.ctrlKey && !e.metaKey && selectedId) {
            useMindmapStore.getState().isolate(selectedId);
            useUIStore.getState().setContextMenuItem(selectedId);
          }
          break;
        case "b":
        case "B":
          if ((e.ctrlKey || e.metaKey) && selectedId) {
            e.preventDefault();
            const n = index.get(selectedId);
            useMindmapStore
              .getState()
              .updateNode(selectedId, { bold: !n?.bold });
          }
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
}
