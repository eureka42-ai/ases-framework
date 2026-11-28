# EUREKA42 Framework

**From specification to verified software.** Local-first, vendor-neutral toolkit for agent-assisted software engineering: requirements, decisions, tasks, tests and verifiable evidence, through the `eureka42-framework` command, a read-only MCP server, the `ases ui` visual interface and integrations for Claude Code, Codex, Kimi Code, Antigravity, Gemini CLI and VS Code.

## Install

Requires Node.js 22 or newer.

```sh
npm install --global @eureka42/framework
eureka42-framework --version
eureka42-framework welcome --color
```

Without installing: `npx @eureka42/framework welcome --color`.

**Self-update:** when installed globally, `eureka42-framework` checks npm at most once a day in the background and updates itself, telling you on the next run. Update now: `eureka42-framework update`. Turn off: `EUREKA42_NO_UPDATE=1`. It never runs in CI, through `npx`, outside an interactive terminal (e.g. `mcp` started by a host) or with `--json`.

This package installs the framework runtime published as [`@eureka42/ases-cli`](https://www.npmjs.com/package/@eureka42/ases-cli); every subcommand documented as `ases <command>` works as `eureka42-framework <command>`. Installing `@eureka42/ases-cli` directly gives the short `ases` command instead.

Docs, status and source: <https://github.com/eureka42-ai/ases-framework>

Code is Apache-2.0. The Eureka42 mark and the ASES source methodology have separate terms; see `LICENSES.md` and `TRADEMARKS.md`.
