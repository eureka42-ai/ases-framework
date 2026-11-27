import type { ComponentType } from "react";
import { ArchitectureSection, RequirementsSection, WorkflowsSection } from "./Planning";
import { HarnessSection, IntegrationsSection, ScopeSection, StackSection } from "./Basics";
import { Header, sectionDef, type SectionId } from "./registry";

// Each section reads and writes the project through useProjectApi(). Tasks 9–11 add the real screens.
const COMPONENTS: Partial<Record<SectionId, ComponentType>> = { escopo: ScopeSection, stack: StackSection, harness: HarnessSection, integracoes: IntegrationsSection, requisitos: RequirementsSection, arquitetura: ArchitectureSection, workflows: WorkflowsSection };

export function SectionView({ id }: { id: SectionId }) {
  const Component = COMPONENTS[id];
  if (Component) return <Component />;
  const def = sectionDef(id);
  return <Header eyebrow={def.title} title={def.title}>{def.description}</Header>;
}
