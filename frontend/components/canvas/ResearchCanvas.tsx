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
import { useMindmapStore } from "@/stores";
import { ResearchNode } from "./ResearchNode";
import { ResearchEdge } from "./ResearchEdge";
import { NodeContextMenu } from "./NodeContextMenu";
import { ZoomControls } from "./ZoomControls";
import { layoutMindmap, type LayoutNode } from "@/lib/layout";
import { useUIStore } from "@/stores";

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

export function ResearchCanvas() {
  const nodes = useMindmapStore((s) => s.nodes);
  const minimapVisible = useUIStore((s) => s.minimapVisible);
  const [rfNodes, setRfNodes, onNodesChange] = useNodesState<Node>([]);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const reactFlow = useReactFlow();

  const layout = useMemo(() => layoutMindmap(nodes), [nodes]);

  // Sync the layout into React Flow.
  useEffect(() => {
    const layoutNodes: Node[] = layout.nodes.map((n: LayoutNode) => ({
      id: n.id,
      type: "research",
      position: { x: n.x, y: n.y },
      data: { side: n.side },
    }));
    const layoutEdges: Edge[] = layout.edges.map((e, i) => ({
      id: `e-${e.source}-${e.target}-${i}`,
      source: e.source,
      sourceHandle: e.side,
      target: e.target,
      type: "research",
      data: { side: e.side },
    }));
    setRfNodes(layoutNodes);
    setRfEdges(layoutEdges);
  }, [layout, setRfNodes, setRfEdges]);

  // Center the view on the root on first load.
  useEffect(() => {
    if (layout.nodes.length > 0) {
      reactFlow.fitView({ duration: 0, maxZoom: 1 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout.nodes.length]);

  const handleNodeDragStop = useCallback((_e: unknown, node: Node) => {
    useMindmapStore
      .getState()
      .setNodePosition(node.id, { x: node.position.x, y: node.position.y });
  }, []);

  const handleContextMenu = useCallback((event: React.MouseEvent) => {
    const target = event.target as HTMLElement;
    const node = target.closest("[data-nodeid]") as HTMLElement | null;
    const nodeId = node?.dataset.nodeid ?? null;
    useUIStore
      .getState()
      .openContextMenu(event.clientX, event.clientY, nodeId);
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
          color="#2a2a2a"
        />
        {minimapVisible && (
          <MiniMap
            nodeColor="#2a2a2a"
            maskColor="rgba(0,0,0,0.6)"
            pannable
            zoomable
            style={{ width: 160, height: 120 }}
          />
        )}
      </ReactFlow>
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
