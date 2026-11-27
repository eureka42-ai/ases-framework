# `ases ui` — interface visual local

`ases ui [workspace] [--port N] [--no-open] [--json]` abre no navegador uma interface para definir o projeto inteiro: escopo, linguagem e stack, harness (quais IAs trabalham e com que regras), integrações, requisitos (ASES-300 e REQ-301+), arquitetura (ADRs) e workflows. O ASES valida enquanto você preenche e, no fim, gera em três níveis.

```sh
ases ui ./meu-projeto            # imprime a URL com a chave e abre o navegador
ases ui ./meu-projeto --no-open  # só imprime a URL (SSH, headless)
ases ui . --port 4242 --json     # porta fixa e saída {"url","port","workspace"}
```

`Ctrl+C` encerra. Com a porta ocupada, o comando sai com código 2 e explica o que fazer.

## Três formas de navegar

Na primeira abertura você escolhe **Passo a passo**, **Painel** ou **Mapa**. O projeto é o mesmo nas três, e o seletor no topo troca a qualquer momento. Tema escuro (padrão) e claro pelo botão ☀/☾.

## Validação ao vivo

Os avisos aparecem dentro de cada seção, no painel "Validação" e como notificação quando surge um bloqueio. A validação **avisa, não bloqueia**: dados sensíveis ou escala grande deixam a SPEC como proposta (`BLOCKS_CONFIRMATION`) até a revisão; divergências com os manifestos da pasta viram `CONTRADICTION`. A aba **Acompanhamento** mostra, por requisito, o estado e a integridade da evidência, o drift de arquitetura e as IAs instaladas.

## Gerar

| Nível | O que grava |
|---|---|
| 1 · Só a especificação | `ases init` (se faltar), `.ases/interview.json`, `.ases/SPEC.md`, requisitos do produto e ADRs `PROPOSED` em `docs/adr/` |
| 2 · + Configurar o ambiente | também os arquivos de integração de cada IA ativa (`ases host apply`) |
| 3 · + Gerar o esqueleto | também o template da stack em `app/` (só quando há template: React, Node.js API ou FastAPI) |

Antes de gravar, a tela mostra a lista exata. Arquivo existente com outro conteúdo é **conflito**: nada é gravado enquanto houver algum. Se o plano mudar entre a revisão e a confirmação, a gravação é recusada e o plano novo aparece.

## Onde cada dado fica

| Dado | Arquivo |
|---|---|
| Rascunho de escopo, framework, papéis das IAs, integrações, workflow | `.ases/project.json` |
| Rascunho da entrevista (nome, tipo, linguagem, hospedagem, banco, escala, dados sensíveis) | `.ases/ui-answers.json` → aplicado em `.ases/interview.json` no Gerar |
| Requisitos ASES-300 | `.ases/catalogs/ases-300.json` (importado da fonte incluída no pacote; estado `IMPORTED_NOT_HOMOLOGATED`) |
| Requisitos do produto | `docs/requirements/REQ-301-plus.md` → `.ases/catalogs/products/<nome>.json` |
| Decisões | `docs/adr/ADR-NNN-*.md` (`Status:` na linha 3; só você muda para `ACCEPTED`) |

Abrir a interface não grava nada; a primeira alteração cria só `.ases/project.json`. "Aplica" grava `READY`; "N/A" grava `N_A` e exige motivo.

## Projeto vindo da versão online

A versão online do EUREKA42 Framework, no site Eureka42, exporta um `.zip` com `.ases/project.json`, `.ases/ui-answers.json` e `.ases/online-marks.json`. Descompacte na pasta do projeto e rode `ases ui .`: o projeto abre como foi deixado no site. Ao importar o ASES-300 (pela interface ou por `ases catalog import-ases300`), as marcas de `online-marks.json` são aplicadas: `READY`, ou `N_A` com o motivo registrado. Se as marcas tiverem sido feitas sobre outra versão da fonte (`catalogSha256` diferente), elas são ignoradas e o aviso aparece na saída. Um arquivo inválido (ID fora de `REQ-001..REQ-300`, N/A sem motivo, outro estado) cancela a importação sem gravar o catálogo.

## Segurança

- Escuta só em `127.0.0.1`, porta aleatória por padrão.
- Chave de sessão de 32 bytes na URL, trocada por cookie `HttpOnly; SameSite=Strict`; sem ela, 401.
- `Host` precisa ser `127.0.0.1`/`localhost` na porta da sessão (barra DNS rebinding); escritas exigem `Origin` igual. Sem CORS; CSP `default-src 'self'`.
- O workspace é fixado no início; nenhum endpoint aceita caminho livre, exceto a importação explícita de um `.md` de catálogo (arquivo regular, caminho absoluto).
- Fontes tipográficas empacotadas localmente: a interface funciona offline.
