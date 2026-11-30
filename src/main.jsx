import React from "react";
import ReactDOM from "react-dom/client";
import LuraniaApp from "./LuraniaApp.jsx";

function showFatalError(title, detail) {
  let panel = document.getElementById("lurania-fatal-error");
  if (!panel) {
    panel = document.createElement("section");
    panel.id = "lurania-fatal-error";
    panel.setAttribute("role", "alert");
    panel.style.cssText = "position:fixed;inset:0;z-index:2147483647;overflow:auto;background:#f7f5f0;color:#171717;padding:28px 20px;font:14px/1.5 system-ui,sans-serif;";
    document.body.appendChild(panel);
  }

  const heading = document.createElement("h1");
  heading.textContent = "LURANIA n’a pas pu démarrer";
  heading.style.cssText = "font-size:22px;margin:0 0 12px;font-weight:600;";
  const message = document.createElement("p");
  message.textContent = title || "Erreur JavaScript inconnue";
  message.style.cssText = "font-weight:600;overflow-wrap:anywhere;";
  const details = document.createElement("pre");
  details.textContent = String(detail || "").slice(0, 5000);
  details.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere;background:#ebe8e1;padding:12px;border-radius:8px;font:12px/1.5 ui-monospace,monospace;";
  const hint = document.createElement("p");
  hint.textContent = "Cette information sert au diagnostic. Recharge la page après avoir transmis l’erreur.";
  const reload = document.createElement("button");
  reload.type = "button";
  reload.textContent = "Recharger la page";
  reload.style.cssText = "border:0;border-radius:6px;background:#171717;color:white;padding:12px 18px;font:inherit;";
  reload.addEventListener("click", () => window.location.reload());

  panel.replaceChildren(heading, message, details, hint, reload);
}

window.addEventListener("error", (event) => {
  const target = event.target;
  if (target && target !== window) {
    const tag = target.tagName;
    const isScript = tag === "SCRIPT";
    const isStylesheet = tag === "LINK" && target.rel === "stylesheet";
    if (isScript || isStylesheet) {
      showFatalError("Impossible de charger un fichier nécessaire à l’application", target.src || target.href || tag);
      return;
    }
  }
  showFatalError(event.message || "Erreur JavaScript", event.error?.stack || event.filename || "");
});

window.addEventListener("unhandledrejection", (event) => {
  const reason = event.reason;
  showFatalError("Une opération JavaScript a échoué", reason?.stack || reason?.message || String(reason));
});

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("LURANIA render error:", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <main style={{ minHeight: "100vh", boxSizing: "border-box", padding: "28px 20px", background: "#f7f5f0", color: "#171717", fontFamily: "system-ui, sans-serif" }}>
          <h1 style={{ fontSize: 22 }}>LURANIA n’a pas pu afficher la page</h1>
          <p>{this.state.error.message || String(this.state.error)}</p>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", background: "#ebe8e1", padding: 12, borderRadius: 8, fontSize: 12 }}>{this.state.error.stack || ""}</pre>
          <button onClick={() => window.location.reload()} style={{ border: 0, borderRadius: 6, background: "#171717", color: "white", padding: "12px 18px" }}>Recharger la page</button>
        </main>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <LuraniaApp />
    </AppErrorBoundary>
  </React.StrictMode>
);
