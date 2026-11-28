// Background self-updater for @eureka42/framework. Runs detached; never writes to stdout.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const PACKAGE = "@eureka42/framework";
export const CACHE = join(process.env.EUREKA42_HOME ?? join(homedir(), ".eureka42"), "framework-update.json");
export const INTERVAL_MS = 24 * 60 * 60 * 1000;
const here = dirname(fileURLToPath(import.meta.url));
export const VERSION = JSON.parse(readFileSync(join(here, "package.json"), "utf8")).version;
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

// Stable x.y.z only; prerelease tags never trigger an update.
export function isNewer(candidate, current) {
  const parse = (v) => (/^\d+\.\d+\.\d+$/.test(v) ? v.split(".").map(Number) : null);
  const a = parse(candidate), b = parse(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}

export function readCache() {
  try { return JSON.parse(readFileSync(CACHE, "utf8")); } catch { return {}; }
}

export function writeCache(data) {
  mkdirSync(dirname(CACHE), { recursive: true });
  writeFileSync(CACHE, JSON.stringify(data, null, 2) + "\n");
}

export function updatesDisabled(env = process.env) {
  return env.EUREKA42_NO_UPDATE === "1" || Boolean(env.CI) || here.includes(`${sep}_npx${sep}`);
}

export async function latestVersion() {
  const response = await fetch(`https://registry.npmjs.org/${PACKAGE.replace("/", "%2f")}/latest`, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`registry HTTP ${response.status}`);
  return (await response.json()).version;
}

function installedGlobally() {
  const root = execFileSync(npm, ["root", "-g"], { encoding: "utf8", shell: process.platform === "win32" }).trim();
  return here.startsWith(join(root, PACKAGE));
}

// Returns the cache record; installs only when `apply` is true and the package is a global install.
export async function checkAndUpdate({ apply }) {
  const record = { ...readCache(), checkedAt: Date.now(), current: VERSION, error: undefined };
  try {
    record.latest = await latestVersion();
    if (apply && isNewer(record.latest, VERSION)) {
      if (!installedGlobally()) throw new Error("not a global npm install; run: npm install --global @eureka42/framework@latest");
      execFileSync(npm, ["install", "--global", `${PACKAGE}@${record.latest}`], { stdio: "ignore", shell: process.platform === "win32" });
      record.updatedTo = record.latest;
      record.notified = false;
    }
  } catch (error) {
    record.error = error instanceof Error ? error.message : String(error);
  }
  writeCache(record);
  return record;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await checkAndUpdate({ apply: true });
