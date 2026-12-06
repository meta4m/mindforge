import { h, swap } from "./dom";
import { store } from "./storage/store";
import { dueCards, boxCounts } from "./modules/leitner/engine";

/**
 * Renders the dashboard into `root`. Re-render on every tab activation
 * so numbers stay fresh after module updates.
 */
export function renderDashboard(root: HTMLElement): void {
  const now = Date.now();
  const allCards = store.cards();
  const due = dueCards(allCards, now).length;
  const counts = boxCounts(allCards);
  const kims = store.kimSessions();
  const best = kims.length ? Math.max(...kims.map((s) => s.accuracy)) : null;
  const blurts = store.blurtRecords();
  const avgCov = blurts.length
    ? Math.round(blurts.reduce((a, b) => a + b.coverage, 0) / blurts.length)
    : null;

  const boxPills = h("div", { class: "chip-row" },
    ...counts.map((c, i) =>
      h("span", { class: "chip" }, `B${i + 1} · ${c}`)));

  swap(
    root,
    h("h2", {}, "Dashboard"),
    h("div", { class: "dash-grid" },
      h("section", { class: "dash-card" },
        h("h3", {}, "Leitner"),
        h("div", { class: "stat-line" },
          h("span", { class: "big-stat" }, String(allCards.length)),
          h("span", { class: "muted" }, "total cards")),
        h("div", { class: "stat-line" },
          h("span", { class: `big-stat ${due ? "warn" : "good"}` }, String(due)),
          h("span", { class: "muted" }, "due now")),
        boxPills,
        due ? h("button", {
          class: "btn primary",
          onClick: () => document.dispatchEvent(new CustomEvent("mf:goto", { detail: "leitner" })),
        }, "Review now") : null),
      h("section", { class: "dash-card" },
        h("h3", {}, "Kim's Game"),
        h("div", { class: "stat-line" },
          h("span", { class: "big-stat" }, kims.length ? String(best) + "%" : "–"),
          h("span", { class: "muted" }, "best accuracy")),
        h("div", { class: "stat-line" },
          h("span", { class: "big-stat" }, String(kims.length)),
          h("span", { class: "muted" }, "sessions")),
        kims[0]
          ? h("p", { class: "muted tiny" },
              `Last: ${kims[0].tier} tier · ${kims[0].accuracy}% · ` +
              new Date(kims[0].dateISO).toLocaleDateString())
          : h("p", { class: "muted tiny" }, "No sessions yet — give it a try!")),
      h("section", { class: "dash-card" },
        h("h3", {}, "Blurt Pad"),
        h("div", { class: "stat-line" },
          h("span", { class: "big-stat" }, avgCov !== null ? avgCov + "%" : "–"),
          h("span", { class: "muted" }, "avg. keyword coverage")),
        h("div", { class: "stat-line" },
          h("span", { class: "big-stat" }, String(blurts.length)),
          h("span", { class: "muted" }, "blurts")),
        blurts[0]
          ? h("p", { class: "muted tiny" },
              `Last: “${blurts[0].title}” · ${blurts[0].coverage}% · ` +
              new Date(blurts[0].dateISO).toLocaleDateString())
          : h("p", { class: "muted tiny" }, "No blurts yet."))),
  );
}
