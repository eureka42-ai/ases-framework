import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/app.css";
import { App } from "./App";

try { if (localStorage.getItem("ases-ui-theme") === "claro") document.documentElement.dataset.theme = "claro"; } catch { /* storage unavailable */ }
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
