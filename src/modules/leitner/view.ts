import { h } from "../../dom";
import type { LeitnerCard, LeitnerDeck } from "../../types";
import { uid, store } from "../../storage/store";
import {
  BOXES,
  boxCounts,
  dueCards,
  gradeCard,
} from "./engine";

/**
 * Mounts the Leitner flashcard module.
 * `onCardsChanged` signals the dashboard that card data changed.
 * Returns a cleanup function.
 */
export function mountLeitner(
  root: HTMLElement,
  onCardsChanged: () => void,
): () => void {
  let selectedDeckId: string | null = null;
  let sessionQueue: LeitnerCard[] = [];
  let sessionIndex = 0;
  let sessionDone = 0;
  let sessionCorrect = 0;
  let flipped = false;

  const listEl = h("div", { class: "leitner-list" });
  const mainEl = h("div", { class: "leitner-main" });
  root.append(
    h("h2", {}, "Leitner Flashcards"),
    h("p", { class: "muted" },
      "Five boxes, growing intervals. Correct advances a box; a miss sends the card back to Box 1."),
    h("details", { class: "guide" },
      h("summary", {}, "How it works"),
      h("div", { class: "guide-body" },
        h("p", {},
          h("strong", {}, "The five boxes — "),
          "every card lives in a box whose next-review interval grows: Box 1 = daily, 2 = 2.5 days, 3 = 1 week, 4 = 2 weeks, 5 = 1 month."),
        h("p", {},
          h("strong", {}, "Reviewing — "),
          "pick a deck, hit Review, flip the card, think, then grade yourself honestly: “Got it” advances the card one box; “Missed” sends it back to Box 1 and resets the clock."),
        h("p", {},
          h("strong", {}, "Your decks — "),
          "four decks are prebuilt on first launch. Add your own decks and cards any time; only due cards are pulled into a review session."),
        h("p", { class: "muted tiny" },
          "Goal: push every card to Box 5 — then you only need to see it monthly. Honest grading beats optimistic grading; the system recovers from misses."))),
    h("div", { class: "leitner-layout" }, listEl, mainEl),
  );

  // ---------- Deck list ----------
  function renderList() {
    const decks = store.decks();
    if (!selectedDeckId || !decks.some((d) => d.id === selectedDeckId)) {
      selectedDeckId = decks[0]?.id ?? null;
    }
    const now = Date.now();
    const allCards = store.cards();
    const due = new Set(dueCards(allCards, now).map((c) => c.id));

    const newDeckInput = h("input", {
      class: "input",
      placeholder: "New deck name…",
    });
    const addDeckBtn = h("button", {
      class: "btn",
      onClick: () => {
        const name = newDeckInput.value.trim();
        if (!name) return;
        const deck: LeitnerDeck = { id: uid(), name, custom: true };
        store.addDeck(deck);
        selectedDeckId = deck.id;
        onCardsChanged();
        renderList();
        renderMain();
      },
    }, "＋");

    listEl.replaceChildren(
      h("div", { class: "field-label" }, "Decks"),
      h("div", { class: "new-deck" }, newDeckInput, addDeckBtn),
      ...decks.map((d) => {
        const deckCards = allCards.filter((c) => c.deckId === d.id);
        const deckDue = deckCards.filter((c) => due.has(c.id)).length;
        const row = h("button", {
          class: `deck-row ${d.id === selectedDeckId ? "active" : ""}`,
          onClick: () => {
            selectedDeckId = d.id;
            sessionQueue = [];
            renderList();
            renderMain();
          },
        },
          h("span", { class: "deck-name" }, d.name),
          h("span", { class: "deck-meta" },
            `${deckCards.length} cards · ${deckDue} due`),
          d.custom
            ? h("span", {
                class: "deck-del",
                title: "Delete deck",
                onClick: (e) => {
                  e.stopPropagation();
                  if (!confirm(`Delete deck “${d.name}” and its cards?`)) return;
                  store.deleteDeck(d.id);
                  onCardsChanged();
                  renderList();
                  renderMain();
                },
              }, "✕")
            : null,
        );
        return row;
      }),
    );
  }

  // ---------- Deck main ----------
  function renderMain() {
    const deck = store.decks().find((d) => d.id === selectedDeckId);
    if (!deck) {
      mainEl.replaceChildren(h("div", { class: "empty-note" }, "No deck selected."));
      return;
    }
    const cards = store.cards().filter((c) => c.deckId === deck.id);
    const now = Date.now();
    const dueIds = new Set(dueCards(cards, now).map((c) => c.id));
    const active = sessionQueue.length > 0 && !sessionDone0();

    if (active) {
      renderReview(deck, cards);
      return;
    }

    // Box overview
    const counts = boxCounts(cards);
    const boxes = h("div", { class: "boxes" },
      ...BOXES.map((b) =>
        h("div", { class: "box" },
          h("div", { class: "box-num" }, `${b}`),
          h("div", { class: "box-count" }, `${counts[b - 1]}`),
          h("div", { class: "muted tiny" },
            b === 1 ? "daily" : b === 2 ? "2–3 d" : b === 3 ? "weekly" : b === 4 ? "bi-weekly" : "monthly"))));

    const dueCount = dueIds.size;
    const startBtn = h("button", {
      class: "btn primary",
      disabled: dueCount === 0,
      onClick: startSession,
    }, dueCount ? `Review ${dueCount} due card${dueCount === 1 ? "" : "s"}` : "All caught up 🎉");

    const promptInput = h("input", { class: "input", placeholder: "Prompt / question…" });
    const answerInput = h("input", { class: "input", placeholder: "Answer…" });
    const addCardBtn = h("button", {
      class: "btn",
      onClick: () => {
        const p = promptInput.value.trim();
        const a = answerInput.value.trim();
        if (!p || !a) return;
        store.addCard({
          id: uid(),
          deckId: deck.id,
          prompt: p,
          answer: a,
          box: 1,
          nextReview: Date.now(),
          lapses: 0,
        });
        onCardsChanged();
        renderList();
        renderMain();
      },
    }, "Add card");

    const cardRows = h("div", { class: "card-list" },
      ...cards.map((c) =>
        h("div", {
          class: "card-row",
        },
          h("span", { class: "card-prompt" }, c.prompt),
          h("span", { class: "box-badge" }, `Box ${c.box}`),
          h("button", {
            class: "btn tiny",
            title: "Delete card",
            onClick: () => {
              store.deleteCard(c.id);
              onCardsChanged();
              renderList();
              renderMain();
            },
          }, "✕"))));

    mainEl.replaceChildren(
      h("div", { class: "deck-head" }, h("h3", {}, deck.name)),
      boxes,
      startBtn,
      h("div", { class: "field-label" }, "Add card"),
      h("div", { class: "add-card" }, promptInput, answerInput, addCardBtn),
      h("div", { class: "field-label" }, `All cards (${cards.length})`),
      cardRows,
    );
  }

  function sessionDone0(): boolean {
    return sessionIndex >= sessionQueue.length;
  }

  function startSession() {
    if (!selectedDeckId) return;
    const all = store.cards().filter((c) => c.deckId === selectedDeckId);
    sessionQueue = dueCards(all, Date.now());
    sessionIndex = 0;
    sessionDone = 0;
    sessionCorrect = 0;
    flipped = false;
    renderMain();
  }

  // ---------- Review session ----------
  function renderReview(deck: LeitnerDeck, _allCards: LeitnerCard[]) {
    const card = sessionQueue[sessionIndex];
    const total = sessionQueue.length;

    const cardEl = h("div", { class: "flip" },
      h("div", { class: "flip-inner" },
        h("div", { class: "face front" },
          h("div", { class: "face-label" }, "Question"),
          h("div", { class: "face-text" }, card.prompt)),
        h("div", { class: "face back" },
          h("div", { class: "face-label" }, "Answer"),
          h("div", { class: "face-text" }, card.answer))));

    const actions = h("div", { class: "btn-row" });

    function showGradeButtons() {
      actions.replaceChildren(
        h("button", {
          class: "btn good",
          onClick: () => gradeCurrent(true),
        }, "✓ Got it"),
        h("button", {
          class: "btn bad",
          onClick: () => gradeCurrent(false),
        }, "✗ Missed"),
      );
    }

    if (!flipped) {
      actions.append(
        h("button", {
          class: "btn primary",
          onClick: () => {
            flipped = true;
            cardEl.classList.add("flipped");
            showGradeButtons();
          },
        }, "Show answer"));
    } else {
      showGradeButtons();
    }

    function gradeCurrent(correct: boolean) {
      const graded = gradeCard(card, correct, Date.now());
      store.updateCard(graded);
      if (correct) sessionCorrect++;
      sessionDone++;
      sessionIndex++;
      flipped = false;
      onCardsChanged();
      if (sessionIndex >= total) endSession();
      else renderReview(deck, []);
    }

    mainEl.replaceChildren(
      h("div", { class: "session-head" },
        h("h3", {}, `Reviewing — ${deck.name}`),
        h("div", { class: "session-progress" },
          `${sessionIndex} / ${total}`),
        h("div", { class: "muted" },
          `${sessionCorrect} correct of ${sessionDone} this session`)),
      cardEl,
      actions,
    );
  }

  function endSession() {
    const total = sessionQueue.length;
    sessionQueue = [];
    const pct = total ? Math.round((sessionCorrect / total) * 100) : 0;
    mainEl.replaceChildren(
      h("div", { class: "session-end" },
        h("div", { class: "big-stat" }, `${pct}%`),
        h("div", {}, "of this session answered correctly"),
        h("p", { class: "muted" },
          total - sessionCorrect === 0
            ? "Perfect run — everything advanced!"
            : `${total - sessionCorrect} card(s) dropped back to Box 1.`),
        h("div", { class: "btn-row" },
          h("button", {
            class: "btn primary",
            onClick: () => {
              sessionQueue = [];
              onCardsChanged();
              renderList();
              renderMain();
            },
          }, "Back to deck"))),
    );
  }

  renderList();
  renderMain();

  return () => {
    listEl.replaceChildren();
    mainEl.replaceChildren();
  };
}
