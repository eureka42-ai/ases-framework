import type { ReactNode } from "react";
import type { ProjectApi } from "../state/useProject";
import { createInitialWorkflow } from "../workflow/model";

export type SectionId = "visao" | "escopo" | "stack" | "harness" | "integracoes" | "requisitos" | "arquitetura" | "workflows" | "gerar";
export type Status = "done" | "part" | "none";
export interface SectionDef { id: SectionId; title: string; description: string; status(api: ProjectApi): Status; summary(api: ProjectApi): string }

const HOST_NAMES: Record<string, string> = { "claude-code": "Claude Code", codex: "Codex", "kimi-code": "Kimi Code CLI", "antigravity-cli": "Antigravity CLI", "gemini-cli": "Gemini CLI" };
export const hostName = (id: string) => HOST_NAMES[id] ?? id;
const decided = (api: ProjectApi) => Object.entries(api.state.catalog.counts).filter(([k]) => k !== "PENDING").reduce((n, [, v]) => n + v, 0);
const principal = (api: ProjectApi) => Object.entries(api.project.hosts).find(([, r]) => r === "Principal")?.[0];

export const SECTIONS: SectionDef[] = [
  { id: "visao", title: "Visão geral", description: "Resumo, validação e acompanhamento", status: () => "none", summary: () => "Resumo, validação e acompanhamento" },
  { id: "escopo", title: "Escopo", description: "O que é, para quem e até onde vai",
    status: ({ answers: a, project: p }) => { const f = [a.name, a.applicationType, p.problem, p.users].filter(Boolean).length; return f === 4 && p.inScope.length ? "done" : f ? "part" : "none"; },
    summary: ({ answers: a, project: p }) => p.problem || p.inScope.length ? `${a.applicationType} · ${p.inScope.length} itens no escopo` : "Ainda não definido" },
  { id: "stack", title: "Linguagem e stack", description: "Tecnologia, hospedagem e banco",
    status: ({ answers: a, project: p }) => { const f = [a.language, p.framework, a.hosting, a.database].filter(Boolean).length; return f === 4 ? "done" : f ? "part" : "none"; },
    summary: ({ answers: a, project: p }) => a.language ? [a.language, p.framework, a.database].filter(Boolean).join(" · ") : "Ainda não definido" },
  { id: "harness", title: "Harness", description: "Quais IAs trabalham e com que regras",
    status: (api) => principal(api) ? "done" : "part",
    summary: (api) => { const pr = principal(api); const n = Object.values(api.project.hosts).filter((r) => r !== "Desligado").length; return pr ? `${hostName(pr)} principal · ${n} IA(s)` : "Sem IA principal"; } },
  { id: "integracoes", title: "Integrações", description: "Serviços externos, todos opcionais",
    status: (api) => api.visited.has("integracoes") || api.state.generated ? "done" : "none",
    summary: (api) => `${Object.values(api.project.integrations).filter(Boolean).length} ativa(s)` },
  { id: "requisitos", title: "Requisitos", description: "ASES-300 e requisitos do produto",
    status: (api) => { if (!api.state.catalog.imported) return "none"; const d = decided(api); return d >= 300 ? "done" : d ? "part" : "none"; },
    summary: (api) => api.state.catalog.imported ? `${decided(api)}/300 decididos · ${api.project.productRequirements.length} do produto` : "Catálogo ainda não importado" },
  { id: "arquitetura", title: "Arquitetura", description: "Decisões registradas (ADRs)",
    status: ({ state }) => !state.adrs.length ? "none" : state.adrs.every((a) => a.status === "ACCEPTED") ? "done" : "part",
    summary: ({ state }) => state.adrs.length ? `${state.adrs.filter((a) => a.status === "ACCEPTED").length}/${state.adrs.length} aceitas` : "Nenhuma decisão registrada ainda" },
  { id: "workflows", title: "Workflows", description: "Como o trabalho flui entre agentes",
    status: (api) => api.visited.has("workflows") || api.project.workflow || api.state.generated ? "done" : "none",
    summary: (api) => { const wf = api.project.workflow ?? createInitialWorkflow(); return `${wf.title} · ${wf.steps.length} etapas`; } },
  { id: "gerar", title: "Gerar", description: "Escolha até onde ir",
    status: (api) => api.visited.has("gerado") || api.state.generated ? "done" : "none",
    summary: (api) => api.visited.has("gerado") || api.state.generated ? `Nível ${api.project.level} aplicado` : `Nível ${api.project.level} escolhido` }
];
export const STEPS = SECTIONS.filter((s) => s.id !== "visao");
export const sectionDef = (id: SectionId) => SECTIONS.find((s) => s.id === id)!;

export function progress(api: ProjectApi): number {
  const v: Record<Status, number> = { done: 1, part: 0.5, none: 0 };
  return Math.round((STEPS.reduce((n, s) => n + v[s.status(api)], 0) / STEPS.length) * 100);
}

export function Header({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return <div className="hd"><div className="eyebrow">{eyebrow}</div><h2>{title}</h2>{children && <p>{children}</p>}</div>;
}

