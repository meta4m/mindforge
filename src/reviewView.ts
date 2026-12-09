import { h, swap } from "./dom";
import { store } from "./storage/store";
import { dueCards } from "./modules/leitner/engine";
import { buildQueue } from "./review";
import { currentStreak, dayKey, practiceDays, practicedToday } from "./progress";

const MODULE_NAMES: Record<string, string> = {
  kims: "Kim's Game",
  leitner: "Leitner",
  blurt: "Blurt Pad",
  palace: "Memory Palace",
  pairs: "Pairs",
  nback: "N-Back",
};

function relative(ms: number): string {
  const days = Math.ceil(ms / 86_400_000);
  return days <= 1 ? "tomorrow" : `in ${days} days`;
}

interface RowOptions {
  tab: string;
  refId: string;
  label: string;
  detail: string;
  meta?: string;
  muted?: boolean;
}

/** Full-page view of the cross-module review queue. */
export function renderReviewView(root: HTMLElement): void {
  const now = Date.now();
  const allCards = store.cards();
  const nbacks = store.nbackSessions();
  const todayKey = dayKey(new Date());
  const hasToday = (sessions: ReadonlyArray<{ dateISO: string }>) =>
    sessions.some((s) => dayKey(new Date(s.dateISO)) === todayKey);
  const days = practiceDays(
    [
      ...store.kimSessions(),
      ...store.blurtRecords(),
      ...store.palaceSessions(),
      ...store.pairSessions(),
      ...nbacks,
    ].map((s) => s.dateISO),
  );
  const leitnerDue = store.decks().map((deck) => ({
    deckId: deck.id,
    deckName: deck.name,
    count: dueCards(allCards.filter((c) => c.deckId === deck.id), now).length,
  }));
  const queue = buildQueue(store.reviewStates(), leitnerDue, hasToday(nbacks), now);
  const upcoming = store
    .reviewStates()
    .filter((s) => s.nextReview > now)
    .sort((a, b) => a.nextReview - b.nextReview)
    .slice(0, 8);

  const open = (tab: string, refId: string) =>
    document.dispatchEvent(
      new CustomEvent("mf:open", { detail: { tab, refId } }),
    );

  const row = (o: RowOptions): HTMLElement =>
    h("button", {
      class: `review-row ${o.muted ? "upcoming" : ""}`,
      onClick: () => open(o.tab, o.refId),
    },
      h("span", { class: "review-dot", "data-module": o.tab, "aria-hidden": "true" }),
      h("span", { class: "review-main" },
        h("strong", {}, o.label),
        h("span", { class: "muted tiny" }, o.detail)),
      o.meta ? h("span", { class: "review-meta muted tiny" }, o.meta) : null,
      h("span", { class: "review-go", "aria-hidden": "true" }, "→"));

  swap(
    root,
    h("h2", {}, "Review"),
    h("p", { class: "muted" },
      "Everything the schedule says is worth revisiting, in one place."),
    h("section", { class: "review-hero" },
      h("div", { class: "review-streak" },
        h("span", { class: "today-streak-num" }, String(currentStreak(days))),
        h("div", {},
          h("strong", {}, "day streak"),
          h("span", { class: "today-sub" },
            practicedToday(days)
              ? "Practiced today"
              : "Practice today to keep it going"))),
      h("p", { class: "review-note" },
        "Reviews are whole sets. A pass (80%+) moves one box up; a miss brings it back tomorrow.")),
    h("section", { class: "review-section" },
      h("h3", {}, queue.length ? `Due now (${queue.length})` : "Due now"),
      queue.length
        ? h("div", { class: "review-list" },
            ...queue.map((entry) =>
              row({
                tab: entry.tab,
                refId: entry.refId,
                label: entry.label,
                detail: `${MODULE_NAMES[entry.tab] ?? entry.tab} · ${entry.detail}`,
              })))
        : h("p", { class: "empty-note" }, "Nothing is due right now.")),
    upcoming.length
      ? h("section", { class: "review-section" },
          h("h3", {}, "Coming up"),
          h("div", { class: "review-list" },
            ...upcoming.map((s) =>
              row({
                tab: s.module,
                refId: s.refId,
                label: s.label,
                detail: `${MODULE_NAMES[s.module] ?? s.module} · box ${s.box}`,
                meta: relative(s.nextReview - now),
                muted: true,
              }))))
      : null,
  );
}
