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
    h("section", { class: "dash-guide" },
      h("details", { class: "guide" },
        h("summary", {}, "New here? How MindForge works"),
        h("div", { class: "guide-body" },
          h("p", {},
            h("strong", {}, "Kim's Game — visual observation. "),
            "Memorize a tray of objects for 30 s, then recall them within 60 s by clicking the right tiles among distractors (or by typing their names). Trains fast encoding and retrieval."),
          h("p", {},
            h("strong", {}, "Leitner Flashcards — spaced repetition. "),
            "5 boxes with growing intervals: 1 day → 2.5 days → 1 week → 2 weeks → 1 month. Answer correctly to advance a card; a miss sends it back to Box 1."),
          h("p", {},
            h("strong", {}, "Blurt Pad — active recall. "),
            "Read a short fact sheet, hide it, then blurt out everything you remember. You get a keyword-coverage score plus a red/green diff showing exactly what slipped away."),
          h("p", { class: "muted tiny" },
            "All progress saves in your browser. Ten to fifteen minutes a day across the three modules beats a long session once a week.")))),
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
