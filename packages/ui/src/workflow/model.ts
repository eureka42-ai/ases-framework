export type StepKind = "agent" | "tool" | "approval" | "condition";
export type WorkflowPermission = "workspace.read" | "workspace.write" | "network" | "command.execute";

export interface EditorStep {
  id: string;
  name: string;
  kind: StepKind;
  agentId: string;
  dependsOn: string[];
  timeoutMinutes: number;
  permissions: WorkflowPermission[];
}

export interface EditorWorkflow { id: string; title: string; steps: EditorStep[] }

// Draft now lives in .ases/project.json (project.workflow), saved through the ases ui server.
export const PERMISSIONS: Array<{ id: WorkflowPermission; label: string }> = [
  { id: "workspace.read", label: "Ler o repositório" },
  { id: "workspace.write", label: "Gravar arquivos" },
  { id: "network", label: "Acesso à rede" },
  { id: "command.execute", label: "Executar comandos" },
];

export function createInitialWorkflow(): EditorWorkflow {
  return {
    id: "feature-delivery",
    title: "Entrega de funcionalidade",
    steps: [
      { id: "analyze", name: "Analisar o pedido", kind: "agent", agentId: "analysis", dependsOn: [], timeoutMinutes: 15, permissions: ["workspace.read"] },
      { id: "plan", name: "Criar o plano", kind: "agent", agentId: "planning", dependsOn: ["analyze"], timeoutMinutes: 15, permissions: ["workspace.read"] },
      { id: "implement", name: "Implementar", kind: "agent", agentId: "development", dependsOn: ["plan"], timeoutMinutes: 30, permissions: ["workspace.read", "workspace.write"] },
      { id: "verify", name: "Rodar os testes", kind: "tool", agentId: "test-runner", dependsOn: ["implement"], timeoutMinutes: 10, permissions: ["workspace.read"] },
      // The screen promises an independent review gate, so the example must have one.
      { id: "review", name: "Revisão independente", kind: "approval", agentId: "review", dependsOn: ["verify"], timeoutMinutes: 30, permissions: ["workspace.read"] },
    ],
  };
}

/** Every problem at once, in pt-BR, so fixing one does not reveal the next only afterwards. */
export function workflowProblems(workflow: EditorWorkflow): string[] {
  const problems: string[] = [];
  if (!/^[a-z][a-z0-9-]{1,62}$/.test(workflow.id)) problems.push("O ID do workflow precisa ser um slug em minúsculas (ex.: entrega-de-funcionalidade).");
  if (typeof workflow.title !== "string" || !workflow.title.trim()) problems.push("O workflow precisa de um título.");
  else if (workflow.title.length > 120) problems.push("O título do workflow pode ter no máximo 120 caracteres.");
  if (!workflow.steps.length || workflow.steps.length > 50) problems.push("O workflow precisa ter de 1 a 50 etapas.");
  const byId = new Map<string, EditorStep>();
  for (const step of workflow.steps) {
    const label = step.name?.trim() ? `"${step.name.trim()}"` : step.id;
    if (!/^[a-z][a-z0-9-]{0,62}$/.test(step.id)) problems.push(`ID de etapa inválido: ${step.id}.`);
    else if (byId.has(step.id)) problems.push(`ID de etapa repetido: ${step.id}.`);
    if (!step.name?.trim()) problems.push(`A etapa ${step.id} está sem nome.`);
    else if (step.name.length > 120) problems.push(`O nome da etapa ${label} passa de 120 caracteres.`);
    if (!["agent", "tool", "approval", "condition"].includes(step.kind)) problems.push(`A etapa ${label} tem um tipo desconhecido.`);
    if (!Number.isInteger(step.timeoutMinutes) || step.timeoutMinutes < 1 || step.timeoutMinutes > 120) problems.push(`O tempo limite da etapa ${label} precisa ser um número inteiro de 1 a 120 minutos.`);
    if (!Array.isArray(step.dependsOn) || new Set(step.dependsOn).size !== step.dependsOn.length) problems.push(`A etapa ${label} repete uma dependência.`);
    else if (step.dependsOn.includes(step.id)) problems.push(`A etapa ${label} depende dela mesma.`);
    if (!Array.isArray(step.permissions) || new Set(step.permissions).size !== step.permissions.length || step.permissions.some((permission) => !PERMISSIONS.some((item) => item.id === permission))) problems.push(`A etapa ${label} tem permissões inválidas.`);
    if (!byId.has(step.id)) byId.set(step.id, step);
  }
  for (const step of workflow.steps) for (const dependency of step.dependsOn ?? []) if (dependency !== step.id && !byId.has(dependency)) problems.push(`A etapa ${step.id} depende de uma etapa que não existe: ${dependency}.`);
  if (problems.length) return problems;
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (id: string): string | undefined => {
    if (visiting.has(id)) return id;
    if (visited.has(id)) return undefined;
    visiting.add(id);
    for (const dependency of byId.get(id)!.dependsOn) { const cycle = visit(dependency); if (cycle) return cycle; }
    visiting.delete(id);
    visited.add(id);
    return undefined;
  };
  for (const step of workflow.steps) {
    const cycle = visit(step.id);
    if (cycle) { problems.push(`As dependências formam um ciclo na etapa "${byId.get(cycle)!.name}": uma etapa acaba esperando por ela mesma.`); break; }
  }
  return problems;
}

