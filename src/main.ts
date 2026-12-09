import "@fontsource-variable/fraunces";
import "@fontsource-variable/figtree";
import "./styles.css";
import { registerSW } from "virtual:pwa-register";
import { h } from "./dom";
import { isTypingTarget } from "./keys";
import { store } from "./storage/store";
import { renderDashboard } from "./dashboard";
import { renderReviewView } from "./reviewView";
import { renderSettings } from "./settings";
import { mountKims } from "./modules/kims/view";
import { mountLeitner } from "./modules/leitner/view";
import { mountBlurt } from "./modules/blurt/view";
import { mountPalace } from "./modules/palace/view";
import { mountPairs } from "./modules/pairs/view";
import { mountNBack } from "./modules/nback/view";
import { applyReview, reviewId } from "./review";
import type { KimSession, ReviewModule } from "./types";

type Tab =
  | "dashboard"
  | "review"
  | "kims"
  | "leitner"
  | "blurt"
  | "palace"
  | "pairs"
  | "nback"
  | "settings";

/** Inline stroke icon (Lucide-style geometry) that inherits the text color. */
function icon(...paths: string[]): SVGSVGElement {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "nav-icon");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "18");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  for (const d of paths) {
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  return svg;
}

type Theme = "light" | "dark";

const SUN_PATHS = [
  "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  "M12 2v2", "M12 20v2", "M4.9 4.9l1.4 1.4", "M17.7 17.7l1.4 1.4",
  "M2 12h2", "M20 12h2", "M4.9 19.1l1.4-1.4", "M17.7 6.3l1.4-1.4",
];
const MOON_PATHS = ["M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"];

