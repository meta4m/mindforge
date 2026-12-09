import { h, swap } from "./dom";
import { store } from "./storage/store";
import { dueCards, boxCounts } from "./modules/leitner/engine";
import { sparkline } from "./charts";
import { currentStreak, dayKey, practiceDays, practicedToday, trend } from "./progress";
import { buildQueue } from "./review";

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
  const palaces = store.palaceSessions();
  const palaceBest = palaces.length
    ? Math.max(...palaces.map((s) => s.accuracy))
    : null;
  const pairs = store.pairSessions();
  const pairsBest = pairs.length
    ? Math.max(...pairs.map((s) => s.accuracy))
    : null;
  const nbacks = store.nbackSessions();
  const nbackBest = nbacks.length
    ? Math.max(...nbacks.map((s) => s.accuracy))
    : null;

  const todayKey = dayKey(new Date());
  const hasToday = (sessions: ReadonlyArray<{ dateISO: string }>) =>
    sessions.some((s) => dayKey(new Date(s.dateISO)) === todayKey);
  const days = practiceDays(
    [...kims, ...blurts, ...palaces, ...pairs, ...nbacks].map((s) => s.dateISO),
  );
  const streak = currentStreak(days);
  const practiced = practicedToday(days);
  const leitnerDue = store.decks().map((deck) => ({
    deckId: deck.id,
    deckName: deck.name,
    count: dueCards(allCards.filter((c) => c.deckId === deck.id), now).length,
  }));
  const queue = buildQueue(store.reviewStates(), leitnerDue, hasToday(nbacks), now);
  const goto = (tab: string) => {
    document.dispatchEvent(new CustomEvent("mf:goto", { detail: tab }));
  };
  function dismissTour() {
    localStorage.setItem("mindforge.tour.v1", "1");
    document.querySelector(".tour")?.remove();
  }
  const tour = localStorage.getItem("mindforge.tour.v1")
    ? null
    : h("section", { class: "tour", "aria-label": "Getting started" },
        h("div", { class: "tour-head" },
          h("strong", {}, "Welcome to MindForge"),
          h("button", {
            class: "btn tiny",
            onClick: dismissTour,
          }, "Dismiss")),
        h("ol", { class: "tour-steps" },
          h("li", {}, h("strong", {}, "Pick a practice. "),
            "Each module trains a different side of memory."),
          h("li", {}, h("strong", {}, "Follow the queue. "),
            "Due reviews and a daily challenge appear at the top."),
          h("li", {}, h("strong", {}, "Come back tomorrow. "),
            "The schedule brings things back right before you'd forget them.")),
        h("div", { class: "btn-row" },
          h("button", {
            class: "btn primary",
            onClick: () => {
              dismissTour();
              goto("kims");
            },
          }, "Try Kim's Game"),
          h("button", {
            class: "btn",
            onClick: () => {
              dismissTour();
              goto("leitner");
            },
          }, "Review flashcards")));

  const queueItems = queue.length === 0
    ? [h("span", { class: "today-empty" }, "All caught up for today.")]
    : queue.slice(0, 4).map((entry, i) =>
        h("button", {
          class: `today-item ${i === 0 ? "next" : ""} ${entry.kind === "challenge" ? "challenge" : ""}`,
          onClick: () =>
            document.dispatchEvent(
              new CustomEvent("mf:open", {
                detail: { tab: entry.tab, refId: entry.refId },
              }),
            ),
        },
          h("span", { class: "today-check", "aria-hidden": "true" },
            i === 0 ? "▸" : "○"),
          h("span", { class: "today-label" },
            h("strong", {}, entry.label),
            h("span", { class: "today-detail" }, entry.detail))));

  const boxPills = h("div", { class: "chip-row" },
    ...counts.map((c, i) =>
      h("span", { class: "chip" }, `Box ${i + 1}: ${c}`)));

  const greeting = new Date().getHours() < 12 ? "A clear mind starts here" : "Make a little room to remember";
  const dueLabel = due === 1 ? "card ready to review" : "cards ready to review";

  swap(
    root,
    h("section", { class: "dash-hero" },
      h("div", { class: "dash-hero-copy" },
        h("p", { class: "dash-kicker" }, "A field guide to your attention"),
        h("h1", {}, greeting),
        h("p", { class: "dash-intro" }, "Notice closely. Recall freely. Return a little stronger."),
        h("div", { class: "hero-swatches", "aria-hidden": "true" },
          h("span", {}), h("span", {}), h("span", {}),
          h("span", {}), h("span", {}), h("span", {}))),
      h("div", { class: "focus-note" },
        h("span", { class: "focus-marker", "aria-hidden": "true" }),
        h("span", { class: "focus-count" }, String(due).padStart(2, "0")),
        h("span", { class: "focus-copy" },
          h("strong", {}, due ? dueLabel : "Your mind is caught up"),
          h("span", { class: "focus-sub" }, due ? "A short review keeps the rhythm." : "Choose a practice and begin.")))),
    tour,
    h("section", { class: "today-panel", "aria-label": "Review queue" },
      h("div", { class: "today-streak" },
        h("span", { class: "today-streak-num" }, String(streak)),
        h("div", {},
          h("strong", {}, "day streak"),
          h("span", { class: "today-sub" },
            practiced
              ? "Practiced today"
              : streak > 0
                ? "Practice today to keep it going"
                : "Practice today to start it"))),
      h("div", { class: "today-items" },
        ...queueItems,
        queue.length > 4
          ? h("span", { class: "today-more muted tiny" }, `+${queue.length - 4} more`)
          : null)),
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
          h("p", {},
            h("strong", {}, "Memory Palace — mnemonic encoding. "),
            "Place vivid images along a familiar route, then walk the route back from memory."),
          h("p", {},
            h("strong", {}, "Pairs — paired-associate learning. "),
            "Study short pairs, recall each partner by typing, and repeat the ones you missed."),
          h("p", {},
            h("strong", {}, "N-Back — working memory. "),
            "Spot letters that repeat from n steps back; the level adapts to your accuracy."),
          h("p", { class: "muted tiny" },
            "All progress saves in your browser. Ten to fifteen minutes a day across the practices beats a long session once a week.")))),
    h("div", { class: "practice-heading" },
      h("h2", {}, "Choose a way in"),
      h("p", {}, "Six practices, one stronger memory.")),
    h("div", { class: "dash-grid" },
      h("section", { class: "dash-card dash-card-leitner" },
        h("div", { class: "dash-card-heading" },
          h("span", { class: "module-mark", "aria-hidden": "true" }, "L"),
          h("div", {}, h("h3", {}, "Leitner"), h("p", { class: "module-caption" }, "Build recall over time"))),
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
      h("section", { class: "dash-card dash-card-kims" },
        h("div", { class: "dash-card-heading" },
          h("span", { class: "module-mark", "aria-hidden": "true" }, "K"),
          h("div", {}, h("h3", {}, "Kim's Game"), h("p", { class: "module-caption" }, "Notice more, hold it longer"))),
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
          : h("p", { class: "muted tiny" }, "No sessions yet — give it a try!"),
        kims.length >= 2 ? sparkline(trend(kims.map((s) => s.accuracy))) : null),
      h("section", { class: "dash-card dash-card-blurt" },
        h("div", { class: "dash-card-heading" },
          h("span", { class: "module-mark", "aria-hidden": "true" }, "B"),
          h("div", {}, h("h3", {}, "Blurt Pad"), h("p", { class: "module-caption" }, "Bring knowledge back unaided"))),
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
          : h("p", { class: "muted tiny" }, "No blurts yet."),
        blurts.length >= 2 ? sparkline(trend(blurts.map((s) => s.coverage))) : null),
      h("section", { class: "dash-card dash-card-palace" },
        h("div", { class: "dash-card-heading" },
          h("span", { class: "module-mark", "aria-hidden": "true" }, "P"),
          h("div", {}, h("h3", {}, "Palace"), h("p", { class: "module-caption" }, "Place it, then walk it back"))),
        h("div", { class: "stat-line" },
          h("span", { class: "big-stat" }, palaceBest !== null ? String(palaceBest) + "%" : "–"),
          h("span", { class: "muted" }, "best accuracy")),
        h("div", { class: "stat-line" },
          h("span", { class: "big-stat" }, String(palaces.length)),
          h("span", { class: "muted" }, "walks")),
        palaces[0]
          ? h("p", { class: "muted tiny" },
              `Last: “${palaces[0].palaceName}” · ${palaces[0].accuracy}% · ` +
              new Date(palaces[0].dateISO).toLocaleDateString())
          : h("p", { class: "muted tiny" }, "No walks yet."),
        palaces.length >= 2 ? sparkline(trend(palaces.map((s) => s.accuracy))) : null),
      h("section", { class: "dash-card dash-card-pairs" },
        h("div", { class: "dash-card-heading" },
          h("span", { class: "module-mark", "aria-hidden": "true" }, "A"),
          h("div", {}, h("h3", {}, "Pairs"), h("p", { class: "module-caption" }, "Bind one thing to another"))),
        h("div", { class: "stat-line" },
          h("span", { class: "big-stat" }, pairsBest !== null ? String(pairsBest) + "%" : "–"),
          h("span", { class: "muted" }, "best accuracy")),
        h("div", { class: "stat-line" },
          h("span", { class: "big-stat" }, String(pairs.length)),
          h("span", { class: "muted" }, "passes")),
        pairs[0]
          ? h("p", { class: "muted tiny" },
              `Last: “${pairs[0].setName}” · ${pairs[0].accuracy}% · ` +
              new Date(pairs[0].dateISO).toLocaleDateString())
          : h("p", { class: "muted tiny" }, "No passes yet."),
        pairs.length >= 2 ? sparkline(trend(pairs.map((s) => s.accuracy))) : null),
      h("section", { class: "dash-card dash-card-nback" },
        h("div", { class: "dash-card-heading" },
          h("span", { class: "module-mark", "aria-hidden": "true" }, "N"),
          h("div", {}, h("h3", {}, "N-Back"), h("p", { class: "module-caption" }, "Hold the stream in mind"))),
        h("div", { class: "stat-line" },
          h("span", { class: "big-stat" }, nbackBest !== null ? String(nbackBest) + "%" : "–"),
          h("span", { class: "muted" }, "best accuracy")),
        h("div", { class: "stat-line" },
          h("span", { class: "big-stat" }, String(nbacks.length)),
          h("span", { class: "muted" }, "runs")),
        nbacks[0]
          ? h("p", { class: "muted tiny" },
              `Last: n = ${nbacks[0].n} · ${nbacks[0].accuracy}% · ` +
              new Date(nbacks[0].dateISO).toLocaleDateString())
          : h("p", { class: "muted tiny" }, "No runs yet."),
        nbacks.length >= 2 ? sparkline(trend(nbacks.map((s) => s.accuracy))) : null)),
  );
}
