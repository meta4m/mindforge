import "./styles.css";
import { h } from "./dom";
import { store } from "./storage/store";
import { renderDashboard } from "./dashboard";
import { renderSettings } from "./settings";
import { mountKims } from "./modules/kims/view";
import { mountLeitner } from "./modules/leitner/view";
import { mountBlurt } from "./modules/blurt/view";
import type { KimSession } from "./types";

type Tab = "dashboard" | "kims" | "leitner" | "blurt" | "settings";

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "dashboard", label: "Dashboard" },
  { id: "kims", label: "Kim's Game" },
  { id: "leitner", label: "Leitner" },
  { id: "blurt", label: "Blurt Pad" },
  { id: "settings", label: "Settings" },
];

function main() {
  store.ensureSeeded();

  const app = document.getElementById("app")!;
  const views: Record<Tab, HTMLElement> = {
    dashboard: h("div", { class: "view" }),
    kims: h("div", { class: "view" }),
    leitner: h("div", { class: "view" }),
    blurt: h("div", { class: "view" }),
    settings: h("div", { class: "view" }),
  };

  // Module views mount once and stay mounted (timers keep ticking if you
  // switch tabs mid-game, which is the desired behavior).
  mountKims(views.kims, (s: KimSession) => {
    store.addKimSession(s);
  });
  mountLeitner(views.leitner, () => {});
  mountBlurt(views.blurt, () => {});

  const nav = h("nav", { class: "nav" },
    ...TABS.map((t) =>
      h("button", {
        class: "nav-btn",
        "data-tab": t.id,
        onClick: () => show(t.id),
      }, t.label)));

  app.append(
    h("header", { class: "topbar" },
      h("div", { class: "brand" }, "🧠 MindForge"),
      nav),
    ...Object.values(views),
  );

  function show(tab: Tab) {
    for (const [id, el] of Object.entries(views)) {
      el.classList.toggle("active", id === tab);
    }
    for (const b of Array.from(nav.querySelectorAll(".nav-btn"))) {
      b.classList.toggle("active", (b as HTMLElement).dataset.tab === tab);
    }
    // Re-render lightweight views on activation so stats stay fresh.
    if (tab === "dashboard") renderDashboard(views.dashboard);
    if (tab === "settings") renderSettings(views.settings);
  }

  document.addEventListener("mf:goto", (e) => {
    const tab = (e as CustomEvent).detail as Tab;
    if (tab in views) show(tab);
  });

  show("dashboard");
}

main();
