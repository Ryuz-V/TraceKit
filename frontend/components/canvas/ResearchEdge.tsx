"use client";

import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
} from "@xyflow/react";
import type { VerificationStatus } from "@/types";

interface ResearchEdgeData {
  side?: "left" | "right";
  targetStatus?: VerificationStatus;
  onTrail?: boolean;
}

export function ResearchEdge(props: EdgeProps) {
  const {
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    label,
    data,
  } = props;

  const edgeData = (data as ResearchEdgeData | undefined) ?? {};
  const isDisputed = edgeData.targetStatus === "disputed";
  const isOnTrail = Boolean(edgeData.onTrail || props.selected);

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  const stroke = isOnTrail
    ? "rgb(var(--color-accent))"
    : isDisputed
      ? "rgb(var(--color-disputed))"
      : "rgb(var(--color-edge))";

  const strokeWidth = isOnTrail ? 1.5 : 1.25;
  const strokeDasharray = isDisputed ? "4 3" : undefined;

  return (
    <>
      <BaseEdge
        id={props.id}
        path={edgePath}
        style={{
          stroke,
          strokeWidth,
          strokeDasharray,
        }}
      />
      {label && (
        <EdgeLabelRenderer>
          <div
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: "all",
            }}
            className="rounded bg-overlay px-1.5 py-0.5 font-mono text-[10px] text-secondary"
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
