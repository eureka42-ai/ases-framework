import type { ComponentType } from "react";
import { HarnessSection, IntegrationsSection, ScopeSection, StackSection } from "./Basics";
import { GenerateSection, OverviewSection } from "./Outcome";
import { ArchitectureSection, RequirementsSection, WorkflowsSection } from "./Planning";
import type { SectionId } from "./registry";

// Each section reads and writes the project through useProjectApi().
const COMPONENTS: Record<Exclude<SectionId, "visao">, ComponentType> = {
  escopo: ScopeSection, stack: StackSection, harness: HarnessSection, integracoes: IntegrationsSection,
  requisitos: RequirementsSection, arquitetura: ArchitectureSection, workflows: WorkflowsSection, gerar: GenerateSection
};

export function SectionView({ id, onGo }: { id: SectionId; onGo(id: SectionId): void }) {
  if (id === "visao") return <OverviewSection onGo={onGo} />;
  const Component = COMPONENTS[id];
  return <Component />;
}
