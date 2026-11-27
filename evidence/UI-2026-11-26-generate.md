# UI — Gerar e Acompanhamento — 2026-11-26

Servidor real (`ases ui /tmp/ases-ui-check`). Percurso automatizado no Chromium:
- Nível 1: o plano listou `.ases/config.json`, `.ases/STATUS.md`, `NEXT_STEPS.md`, `.ases/install-manifest.json`, `.ases/interview.json`, `.ases/SPEC.md`, `docs/adr/ADR-001-linguagem.md` e `docs/adr/ADR-002-harness.md`; após "Confirmar e aplicar", o disco tinha exatamente esses arquivos (além de `project.json`/`ui-answers.json`/catálogo).
- Arquitetura: "Aceitar" no ADR-001 gravou `Status: ACCEPTED` na linha 3.
- Nível 2 com `AGENTS.md` próprio: conflito exibido em coral e botão desabilitado; nada foi gravado. Após remover o arquivo, o plano (recalculado ao voltar o foco) listou os arquivos de Codex, Claude Code e Kimi; aplicar criou `AGENTS.md`, `.agents/skills/…`, `.claude/skills/…` e os manifestos `host-install-*.json`.
- Acompanhamento: lista os requisitos `READY` com estado e evidência (dados reais de `/api/tracking`).
- Bug encontrado e corrigido com teste: re-planejar o nível 2 já aplicado listava os manifestos de host como "a criar" (`ui-apply.test.ts` › re-planning an applied level 2…).
- Console: zero erros. Suíte: `corepack pnpm test` → ver ledger.
Captura: `evidence/assets/ui/generate.png`.
