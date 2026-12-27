"use client";

import { useCallback, useEffect, useMemo } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  BackgroundVariant,
  type Node,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { X } from "lucide-react";
import { useMindmapStore, useUIStore } from "@/stores";
import { ResearchNode } from "./ResearchNode";
import { ResearchEdge } from "./ResearchEdge";
import { NodeContextMenu } from "./NodeContextMenu";
import { ZoomControls } from "./ZoomControls";
import { layoutMindmap, type LayoutNode } from "@/lib/layout";
import { buildIndex, getAncestorIds, getSubtreeIds } from "@/lib/tree";

const NODE_TYPES: import("@xyflow/react").NodeTypes = { research: ResearchNode };
const EDGE_TYPES: import("@xyflow/react").EdgeTypes = { research: ResearchEdge };
// layoutMindmap returns node centers, not top-left corners.
const NODE_ORIGIN: import("@xyflow/react").NodeOrigin = [0.5, 0.5];

/** Module-level handle so the toolbar (outside the ReactFlow provider) can
 *  drive zoom / fit / fullscreen. Populated by ResearchCanvas on mount. */
export const canvasRef: {
  current:
    | {
        zoomIn: () => void;
        zoomOut: () => void;
        fit: () => void;
        fullscreen: () => void;
        getZoom: () => number;
      }
    | null;
} = { current: null };

