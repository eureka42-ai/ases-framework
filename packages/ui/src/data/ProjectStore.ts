// Types come from the CLI's emitted declarations (skipLibCheck keeps node types out of the browser build).
import type { UiProject } from "../../../cli/dist/ui-model.js";
import type { UiState as CliUiState } from "../../../cli/dist/ui-project.js";
import type { UiFinding } from "../../../cli/dist/ui-validation.js";
import type { UiPlan, UiLevel } from "../../../cli/dist/ui-apply.js";
import type { InterviewAnswers } from "../../../cli/dist/recommendations.js";

export type { UiProject, UiFinding, UiPlan, UiLevel, InterviewAnswers };
export interface DetectedHost { id: string; detected: boolean; version?: string; support?: string }
export type UiState = CliUiState & { hosts: DetectedHost[] };
export interface RequirementRow { id: string; title: string; classification?: string; priority?: string; status: string; waiver?: unknown; acceptanceCriteria?: string; sourceText?: string }
export interface TrackingData {
  requirements: Array<{ id: string; title: string; status: string; integrity: string[] }>;
  architecture: { status: string; contracts: Array<{ id: string; adrId: string; adrStatus: string | null; status: string; assertions: Array<{ id: string; path: string; status: string; detail: string }> }> } | null;
  hosts: DetectedHost[];
}
export type CatalogSource = { source: "bundled" } | { source: "path"; path: string };

export interface ProjectStore {
  load(): Promise<UiState>;
  save(project: UiProject, revision: string): Promise<string>;
  saveAnswers(answers: InterviewAnswers, revision: string): Promise<string>;
  restore(): Promise<void>;
  importCatalog(source: CatalogSource): Promise<{ count: number; hash: string }>;
  requirements(product: boolean): Promise<RequirementRow[]>;
  setRequirement(id: string, state: "READY" | "N_A" | "PENDING", reason?: string, product?: boolean): Promise<void>;
  plan(level: UiLevel): Promise<UiPlan>;
  apply(level: UiLevel, hash: string): Promise<string[]>;
  setAdr(id: string, status: "PROPOSED" | "ACCEPTED"): Promise<void>;
  tracking(): Promise<TrackingData>;
}

export class StoreError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) { super(message); this.name = "StoreError"; }
}
