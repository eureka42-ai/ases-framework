import type { ComponentType } from "react";
import { Header, sectionDef, type SectionId } from "./registry";

// Each section reads and writes the project through useProjectApi(). Tasks 9–11 add the real screens.
const COMPONENTS: Partial<Record<SectionId, ComponentType>> = {};

export function SectionView({ id }: { id: SectionId }) {
  const Component = COMPONENTS[id];
  if (Component) return <Component />;
  const def = sectionDef(id);
  return <Header eyebrow={def.title} title={def.title}>{def.description}</Header>;
}
