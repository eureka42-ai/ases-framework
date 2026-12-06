<p align="center">
  <img src="docs/assets/brand/eureka42-logo.svg" alt="Eureka42" width="520">
</p>

<h1 align="center">EUREKA42 Framework</h1>

<p align="center">
  <strong>From specification to verified software.</strong><br>
  Especificar com clareza. Construir com autonomia controlada. Comprovar com evidências.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@eureka42/framework"><img alt="npm" src="https://img.shields.io/npm/v/@eureka42/framework?label=npm&color=00A982&logo=npm"></a>
  <a href="https://www.npmjs.com/package/@eureka42/framework"><img alt="downloads" src="https://img.shields.io/npm/dm/@eureka42/framework?color=00A982&label=downloads"></a>
  <a href="https://github.com/eureka42-ai/ases-framework/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/eureka42-ai/ases-framework/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="Licença Apache-2.0" src="https://img.shields.io/badge/licen%C3%A7a-Apache--2.0-blue"></a>
  <a href="https://github.com/eureka42-ai/ases-framework/releases/tag/v1.0.0"><img alt="release" src="https://img.shields.io/github/v/release/eureka42-ai/ases-framework?color=00A982"></a>
  <img alt="Node.js 22+" src="https://img.shields.io/badge/node-%E2%89%A522-339933?logo=node.js&logoColor=white">
</p>

<p align="center">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-ESM-F7DF1E?logo=javascript&logoColor=black">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white">
  <img alt="CSS" src="https://img.shields.io/badge/CSS-3-1572B6?logo=css3&logoColor=white">
  <img alt="MCP" src="https://img.shields.io/badge/MCP-server-000000">
  <img alt="Zod" src="https://img.shields.io/badge/Zod-4-3E67B1?logo=zod&logoColor=white">
  <img alt="Express" src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white">
  <img alt="pnpm" src="https://img.shields.io/badge/pnpm-10-F69220?logo=pnpm&logoColor=white">
</p>

## Instalação

Requer Node.js 22 ou superior.

```bash
npm install --global @eureka42/framework
eureka42-framework --version
eureka42-framework welcome --color
```

Sem instalar: `npx @eureka42/framework welcome --color`.

**Auto-atualização:** instalado globalmente, o `eureka42-framework` verifica o npm no máximo uma vez por dia, em segundo plano, e se atualiza sozinho; avisa na execução seguinte. Para atualizar na hora: `eureka42-framework update`. Para desligar: `EUREKA42_NO_UPDATE=1`. Não roda em CI, via `npx`, fora de terminal interativo (ex.: `mcp` iniciado por um host) nem com `--json`.

