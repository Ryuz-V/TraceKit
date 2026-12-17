"use client";

import { useEffect, useState, useCallback } from "react";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopToolbar } from "@/components/shell/TopToolbar";
import { IconRail } from "@/components/shell/IconRail";
import {
  ResearchCanvas,
  ResearchCanvasProvider,
  canvasRef,
} from "@/components/canvas/ResearchCanvas";
import { ResearchAssistantPanel } from "@/components/assistant/ResearchAssistantPanel";
import { NodePropertiesPanel } from "@/components/details/NodePropertiesPanel";
import { CitationViewer } from "@/components/details/CitationViewer";
import { TooltipProvider } from "@/components/ui/primitives";
import { useMindmapStore, useUIStore, useChatStore } from "@/stores";
import { researchService } from "@/services/mockResearchService";
import { SAMPLE_PROJECT_ID, sampleProjects } from "@/mocks/sample";
import { SearchDialog } from "./SearchDialog";
import { isTypingTarget } from "@/lib/shortcuts";

export function AppShell() {
  const [activeProject, setActiveProject] = useState(sampleProjects[0]);
  const projectId = useMindmapStore((s) => s.projectId);
  const setProject = useMindmapStore((s) => s.setProject);
  const [loaded, setLoaded] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Load project data through the service (no direct mock import in components).
  useEffect(() => {
    let cancelled = false;
    async function load(id: string) {
      const [nodes, citations] = await Promise.all([
        researchService.getNodes(id),
        researchService.getCitations(id),
      ]);
      if (cancelled) return;
      setProject(id, nodes, citations);
      setLoaded(true);
    }
    load(SAMPLE_PROJECT_ID);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectProject = useCallback(
    (id: string) => {
      const project = sampleProjects.find((p) => p.id === id);
      if (!project) return;
      setActiveProject(project);
    },
    [],
  );

  const toolbarHandles = {
    onZoomIn: () => canvasRef.current?.zoomIn(),
    onZoomOut: () => canvasRef.current?.zoomOut(),
    onFit: () => canvasRef.current?.fit(),
    onFullscreen: () => canvasRef.current?.fullscreen(),
    onSearch: () => setSearchOpen(true),
    onUndo: () =>
      useMindmapStore.temporal.getState().undo(),
    onRedo: () =>
      useMindmapStore.temporal.getState().redo(),
    onRelayout: () =>
      useMindmapStore.getState().clearAllPositions(),
    canUndo: false,
    canRedo: false,
    zoomPercent: 1,
    synced: false,
    onOpenShortcuts: () => {},
  };

  return (
    <TooltipProvider>
      <div className="flex h-screen w-full overflow-hidden bg-canvas text-primary">
        <Sidebar
          activeProjectId={activeProject.id}
          onSelectProject={handleSelectProject}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopToolbar project={activeProject} handles={toolbarHandles} />
          <div className="flex min-h-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col">
              <ResearchCanvasProvider>
                <ResearchCanvas />
              </ResearchCanvasProvider>
            </div>

            {searchOpen && <SearchDialog onClose={() => setSearchOpen(false)} />}

            <ResearchAssistantPanel />
            <NodePropertiesPanel />
            <CitationViewer />
            <IconRail />
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
