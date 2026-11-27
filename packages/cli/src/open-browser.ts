import { spawn } from "node:child_process";

export function openBrowser(url: string): void {
  const [cmd, args] = process.platform === "darwin" ? ["open", [url]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : ["xdg-open", [url]];
  try {
    const child = spawn(cmd, args as string[], { shell: false, detached: true, stdio: "ignore" });
    child.on("error", () => {}); // the URL was already printed; opening is best effort
    child.unref();
  } catch { /* best effort */ }
}
