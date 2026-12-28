"use client";

import {
  ZoomIn,
  ZoomOut,
  Maximize,
  Map as MapIcon,
  RefreshCw,
} from "lucide-react";
import { useReactFlow } from "@xyflow/react";
import { IconBtn } from "@/components/ui/primitives";
import { useUIStore, useMindmapStore } from "@/stores";

export function ZoomControls() {
  const reactFlow = useReactFlow();
  const toggleMinimap = useUIStore((s) => s.toggleMinimap);
  const minimapVisible = useUIStore((s) => s.minimapVisible);
  const clearAllPositions = useMindmapStore((s) => s.clearAllPositions);

  return (
    <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-1 rounded-lg border border-line bg-overlay p-1 shadow-lg">
      <IconBtn
        icon={<ZoomIn size={15} />}
        label="Zoom in"
        onClick={() => reactFlow.zoomIn({ duration: 200 })}
      />
      <IconBtn
        icon={<ZoomOut size={15} />}
        label="Zoom out"
        onClick={() => reactFlow.zoomOut({ duration: 200 })}
      />
      <IconBtn
        icon={<Maximize size={15} />}
        label="Fit to screen"
        onClick={() => reactFlow.fitView({ duration: 300 })}
      />
      <IconBtn
        icon={<MapIcon size={15} />}
        label={minimapVisible ? "Hide minimap" : "Show minimap"}
        active={minimapVisible}
        onClick={toggleMinimap}
      />
      <IconBtn
        icon={<RefreshCw size={15} />}
        label="Re-layout (reset dragged positions)"
        onClick={() => clearAllPositions()}
      />
    </div>
  );
}
