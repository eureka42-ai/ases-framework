# EUREKA42 ASES CLI

The `ases` command starts the EUREKA42 ASES project-discovery workflow, validates local configuration, manages host integration files, and serves read-only requirements tools over MCP stdio or optional authenticated Streamable HTTP.

## Status

Stable release `1.0.1`, published on npm as `@eureka42/ases-cli`. Each host integration's tested scope and known limits are listed in the repository's `integrations/README.md`.

## Requirements

- Node.js 22 or newer.
- npm 10 or newer, or Corepack with pnpm 10.20.0 for a source checkout.

## Install from a source checkout

```sh
git clone https://github.com/eureka42-ai/ases-framework.git
cd ases-framework
corepack pnpm install --frozen-lockfile
corepack pnpm build
npm install --global ./packages/cli
ases --version
```

## Install from npm

```sh
npm install --global @eureka42/ases-cli
ases --version
```

## First steps

```sh
ases help
ases welcome --color
ases doctor .
ases interview .
ases requirements graph . > traceability.mmd
ases dashboard . > dashboard.html
```

## Optional authenticated HTTP MCP

The default remains local stdio. HTTP mode requires an external OAuth authorization server and RFC 7662 token introspection. See the repository [MCP remote setup](../../README.md#mcp-remoto-autenticado-opcional) for all required `ASES_MCP_*` environment variables, resource URL/audience rules, TLS proxy requirements, and the command `ases mcp ./workspace --http`.

`ases interview` creates a proposal in `.ases/`. Technology recommendations stay `PROPOSED` until explicitly confirmed. Inspect the generated files before applying project changes.

## Package license and bundled assets

The original software source is licensed under Apache-2.0. The bundled Eureka42 logo assets have separate limited-use terms in `TRADEMARKS.md`; ASES source documents and methodology are not part of this npm package. See `LICENSES.md` and `NOTICE` before redistribution.

## Development and verification

From the repository root:

```sh
corepack pnpm test
npm pack --dry-run ./packages/cli
```

## Interface visual local (`ases ui`)

`ases ui [workspace]` abre no navegador uma interface local, servida só em `127.0.0.1` com chave de sessão, para definir escopo, stack, harness, integrações, requisitos e arquitetura, com validação ao vivo e geração em três níveis. Veja `docs/cli/ui.md` no repositório.

O pacote inclui, sem alterações, a fonte `ASES-300_DOCUMENTACAO_INTEGRAL.md` em `dist/sources/`, para importar o catálogo offline. Essa fonte **não** está sob a Apache-2.0 (veja `LICENSES.md`), e o catálogo importado fica como `IMPORTED_NOT_HOMOLOGATED`.
