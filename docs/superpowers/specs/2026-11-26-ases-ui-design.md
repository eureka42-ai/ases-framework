# `ases ui` — interface visual local do EUREKA42 ASES Framework

Data: 2026-11-26 · Estado: APROVADO pelo responsável (abordagem A; fonte ASES-300 no pacote)
Protótipo de referência (descartável): `.superpowers/brainstorm/72847-1795736218/content/ases-ui-prototipo.html`

## 1. Intenção

O ASES deve se apresentar como um framework, com a mesma experiência que Spring Boot, Angular, Laravel ou Vue oferecem: site com documentação, CLI com geradores e uma interface local. O `ases ui` é essa interface local, no estilo do Vue UI. Um comando abre no navegador uma tela onde a pessoa define o projeto inteiro: escopo, linguagem e stack, harness (quais IAs trabalham e com que regras), integrações, requisitos, arquitetura e workflows. O framework vai validando enquanto ela preenche. No fim, a pessoa escolhe até onde ir: só especificação, também configurar o ambiente, ou também gerar o esqueleto do código.

Mais tarde, uma versão online simplificada para iniciantes vai rodar no hotsite Eureka42 (`Desktop/EUREKA42`, React Router 8 + Hono/Cloudflare), no modelo do Spring Initializr. Ela reaproveita os mesmos componentes, mas guarda os dados no navegador e esconde as telas avançadas.

Público da versão local: pessoas técnicas que já instalam uma CLI.

## 2. Objetivos

1. `ases ui [workspace]` sobe um servidor HTTP local e abre o navegador na interface.
2. Três visualizações sobre os mesmos dados, escolhidas na primeira abertura e trocáveis a qualquer momento pelo topo:
   - **Passo a passo**;
   - **Painel** (menu lateral com seções);
   - **Mapa** (blocos ligados; clicar abre a edição da seção num painel lateral).
3. Seções: Visão geral, Escopo, Linguagem e stack, Harness, Integrações, Requisitos (ASES-300 + REQ-301+), Arquitetura (ADRs), Workflows e Gerar.
4. Validação ao vivo em dois momentos:
   - **enquanto esquematiza**: avisos dentro de cada seção, num painel geral e em notificações quando surge um bloqueio. A validação **avisa, não bloqueia**: a pessoa pode seguir, e a SPEC fica como proposta;
   - **durante a construção**: a aba "Acompanhamento" mostra, por requisito, o estado e a integridade da evidência, além do drift de arquitetura e do estado dos hosts.
5. "Gerar" com três níveis escolhidos pela pessoa, sempre mostrando o plano de arquivos antes de gravar:
   1. só especificação;
   2. \+ configurar ambiente (`host apply` + MCP);
   3. \+ esqueleto, disponível só quando existe template para a stack.
6. Tema escuro (padrão da marca) e claro, com a identidade do brandbook Eureka42.

## 3. Fora do escopo (agora)

- Versão online/hotsite. Só se garante que a interface não dependa do servidor local diretamente (ver §6.4).
- Novos templates de código além dos três existentes (`node-ts-api`, `python-fastapi`, `react-vite-ts`).
- Executar agentes, testes ou workflows a partir da UI. "Run preview" continua só validando a ordem.
- Locales além do pt-BR na interface.
- Edição arrastando dentro do Mapa.
- Multiusuário, login e acesso remoto.

## 4. Anti-objetivos (seria fracasso mesmo funcionando)

- A UI gravar qualquer coisa que a CLI não gravaria, ou por um caminho que pule as proteções da CLI (plano antes de gravar, sem sobrescrever, contenção no workspace, hashes de manifesto).
- Duplicar regras de escrita ou segurança no navegador.
- A UI marcar decisões como `ACCEPTED`, ou requisitos como `VERIFIED`, sem uma ação humana explícita (e, para `VERIFIED`, sem evidência).
- Ficar acessível por outra máquina da rede, ou aceitar requisições de outras origens.
- Inventar requisitos ASES-300: o catálogo vem sempre da fonte importada com hash.

## 5. Restrições