export function ResearchCanvas({
  caseNumber = "CASE #0001",
}: {
  caseNumber?: string;
}) {
  const nodes = useMindmapStore((s) => s.nodes);
  const selectedNodeId = useMindmapStore((s) => s.selectedNodeId);
  const storeIsolatedId = useMindmapStore((s) => s.isolatedNodeId);
  const uiIsolatedId = useUIStore((s) => s.isolatedNodeId);
  const minimapVisible = useUIStore((s) => s.minimapVisible);

  const isolatedNodeId = storeIsolatedId ?? uiIsolatedId;

  const [rfNodes, setRfNodes, onNodesChange] = useNodesState<Node>([]);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const reactFlow = useReactFlow();

  const nodeIndex = useMemo(() => buildIndex(nodes), [nodes]);
  const layout = useMemo(() => layoutMindmap(nodes), [nodes]);

  const isolatedSet = useMemo(() => {
    if (!isolatedNodeId || !nodeIndex.has(isolatedNodeId)) return null;
    return new Set(getSubtreeIds(nodes, isolatedNodeId));
  }, [isolatedNodeId, nodeIndex, nodes]);

  const trailSet = useMemo(() => {
    if (!selectedNodeId || !nodeIndex.has(selectedNodeId)) {
      return new Set<string>();
    }
    return new Set<string>([
      selectedNodeId,
      ...getAncestorIds(nodeIndex, selectedNodeId),
    ]);
  }, [selectedNodeId, nodeIndex]);

  // Sync the layout into React Flow.
  useEffect(() => {
    const visibleLayoutNodes = isolatedSet
      ? layout.nodes.filter((n) => isolatedSet.has(n.id))
      : layout.nodes;

    const visibleLayoutEdges = isolatedSet
      ? layout.edges.filter(
          (e) => isolatedSet.has(e.source) && isolatedSet.has(e.target),
        )
      : layout.edges;

    const layoutNodes: Node[] = visibleLayoutNodes.map((n: LayoutNode) => ({
      id: n.id,
      type: "research",
      position: { x: n.x, y: n.y },
      selected: n.id === selectedNodeId,
      data: { side: n.side, caseNumber },
    }));

    const layoutEdges: Edge[] = visibleLayoutEdges.map((e, i) => {
      const targetNode = nodeIndex.get(e.target);
      const onTrail = trailSet.has(e.source) && trailSet.has(e.target);
      return {
        id: `e-${e.source}-${e.target}-${i}`,
        source: e.source,
        sourceHandle: e.side,
        target: e.target,
        type: "research",
        data: {
          side: e.side,
          targetStatus: targetNode?.verificationStatus ?? "unverified",
          onTrail,
        },
      };
    });

    setRfNodes(layoutNodes);
    setRfEdges(layoutEdges);
  }, [
    layout,
    isolatedSet,
    selectedNodeId,
    caseNumber,
    nodeIndex,
    trailSet,
    setRfNodes,
    setRfEdges,
  ]);

  // Center the view on first load and when toggling Isolate Lead mode.
  useEffect(() => {
    if (layout.nodes.length > 0) {
      const timer = window.setTimeout(() => {
        reactFlow.fitView({ duration: 200, maxZoom: 1 });
      }, 20);
      return () => window.clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout.nodes.length, isolatedNodeId]);

  const handleNodeDragStop = useCallback((_e: unknown, node: Node) => {
    useMindmapStore
      .getState()
      .setNodePosition(node.id, { x: node.position.x, y: node.position.y });
  }, []);

  const handleContextMenu = useCallback((event: React.MouseEvent) => {
    event.preventDefault();
    const target = event.target as HTMLElement;
    const node = target.closest("[data-nodeid]") as HTMLElement | null;
    const nodeId = node?.dataset.nodeid ?? null;
    if (nodeId) {
      useMindmapStore.getState().select(nodeId);
      useUIStore
        .getState()
        .openContextMenu(event.clientX, event.clientY, nodeId);
    } else {
      useUIStore.getState().closeContextMenu();
    }
  }, []);

  const handlePaneClick = useCallback(() => {
    const ui = useUIStore.getState();
    if (ui.contextMenu.open) ui.closeContextMenu();
    useMindmapStore.getState().select(null);
  }, []);

  // Expose the instance to the toolbar via canvasRef.
  useEffect(() => {
    canvasRef.current = {
      zoomIn: () => reactFlow.zoomIn({ duration: 200 }),
      zoomOut: () => reactFlow.zoomOut({ duration: 200 }),
      fit: () => reactFlow.fitView({ duration: 300 }),
      fullscreen: () => {
        const el = document.querySelector(
          ".research-canvas",
        ) as HTMLElement | null;
        if (!el) return;
        if (document.fullscreenElement) document.exitFullscreen();
        else el.requestFullscreen();
      },
      getZoom: () => reactFlow.getZoom(),
    };
  }, [reactFlow]);

  const isolatedNode = isolatedNodeId ? nodeIndex.get(isolatedNodeId) : undefined;

  const exitIsolation = () => {
    useMindmapStore.getState().isolate(null);
    useUIStore.getState().setContextMenuItem(null);
  };

  return (
    <div
      className="research-canvas relative flex-1 overflow-hidden bg-canvas"
      onContextMenu={handleContextMenu}
    >
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStop={handleNodeDragStop}
        onNodeClick={(_e, node) => useMindmapStore.getState().select(node.id)}
        onPaneClick={handlePaneClick}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        nodeOrigin={NODE_ORIGIN}
        fitView
        minZoom={0.2}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        defaultEdgeOptions={{ type: "research" }}
        nodesConnectable={false}
        className="h-full w-full"
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="rgb(var(--color-dots))"
        />
        {minimapVisible && (
          <MiniMap
            nodeColor={(n) =>
              n.id === selectedNodeId
                ? "rgb(var(--color-accent))"
                : "rgb(var(--color-secondary))"
            }
            maskColor="rgb(var(--color-canvas) / 0.7)"
            pannable
            zoomable
            style={{ width: 160, height: 120 }}
          />
        )}
      </ReactFlow>

      {/* Isolation mode ("Isolate Lead") radial flashlight vignette */}
      {isolatedSet && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10"
            style={{
              background:
                "radial-gradient(circle at 50% 50%, transparent 35%, rgb(var(--color-canvas) / 0.7) 100%)",
            }}
          />
          <div className="absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-2 rounded border border-accent/40 bg-overlay/95 px-3 py-1 shadow-lg">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
              Isolated Lead
            </span>
            {isolatedNode && (
              <span className="max-w-[240px] truncate text-[12px] text-primary">
                {isolatedNode.title}
              </span>
            )}
            <button
              type="button"
              onClick={exitIsolation}
              aria-label="Exit isolated lead"
              className="ml-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted hover:bg-line/40 hover:text-primary"
            >
              <X size={11} /> Esc
            </button>
          </div>
        </>
      )}

      <NodeContextMenu />
      <ZoomControls />
    </div>
  );
}

export function ResearchCanvasProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ReactFlowProvider>{children}</ReactFlowProvider>;
}

export function useCanvas() {
  return canvasRef.current;
}
