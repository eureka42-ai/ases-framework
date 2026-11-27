// Pure module: warning rules shared with the browser UI. Write rules stay in the CLI.
import type { InterviewFinding } from "./assessment.js";
import type { InterviewAnswers } from "./recommendations.js";
import type { UiProject } from "./ui-model.js";

export type UiSection = "escopo" | "stack" | "harness" | "integracoes" | "requisitos" | "arquitetura";
export interface UiFinding { severity: "error" | "block" | "warn"; section: UiSection; key: string; message: string; ref: string }

export function validateUiProject(input: {
  answers: InterviewAnswers;
  project: UiProject;
  findings: InterviewFinding[];
  requirements: Array<{ id: string; status: string; priority?: string; waiver?: unknown }>;
  adrs: Array<{ id: string; status: "PROPOSED" | "ACCEPTED" }>;
}): UiFinding[] {
  const { answers: a, project: p } = input;
  const out: UiFinding[] = [];
  const add = (severity: UiFinding["severity"], section: UiSection, key: string, message: string, ref: string) => out.push({ severity, section, key, message, ref });

  if (!a.name.trim()) add("error", "escopo", "nome", "O sistema precisa de um nome oficial.", "REQ-001 · Nome oficial do sistema");
  if (!p.problem.trim()) add("warn", "escopo", "prob", "O problema central ainda não foi descrito.", "REQ-003 · Problema central");
  if (!p.users.trim()) add("warn", "escopo", "users", "Falta dizer quem vai usar o sistema.", "REQ-004 · Público-alvo");
  if (a.sensitiveData) add("block", "escopo", "lgpd", "Dados pessoais ou sensíveis: a especificação só pode ser confirmada depois da revisão de privacidade (LGPD).", "BLOCKS_CONFIRMATION");
  if (a.expectedScale === "large") add("block", "escopo", "scale", "Escala grande: registre o baseline de carga e de observabilidade antes de confirmar a arquitetura.", "BLOCKS_CONFIRMATION");

  for (const f of input.findings.filter((x) => x.kind === "CONTRADICTION")) add("warn", "stack", `contra:${f.code}`, f.message, "CONTRADICTION");
  if (!a.language?.trim()) add("warn", "stack", "lang", "A linguagem não foi definida. Sem ela não dá para gerar o esqueleto.", "PROPOSED");

  const roles = Object.values(p.hosts);
  const principals = roles.filter((r) => r === "Principal").length;
  if (principals === 0) add("error", "harness", "pr", "Escolha uma IA principal para implementar.", "Harness");
  if (principals > 1) add("error", "harness", "pr2", "Só pode haver uma IA principal.", "Harness");
  if (!roles.includes("Revisor")) add("warn", "harness", "rev", "Sem revisor: o gate de revisão independente exige outra IA ou uma pessoa.", "Workflow · aprovação independente");
  if (p.approval === "Automático") add("warn", "harness", "auto", "No modo automático, as IAs gravam sem pedir aprovação. Use só em workspace descartável.", "Política default-deny");

  if (p.integrations.mcpHttp && !p.integrations.oidc) add("warn", "integracoes", "oauth", "O MCP remoto precisa de um Authorization Server OAuth. Ative o SSO OIDC ou informe um servidor externo.", "RFC 7662");
  if (p.integrations.otlp) add("warn", "integracoes", "otlp", "A telemetria remota só envia dados com consentimento atual, conferido a cada envio.", "Consentimento");

  const na = input.requirements.filter((r) => r.status === "N_A");
  const noReason = na.filter((r) => !r.waiver).length;
  if (noReason) add("error", "requisitos", "na", `${noReason} requisito(s) marcados como N/A sem justificativa.`, "N_A exige motivo");
  const crit = na.filter((r) => r.priority === "CRITICAL").length;
  if (crit) add("warn", "requisitos", "crit", `${crit} requisito(s) CRITICAL marcados como N/A. Confira se é mesmo o caso.`, "Prioridade");

  const pending = input.adrs.filter((d) => d.status !== "ACCEPTED").length;
  if (pending) add("warn", "arquitetura", "adr", `${pending} decisão(ões) ainda PROPOSED. Só uma pessoa pode aceitá-las.`, "Aprovação humana");
  return out;
}
