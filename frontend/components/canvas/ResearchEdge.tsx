"use client";

import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from "@xyflow/react";

export function ResearchEdge(props: EdgeProps) {
  const { sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, label, data } = props;
  const side = (data as { side?: "left" | "right" } | undefined)?.side;

  // Bezier path for smooth curved edges.
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  return (
    <>
      <BaseEdge
        id={props.id}
        path={edgePath}
        style={{
          stroke: "var(--color-line)",
          strokeWidth: 1.25,
          ...(props.selected
            ? { stroke: "var(--color-accent)", strokeWidth: 1.5 }
            : {}),
        }}
      />
      {label && (
        <EdgeLabelRenderer>
          <div
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: "all",
            }}
            className="rounded bg-overlay px-1.5 py-0.5 text-[10px] text-secondary"
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
