# Codex project Skill auto-discovery smoke — 2026-11-16

## Environment

- Codex CLI `0.169.0`, authenticated session, model `gpt-5.6-sol`.
- New, isolated temporary workspace containing only `.agents/skills/ases-project-start/SKILL.md`.
- The published npm CLI was unavailable in the temporary workspace.

## Result

- Codex auto-discovered and followed `ases-project-start` without a manually supplied Skill directory.
- `ases welcome --color` correctly failed because `ases` was not installed. The Skill then emitted its dependency-free ANSI terminal fallback before inspecting the workspace.
- Captured output contained truecolor foreground `38;2;0;190;130` and the EUREKA42 ASCII logo. A shell check reported `RGB_VERIFIED=0,190,130`.
- Codex inspected the empty workspace without reading secrets or changing files, then asked only the first interview question about application type.
- Recommendations remained `PROPOSED` pending user confirmation.

## Scope

This confirms project-local `.agents/skills` discovery and green-logo fallback in a new Codex CLI session. It does not claim that the npm CLI is published or validate MCP server connectivity.
