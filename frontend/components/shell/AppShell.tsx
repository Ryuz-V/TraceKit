"use client";

import { useEffect, useState } from "react";
import { IconRail } from "@/components/shell/IconRail";
import {
  ResearchCanvas,
  ResearchCanvasProvider,
} from "@/components/canvas/ResearchCanvas";
import { ResearchAssistantPanel } from "@/components/assistant/ResearchAssistantPanel";
import { NodePropertiesPanel } from "@/components/details/NodePropertiesPanel";
import { CitationViewer } from "@/components/details/CitationViewer";
import { TooltipProvider } from "@/components/ui/primitives";
import { useMindmapStore } from "@/stores";
import { researchService } from "@/services/mockResearchService";
import { getCaseNumber } from "@/lib/nodeHelpers";
import type { Project } from "@/types";
import { SearchDialog } from "./SearchDialog";

export function AppShell() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const setProject = useMindmapStore((s) => s.setProject);
  const [searchOpen, setSearchOpen] = useState(false);

  // Load projects and initial case data through ResearchService.
  useEffect(() => {
    let cancelled = false;
    async function init() {
      const list = await researchService.listProjects();
      if (cancelled || list.length === 0) return;
      const first = list[0];
      const [nodes, citations] = await Promise.all([
        researchService.getNodes(first.id),
        researchService.getCitations(first.id),
      ]);
      if (cancelled) return;
      setProjects(list);
      setActiveProject(first);
      setProject(first.id, nodes, citations);
      useMindmapStore.temporal.getState().clear();
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [setProject]);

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

  const currentProject: Project = activeProject ?? {
    id: "loading",
    name: "Loading case…",
    domain: "",
    lastUpdated: new Date().toISOString(),
    nodeCount: 0,
  };

  const caseNumber = getCaseNumber(currentProject.id, projects);

  return (
    <TooltipProvider>
      <div className="relative flex h-screen w-full overflow-hidden bg-canvas text-primary">
        <div className="flex min-w-0 flex-1 flex-col">
          <ResearchCanvasProvider>
            <ResearchCanvas caseNumber={caseNumber} />
          </ResearchCanvasProvider>
        </div>

        {searchOpen && <SearchDialog onClose={() => setSearchOpen(false)} />}

        <ResearchAssistantPanel />
        <NodePropertiesPanel />
        <CitationViewer />
        <IconRail />
      </div>
    </TooltipProvider>
  );
}
