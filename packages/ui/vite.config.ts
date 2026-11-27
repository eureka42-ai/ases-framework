import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Served by `ases ui` from packages/cli/dist/ui; relative base keeps assets working under any path.
export default defineConfig({ plugins: [react()], base: "./", build: { outDir: "dist", emptyOutDir: true } });