- Monorepo pnpm, TypeScript strict, ESM, Node `>=22`, testes com `node --test` sobre `dist/**/*.test.js`.
- A CLI já depende de `express` 5 e `zod` 4. Não adicionar framework de servidor novo.
- A UI segue o brandbook (`Desktop/EUREKA42/Identidade Visual/brandbook/`):
  - tokens de cor, Inter, Montserrat 800 e JetBrains Mono;
  - curvas `cubic-bezier(.23,1,.32,1)` e `(.77,0,.175,1)`;
  - grade 42 com um ponto âmbar;
  - nada de fotos genéricas de "IA".
- Animações conforme as regras usadas no protótipo:
  - só `transform`, `opacity` e `clip-path`;
  - `ease-out` forte;
  - UI abaixo de 300 ms, com drawer e modal como exceções;
  - nenhuma animação em ação de teclado;
  - `prefers-reduced-motion` reduz para opacidade;
  - hover só com `(hover:hover) and (pointer:fine)`.
- **Fontes tipográficas empacotadas localmente** (OFL, já em `Identidade Visual/fontes/`). A interface local deve funcionar offline; o protótipo usa Google Fonts, a versão real não.
- Regras do `AGENTS.md`:
  - não declarar `VERIFIED` sem evidência;
  - ASES-500 e decisões de arquitetura ficam `PROPOSED` até aprovação humana;
  - incrementos pequenos com testes e atualização de `STATUS.md`.

## 6. Abordagens consideradas

| | Abordagem | Troca |
|---|---|---|
| **A (escolhida)** | `ases ui` dentro da CLI. A interface é um pacote React próprio, `packages/ui`, compilado com Vite e servido pela CLI. Uma API local chama as funções da CLI no mesmo processo. | Uma instalação só e uma fonte só de regras. O pacote `ui` serve depois para o hotsite. Custo: CLI algumas centenas de KB maior e uma etapa a mais no build. |
| B | App separado que executa `ases … --json` a cada ação | Desacoplado, mas exige duas instalações e um processo por clique, e nem todo comando tem `--json` completo (a entrevista interativa, por exemplo). |
| C | Sem servidor, com o navegador gravando direto pela File System Access API | Só funciona no Chromium e obriga a reescrever as regras de segurança no navegador, o que viola o anti-objetivo de duplicar regras. |

O responsável escolheu **A**.

### 6.1 Peças

```
packages/ui/                 React 19 + Vite (absorve packages/workflow-editor)
  src/data/ProjectStore.ts   interface de dados (ver 6.4)
  src/data/localStore.ts     implementação que fala com a API local
  src/views/                 Wizard, Panel, Map
  src/sections/              uma tela por seção
  src/motion.css, tokens.css
  build → packages/cli/dist/ui/   (copiado no build, publicado no tarball)

packages/cli/src/
  ui-server.ts               express: estáticos + API JSON + segurança
  ui-project.ts              modelo .ases/project.json (zod) + leitura agregada
  ui-validation.ts           regras de validação PURAS (sem imports node)
  ui-apply.ts                monta o plano por nível e aplica chamando as funções existentes
  index.ts                   novo comando `ui`
```

### 6.2 Dados: onde cada coisa vive

| Informação | Arquivo | Quem grava |
|---|---|---|
| Nome, tipo, linguagem, hospedagem, banco, escala, dados sensíveis | `.ases/interview.json` + `.ases/SPEC.md` | `runInterview` existente, com respostas vindas da UI |
| Problema, público, dentro/fora do escopo, framework, papéis das IAs, política de aprovação, integrações ativas, modo de visualização, nível escolhido | `.ases/project.json` (novo, schema zod versionado `schemaVersion: "1"`) | `ui-project.ts` |
| Requisitos ASES-300 e REQ-301+ | `.ases/catalogs/ases-300.json` e `.ases/catalogs/products/<id>.json` | `importAses300`, `importProductRequirements`, `updateRequirement` existentes |
| ADRs | `docs/adr/ADR-NNN-<slug>.md` com `Status: PROPOSED/ACCEPTED`, no formato que `architecture check` já lê | `ui-apply.ts` cria; aceitar e reabrir editam só a linha de status |
| Plugins das IAs | os do `host plan` | `applyHostIntegration` existente |
| Esqueleto | os do template | `applyProjectTemplate` existente |

