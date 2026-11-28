# Release checklist — EUREKA42 ASES

Current release: `1.0.0` (`latest` dist-tag), published on npm as [`@eureka42/framework`](https://www.npmjs.com/package/@eureka42/framework) (canonical install name, command `eureka42-framework` with daily self-update, `1.1.0`) and [`@eureka42/ases-cli`](https://www.npmjs.com/package/@eureka42/ases-cli) (runtime; `@eureka42/framework` depends on it at the exact same version).

```sh
npm install --global @eureka42/framework
eureka42-framework --version
```

## What shipped

- Public scoped package `@eureka42/ases-cli`, Node.js `>=22`, `bin: ases`.
- `LICENSE`, `LICENSES.md`, `NOTICE`, and `TRADEMARKS.md` in the tarball. Software code is Apache-2.0; the Eureka42 mark and source methodology have separate terms.
- The unchanged ASES-300 Markdown source at `dist/sources/` (hash checked by `scripts/copy-ui-and-sources.mjs`) so `ases ui` can import the catalog offline. ASES-500 and the other source files are excluded.
- The CLI, MCP server and host adapters share version `1.0.0`.

## v1.0.0 gate

| Gate | Result | Evidence |
|---|---|---|
| Owner authorization (AFR-104) | Done | `evidence/LAUNCH-2026-11-16-owner-authorization.md`, `evidence/LAUNCH-2026-11-28-v1-owner-approvals.md` |
| Tests, supply chain, SBOM, audit, secrets | PASS | `evidence/LAUNCH-2026-11-28-v1-owner-approvals.md` |
| Claude Code smoke (AFR-031) | PASS headless; interactive TUI not exercised | `evidence/M5-2026-11-18-claude-smoke.md` |
| Codex Skill auto-discovery | PASS | `evidence/M5-2026-11-16-codex-autodiscovery.md` |
| Codex MCP connectivity | PASS handshake + tool listing; approved tool call not exercised | `evidence/M5-2026-11-28-codex-mcp.md` |
| Antigravity, Kimi | PASS | M5 evidence files |
| ASES-300 | Approved by author; editorial fixes deferred to 1.0.x | `evidence/SOURCES-2026-11-14-review-1.md` |
| ASES-500 | Provisional reconstruction, not shipped | `LICENSES.md` |
| Contribution licenses | Single author, nothing to clear | `git shortlog -sne HEAD` |

## Releasing a new version

From the repository root, logged in to npm with write access to `@eureka42`:

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm test
npm publish --dry-run ./packages/cli
npm publish ./packages/cli
# bump packages/framework (version + exact @eureka42/ases-cli dependency), then:
npm publish ./packages/framework
git tag vX.Y.Z && git push origin vX.Y.Z
```
