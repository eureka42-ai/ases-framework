#!/usr/bin/env node
// The framework runtime ships as @eureka42/ases-cli; this package adds the canonical command and self-update.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { INTERVAL_MS, VERSION, checkAndUpdate, readCache, updatesDisabled, writeCache } from "./update.js";

const argv = process.argv.slice(2);

if (argv[0] === "update") {
  if (updatesDisabled()) {
    console.error("Atualização indisponível aqui (npx, CI ou EUREKA42_NO_UPDATE=1). Use: npm install --global @eureka42/framework@latest");
    process.exit(1);
  }
  const record = await checkAndUpdate({ apply: true });
  if (record.error) { console.error(`Falha ao atualizar: ${record.error}`); process.exit(1); }
  if (record.updatedTo) writeCache({ ...record, notified: true });
  console.log(record.updatedTo ? `eureka42-framework atualizado: ${VERSION} → ${record.updatedTo}` : `eureka42-framework já está na versão mais recente (${VERSION}).`);
  process.exit(0);
}

if (argv.includes("--version")) { console.log(VERSION); process.exit(0); }

const quiet = argv[0] === "mcp" || argv.includes("--json") || !process.stderr.isTTY;
if (!quiet && !updatesDisabled()) {
  const cache = readCache();
  if (cache.updatedTo && !cache.notified) {
    console.error(`eureka42-framework foi atualizado automaticamente para ${cache.updatedTo}.`);
    writeCache({ ...cache, notified: true });
  }
  if (!cache.checkedAt || Date.now() - cache.checkedAt > INTERVAL_MS) {
    spawn(process.execPath, [fileURLToPath(new URL("./update.js", import.meta.url))], { detached: true, stdio: "ignore" }).unref();
  }
}

// Help, usage and remediation messages must name the command the person actually installed.
process.env.ASES_CLI_NAME ??= "eureka42-framework";
await import("@eureka42/ases-cli/dist/bin.js");
