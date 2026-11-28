# Claude Code authenticated plugin smoke — AFR-031 — 2026-11-18

## Environment

- Claude Code `2.1.328`, `claude auth status` → `loggedIn: true` (claude.ai, first party), model `claude-opus-5-5`.
- New, empty temporary workspace outside the repository; `ases` CLI not installed there.
- Plugin loaded only for this run with `--plugin-dir integrations/claude-code` and `--no-session-persistence`; nothing was installed in the user profile.
- Headless conversational run: `claude -p "/eureka42-ases:ases-start" --output-format stream-json --verbose`, tools limited to `Bash(node:*)`, `Bash(ases:*)`, `Bash(printf:*)`, `Bash(ls:*)`, `Read`, `Glob`.

## Result

- Init listed plugin `eureka42-ases@inline` `0.1.0-rc.1` and slash commands `eureka42-ases:ases-start` and `eureka42-ases:ases-project-start`.
- The command invoked Skill `eureka42-ases:ases-project-start`.
- `ases welcome --color` failed with exit 127 (CLI absent); the plugin-local `scripts/welcome.mjs --color` then rendered the EUREKA42 logo with truecolor `38;2;0;190;130` before any workspace inspection.
- The workspace was listed read-only; no secrets were read and no files were created by the agent.
- Only the first interview question (application type) was asked; recommendations stated as `PROPOSED`.
- Run finished `success`, 8 turns, ~28.7 s.

## Finding

- The first banner attempt used a compound shell command referencing `$CLAUDE_PLUGIN_ROOT`; Claude Code's permission checker refused it ("A variable in this command can't be checked before it runs"). The agent recovered by calling `node <absolute plugin path>/scripts/welcome.mjs --color`. Under restrictive permissions the banner therefore depends on the agent resolving the plugin path; with default interactive permissions the user would be prompted instead.

## Hashes (SHA-256)

- transcript `run.jsonl` (kept outside the repo): `9976732479d95967f079a2732a2ce9994e16e51197e741860da792df487424b0`
- `integrations/claude-code/scripts/welcome.mjs`: `5d5920b7b714ffadbdb620fc3da89904fae2b7a8c117d5fc7e150d42bdbd88a4`
- `integrations/claude-code/skills/ases-project-start/SKILL.md`: `4b3c1b753a00ef3b3e9a70a9cc07511c73976a68f272ec147bb6c0f5a4354b9c`
- `integrations/claude-code/commands/ases-start.md`: `1bd820d1f64325d5ad2063622eecdefc120602d55b6e6098b7e8f3e3026b9b5a`

## Scope

Confirms authenticated loading and invocation of the Claude Code plugin with the green logo before the first question. It does not cover the interactive TUI, marketplace installation in a user profile, MCP connectivity or npm publication.