function initialTheme(): Theme {
  const attr = document.documentElement.dataset.theme;
  if (attr === "light" || attr === "dark") return attr;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

const TABS: Array<{ id: Tab; label: string; icon: SVGSVGElement }> = [
  {
    id: "dashboard",
    label: "Dashboard",
    // Four-panel overview grid.
    icon: icon("M3 3h7v7H3z", "M14 3h7v7h-7z", "M3 14h7v7H3z", "M14 14h7v7h-7z"),
  },
  {
    id: "review",
    label: "Review",
    // Calendar with a check: what's due.
    icon: icon(
      "M8 2v4", "M16 2v4", "M3 10h18",
      "M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
      "m9 16 2 2 4-4",
    ),
  },
  {
    id: "kims",
    label: "Kim's Game",
    // Eye: visual observation and recall.
    icon: icon(
      "M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z",
      "M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
    ),
  },
  {
    id: "leitner",
    label: "Leitner",
    // Stacked cards: spaced repetition.
    icon: icon("M7 3h13v13", "M4 7h13v14H4z", "M4 11h13"),
  },
  {
    id: "blurt",
    label: "Blurt Pad",
    // Pencil: writing from memory.
    icon: icon("M4 20l4-1 11-11-3-3L5 16l-1 4z", "M14 6l3 3"),
  },
  {
    id: "palace",
    label: "Palace",
    // Classical building: a route of rooms.
    icon: icon(
      "M3 10l9-6 9 6", "M5 10h14", "M3 21h18",
      "M6 10v11", "M10 10v11", "M14 10v11", "M18 10v11",
    ),
  },
  {
    id: "pairs",
    label: "Pairs",
    // Linked rings: two things bound together.
    icon: icon(
      "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71",
      "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
    ),
  },
  {
    id: "nback",
    label: "N-Back",
    // Repeat arrows: compare with n steps back.
    icon: icon(
      "m17 2 4 4-4 4", "M3 11v-1a4 4 0 0 1 4-4h14",
      "m7 22-4-4 4-4", "M21 13v1a4 4 0 0 1-4 4H3",
    ),
  },
  {
    id: "settings",
    label: "Settings",
    // Sliders: adjustable preferences.
    icon: icon(
      "M4 7h3", "M11 7h9", "M9 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
      "M4 17h11", "M19 17h1", "M17 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
    ),
  },
];

function main() {
  store.ensureSeeded();
  store.ensureReviewSchedule();

  /** Feed a finished whole-set session into the cross-module schedule. */
  function recordReview(
    module: ReviewModule,
    refId: string,
    label: string,
    score: number,
  ): void {
    const id = reviewId(module, refId);
    const existing = store.reviewStates().find((r) => r.id === id);
    store.saveReviewState(
      applyReview(existing, module, refId, label, score, Date.now()),
    );
  }

  const app = document.getElementById("app")!;
  const views: Record<Tab, HTMLElement> = {
    dashboard: h("div", { class: "view", id: "view-dashboard", "aria-label": "Dashboard" }),
    review: h("div", { class: "view", id: "view-review", "aria-label": "Review" }),
    kims: h("div", { class: "view", id: "view-kims", "aria-label": "Kim's Game" }),
    leitner: h("div", { class: "view", id: "view-leitner", "aria-label": "Leitner flashcards" }),
    blurt: h("div", { class: "view", id: "view-blurt", "aria-label": "Blurt Pad" }),
    palace: h("div", { class: "view", id: "view-palace", "aria-label": "Memory Palace" }),
    pairs: h("div", { class: "view", id: "view-pairs", "aria-label": "Pairs" }),
    nback: h("div", { class: "view", id: "view-nback", "aria-label": "N-Back" }),
    settings: h("div", { class: "view", id: "view-settings", "aria-label": "Settings" }),
  };

  // Module views mount once and stay mounted (timers keep ticking if you
  // switch tabs mid-game, which is the desired behavior).
  mountKims(views.kims, (s: KimSession) => {
    store.addKimSession(s);
    recordReview("kims", s.tier, `Kim's Game · ${s.tier}`, s.accuracy);
  });
  mountLeitner(views.leitner, () => {});
  mountBlurt(views.blurt, (r) => {
    if (r.sheetId) recordReview("blurt", r.sheetId, r.title, r.coverage);
  });
  mountPalace(views.palace, (s) => {
    store.addPalaceSession(s);
    recordReview("palace", s.palaceId, s.palaceName, s.accuracy);
  });
  mountPairs(views.pairs, (s) => {
    store.addPairSession(s);
    if (s.setId && s.setId !== "custom") {
      recordReview("pairs", s.setId, s.setName, s.accuracy);
    }
  });
  mountNBack(views.nback, (s) => {
    store.addNBackSession(s);
  });

  let theme = initialTheme();
  const themeBtn = h("button", { class: "theme-toggle", type: "button" });
  function applyTheme() {
    document.documentElement.dataset.theme = theme;
    const dark = theme === "dark";
    themeBtn.replaceChildren(icon(...(dark ? SUN_PATHS : MOON_PATHS)));
    const label = dark ? "Switch to light theme" : "Switch to dark theme";
    themeBtn.setAttribute("aria-label", label);
    themeBtn.setAttribute("title", label);
  }
  themeBtn.addEventListener("click", () => {
    theme = theme === "dark" ? "light" : "dark";
    localStorage.setItem("mindforge.theme", theme);
    applyTheme();
  });
  applyTheme();

  const nav = h("nav", { class: "nav", "aria-label": "Main navigation" },
    ...TABS.map((t, i) =>
      h("button", {
        class: "nav-btn",
        "aria-controls": `view-${t.id}`,
        "aria-keyshortcuts": String(i + 1),
        "data-tab": t.id,
        title: `${t.label} · press ${i + 1}`,
        type: "button",
        onClick: () => show(t.id),
      }, t.icon, t.label)));

  const shell = h("div", { class: "app-shell" },
    h("a", {
      class: "skip-link",
      href: "#main-content",
      onClick: (event: Event) => {
        event.preventDefault();
        document.getElementById("main-content")?.focus();
      },
    }, "Skip to content"),
    h("aside", { class: "side-rail", "aria-label": "Practice navigation" },
      h("a", {
        class: "brand",
        href: "#dashboard",
        "aria-label": "MindForge home",
        onClick: (event: Event) => {
          event.preventDefault();
          show("dashboard");
        },
      },
        h("span", { class: "brand-mark", "aria-hidden": "true" }, "M"),
        h("span", { class: "brand-name" }, "MindForge"),
        h("span", { class: "brand-note" }, "Memory practice")),
      h("div", { class: "rail-label" }, "Practice room"),
      nav,
      h("div", { class: "rail-note" },
        h("span", { class: "rail-note-mark", "aria-hidden": "true" }),
        h("p", {}, "Small sessions make strong memories."))),
    h("div", { class: "workspace" },
      h("header", { class: "topbar" },
        h("a", {
          class: "mobile-brand",
          href: "#dashboard",
          onClick: (event: Event) => {
            event.preventDefault();
            show("dashboard");
          },
        },
          h("span", { class: "brand-mark", "aria-hidden": "true" }, "M"),
          h("span", { class: "brand-name" }, "MindForge")),
        h("div", { class: "topbar-tools" },
          h("span", { class: "topbar-note" }, "A practice for attention and recall"),
          themeBtn)),
      h("main", { class: "main-content", id: "main-content", tabindex: "-1" },
        ...Object.values(views)),
      h("footer", { class: "app-footer" },
        h("span", {}, "A little practice, remembered."),
        h("span", {}, "Your progress stays on this device."))));

  app.append(shell);

  let activeTab: Tab = "dashboard";

  function show(tab: Tab) {
    activeTab = tab;
    for (const [id, el] of Object.entries(views)) {
      const active = id === tab;
      el.classList.toggle("active", active);
      el.hidden = !active;
    }
    for (const b of Array.from(nav.querySelectorAll(".nav-btn"))) {
      const isActive = (b as HTMLElement).dataset.tab === tab;
      b.classList.toggle("active", isActive);
      if (isActive) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    }
    // Keep the URL in sync so a refresh (or a shared link) stays on this page.
    if (location.hash.slice(1) !== tab) location.hash = tab;
    // Re-render lightweight views on activation so stats stay fresh.
    if (tab === "dashboard") renderDashboard(views.dashboard);
    if (tab === "review") renderReviewView(views.review);
    if (tab === "settings") renderSettings(views.settings);
  }

  window.addEventListener("hashchange", () => {
    const tab = location.hash.slice(1) as Tab;
    if (tab !== activeTab && tab in views) show(tab);
  });

  document.addEventListener("mf:goto", (e) => {
    const tab = (e as CustomEvent).detail as Tab;
    if (tab in views) show(tab);
  });

  // Review-queue entries carry a target unit; modules listen for the same
  // event to select it before the tab becomes visible.
  document.addEventListener("mf:open", (e) => {
    const detail = (e as CustomEvent).detail as { tab?: Tab };
    if (detail.tab && detail.tab in views) show(detail.tab);
  });

  // Number keys jump between sections when you're not typing.
  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (isTypingTarget(e.target)) return;
    const index = Number(e.key) - 1;
    if (!Number.isInteger(index) || index < 0 || index >= TABS.length) return;
    e.preventDefault();
    const tab = TABS[index].id;
    show(tab);
    nav.querySelector<HTMLElement>(`[data-tab="${tab}"]`)?.focus();
  });

  // Restore the page from the URL (e.g. after a mobile pull-to-refresh).
  const initial = location.hash.slice(1) as Tab;
  show(initial in views ? initial : "dashboard");
}

// Offline support + installability; the worker is generated at build time.
registerSW({ immediate: true });

main();
