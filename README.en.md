<p align="center">
  <img src="docs/assets/brand/eureka42-logo.svg" alt="Eureka42" width="420">
</p>

<h1 align="center">EUREKA42 Framework</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/@eureka42/framework"><img alt="npm" src="https://img.shields.io/npm/v/@eureka42/framework?label=npm&color=00A982&logo=npm"></a>
  <a href="https://www.npmjs.com/package/@eureka42/framework"><img alt="downloads" src="https://img.shields.io/npm/dm/@eureka42/framework?color=00A982&label=downloads"></a>
  <a href="https://github.com/eureka42-ai/ases-framework/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/eureka42-ai/ases-framework/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="License Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-blue"></a>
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


**From specification to verified software.** The EUREKA42 Framework is a local-first, vendor-neutral toolkit for agent-assisted software engineering. It connects requirements, decisions, implementation tasks, test results, and verifiable evidence through a CLI, read-only MCP server, and project-level host integrations.

Day to day, you use the framework through **ASES-CLI by EUREKA42**: the command-line tool, run as `ases`, which includes the `ases ui` visual interface.

> **Stable release:** `1.0.1` (`@eureka42/framework` 1.1.1), published on npm as [`@eureka42/framework`](https://www.npmjs.com/package/@eureka42/framework). Host integrations are smoke-tested with documented limits. ASES-300 is approved by its author for 1.0.0 (editorial fixes deferred to 1.0.x); ASES-500 remains a provisional reconstruction. See [project status](STATUS.md), [roadmap](docs/ROADMAP.md), and [release gates](docs/RELEASE.md).

## Requirements

- Node.js 22 or newer (the local authoring environment is macOS arm64 with Node.js 26.8.1).
- Git.
- Corepack-enabled Node.js and the pinned pnpm version, 10.20.0.

The declared Node.js floor is exercised by the CI matrix, but the new workflow revision must pass remotely before those matrix results count as evidence.

## Local visual interface

`ases ui [workspace]` opens a local browser interface (bound to `127.0.0.1`, session key) to define scope, stack, harness, integrations, requirements, architecture and workflows, with live validation and three generation levels. See [docs/cli/ui.md](docs/cli/ui.md) (Portuguese).

## Install

Requires Node.js 22 or newer.

```bash
npm install --global @eureka42/framework
eureka42-framework --version
eureka42-framework welcome --color
```

Without installing: `npx @eureka42/framework welcome --color`.

**Self-update:** when installed globally, `eureka42-framework` checks npm at most once a day in the background and updates itself, telling you on the next run. Update now: `eureka42-framework update`. Turn off: `EUREKA42_NO_UPDATE=1`. It never runs in CI, through `npx`, outside an interactive terminal (e.g. `mcp` started by a host) or with `--json`.
 The `@eureka42/framework` package installs the runtime published as [`@eureka42/ases-cli`](https://www.npmjs.com/package/@eureka42/ases-cli); the command is `eureka42-framework`, and every subcommand documented as `ases <command>` works as `eureka42-framework <command>`. Installing `@eureka42/ases-cli` directly gives the short `ases` command, which host Skills use for the logo (they fall back to a built-in logo without it).

## Languages and technologies

| Language | Share of code | Where |
|---|---:|---|
| TypeScript (strict) | 92.8% | CLI, MCP server, agents/RAG/workflow engine, `ases ui` |
| JavaScript (ESM) | 4.4% | build, validation, smoke and supply-chain scripts |
| CSS | 2.7% | `ases ui` visual interface (light/dark themes) |
| HTML, Dockerfile | <0.1% | UI page and container example |

| Layer | Technology |
|---|---|
| Runtime | Node.js ≥ 22 (CI on Node 22 and 24), ES modules |
| Visual interface | React 19 + Vite 7, served locally on `127.0.0.1` |
| Agent protocol | Model Context Protocol — official SDK 2.x (stdio and Streamable HTTP with OAuth) |
| Validation and config | Zod 4 (generates the config JSON Schema) |
| HTTP | Express 5 (optional MCP HTTP only) |
| Tests | `node:test` (270 tests), CLI and UI smoke |
| Monorepo | pnpm 10 workspaces + TypeScript project references |
| CI and supply chain | GitHub Actions, SPDX SBOM, license checks, provenance attestations |

**Integrated hosts:** Claude Code · Codex · Kimi Code CLI · Google Antigravity CLI · Gemini CLI (legacy) · VS Code

## Install from source (development)

Clone the repository and build locally:

```bash
git clone https://github.com/eureka42-ai/ases-framework.git
cd ases-framework
corepack pnpm install --frozen-lockfile
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm build
corepack pnpm test:unit
corepack pnpm integrations:validate
corepack pnpm smoke
```

The aggregate `corepack pnpm test` also builds, runs the complete test suite, and validates integrations.

Run the built CLI directly:

```bash
node packages/cli/dist/bin.js --version
node packages/cli/dist/bin.js help
node packages/cli/dist/bin.js welcome
```

To create an isolated global-style install without changing your system npm prefix, use a dedicated prefix:

```bash
npm install --global --prefix /path/to/ases-cli-prefix ./packages/cli
/path/to/ases-cli-prefix/bin/ases --version
```

This local-package install flow was exercised with a temporary prefix and offline npm mode.

## First project

```bash
ases doctor
ases init ./my-project
ases interview ./my-project
```

The interview inspects common project manifests, asks about the application type, language, hosting, and database, recommends missing choices, and records decisions as proposals. Review generated files and recommendations before treating any proposal as approved.

Use `--dry-run` for a read-only plan and `--json` for machine-readable output. Initialization is idempotent and does not overwrite existing project files.

## Host integrations

Codex, Claude Code, Kimi Code CLI, and Google Antigravity CLI have smoke-tested project-level integrations (limits in [`integrations/README.md`](integrations/README.md)). A legacy Gemini CLI adapter remains for existing users. They require a local host installation for live discovery; the framework does not install into global host configuration automatically.

```bash
ases host list
ases host plan claude-code ./my-project
ases host apply claude-code ./my-project --apply
ases host update claude-code ./my-project --apply
ases host restore claude-code <backup-id> ./my-project
ases host uninstall claude-code ./my-project --apply
```

Plans are read-only. Apply/update/uninstall require `--apply`; ownership manifests and hashes protect modified or unrelated files. See each host guide under [`integrations/`](integrations/).

The restore command also defaults to a read-only plan; add `--apply` to restore a verified snapshot. See the [backup guide](docs/cli/backups.md).

## Core commands

| Command | Purpose |
|---|---|
| `ases help` | List commands and options |
| `ases welcome` | Show the Eureka42 wordmark, green on capable interactive terminals |
| `ases doctor [workspace]` | Check local prerequisites and suggest fixes, without remote calls |
| `ases init [workspace]` | Initialize ASES project metadata |
| `ases interview [workspace]` | Propose an initial application profile and stack |
| `ases config validate [file]` | Validate the bootstrap JSON configuration |
| `ases config schema [--check file]` | Generate the config JSON Schema or verify a checked-in artifact without writing |
| `ases architecture check [workspace] [--contracts path] [--json]` | Check declarative architecture contracts linked to ADRs without running code |
| `ases policy template\|validate\|evaluate` | Create a default-deny template, validate team policy, or simulate a decision without executing it |
| `ases config explain [file]` | Resolve config sources without revealing unrelated secrets |
| `ases requirements list\|show\|trace\|graph` | Inspect requirements, evidence, or export a Mermaid traceability graph |
| `ases dashboard [workspace] [--product id] [--json]` | Generate a local HTML snapshot of requirements, workflow checkpoints, evidence integrity and recorded costs |
| `ases host list\|plan\|apply\|update\|uninstall` | Inspect or manage project-level host integrations |
| `ases plugin remove <id> [workspace]` | Plan safe removal; add `--apply` after reviewing |
| `ases mcp [workspace]` | Start the local read-only MCP server over stdio |
| `ases mcp [workspace] --http` | Start authenticated Streamable HTTP MCP using OAuth bearer introspection |

The MCP server defaults to local stdio. Optional Streamable HTTP mode acts as an OAuth resource server and requires an external authorization server with token introspection; it never issues tokens. Configure `ASES_MCP_RESOURCE_URL`, `ASES_MCP_AUTHORIZATION_METADATA_URL`, `ASES_MCP_INTROSPECTION_URL`, `ASES_MCP_CLIENT_ID`, `ASES_MCP_CLIENT_SECRET_ENV`, and the named secret environment variable before running `ases mcp [workspace] --http`. The default listener is loopback. Network exposure requires an HTTPS resource URL behind a trusted TLS-terminating proxy. See the [Portuguese setup guide](README.md#mcp-remoto-autenticado-opcional), [security policy](docs/security/policy-engine.md), [safe logging](docs/security/safe-logging.md), and [telemetry/evaluation behavior](docs/security/observability.md).

For structured failure codes and recovery steps, see the [CLI error reference](docs/cli/errors.md).

The CI dependency audit, license allowlist, SPDX SBOM, and GitHub provenance workflow are described in the [supply-chain guide](docs/security/supply-chain.md).

## Data and privacy

- Project config defaults to local-only privacy.
- `ases config schema` emits the Draft 2020-12 JSON Schema used by `config validate`; `--check <file>` detects drift without writing. See the [Portuguese configuration walkthrough](README.md#6-validar-e-explicar-a-configuração).
- RAG indexes local Markdown/text with citations and source hashes.
- Memory requires consent and supports inspection/deletion.
- Remote telemetry is disabled by default and requires explicit, revocable HTTPS consent; nothing sends automatically.
- Tool and command execution require explicit policy authorization.
- Provider benchmarks use versioned fixtures and require explicit opt-in before calls; reports omit prompts/responses and do not estimate prices. See the [benchmarking guide](docs/benchmarking.md).
- Do not treat model suggestions, imported requirements, or a `VERIFIED` label as external certification. Evidence and source homologation remain reviewable gates.
- Database choices for the generated application are advisory; the framework itself has no database migration system yet. See the [data and migration boundary](docs/architecture/data-migrations.md).

## Development and contribution

The GitHub Actions workflow runs lint, typecheck, build, unit/E2E tests, integration validation, and CLI smoke checks on Node.js 22 and 24. The local lint gate currently checks tracked trailing whitespace and JavaScript script syntax; TypeScript typechecking and tests provide the language and behavior checks.

Contributions should include the relevant requirement ID, tests/evidence, and documentation updates. Keep product-specific requirements in separate catalogs rather than mixing them into the general ASES-300 catalog. See [the project charter](docs/PROJECT-CHARTER.md).

## License and brand

Framework code is licensed under Apache-2.0. ASES source materials, methodology, and Eureka42 marks have separate rights and approval gates. See [`LICENSES.md`](LICENSES.md), [`NOTICE`](NOTICE), [`TRADEMARKS.md`](TRADEMARKS.md), and [`docs/RELEASE.md`](docs/RELEASE.md).

Read the Portuguese guide at [`README.md`](README.md).
