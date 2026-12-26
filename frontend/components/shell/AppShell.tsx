"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopToolbar } from "@/components/shell/TopToolbar";
import { IconRail } from "@/components/shell/IconRail";
import { CreateProjectDialog } from "@/components/shell/CreateProjectDialog";
import {
  ResearchCanvas,
  ResearchCanvasProvider,
  canvasRef,
} from "@/components/canvas/ResearchCanvas";
import { ResearchAssistantPanel } from "@/components/assistant/ResearchAssistantPanel";
import { NodePropertiesPanel } from "@/components/details/NodePropertiesPanel";
import { CitationViewer } from "@/components/details/CitationViewer";
import { TooltipProvider } from "@/components/ui/primitives";
import { useChatStore, useMindmapStore } from "@/stores";
import { getCaseNumber } from "@/lib/nodeHelpers";
import { loadWorkspace, saveWorkspace } from "@/lib/projectStorage";
import type { Citation, Project, ResearchNode } from "@/types";
import { SearchDialog } from "./SearchDialog";

export function AppShell() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const setProject = useMindmapStore((s) => s.setProject);
  const markSaved = useMindmapStore((s) => s.markSaved);
  const nodes = useMindmapStore((s) => s.nodes);
  const citations = useMindmapStore((s) => s.citations);
  const dirty = useMindmapStore((s) => s.dirty);
  const messagesByProject = useChatStore((s) => s.messagesByProject);

  const [searchOpen, setSearchOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [zoomPercent, setZoomPercent] = useState(1);

  const projectDataRef = useRef<
    Record<string, { nodes: ResearchNode[]; citations: Citation[] }>
  >({});

  // Restore saved projects, canvas data, and conversations from localStorage on mount.
  useEffect(() => {
    const saved = loadWorkspace();
    projectDataRef.current = { ...saved.canvasByProject };
    useChatStore.getState().hydrateMessages(saved.messagesByProject);

    if (saved.projects.length > 0) {
      const target =
        saved.projects.find((p) => p.id === saved.activeProjectId) ??
        saved.projects[0];
      const canvas = projectDataRef.current[target.id] ?? {
        nodes: [],
        citations: [],
      };
      setProjects(saved.projects);
      setActiveProject(target);
      setProject(target.id, canvas.nodes, canvas.citations);
      useChatStore.getState().setActiveProjectChat(target.id);
    } else {
      setProject("", [], []);
      useChatStore.getState().setActiveProjectChat(null);
    }
    useMindmapStore.temporal.getState().clear();
    setHydrated(true);
  }, [setProject]);

  const persistNow = useCallback(
    (
      nextProjects: Project[],
      nextActiveId: string | null,
      nextMessages?: typeof messagesByProject,
    ) => {
      saveWorkspace({
        projects: nextProjects,
        activeProjectId: nextActiveId,
        canvasByProject: projectDataRef.current,
        messagesByProject:
          nextMessages ?? useChatStore.getState().messagesByProject,
      });
    },
    [],
  );

  // Auto-save canvas edits and conversation changes for the active project.
  useEffect(() => {
    if (!hydrated || !activeProject) return;
    if (useMindmapStore.getState().projectId !== activeProject.id) return;
    projectDataRef.current[activeProject.id] = { nodes, citations };
    persistNow(projects, activeProject.id, messagesByProject);
    if (dirty) {
      markSaved();
    }
  }, [
    hydrated,
    activeProject,
    nodes,
    citations,
    projects,
    messagesByProject,
    dirty,
    markSaved,
    persistNow,
  ]);

  // Global Cmd/Ctrl+K shortcut to open search dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const saveCurrentCanvas = useCallback(() => {
    if (!activeProject) return;
    const state = useMindmapStore.getState();
    projectDataRef.current[activeProject.id] = {
      nodes: state.nodes,
      citations: state.citations,
    };
  }, [activeProject]);

  const handleSelectProject = useCallback(
    (id: string) => {
      if (activeProject?.id === id) return;
      const found = projects.find((p) => p.id === id);
      if (!found) return;
      saveCurrentCanvas();
      const saved = projectDataRef.current[found.id] ?? {
        nodes: [],
        citations: [],
      };
      setActiveProject(found);
      setProject(found.id, saved.nodes, saved.citations);
      useChatStore.getState().setActiveProjectChat(found.id);
      useMindmapStore.temporal.getState().clear();
      persistNow(projects, found.id);
    },
    [activeProject?.id, projects, saveCurrentCanvas, setProject, persistNow],
  );

  const handleCreateProject = useCallback(
    (name: string) => {
      saveCurrentCanvas();
      const now = new Date().toISOString();
      const newProj: Project = {
        id: `proj-${Date.now()}`,
        name,
        domain: "General Research",
        lastUpdated: now,
        nodeCount: 0,
      };
      const nextProjects = [newProj, ...projects];
      projectDataRef.current[newProj.id] = { nodes: [], citations: [] };
      setProjects(nextProjects);
      setActiveProject(newProj);
      setProject(newProj.id, [], []);
      useChatStore.getState().setActiveProjectChat(newProj.id);
      useMindmapStore.temporal.getState().clear();
      persistNow(nextProjects, newProj.id);
    },
    [projects, saveCurrentCanvas, setProject, persistNow],
  );

  const handleManualSave = useCallback(() => {
    if (!activeProject) return;
    saveCurrentCanvas();
    const now = new Date().toISOString();
    const updatedProj: Project = {
      ...activeProject,
      lastUpdated: now,
      nodeCount: useMindmapStore.getState().nodes.length,
    };
    const nextProjects = projects.map((p) =>
      p.id === updatedProj.id ? updatedProj : p,
    );
    setProjects(nextProjects);
    setActiveProject(updatedProj);
    persistNow(nextProjects, updatedProj.id);
    markSaved();
  }, [activeProject, projects, saveCurrentCanvas, persistNow, markSaved]);

  const caseNumber = activeProject
    ? getCaseNumber(activeProject.id, projects)
    : "CASE #0000";
  const temporal = useMindmapStore.temporal.getState();

  const toolbarHandles = {
    onZoomIn: () => {
      canvasRef.current?.zoomIn();
      setZoomPercent(canvasRef.current?.getZoom() ?? 1);
    },
    onZoomOut: () => {
      canvasRef.current?.zoomOut();
      setZoomPercent(canvasRef.current?.getZoom() ?? 1);
    },
    onFit: () => {
      canvasRef.current?.fit();
      setZoomPercent(canvasRef.current?.getZoom() ?? 1);
    },
    onSearch: () => setSearchOpen(true),
    onUndo: () => useMindmapStore.temporal.getState().undo(),
    onRedo: () => useMindmapStore.temporal.getState().redo(),
    onRelayout: () => useMindmapStore.getState().clearAllPositions(),
    onSave: handleManualSave,
    canUndo: temporal.pastStates.length > 0,
    canRedo: temporal.futureStates.length > 0,
    zoomPercent,
    synced: !dirty,
  };

  return (
    <TooltipProvider>
      <div className="relative flex h-screen w-full overflow-hidden bg-canvas text-primary">
        <Sidebar
          projects={projects}
          activeProjectId={activeProject?.id ?? ""}
          onSelectProject={handleSelectProject}
          onNewResearch={() => setCreateOpen(true)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopToolbar project={activeProject} handles={toolbarHandles} />
          <div className="flex min-h-0 flex-1">
            <div className="relative flex min-w-0 flex-1 flex-col">
              <ResearchCanvasProvider>
                <ResearchCanvas caseNumber={caseNumber} />
              </ResearchCanvasProvider>

              {hydrated && !activeProject && (
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                  <div className="pointer-events-auto rounded-lg border border-line bg-overlay/90 px-6 py-5 text-center shadow-xl">
                    <div className="text-[14px] font-semibold text-primary">
                      No Research Project Yet
                    </div>
                    <p className="mt-1 text-[12px] text-secondary">
                      Create a project first to start a new conversation and
                      canvas.
                    </p>
                    <button
                      type="button"
                      onClick={() => setCreateOpen(true)}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-[13px] font-semibold text-canvas transition-colors hover:bg-accent/85"
                    >
                      <Plus size={15} />
                      Create Project
                    </button>
                  </div>
                </div>
              )}
            </div>

            {searchOpen && (
              <SearchDialog onClose={() => setSearchOpen(false)} />
            )}

            <ResearchAssistantPanel />
            <NodePropertiesPanel />
            <CitationViewer />
            <IconRail />
          </div>
        </div>

        {createOpen && (
          <CreateProjectDialog
            onClose={() => setCreateOpen(false)}
            onCreate={handleCreateProject}
          />
        )}
      </div>
    </TooltipProvider>
  );
}
