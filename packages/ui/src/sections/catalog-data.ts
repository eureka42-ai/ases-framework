// Copied from the approved prototype. Framework names used for level-3 templates must match ui-apply.ts.
export const LANGS: Record<string, { ic: string; fw: string[] }> = {
  TypeScript: { ic: "TS", fw: ["React", "Next.js", "Angular", "Vue.js", "React Native", "Node.js (API)"] },
  Python: { ic: "Py", fw: ["Django", "FastAPI"] },
  Java: { ic: "Jv", fw: ["Spring Boot"] },
  "C#": { ic: "C#", fw: ["ASP.NET Core"] },
  Dart: { ic: "Dt", fw: ["Flutter"] },
  PHP: { ic: "Php", fw: ["Laravel"] }
};
export const TEMPLATE_FRAMEWORKS: Record<string, string> = { "TypeScript|React": "react-vite-ts", "TypeScript|Node.js (API)": "node-ts-api", "Python|FastAPI": "python-fastapi" };
export const APP_TYPES: Array<[string, string]> = [["web", "Web"], ["api", "API"], ["mobile", "Mobile"], ["desktop", "Desktop"], ["cli", "CLI"]];
export const SCALES: Array<["small" | "medium" | "large", string]> = [["small", "Pequena"], ["medium", "Média"], ["large", "Grande"]];
export const HOSTINGS = ["Cloudflare", "Vercel", "AWS", "Azure", "Servidor próprio"];
export const DATABASES = ["PostgreSQL", "MySQL", "SQLite", "MongoDB"];
export const HOST_IDS = ["claude-code", "codex", "kimi-code", "antigravity-cli", "gemini-cli"] as const;
export const ROLES = ["Principal", "Revisor", "Executor", "Desligado"] as const;
export const APPROVALS = ["Sempre perguntar", "Antes de gravar", "Automático"] as const;
export const INTEGRATIONS: Array<{ id: "mcp" | "github" | "gitlab" | "mcpHttp" | "oidc" | "otlp" | "sandbox"; name: string; desc: string; tags: string[] }> = [
  { id: "mcp", name: "MCP local (stdio)", desc: "Expõe requisitos às IAs, somente leitura.", tags: ["local", "padrão"] },
  { id: "github", name: "GitHub Issues e PRs", desc: "Lê issues e PRs para a rastreabilidade. Sem escrita remota.", tags: ["opt-in", "leitura"] },
  { id: "gitlab", name: "GitLab Issues e MRs", desc: "Mesmo contrato do GitHub, para GitLab.", tags: ["opt-in", "leitura"] },
  { id: "mcpHttp", name: "MCP remoto (HTTP + OAuth)", desc: "Servidor MCP autenticado para times.", tags: ["opt-in", "requer OAuth"] },
  { id: "oidc", name: "SSO OIDC e papéis", desc: "Login corporativo e RBAC por grupo.", tags: ["opt-in"] },
  { id: "otlp", name: "OpenTelemetry (OTLP)", desc: "Envia traces só com consentimento revogável.", tags: ["opt-in", "telemetria"] },
  { id: "sandbox", name: "Execução remota isolada", desc: "Worker Cloudflare com VM efêmera por tarefa.", tags: ["opt-in", "requer conta"] }
];
