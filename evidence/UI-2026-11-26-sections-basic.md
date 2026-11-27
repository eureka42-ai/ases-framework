# UI — Escopo, Linguagem e stack, Harness, Integrações — 2026-11-26

Servidor real (`ases ui /tmp/ases-ui-check`, workspace com `package.json` declarando TypeScript). Percurso automatizado no Chromium:
- Escopo: problema e público preenchidos; "Dados sensíveis" ligado → bloqueio LGPD na seção e toast.
- Linguagem e stack: Python + FastAPI → `CONTRADICTION` com a pista do `package.json` (vinda de `assessInterview`).
- Harness: Kimi como Principal → Claude Code rebaixado para Executor.
- Persistência conferida em disco: `.ases/project.json` (`framework: "FastAPI"`, hosts) e `.ases/ui-answers.json` (`language: "Python"`, `sensitiveData: true`).
- Console: zero erros.

Observação: um primeiro resultado sem `framework` foi erro do seletor do teste (o card Python contém o texto "FastAPI"), não do app.
Captura: `evidence/assets/ui/stack-contradiction.png`.