export function topologicalOrder(workflow: EditorWorkflow): string[] {
  const problems = workflowProblems(workflow);
  if (problems.length) throw new Error(problems.join(" "));
  const byId = new Map(workflow.steps.map((step) => [step.id, step] as const));
  const visited = new Set<string>();
  const order: string[] = [];
  const visit = (id: string): void => {
    if (visited.has(id)) return;
    visited.add(id);
    for (const dependency of byId.get(id)!.dependsOn) visit(dependency);
    order.push(id);
  };
  for (const step of workflow.steps) visit(step.id);
  return order;
}

export function serializeWorkflow(workflow: EditorWorkflow): string {
  topologicalOrder(workflow);
  return `${JSON.stringify({ schemaVersion: "1", id: workflow.id, title: workflow.title, steps: workflow.steps.map(({ id, name, kind, agentId, dependsOn, timeoutMinutes, permissions }) => ({ id, name, kind, agentId, dependsOn, timeoutMinutes, permissions })) }, null, 2)}\n`;
}

export function parseWorkflow(json: string): EditorWorkflow {
  const raw: unknown = JSON.parse(json);
  if (!raw || typeof raw !== "object") throw new Error("Este arquivo não é uma definição de workflow da ASES.");
  const record = raw as { schemaVersion?: unknown; workflow?: unknown };
  if (record.schemaVersion !== undefined && record.schemaVersion !== "1") throw new Error("Versão de schema de workflow não suportada.");
  const workflow = record.workflow ?? raw;
  if (!workflow || typeof workflow !== "object") throw new Error("O arquivo não traz os dados do workflow.");
  const value = workflow as Partial<EditorWorkflow>;
  if (typeof value.id !== "string" || typeof value.title !== "string" || value.title.length > 120 || !Array.isArray(value.steps)) throw new Error("O ID, o título ou a lista de etapas do workflow é inválido.");
  const parsed: EditorWorkflow = { id: value.id, title: value.title, steps: value.steps.map((step) => {
    if (!step || typeof step !== "object" || typeof step.id !== "string" || !Array.isArray(step.dependsOn) || typeof step.kind !== "string") throw new Error("Uma das etapas do workflow está malformada.");
    return {
      id: step.id,
      name: typeof step.name === "string" ? step.name : step.id,
      kind: step.kind,
      agentId: typeof step.agentId === "string" ? step.agentId : step.kind === "agent" ? "development" : "test-runner",
      dependsOn: [...step.dependsOn] as string[],
      timeoutMinutes: typeof step.timeoutMinutes === "number" ? step.timeoutMinutes : 15,
      permissions: Array.isArray(step.permissions) ? [...step.permissions] as WorkflowPermission[] : [],
    };
  }) };
  topologicalOrder(parsed);
  return parsed;
}
