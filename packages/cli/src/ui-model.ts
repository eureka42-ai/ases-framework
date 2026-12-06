// Pure module: shared with the browser UI, so it must not import node:* at runtime.
import { z } from "zod";
import type { HostId } from "./host-plan.js";
import { APPLICATION_TYPES } from "./recommendations.js";

const role = z.enum(["Principal", "Revisor", "Executor", "Desligado"]);
const step = z.object({
  id: z.string(), name: z.string(), kind: z.enum(["agent", "tool", "approval", "condition"]), agentId: z.string(),
  dependsOn: z.array(z.string()), timeoutMinutes: z.number(),
  permissions: z.array(z.enum(["workspace.read", "workspace.write", "network", "command.execute"]))
});

export const UiProjectSchema = z.object({
  schemaVersion: z.literal("1"),
  problem: z.string(),
  users: z.string(),
  inScope: z.array(z.string()),
  outScope: z.array(z.string()),
  framework: z.string().optional(),
  hosts: z.object({ codex: role, "claude-code": role, "kimi-code": role, "gemini-cli": role, "antigravity-cli": role }),
  approval: z.enum(["Sempre perguntar", "Antes de gravar", "Automático"]),
  integrations: z.object({ mcp: z.boolean(), github: z.boolean(), gitlab: z.boolean(), mcpHttp: z.boolean(), oidc: z.boolean(), otlp: z.boolean(), sandbox: z.boolean() }),
  view: z.enum(["wiz", "panel", "map"]).optional(),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  // One line each: the markdown renderer turns titles into "### REQ-NNN — title" headings.
  productRequirements: z.array(z.object({ title: z.string().trim().min(1).regex(/^[^\r\n]+$/), acceptance: z.string().regex(/^[^\r\n]*$/) })),
  workflow: z.object({ id: z.string(), title: z.string(), steps: z.array(step) }).optional()
}).strict();

export type UiProject = z.infer<typeof UiProjectSchema>;

const optionalText = z.string().regex(/^[^\r\n]*$/).optional();
export const UiAnswersSchema = z.object({
  name: z.string().regex(/^[^\r\n]*$/),
  applicationType: z.enum(APPLICATION_TYPES),
  language: optionalText, hosting: optionalText, database: optionalText,
  expectedScale: z.enum(["small", "medium", "large"]),
  sensitiveData: z.boolean()
}).strict();
export type UiRole = z.infer<typeof role>;
export type UiHosts = Record<HostId, UiRole>;

export function defaultUiProject(): UiProject {
  return {
    schemaVersion: "1", problem: "", users: "", inScope: [], outScope: [],
    // Only the principal is preset: a reviewer that is not installed would make "Gerar" write its files (e.g. AGENTS.md) anyway.
    hosts: { "claude-code": "Principal", codex: "Desligado", "kimi-code": "Desligado", "gemini-cli": "Desligado", "antigravity-cli": "Desligado" },
    approval: "Antes de gravar",
    integrations: { mcp: true, github: false, gitlab: false, mcpHttp: false, oidc: false, otlp: false, sandbox: false },
    level: 2, productRequirements: []
  };
}
