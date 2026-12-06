# Release checklist — EUREKA42 ASES

Current release: `1.0.1` (`latest` dist-tag), published on npm as [`@eureka42/framework`](https://www.npmjs.com/package/@eureka42/framework) (canonical install name, command `eureka42-framework` with daily self-update, `1.1.1`) and [`@eureka42/ases-cli`](https://www.npmjs.com/package/@eureka42/ases-cli) (runtime; `@eureka42/framework` depends on it at the exact same version).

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

Order matters:

- The npm account needs two-factor authentication for writes; `npm publish` asks for it in the browser.
- Bump `packages/cli/package.json`, `packages/cli/src/version.ts` and the five host manifests plus `integrations/vscode/package.json` together (`integrations:validate` checks they match), then renew the hashes in `docs/security/marketplace-review.json` with an `INFO` finding that says only the version changed.
- CI installs with `--frozen-lockfile`, and `packages/framework` pins the CLI from the registry. Publish the CLI first, wait until `npm view @eureka42/ases-cli@X.Y.Z version` answers, run `pnpm install --lockfile-only`, and only then push the bump to `main` and publish the framework.
- `scripts/cli-package.test.mjs` fails when a module the CLI imports is missing from the `files` list; `packages/cli` lists its dist files one by one.
- On Windows, `prepack` needs `pnpm` on the PATH. Build first, `npm pack --ignore-scripts`, install the tarballs in an empty folder to try them, and publish those same tarballs.
