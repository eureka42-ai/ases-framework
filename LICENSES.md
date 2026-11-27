# Licensing and copyright scope

## Software

Unless a file carries a different notice, original source code, tests, scripts, configuration, integration manifests, commands, and onboarding instructions in this repository are offered under the Apache License, Version 2.0, in `LICENSE`.

This software grant is made by Eureka42 AI and applies only to material for which Eureka42 AI has the rights to grant it. The Apache license does not grant permission to use Eureka42 names, marks, or logos as a trademark, and it does not relicense third-party materials.

## Separately governed material

The following are outside the root Apache-2.0 grant:

- the Eureka42 name, logos, icons, brand files, and related visual identity, including `docs/assets/brand/` and host-specific `assets/` directories;
- source documents and methodology, including the ASES-300, reconstructed ASES-500, and Eureka42-specific requirement matrices in `FONTES_ASES_PARA_DESKTOP_FRAMEWORK/`;
- third-party assets or materials identified by their own notices.

The project owner confirmed that the current brand and source bundle may be distributed with the official Eureka42 ASES Framework. The unchanged source bundle is therefore included in this public repository. Since 2026-11-26 the CLI npm package also ships one unchanged file from it, `dist/sources/ASES-300_DOCUMENTACAO_INTEGRAL.md` (SHA-256 `22e439ea514e1f365d3611a8644aac861f8c739054f8c35084a0e94e30302314`, verified at build time), so `ases ui` can import the ASES-300 catalog offline; catalogs imported from it keep the status `IMPORTED_NOT_HOMOLOGATED`. The other source files (including the ASES-500 reconstruction, the DOCX original and the Eureka42 matrices) remain excluded from the npm package. This confirmation does not apply Apache-2.0 to the source material, grant standalone reuse or derivative rights, or establish the ASES-500 reconstruction as an original methodology. Preserve each source's notices and status labels.

Official Eureka42 integrations may bundle the unmodified brand assets to identify the official project. This limited distribution does not grant rights to modify or reuse the brand independently.

## Contributors and provenance

Before accepting outside contributions or publishing a release, maintainers must confirm that contributed code is authorized for Apache-2.0 distribution and preserve required third-party notices. See `NOTICE` and `TRADEMARKS.md`.