Mapeamento dos estados de requisito na tela de Requisitos (o catálogo não muda):
- **"Aplica"** grava `READY`;
- **"N/A"** grava `N_A` com o motivo obrigatório (`--na-reason`);
- **sem decisão** fica `PENDING`.

Mapeamento de hosts:

| Tela | `HostId` |
|---|---|
| Claude Code | `claude-code` |
| Codex | `codex` |
| Kimi | `kimi-code` |
| Antigravity | `antigravity-cli` |
| Gemini (legado) | `gemini-cli` |

A detecção de versão instalada reaproveita `ases host list`.

### 6.3 API local (JSON, mesmo processo)

- `GET /api/project`: estado agregado (interview, project.json, resumo do catálogo, ADRs, hosts detectados, pistas de manifesto via `inspectWorkspaceContext`) e um campo `revision`.
- `PUT /api/project`: grava o rascunho em `.ases/project.json`. Exige `revision` atual e rejeita com 409 se o arquivo mudou por fora (por exemplo, a CLI usada em paralelo).
- `POST /api/requirements/:id`: `{ state: "READY" | "N_A" | "PENDING", reason? }`.
- `GET /api/validation`: lista de achados `{ severity: "error" | "block" | "warn", section, key, message, ref }`. Reaproveita `assessInterview` para `CONTRADICTION` e `BLOCKS_CONFIRMATION`.
- `POST /api/plan`: `{ level }` devolve a lista de arquivos a criar, a manter e os conflitos, **sem escrever nada**. Reaproveita os modos plano/dry-run existentes.
- `POST /api/apply`: `{ level, planHash }`. Só aplica se o plano recalculado tiver o mesmo hash do plano mostrado; senão devolve 409 e a UI mostra o plano novo. Qualquer conflito interrompe antes de gravar, como no `host apply`.
- `POST /api/adr/:id`: `{ status: "ACCEPTED" | "PROPOSED" }`.
- `GET /api/tracking`: dados da aba Acompanhamento: `readCatalog` com a integridade recalculada, `checkArchitectureContracts` e o estado dos hosts.

### 6.4 Camada de dados para a versão online futura

As telas falam só com a interface `ProjectStore` (`load`, `save`, `setRequirement`, `validate`, `plan`, `apply`, `tracking`). Hoje existe uma implementação, a `localStore`, que usa a API acima. O hotsite terá depois a `browserStore` (localStorage/IndexedDB e exportação de arquivo), sem `apply` de host nem `tracking`. `ui-validation.ts` não importa nada de Node, para que o hotsite possa usar as mesmas regras de aviso. Essas são regras de **aviso**; as de **escrita** continuam só na CLI.

### 6.5 Segurança do servidor local

- Escuta somente em `127.0.0.1`, em porta aleatória por padrão (`--port` opcional). Nunca em `0.0.0.0`.
- Token aleatório de 32 bytes por sessão, na URL aberta (`?key=`). Ele vira um cookie `HttpOnly; SameSite=Strict`; sem token ou cookie, a resposta é 401.
- Checa o cabeçalho `Host` (só `127.0.0.1:<porta>` ou `localhost:<porta>`) para barrar DNS rebinding. Em métodos de escrita, `Origin` precisa ser igual.
- Sem CORS. `Content-Security-Policy` restritiva (`default-src 'self'`).
- Workspace canonicalizado e fixado no início; nenhum endpoint recebe caminho livre (reaproveita `workspace-path.ts`).
- O processo encerra com Ctrl+C. Opcionalmente, encerra após inatividade.

### 6.6 Comportamento do comando

```
ases ui [workspace] [--port N] [--no-open] [--json]
```
- Imprime a URL completa com a chave e abre o navegador padrão, salvo com `--no-open`.
- Workspace sem `.ases/`: a UI abre normalmente e **não grava nada até a primeira alteração**. Na primeira alteração, cria apenas `.ases/project.json`. O `ases init` completo acontece no "Gerar".
- `--json` imprime `{ url, port, workspace }` para automação e testes.

## 7. Decidido pelo responsável

- Abordagem A.
- Três visualizações, escolhidas no começo e trocáveis a qualquer momento.
- Três níveis de "Gerar", escolhidos pela pessoa.
- Validação nos dois momentos, que avisa sem bloquear.
- Versão local completa agora; versão online simplificada depois.
- Logo e marca Eureka42; temas escuro e claro.
- Visual e comportamento conforme o protótipo de referência.