O comando é `eureka42-framework`: todos os subcomandos documentados abaixo como `ases <comando>` funcionam como `eureka42-framework <comando>` (ex.: `eureka42-framework init`, `eureka42-framework ui`). O runtime é publicado como [`@eureka42/ases-cli`](https://www.npmjs.com/package/@eureka42/ases-cli); instalá-lo diretamente fornece o comando curto `ases`, usado pelas Skills dos hosts para exibir o logo (sem ele, elas usam o fallback embutido).

## Linguagens e tecnologias

| Linguagem | Participação no código | Onde |
|---|---:|---|
| TypeScript (strict) | 92,8% | CLI, servidor MCP, motor de agentes/RAG/workflows, interface `ases ui` |
| JavaScript (ESM) | 4,4% | scripts de build, validação, smoke e supply chain |
| CSS | 2,7% | interface visual `ases ui` (temas claro/escuro) |
| HTML, Dockerfile | <0,1% | página da UI e exemplo de container |

| Camada | Tecnologia |
|---|---|
| Runtime | Node.js ≥ 22 (CI em Node 22 e 24), módulos ES |
| Interface visual | React 19 + Vite 7, servida localmente em `127.0.0.1` |
| Protocolo de agentes | Model Context Protocol — SDK oficial 2.x (stdio e Streamable HTTP com OAuth) |
| Validação e config | Zod 4 (gera o JSON Schema da configuração) |
| HTTP | Express 5 (apenas MCP HTTP opcional) |
| Testes | `node:test` (270 testes), smoke de CLI e UI |
| Monorepo | pnpm 10 workspaces + TypeScript project references |
| CI e supply chain | GitHub Actions, SBOM SPDX, verificação de licenças, provenance/atestações |

**Hosts integrados:** Claude Code · Codex · Kimi Code CLI · Google Antigravity CLI · Gemini CLI (legado) · VS Code

## Sumário

- [Visão geral](#visão-geral) · [Estado atual](#estado-atual) · [Primeiro uso](#primeiro-uso) · [Comandos](#comandos-implementados)
- [Entrevista de projeto](#entrevista-inteligente-de-projeto) · [Plugins e Skills](#plugins-e-skills-para-clis-de-agentes) · [Arquitetura](#arquitetura-pretendida) · [Estrutura](#estrutura-do-repositório)
- [Segurança](#segurança-e-autonomia-controlada) · [Testes](#testes-e-evidências) · [Roadmap](#roadmap-resumido) · [Hosts](#compatibilidade-com-hosts)
- [Instalação pelo código-fonte](#instalação-a-partir-do-código-fonte-desenvolvimento) · [Troubleshooting](#troubleshooting) · [Contribuição](#contribuição) · [Autores](#-autores) · [Licença](#governança-licença-e-publicação)

> [!NOTE]
> Versão estável `1.0.1` (`@eureka42/framework` 1.1.1). O catálogo ASES-300 foi aprovado pelo autor (ajustes editoriais previstos para 1.0.x); o ASES-500 é uma reconstrução provisória e não vai no pacote npm. Os limites testados de cada host estão em [`integrations/README.md`](integrations/README.md).

Leia também o [guia em inglês](README.en.md).

## Visão geral

O EUREKA42 Framework é uma plataforma local-first e vendor-neutral para engenharia de software orientada a agentes. A proposta é transformar especificações, decisões e requisitos em implementação rastreável, testes executados e evidências verificáveis — sem depender da memória privada de um único modelo ou de um único fornecedor.

No dia a dia, você usa o framework pela **ASES-CLI by EUREKA42**: a ferramenta de linha de comando, chamada pelo comando `ases`, que inclui a interface visual `ases ui`.

O framework está sendo construído para operar em diferentes níveis:

- como CLI local e offline;
- como servidor MCP seguro via `stdio`;
- como camada de Skills e instruções para hosts como Codex, Claude Code, Kimi Code CLI e Google Antigravity (o adapter Gemini CLI permanece para instalações legadas);
- como runtime standalone com providers opcionais;
- como motor de requisitos ASES-300 e entrevista progressiva ASES-500;
- como base para workflows, RAG, memória documentada, checkpoints e evidências.

```mermaid
flowchart LR
    S[Fontes e decisões] --> R[Requisitos]
    R --> A[Arquitetura e ADRs]
    A --> T[Tarefas e implementação]
    T --> Q[Testes e avaliações]
    Q --> E[Evidências]
    E --> V[Versão verificável]
    V -. mudança material .-> R
```

## Estado atual

O primeiro vertical slice de M0/M1 está implementado e verificado localmente:

| Capacidade | Estado | Observação |
|---|---|---|
| Monorepo TypeScript strict | Implementado | ESM, build por referências TypeScript |
| `ases --version` e ajuda | Implementado | Funciona offline |
| `ases init` | Implementado | Idempotente, JSON e `--dry-run` |
| `ases doctor` | Implementado localmente | Node, plataforma, Git, npm, pnpm, workspace/config e ações corretivas |
| `ases config validate` | Implementado | Valida config pela mesma definição Zod que gera o JSON Schema |
| `ases config schema [--check path]` | Implementado | Gera o JSON Schema no stdout ou verifica o artefato sem escrever |
| `ases config explain` | Implementado | Informa valor e arquivo de origem |
| Backlog AFR-001..140 | Implementado | 140 implementados (smoke Claude autenticado em 18/11). Publicado no npm como `@eureka42/ases-cli@1.0.1`. Ver [`docs/ROADMAP.md`](docs/ROADMAP.md) |
| Catálogo ASES-300 | Aprovado pelo autor para 1.0.0 | 300 itens importados com hash; ajustes editoriais da fonte previstos para 1.0.x |
| ASES-500 separado | Provisório | Reconstrução identificada como provisória; fora do pacote npm |
| MCP e integrações de hosts | Implementação local | Codex (Skill e MCP), Kimi, Antigravity e Claude (headless) passaram smoke real; veja [`integrations/README.md`](integrations/README.md) |
| Providers | SPI e mock local implementados | Sem provider remoto, credenciais ou inferência conectada |
| Agents, RAG offline e ContextBundle | Implementados localmente | Workflows com gate independente; RAG com citações/ACL/refresh; memória local consentida; bundle com redaction/hash e import ZIP seguro. [Guia RAG](docs/rag/offline-index.md) · [Guia de memória](docs/context/memory-and-bundles.md) · [Guia de import](docs/context/bundle-import.md) |

Interface visual local: `ases ui [workspace]` abre no navegador a definição completa do projeto (escopo, stack, harness, integrações, requisitos, arquitetura e workflows), com validação ao vivo e geração em três níveis. Veja [docs/cli/ui.md](docs/cli/ui.md).

O estado operacional detalhado está em [`STATUS.md`](STATUS.md) e as evidências executadas ficam em [`evidence/`](evidence/).
O checklist e os gates do release estão em [`docs/RELEASE.md`](docs/RELEASE.md).
O limite atual de persistência e a política para futuras migrações estão em [dados e migrações](docs/architecture/data-migrations.md).
Os gates de auditoria de dependências, licenças, SBOM e provenance estão em [supply chain](docs/security/supply-chain.md).

## Requisitos para desenvolvimento

### Ambiente verificado

- macOS arm64;
- Node.js `v26.8.1`;
- npm `11.9.0`;
- Git `2.50.1`.

### Política de versões

O manifesto aceita Node.js `>=22`, mas isso ainda é uma proposta técnica. Somente o ambiente acima foi testado nesta fase. A matriz de suporte para versões LTS e sistemas operacionais será promovida à medida que a CI multiplataforma produzir evidências reproduzíveis.

## Instalação a partir do código-fonte (desenvolvimento)

Para usar, prefira o pacote npm `@eureka42/framework` (veja [Instalação](#instalação)). Para contribuir ou testar mudanças, clone o repositório:

```bash
git clone https://github.com/eureka42-ai/ases-framework.git
cd ases-framework
corepack pnpm install --frozen-lockfile
corepack pnpm test
```

Para executar o CLI construído:

```bash
node packages/cli/dist/bin.js --version
node packages/cli/dist/bin.js help
```

Para disponibilizar o comando `ases` apenas no seu ambiente de desenvolvimento:

```bash
npm install --global ./packages/cli
ases --version
```

> [!CAUTION]
> Essa instalação usa o seu checkout local. Para a versão publicada, use `npm install --global @eureka42/framework`.

### Desenvolvimento com pnpm

`pnpm@10.20.0` é fixado em `package.json` e `pnpm-lock.yaml`; Corepack seleciona essa versão. O fluxo reproduzível verificado é:

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm build
corepack pnpm test:unit
corepack pnpm integrations:validate
corepack pnpm smoke
corepack pnpm test
```

O workflow [`CI`](.github/workflows/ci.yml) roda os gates separadamente em Node.js 22 e 24. `lint` cobre whitespace rastreado e sintaxe dos scripts; typecheck e suíte verificam TypeScript e comportamento. Isso ainda não declara auditoria de dependências/licenças/SBOM.

## Primeiro uso

### 1. Ver a ajuda

```bash
ases help
```

### 2. Inspecionar o plano sem escrever

```bash
mkdir meu-projeto
ases init ./meu-projeto --dry-run --json
```

Saída esperada:

```json
{
  "status": "planned",
  "root": "/caminho/meu-projeto",
  "create": [
    "/caminho/meu-projeto/.ases/config.json",
    "/caminho/meu-projeto/.ases/STATUS.md",
    "/caminho/meu-projeto/NEXT_STEPS.md",
    "/caminho/meu-projeto/.ases/install-manifest.json"
  ]
}
```

### 3. Inicializar o projeto

```bash
ases init ./meu-projeto
```

O comando cria apenas os arquivos que controla. Se o workspace já estiver inicializado, retorna `ASES_INIT_EXISTS` e não sobrescreve o conteúdo existente.

### 4. Remover os arquivos iniciais sem apagar trabalho do projeto

`ases uninstall ./meu-projeto` mostra um plano. Só os arquivos listados no manifesto local e ainda idênticos aos hashes registrados podem ser removidos. Revise o plano e acrescente `--apply` para executá-lo:

```bash
ases uninstall ./meu-projeto --json
ases uninstall ./meu-projeto --apply
```

Arquivos modificados, symlinks, entrevistas, catálogos e outros dados dentro de `.ases/` são preservados. O diretório `.ases/` só sai se estiver vazio. Um workspace inicializado por uma versão anterior sem `.ases/install-manifest.json` não é removido automaticamente; os arquivos ficam intactos para revisão manual.

### 5. Diagnosticar o ambiente

```bash
ases doctor ./meu-projeto
ases doctor ./meu-projeto --json
```

### 6. Validar e explicar a configuração

```bash
ases config validate ./meu-projeto/.ases/config.json
ases config explain ./meu-projeto/.ases/config.json
ases config explain ./meu-projeto/.ases/config.json --json
ASES_PROJECT_MODE=offline ases config explain ./meu-projeto/.ases/config.json --set project.mode=headless
```

`config explain` resolve `defaults → arquivo → ambiente → flags`; por exemplo, `ASES_PROJECT_NAME`, `ASES_PROJECT_ID`, `ASES_PROJECT_LOCALE` e `ASES_PROJECT_MODE` podem sobrescrever o arquivo. `--set project.mode=offline` tem a maior precedência. A resolução aceita apenas chaves allowlistadas e não enumera nem imprime outras variáveis de ambiente ou valores secretos. `config validate` continua verificando o arquivo explícito sem aplicar overrides.

O JSON Schema da configuração é gerado da mesma definição Zod usada por `config validate`. Para exportar ou conferir o arquivo do repositório:

```bash
ases config schema > schemas/ases.config.schema.json
ases config schema --check schemas/ases.config.schema.json
```

`--check` é somente leitura. Após mudar o contrato, `pnpm schema:generate` regenera o artefato; `pnpm test:unit` falha se o schema versionado estiver desatualizado.

## Comandos implementados

| Comando | Finalidade | Efeito colateral |
|---|---|---|
| `ases help` | Exibe ajuda e comandos disponíveis | Nenhum |
| `ases --version` | Exibe a versão do CLI | Nenhum |
| `ases init [diretório]` | Inicializa `.ases/` e próximos passos | Cria arquivos locais |
| `ases init --dry-run` | Mostra o plano de inicialização | Nenhum |
| `ases uninstall [diretório]` | Planeja desinstalação dos arquivos ASES ainda intactos | Nenhum; exige `--apply` para remover, compara SHA-256 e preserva alterações/dados |
| `ases welcome [--color|--no-color]` | Exibe a marca Eureka42 em verde; respeita TTY e `NO_COLOR`, `--color` força a abertura dos plugins e `--no-color` desliga ANSI | Nenhum |
| `ases interview [diretório]` | Pergunta tipo, stack, hospedagem, banco, escala e dados | Cria proposta em `.ases/` |
| `ases interview --answers <json>` | Executa a entrevista de modo reproduzível | Cria proposta em `.ases/` |
| `ases doctor [diretório]` | Diagnostica ferramentas e workspace | Nenhum |
| `ases config validate [path]` | Valida o contrato inicial da config | Nenhum |
| `ases config schema [--check path]` | Gera o contrato JSON Schema ou confere se o arquivo está sincronizado | stdout; modo `--check` é somente leitura |
| `ases architecture check [workspace] [--contracts path] [--json]` | Confere contratos técnicos ligados a ADRs sem executar código | Nenhum; drift de ADR aceita resulta em código 1 |
| `ases code impact <workspace> <arquivo-alterado...> [--json]` | Analisa grafo de imports via AST TypeScript e lista dependentes/testes candidatos | Nenhum; análise local, sem executar fontes |
| `ases policy template\|validate\|evaluate` | Gera template, valida regras versionadas ou simula uma decisão sem executar a ação | Nenhum |
| `ases config explain [path] [--set chave=valor]` | Resolve defaults e overrides seguros com suas origens | Nenhum |
| `ases host list` | Detecta Codex, Claude, Kimi, Gemini legado e Antigravity (`agy`) instalados | Nenhum |
| `ases host plan <host> [workspace]` | Mostra diffs de integração, conflitos e arquivos binários sem aplicar mudanças | Nenhum |
| `ases host apply <host> [workspace]` | Mostra plano; `--apply` instala arquivos locais sem sobrescrever destinos | `.ases/host-install-<host>.json` |
| `ases host update <host> [workspace]` | Mostra plano; `--apply` atualiza arquivos ASES intactos e faz backup antes de substituir | `.ases/backups/hosts/<host>/` e manifesto de propriedade |
| `ases host uninstall <host> [workspace]` | Mostra plano; `--apply` remove somente arquivos intactos rastreados | Manifesto de propriedade da integração |
| `ases mcp [workspace]` | Serve ferramentas MCP de requisitos por stdio (read-only) | Nenhum |
| `ases mcp [workspace] --http` | Serve MCP por HTTP Streamable com OAuth bearer/introspecção | `ASES_MCP_*` |
| `ases catalog import-ases300 <md> [workspace]` | Valida 300 IDs e importa o catálogo geral | Grava `.ases/catalogs/ases-300.json` |
| `ases catalog import-product <id> <md> [workspace]` | Importa REQ-301..500 para catálogo específico | Grava `.ases/catalogs/products/<id>.json` |
| `ases requirements list [workspace] [--product id]` | Lista requisitos gerais ou específicos | Nenhum |
| `ases requirements show [workspace] <REQ-ID> [--product id]` | Exibe origem, texto e critério de aceite | Nenhum |
| `ases requirements trace [workspace] [REQ-ID] [--product id]` | Mostra decisão → requisito → testes → evidências e integridade | Nenhum |
| `ases requirements graph [workspace] [--product id] [--json]` | Exporta grafo de rastreabilidade em Mermaid, sem dependência gráfica | stdout |
| `ases dashboard [workspace] [--product id] [--json]` | Gera snapshot HTML local de requisitos, workflows, integridade e custos registrados | stdout |
| `ases requirements set-status <workspace> <REQ-ID> <status> [--product id]` | Atualiza estado e rastreabilidade; `VERIFIED` exige evidência hashada e contexto | Grava catálogo local |
| `ases requirements set-decision <workspace> <REQ-ID> <state> [--product id]` | Atualiza decisão sem alterar estado da implementação | Grava catálogo local |
| `ases tracker export [workspace] [--product id]` | Exporta tarefas em JSON neutro para importação em trackers | stdout |
| `ases tracker import <bundle.json> [workspace] [--apply]` | Valida e pré-visualiza; com `--apply`, arquiva bundle local sem sobrescrever | `.ases/tracker-imports/` |
| `ases template list\|show\|apply` | Lista, inspeciona ou provisiona templates Node/TypeScript, FastAPI/Python e React/Vite | Novo diretório, somente com `--apply` |
| `ases knowledge list\|validate\|install` | Inspeciona biblioteca licenciada ou cria índice RAG local com proveniência | `.ases/knowledge/` e `.ases/rag/` com `--apply` |

Os demais comandos do documento-mestre são contratos planejados, não funcionalidades existentes. Eles somente serão documentados como disponíveis depois de implementados e testados.

Para intercâmbio local e importação remota somente de leitura com trackers, consulte [exportação e importação](docs/trackers.md). GitHub Issues/PRs e GitLab Issues/MRs estão disponíveis como API TypeScript opt-in (`enabled: true`); não fazem chamadas implícitas nem escrita remota.

A ajuda e a identidade do CLI estão disponíveis em pt-BR, en-US, es-ES e it-IT com `ases help --locale es-ES`, `ASES_LOCALE=it-IT ases help` ou equivalente. Guias de instalação traduzidos: [español](docs/i18n/es-ES.md) e [italiano](docs/i18n/it-IT.md).

Templates iniciais de API e frontend podem ser listados e provisionados em um diretório novo com `ases template list` e `ases template apply <id> <diretório> [nome] --apply`; consulte [provisionamento de templates](docs/templates.md).

O pack de conhecimento ASES mantém licença, autoria, versão, SHA-256 por fonte e citações no índice RAG. Veja [bibliotecas curadas](docs/knowledge-libraries.md).

Para marcar um requisito como `VERIFIED`, associe uma evidência local e registre como foi produzida com `--execution-context`; veja [vínculo de evidências e validade](docs/requirements/evidence-linking.md).

O engine de políticas é default-deny; ferramentas e planos de comando exigem autorização explícita. O SDK permite declarar capabilities e descobrir/rankear candidatos compatíveis antes da autorização, sem executar ferramentas automaticamente. A API de benchmark de providers exige opt-in, aplica limites e reporta métricas sem incluir prompts/respostas. Veja [política de segurança e comandos](docs/security/policy-engine.md), [benchmarks reproduzíveis](docs/benchmarking.md) e [logging com redaction](docs/security/safe-logging.md).

Observabilidade local, exportação OpenTelemetry/OTLP e consentimento revogável para telemetria remota, além de evals com fixtures versionadas, estão documentados em [observabilidade e avaliações](docs/security/observability.md).

Para colaboração entre agentes no mesmo processo e projeto, `createAgentMessageBus` fornece ACL default-deny, filas limitadas e mensagens não executáveis; veja [mensageria local A2A](docs/security/agent-messaging.md).

Execução remota opcional tem cliente opt-in e Worker Cloudflare com VM efêmera por job, egress bloqueado, argv estruturado e limites de recursos/saída; consulte [execução remota isolada](docs/security/remote-execution.md). Exige conta Cloudflare e implantação do Worker pela organização.

Para autorizar operações locais em vários repositórios/organizações com membership por repositório, use `createRepositoryRegistry`; raízes são canonicalizadas, mantidas disjuntas e caminhos não podem escapar. Veja [isolamento multi-repo](docs/security/multi-repo.md).

O SDK de plugins inclui template, validação de manifesto/integridade/fonte/compatibilidade, aprovação de permissões extras e contract tests. Consulte [SDK e contrato do registry](docs/plugins/sdk.md).

Remova plugins instalados com `ases plugin remove <plugin-id> [workspace]`; o padrão gera plano sem escrever. Revise o resultado e passe `--apply` para executar. Arquivos editados, symlinks e dados fora do manifesto de propriedade são preservados. Consulte [lifecycle e remoção segura](docs/plugins/lifecycle.md).

Atualizações de host mantêm snapshots hashados. Consulte o plano com `ases host restore <host> <backup-id> [workspace]`; passe `--apply` depois de revisar para restaurar. Manifestos ou snapshots adulterados são rejeitados: [guia de backups](docs/cli/backups.md).

### Códigos de saída

Veja a [tabela de códigos de erro e ações corretivas](docs/cli/errors.md) para códigos estruturados, causas e recuperação sugerida.

| Código | Significado |
|---:|---|
| `0` | Comando executado com sucesso |
| `1` | Comando desconhecido |
| `2` | Uso, opção ou pré-condição inválida |
| `3` | Configuração inválida ou indisponível |
| `4` | Respostas da entrevista inválidas |
| `5` | Catálogo ou requisito indisponível/inválido |

### Importar a fonte ASES-300

As fontes locais estão organizadas em `FONTES_ASES_PARA_DESKTOP_FRAMEWORK/`. Importe a conversão Markdown para um workspace:

```bash
ases catalog import-ases300 \
  ./FONTES_ASES_PARA_DESKTOP_FRAMEWORK/markdown/ASES-300_DOCUMENTACAO_INTEGRAL.md \
  ./meu-projeto
ases requirements list ./meu-projeto
ases requirements show ./meu-projeto REQ-001
```

O importador exige exatamente `REQ-001..REQ-300`, sem lacunas ou duplicatas, registra SHA-256 e conserva o texto e o critério de aceite de cada requisito. O artefato é local em `.ases/catalogs/ases-300.json` e inicia como `IMPORTED_NOT_HOMOLOGATED`, pois a conversão Markdown ainda requer revisão contra o DOCX. A referência específica Eureka42 não é misturada ao catálogo geral.

Requisitos específicos de produto usam outro arquivo e outro filtro de IDs. A matriz Eureka42 local contém a consolidação ASES e os 200 requisitos de domínio; somente `REQ-301..REQ-500` são importados para `.ases/catalogs/products/eureka42.json`:

```bash
ases catalog import-product eureka42 \
  ./FONTES_ASES_PARA_DESKTOP_FRAMEWORK/referencia_especifica_eureka42/05_EUREKA42_REQUISITOS_500_CONSOLIDADOS.md \
  ./meu-projeto
ases requirements list ./meu-projeto --product eureka42
ases requirements show ./meu-projeto REQ-301 --product eureka42
```

Estados podem ser atualizados com `PENDING`, `READY`, `IN_PROGRESS`, `IMPLEMENTED`, `VERIFIED`, `FAILED`, `BLOCKED` e `N_A`. `VERIFIED` exige `--evidence`; `N_A` exige `--na-reason`:

```bash
ases requirements set-status ./meu-projeto REQ-001 IMPLEMENTED
ases requirements set-status ./meu-projeto REQ-001 IMPLEMENTED --decision ADR-001 --test "packages/api/test/records.test.ts"
ases requirements set-status ./meu-projeto REQ-001 VERIFIED --evidence "evidence/resultado-teste.txt" --execution-context "pnpm test no Node 22" --decision ADR-001 --test "packages/api/test/records.test.ts"
ases requirements set-status ./meu-projeto REQ-002 N_A --na-reason "Capacidade fora do escopo aprovado nesta versão"
ases requirements set-status ./meu-projeto REQ-003 BLOCKED --blocked-by "credencial OIDC" --reason "A equipe ainda não recebeu o client secret de homologação."
ases requirements set-decision ./meu-projeto REQ-001 ACCEPTED --ref ADR-001 --reason "Alternativa aprovada pelo responsável técnico."
ases requirements trace ./meu-projeto REQ-001 --json
ases requirements graph ./meu-projeto > rastreabilidade.mmd
ases dashboard ./meu-projeto > ./dashboard.html
```

Abra `dashboard.html` no navegador. O comando não inicia servidor e lê somente o catálogo local, checkpoints em `.ases/workflows/` e traces opt-in em `.ases/observability/traces.jsonl`. Custos medidos e informados por providers ficam separados; valores não registrados não são estimados. `ases dashboard ./meu-projeto --json` exporta os mesmos agregados em JSON. Consulte [`docs/security/observability.md`](docs/security/observability.md) para configurar o arquivo local de traces.

Para compor workflows visualmente, use a seção Workflows do `ases ui`: ela cria e edita etapas e dependências, valida a ordem sem executar agentes, guarda o rascunho em `.ases/project.json` e importa/exporta o JSON versionado.

Para `VERIFIED`, `--evidence` deve apontar para um arquivo regular existente dentro do workspace. O CLI calcula SHA-256 e rejeita caminhos externos e links simbólicos que escapem do workspace. `requirements show` recalcula a integridade e marca a evidência como `CURRENT`, `STALE`, `MISSING`, `OUTSIDE_WORKSPACE` ou `UNVERIFIABLE`; isso identifica mudanças no arquivo, mas não avalia se o conteúdo comprova semanticamente o critério de aceite.

## Entrevista inteligente de projeto

O fluxo interativo começa pela natureza da aplicação e só recomenda tecnologia onde existe uma lacuna:

```bash
ases welcome
ases interview ./meu-projeto
```

Para continuar uma entrevista já salva, use `ases interview ./meu-projeto --resume`. As respostas atuais aparecem como padrão: pressione Enter para mantê-las ou informe um novo valor. As recomendações e o `SPEC.md` são recalculados. O fluxo normal continua recusando sobrescrever arquivos existentes; a atualização só ocorre quando `--resume` é explícito.

`ases interview` exibe a marca EUREKA42 em teal/verde antes da primeira pergunta. Em modo JSON, informe `--answers <arquivo.json>` para manter `stdout` válido e não misturar perguntas interativas com a saída estruturada.

Antes das perguntas interativas, consulta manifestos conhecidos no diretório informado (`package.json`, `tsconfig.json`, manifests de linguagens e arquivos de deploy/container). Mostra os arquivos encontrados e pistas de nome, tipo, linguagem e banco. Essas pistas são editáveis e não confirmam escolhas. Um `Dockerfile` indica container, mas não define o provedor de hospedagem. Arquivos `.env` e credenciais não são lidos.

Perguntas iniciais:

1. nome e tipo do aplicativo;
2. linguagem já escolhida ou sugestão necessária;
3. hospedagem já escolhida ou sugestão necessária;
4. banco de dados já escolhido ou sugestão necessária;
5. escala esperada;
6. presença de dados pessoais ou sensíveis.

Quando a pessoa já possui uma escolha, o ASES a registra como `REVIEW_REQUIRED` e compara com uma referência apropriada. Quando não possui, gera uma recomendação `PROPOSED` com justificativa. Nada vira `CONFIRMED` automaticamente.

A avaliação também cruza respostas com pistas dos manifestos locais. Divergências de tipo, linguagem ou banco são marcadas `CONTRADICTION` para revisão humana; o framework não assume que o manifesto está certo. Declarar dados sensíveis ou escala grande cria `BLOCKS_CONFIRMATION`: a SPEC continua como proposta, mas a confirmação da especificação/arquitetura depende de registrar a revisão de privacidade ou o baseline de carga e observabilidade. Os achados e suas fontes aparecem no resumo, em `.ases/interview.json` e em `.ases/SPEC.md`.

Para automação ou CI, use um arquivo de respostas:

```bash
ases interview ./meu-projeto \
  --answers ./examples/interview.answers.json \
  --dry-run \
  --json
```

Sem `--dry-run`, são gerados:

- `.ases/interview.json`: respostas, recomendações e estados estruturados;
- `.ases/SPEC.md`: primeira especificação legível e decisões pendentes.

## Plugins e Skills para CLIs de agentes

Os adapters experimentais ficam em [`integrations/`](integrations/):

| Host | Integração criada | Destaque |
|---|---|---|
| OpenAI Codex | `AGENTS.md` + Skill em `.agents/skills` | fluxo portátil de descoberta |
| Claude Code | plugin, Skills `/eureka42-ases:ases-project-start` e `/eureka42-ases:ases-start` | marketplace do repositório Eureka42 |
| Kimi Code CLI | `kimi.plugin.json` + `sessionStart.skill` | ativa o fluxo ao iniciar sessão |
| Google Antigravity CLI (`agy`) | plugin nativo com `plugin.json`, logo e Skill `/ases-project-start` | fallback local imprime o logo RGB verde sem exigir pacote npm |
| Gemini CLI (legado) | extension, Skill, command e tema | tema `eureka42-teal`; mantido para instalações anteriores |

O startup verde e a auto-descoberta da Skill passaram em sessão Codex isolada; Kimi e Antigravity também passaram smoke com logo verde. A conexão MCP do Codex ainda não foi confirmada. Claude passou validação e instalação isolada, mas aguarda smoke conversacional autenticado; consulte [`integrations/README.md`](integrations/README.md) e os guias específicos antes de instalar.

O plugin Claude Code também possui marketplace no repositório: `claude plugin marketplace add eureka42-ai/ases-framework` e `claude plugin install eureka42-ases@eureka42-ases-plugins`. O manifesto e a instalação local foram validados; a invocação da Skill em conversa aguarda login. Publicação oficial requer revisão dos direitos dos assets de marca.

Para revisar o que seria preparado para um workspace sem modificar arquivos, execute `ases host plan codex ./meu-projeto` (ou `claude-code`, `kimi-code`, `gemini-cli`, `antigravity-cli`). `ases host apply <host> ./meu-projeto` também é somente um plano; somente a opção explícita `--apply` grava arquivos dentro do workspace. Destinos divergentes interrompem toda a operação antes da escrita. `ases host update <host> <workspace>` mostra o plano sem gravar; com `--apply`, atualiza apenas arquivos regulares ainda iguais ao hash anteriormente instalado e grava uma cópia de cada versão substituída em `.ases/backups/hosts/<host>/`. Alterações locais geram conflito e nenhum arquivo é atualizado; os backups permanecem após uninstall. `ases host uninstall <host> <workspace>` também é somente leitura por padrão; com `--apply`, remove arquivos regulares cujo SHA-256 ainda corresponde ao manifesto ASES e preserva os que foram alterados. Arquivos compartilhados entre adapters são protegidos enquanto houver referência ativa; após remover o último consumidor, repita o comando do host proprietário para retirar o arquivo. Nenhum dos comandos altera configuração global do host.

O servidor MCP é iniciado por `ases mcp ./meu-projeto`. Ele fixa o processo ao workspace canonicalizado e oferece `requirements_list`, `requirements_show` e `requirements_trace`, todas somente leitura. Configure cada host para executar esse comando com o diretório do projeto; não passe credenciais por argumentos. O SDK oficial mantém compatibilidade com o protocolo MCP moderno e com o handshake legado; stdout é reservado aos frames JSON-RPC e logs de transporte vão para stderr.

### MCP remoto autenticado (opcional)

O transporte remoto é opt-in; stdio continua sendo o padrão local. Para HTTP, o ASES atua somente como **OAuth Resource Server** e não emite tokens. Configure um Authorization Server compatível e introspecção RFC 7662 antes de iniciar:

```sh
export ASES_MCP_HOST=127.0.0.1
export ASES_MCP_PORT=3333
export ASES_MCP_RESOURCE_URL=http://127.0.0.1:3333/mcp
export ASES_MCP_AUTHORIZATION_METADATA_URL=https://id.example.com/.well-known/oauth-authorization-server
export ASES_MCP_INTROSPECTION_URL=https://id.example.com/oauth2/introspect
export ASES_MCP_CLIENT_ID=ases-resource-server
export ASES_MCP_CLIENT_SECRET_ENV=ASES_MCP_INTROSPECTION_SECRET
export ASES_MCP_INTROSPECTION_SECRET='valor-injetado-pelo-gerenciador-de-segredos'
export ASES_MCP_REQUIRED_SCOPES='mcp:read'
ases mcp ./meu-projeto --http
```

O endpoint `/mcp` exige `Authorization: Bearer`; cada token é consultado por introspecção HTTPS, e precisa estar ativo, não expirado, ter `aud` igual à URL completa do recurso e incluir todos os escopos configurados. O SDK serve os metadados de recurso protegido RFC 9728 e os metadados do Authorization Server RFC 8414. A chave secreta é lida apenas do ambiente referenciado, nunca é argumento de processo, persistida ou registrada. O servidor falha fechado se introspecção estiver indisponível ou malformada.

O padrão escuta apenas em `127.0.0.1:3333`. Para acesso por rede, use `ASES_MCP_HOST=0.0.0.0`, URL de recurso HTTPS pública e um proxy TLS confiável que encaminhe para o processo; o ASES recusa URL de recurso não HTTPS fora de loopback. Restrinja o proxy/firewall ao endpoint e configure os hosts permitidos no proxy. As ferramentas continuam read-only e limitadas ao workspace configurado. Tokens de acesso, provedor OAuth e infraestrutura TLS são responsabilidade do operador.

## Arquitetura pretendida

```mermaid
flowchart TB
    CLI[CLI / SDK / MCP] --> APP[Application services]
    HOST[Host adapters] --> APP
    APP --> CORE[Core de domínio]
    CORE --> REQ[Requisitos e decisões]
    CORE --> WF[Workflows e checkpoints]
    CORE --> POL[Policy e budgets]
    CORE --> EVD[Evidências]
    APP --> PORTS[Ports]
    PORTS --> DB[(SQLite local)]
    PORTS --> RAG[Índice lexical / vetorial opcional]
    PORTS --> PROVIDERS[Providers opcionais]
    PORTS --> PLUGINS[Plugins auditáveis]
```

Princípios:

- Ports & Adapters nas fronteiras;
- core independente do host e do provider;
- funcionamento básico offline;
- validação em runtime, não apenas tipos TypeScript;
- política deny-by-default para ações sensíveis;
- automação idempotente, resumível e limitada por budgets;
- evidência objetiva para estados `VERIFIED`;
- integrações externas opt-in.

## Estrutura do repositório

```text
ases-framework/
├── AGENTS.md                  # regras compactas para agentes
├── README.md                  # este guia
├── STATUS.md                  # checkpoint operacional
├── docs/
│   ├── adr/                   # decisões arquiteturais
│   ├── assets/brand/          # identidade visual utilizada neste README
│   ├── compatibility/         # fontes oficiais e matriz futura
│   ├── PROJECT-CHARTER.md
│   ├── SOURCE-REGISTER.md
│   ├── DECISIONS.md
│   ├── RISK-REGISTER.md
│   └── ROADMAP.md
├── evidence/                  # provas de build, teste e smoke
├── packages/
│   └── cli/                   # primeiro vertical slice executável
├── requirements/
│   └── framework.yaml         # AFR-001..140
├── schemas/
│   └── ases.config.schema.json
└── scripts/                   # geração determinística e registros
```

## Metodologias e espaços de IDs

O projeto mantém espaços de identificação distintos:

| Prefixo | Significado |
|---|---|
| `REQ-*` | Requisitos normativos ASES-300 ou de um projeto usuário |
| `AFR-*` | Requisitos do produto EUREKA42 Framework |
| `PROC-*` | Regras processuais do motor ASES-500 |
| `DEC-*` | Decisões do projeto |
| `ADR-*` | Registros arquiteturais |
| `AC-*` | Critérios de aceite |
| `EVD-*` | Evidências verificáveis |

O arquivo [`requirements/framework.yaml`](requirements/framework.yaml) contém os 140 AFRs extraídos do documento-mestre. A existência de um requisito no YAML não significa que ele esteja implementado ou verificado.

## Segurança e autonomia controlada

O runtime completo deverá aplicar as políticas antes de cada operação, inclusive quando acionado por MCP ou agentes delegados.

Capacidades previstas incluem:

- `read:project` e `write:project` com fronteira de workspace;
- `shell:safe` com argumentos estruturados;
- `network:allowlisted`;
- `secrets:access` por referência e nunca em logs;
- gates para publicação, exclusão, escrita externa e inferência paga;
- proteção contra path traversal, symlinks, SSRF e command injection;
- isolamento de conteúdo RAG e outputs de tools não confiáveis;
- budgets de passos, tempo, tokens, custo e retries.

Nenhum segredo deve ser commitado. Arquivos `.env`, caches, logs e backups locais devem permanecer fora do Git.

## Testes e evidências

Execute a validação atual com:

```bash
npm test
npm pack --workspace packages/cli --dry-run
git diff --check
```

A suite atual cobre:

- versão offline;
- `init --dry-run` sem escrita;
- `uninstall` em dry-run, remoção explícita, preservação de arquivos modificados, symlinks e dados não gerenciados;
- inicialização idempotente;
- validação da configuração;
- explicação das origens da configuração;
- diagnóstico de ferramentas locais.

Resultados reais e limitações ficam em [`evidence/`](evidence/). Uma funcionalidade somente recebe `VERIFIED` quando a evidência estiver ligada ao comportamento, ambiente e versão corretos.

## Roadmap resumido

| Marco | Objetivo | Estado |
|---|---|---|
| M0 | Bootstrap, fontes, ADRs, riscos e build | Implementado; homologação editorial das fontes pendente |
| M1 | CLI local, init, doctor, config e pacote | Vertical slice verificado localmente; publicação e suporte multi-host pendentes |
| M2 | Catálogo ASES-300 e requirements engine | Engine local implementada; revisão estrutural e visual amostral concluídas, homologação integral pendente |
| M3 | Entrevista ASES-500 e geração de spec | Fluxo inicial implementado; AFR-001..020 concluídos localmente |
| M4–M5 | MCP e adapters de hosts | MCP stdio, plano e lifecycle local implementados; smoke Codex/Kimi/Antigravity passou; Claude segue pendente |
| M6–M8 | Providers, agents, skills e workflows | Implementados localmente; prova de sessão real ainda falta para Claude |
| M9 | RAG | Implementado localmente: busca offline, citação, ACL, filtros e invalidação |
| M10 | Memória e ContextBundle | Implementado localmente; import seguro exige preview e rejeita conflitos |
| M11 | Evidências, segurança e evals | Implementado localmente, incluindo MCP HTTP com OAuth introspection |
| M12 | SDK e lifecycle seguro de plugins | Implementado localmente |
| M13 | E2E, CI e documentação bilingue | CI Node 22/24, testes e supply-chain passam; autor único, sem contribuições externas a liberar |
| M14 | Release candidate e gate de v1 | `1.0.0` publicada no npm; ASES-300 aprovado pelo autor (ajustes editoriais em 1.0.x), ASES-500 provisório |

Consulte [`docs/ROADMAP.md`](docs/ROADMAP.md) e [`STATUS.md`](STATUS.md) para o próximo incremento seguro.

## Compatibilidade com hosts

No modo `host`, o CLI hospedeiro controla a escolha e a configuração do modelo; o ASES declara esse controle como `host-managed` e não afirma que consegue substituí-lo. Nos modos `standalone` e `headless`, a escolha pertence ao provider explicitamente configurado. Em `offline`, é usado o mock determinístico local.

| Host | Estado atual |
|---|---|
| OpenAI Codex | `SKILL_SMOKE_PASS`; auto-descoberta do `.agents/skills` e logo RGB verde confirmadas em workspace isolada |
| Claude Code | `NOT_TESTED`; autenticação ausente |
| Kimi Code CLI | `SKILL_SMOKE_PASS`; instalação per-user do plugin nativo não executada |
| Antigravity CLI | `SMOKE_PASS`; plugin strict e smoke conversacional em workspace temporário passaram |
| Gemini CLI (legado) | `NOT_TESTED`; adapter legado validado estruturalmente |
| MCP genérico | `NOT_IMPLEMENTED` |

Artefatos de integração não serão instalados em configurações globais sem plano, diff, backup e autorização. Uma integração somente será promovida a `SUPPORTED` após smoke test reproduzível em versão e sistema operacional documentados.

## Troubleshooting

### `pnpm` tenta acessar a rede ou não está instalado

Confirme acesso ao registry na primeira instalação e use o lockfile congelado:

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm test
```

### `ases: command not found`

Execute o binário construído diretamente:

```bash
npm run build
node packages/cli/dist/bin.js help
```

Ou faça o link local de desenvolvimento:

```bash
npm install --global ./packages/cli
```

### A configuração não é encontrada

Inicialize o projeto ou passe o caminho explicitamente:

```bash
ases init .
ases config validate ./.ases/config.json
```

### Posso usar providers de IA agora?

A SPI tipada de providers e um mock determinístico offline já existem. Nenhum provider remoto está configurado; credenciais, orçamento, redaction e integração real continuam pendentes antes de habilitar chamadas a modelos.

## Contribuição

O processo formal de contribuição ainda será consolidado. Por enquanto:

1. abra uma issue descrevendo problema, comportamento esperado e risco;
2. relacione a mudança a um `AFR-*` quando aplicável;
3. registre ADR para contratos ou decisões difíceis de reverter;
4. mantenha o incremento pequeno e testável;
5. execute build, testes e smoke do pacote;
6. não inclua secrets, dados privados ou alegações de suporte não testadas.

Commits usam mensagens no estilo Conventional Commits:

```text
feat: adiciona capacidade verificável
fix: corrige comportamento com regressão
docs: melhora documentação sem alterar contrato
test: adiciona evidência automatizada
chore: manutenção interna
```

## 👥 Autores

<div align="center">

O **Eureka42** é uma iniciativa dos Professores

<table>
<tr>
<td align="center" colspan="2">
<img src="https://raw.githubusercontent.com/eureka42-ai/ases-cli/main/branding/references/Emblema%20Tecnol%C3%B3gico%20Eureka42%20AI%20Framework.png" alt="Emblema Eureka42" width="120"/><br/>
<h3>Raul el Greco</h3>
Professor · Eureka42<br/><sub>coautor do ASES-300/500</sub><br/>
<a href="mailto:raulgreco@eureka42.org">raulgreco@eureka42.org</a>
</td>
</tr>
<tr>
<td align="center" width="50%">
<img src="https://raw.githubusercontent.com/eureka42-ai/ases-cli/main/branding/references/Emblema%20Tecnol%C3%B3gico%20Eureka42%20AI%20Framework.png" alt="Emblema Eureka42" width="120"/><br/>
<h3>Giuseppe Favato</h3>
Professor · Eureka42<br/><sub>coautor do ASES-300/500</sub><br/>
<a href="mailto:giuseppefavato@eureka42.org">giuseppefavato@eureka42.org</a>
</td>
<td align="center" width="50%">
<img src="https://raw.githubusercontent.com/eureka42-ai/ases-cli/main/branding/references/Emblema%20Tecnol%C3%B3gico%20Eureka42%20AI%20Framework.png" alt="Emblema Eureka42" width="120"/><br/>
<h3>Elzo Brito</h3>
Professor · Eureka42<br/><sub>autor do <a href="https://github.com/elzobrito/ESAA-Core">ESAA</a></sub><br/>
<a href="mailto:elzobrito@eureka42.org">elzobrito@eureka42.org</a>
</td>
</tr>
</table>

**[eureka42.org](https://eureka42.org)**

</div>

## Identidade visual

<p align="center">
  <img src="docs/assets/brand/eureka42-github.png" alt="Marca Eureka42 em fundo noturno" width="360">
</p>

Os assets utilizados foram organizados a partir da pasta de identidade visual do projeto Eureka42. A marca segue a paleta Noite e Teal; não deve ser distorcida, redesenhada com glifo de sistema, receber glow, sombra ou cores não previstas.

Proveniência e hashes dos arquivos devem ser preservados. O código do software está sob Apache-2.0; a marca e os materiais metodológicos têm termos separados. O owner confirmou a distribuição desses materiais com o projeto oficial; isso não altera a licença dos arquivos nem homologa sua validade metodológica.

## Governança, licença e publicação

Permanecem pendentes de decisão e validação:

- confirmação de que Eureka42 AI pode licenciar todas as contribuições do código sob Apache-2.0;
- revisão editorial da conversão ASES-300 e decisão sobre o uso do ASES-500 como reconstrução identificada;
- acesso autorizado ao escopo npm `@eureka42`;
- política de plugins comunitários;
- hosts e plataformas oficialmente suportados;
- orçamento de testes live e providers iniciais;
- eventual serviço remoto e sua operação.

A versão estável `1.0.1` está publicada no npm como [`@eureka42/framework`](https://www.npmjs.com/package/@eureka42/framework) (runtime em [`@eureka42/ases-cli`](https://www.npmjs.com/package/@eureka42/ases-cli)). Instale com `npm install --global @eureka42/framework`. Veja [`docs/RELEASE.md`](docs/RELEASE.md) e [`evidence/LAUNCH-2026-11-28-v1-owner-approvals.md`](evidence/LAUNCH-2026-11-28-v1-owner-approvals.md). Nenhuma infraestrutura cloud foi criada.

---

<p align="center">
  <img src="docs/assets/brand/eureka42-textured-teal.png" alt="Eureka42 em fundo texturizado teal" width="220">
</p>

<p align="center">
  <strong>EUREKA42 ASES</strong><br>
  From specification to verified software.
</p>

