import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/app.css";
import { App } from "./App";

// The server already exchanged ?key= for an HttpOnly cookie; keep the secret out of the address bar and history.
const url = new URL(location.href);
if (url.searchParams.has("key")) { url.searchParams.delete("key"); history.replaceState(null, "", url.pathname + url.search + url.hash); }
try { if (localStorage.getItem("ases-ui-theme") === "claro") document.documentElement.dataset.theme = "claro"; } catch { /* storage unavailable */ }
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
