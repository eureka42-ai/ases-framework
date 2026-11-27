import { cp, mkdir, readFile, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "packages", "cli", "dist");
const ASES300 = "ASES-300_DOCUMENTACAO_INTEGRAL.md";
const ASES300_SHA = "22e439ea514e1f365d3611a8644aac861f8c739054f8c35084a0e94e30302314";

await rm(join(dist, "ui"), { recursive: true, force: true });
await cp(join(root, "packages", "ui", "dist"), join(dist, "ui"), { recursive: true });

const source = join(root, "FONTES_ASES_PARA_DESKTOP_FRAMEWORK", "markdown", ASES300);
const hash = createHash("sha256").update(await readFile(source)).digest("hex");
if (hash !== ASES300_SHA) {
  console.error(`ASES-300 source hash mismatch: expected ${ASES300_SHA}, got ${hash}. The bundled source must stay unchanged.`);
  process.exit(1);
}
await mkdir(join(dist, "sources"), { recursive: true });
await cp(source, join(dist, "sources", ASES300));
