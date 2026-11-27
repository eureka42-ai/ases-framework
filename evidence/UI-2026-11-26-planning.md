# UI — Requisitos, Arquitetura e Workflows — 2026-11-26

Servidor real (`ases ui /tmp/ases-ui-check`). Percurso automatizado no Chromium:
- Requisitos: "Importar" usa a fonte incluída no pacote → 300 linhas; REQ-002 marcado N/A com motivo "Fora do escopo do MVP" (conferido via `/api/requirements`: `N_A` + `waiver.justification`); "Aplicar todos os CORE pendentes" → 229 decididos (228 CORE + REQ-002).
- A UI não envia N/A sem motivo (campo obrigatório); o servidor também recusa (teste `ui-server.test.ts`).
- Arquitetura: decisões futuras listadas como rascunho (Linguagem: Python + FastAPI; Harness: Kimi Code CLI).
- Workflows: "+ Etapa" grava em `.ases/project.json` (4 etapas do exemplo + `step-5`).
- Console: zero erros. O pacote `packages/workflow-editor` foi removido; seu modelo vive em `packages/ui/src/workflow/model.ts`.

Suíte: `corepack pnpm test` → 250/250.