## 8. Decisões tomadas pelo builder (revisáveis)

- `.ases/project.json` como lugar dos dados que a entrevista não cobre.
- "Aplica" grava `READY`.
- Rascunho salvo continuamente no servidor, e não no navegador, para não se perder ao trocar de navegador. A primeira alteração cria `.ases/project.json`.
- Controle de concorrência por `revision` e `planHash`.
- Cor de erro no tema claro `#B42318`, já que o brandbook só define o coral para fundo escuro.
- O `workflow-editor` vira a seção Workflows dentro de `packages/ui`, e o pacote antigo é removido depois da migração.
- **Entrevista:** `runInterview` hoje só aceita `answersPath` e proíbe `--resume` junto com `--answers`. Acrescentar uma opção `answers` (objeto) que possa ser combinada com `resume: true`. O caminho da CLI interativa continua igual.
- **Catálogo ASES-300:** a importação é uma ação explícita na seção Requisitos ("Importar catálogo", usando por padrão a fonte incluída no pacote, ver §9). Ela mostra a fonte e o SHA-256 antes, e a partir daí as marcações vão direto para o catálogo. Não existe rascunho paralelo de requisitos no `project.json`.
- **REQ-301+:** a fonte dos requisitos do produto é um markdown versionado no projeto, `docs/requirements/REQ-301-plus.md`, que a UI escreve no formato aceito por `importProductRequirements`. Como o import atual usa `wx` e não regrava, entra uma função `syncProductRequirements`. Ela reimporta preservando estado, evidências e histórico dos IDs existentes, e recusa remover um ID que já tenha evidência. `productId` é o slug do nome oficial.

## 9. Fonte ASES-300 no pacote npm (decidido pelo responsável em 2026-11-26)

O tarball da CLI passa a incluir a fonte ASES-300 (`ASES-300_DOCUMENTACAO_INTEGRAL.md`), sem alterações e com o SHA-256 conferido contra `FONTES_ASES_PARA_DESKTOP_FRAMEWORK/SHA256SUMS.txt` no build. Regras:
- a fonte continua **fora da Apache-2.0**. `LICENSES.md`, `NOTICE` e o README do pacote dizem isso explicitamente;
- o catálogo importado continua com o estado `IMPORTED_NOT_HOMOLOGATED`, e a UI mostra esse selo na seção Requisitos;
- a seção Requisitos oferece "Importar catálogo ASES-300 (incluído no pacote)" e, como alternativa, apontar outro arquivo;
- a ASES-500 **não** entra no pacote nesta etapa, porque continua como reconstrução para validação;
- `docs/RELEASE.md` e o teste de conteúdo do tarball são atualizados para refletir a inclusão.

## 10. Testes e evidência

- `ui-validation.ts`: testes unitários para cada regra (nome vazio, dados sensíveis, escala grande, contradição com manifesto, sem principal, duas principais, sem revisor, modo automático, MCP HTTP sem OAuth, N/A sem motivo, ADR pendente).
- `ui-server.ts`:
  - 401 sem token;
  - 403 com `Host` ou `Origin` errados;
  - escuta só em loopback;
  - 409 em `revision` ou `planHash` desatualizados;
  - nenhum arquivo gravado por `GET` ou `/api/plan`;
  - `apply` não sobrescreve arquivo divergente (temp dirs, como os testes atuais de `host apply`).
- `ui-apply.ts`: plano e aplicação dos níveis 1, 2 e 3 num workspace temporário, comparados com o resultado dos comandos CLI equivalentes.
- Smoke: `ases ui --no-open --json` sobe, serve `index.html` com a chave e encerra. O tarball (`npm pack`) contém `dist/ui/`.
- Interface: smoke com Playwright percorrendo as três visualizações sem erro de console. A evidência é registrada em `evidence/` e em `STATUS.md`.

## 11. Deixado ao builder

Estrutura interna de componentes e estado no React, roteamento interno da SPA, nomes de arquivos dentro de `packages/ui`, ordem exata dos incrementos, e se o Mapa usa SVG puro ou uma biblioteca leve. Se usar biblioteca, ela precisa ser leve, permissiva e justificada.
