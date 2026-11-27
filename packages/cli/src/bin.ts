#!/usr/bin/env node
import { run } from "./index.js";
import { startMcpHttpServer, startMcpServer } from "./mcp-server.js";
import { stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { openBrowser } from "./open-browser.js";
import { startUiServer } from "./ui-server.js";

const args = process.argv.slice(2);
if (args[0] === "mcp") {
  try {
    const http = args.includes("--http");
    const workspace = args.slice(1).find((arg) => !arg.startsWith("--")) ?? process.cwd();
    await (http ? startMcpHttpServer(workspace) : startMcpServer(workspace));
  } catch {
    process.stderr.write("ASES MCP failed to start; verify the workspace, catalog permissions and (for --http) OAuth configuration.\n");
    process.exitCode = 1;
  }
} else if (args[0] === "ui") {
  const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
  const portArg = flag("--port");
  const workspace = resolve(args.slice(1).find((arg, i, all) => !arg.startsWith("--") && all[i - 1] !== "--port") ?? process.cwd());
  const port = portArg === undefined ? 0 : Number(portArg);
  const here = dirname(fileURLToPath(import.meta.url));
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    process.stderr.write("--port precisa ser um número entre 0 e 65535.\n"); process.exitCode = 2;
  } else if (!(await stat(workspace).then((s) => s.isDirectory(), () => false))) {
    process.stderr.write(`Workspace inexistente: ${workspace}\n`); process.exitCode = 2;
  } else {
    try {
      const server = await startUiServer({ workspace, port, staticDir: join(here, "ui"), sourcesDir: join(here, "sources") });
      process.stdout.write(args.includes("--json") ? `${JSON.stringify({ url: server.url, port: server.port, workspace })}\n` : `ASES UI: ${server.url}\nCtrl+C para encerrar.\n`);
      if (!args.includes("--no-open")) openBrowser(server.url);
      const stop = () => { void server.close().then(() => process.exit(0)); };
      process.on("SIGINT", stop); process.on("SIGTERM", stop);
    } catch (error) {
      const busy = (error as NodeJS.ErrnoException).code === "EADDRINUSE";
      process.stderr.write(busy ? `A porta ${port} está em uso. Use --port com outra porta ou omita para escolher uma livre.\n` : `ASES UI não iniciou: ${error instanceof Error ? error.message : String(error)}\n`);
      process.exitCode = 2;
    }
  }
} else {
  const result = await run(args);
  const stream = result.exitCode === 0 ? process.stdout : process.stderr;
  stream.write(`${result.output}\n`);
  process.exitCode = result.exitCode;
}

