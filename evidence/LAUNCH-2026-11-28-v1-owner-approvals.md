# v1.0.0 owner approvals — 2026-11-28

Recorded from the owner's answers in the release session (logged in to npm as `eureka42-ai`).

- **Version:** owner chose stable `1.0.0` (dist-tag `latest`) over `0.1.0`, aware of the open items below.
- **ASES-300:** the author approves the current unchanged text for 1.0.0. Editorial findings in `evidence/SOURCES-2026-11-14-review-1.md` (p. 4 TOC placeholder, p. 33 pseudocode alignment, p. 303 bibliography review) are deferred to 1.0.x. Catalogs imported in the product keep their own `IMPORTED_NOT_HOMOLOGATED` workflow status; that code behavior is unchanged.
- **ASES-500:** stays labeled as a provisional reconstruction and is not shipped in the npm package (gate: "homologated or clearly identified as provisional").
- **Contribution licenses:** `git shortlog -sne HEAD` lists a single author (192 commits); no outside contributions to clear.

## Verified in this session

- `pnpm test`: 269 pass, 0 fail. `pnpm supply-chain`: PASS (152 packages), SBOM generated. `pnpm audit --prod`: no known vulnerabilities.
- Secret-pattern scan of tracked files: only test fixtures (`sk-test-…`) and prose matches.
- Codex MCP connectivity: `evidence/M5-2026-11-28-codex-mcp.md`.

## Known limits carried into 1.0.0

- Claude Code interactive TUI not exercised (headless smoke passed).
- Codex: interactive user-approved MCP tool call not exercised (handshake and tool listing passed).
