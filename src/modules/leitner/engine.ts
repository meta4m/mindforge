import type { LeitnerCard } from "../../types";

export const BOXES = [1, 2, 3, 4, 5] as const;

const DAY = 24 * 3600 * 1000;
/** Review interval when a card SITS IN box N (N = 1..5). */
export const BOX_INTERVALS_MS: readonly number[] = [
  DAY, // box 1: daily
  2.5 * DAY, // box 2: every 2–3 days
  7 * DAY, // box 3: weekly
  14 * DAY, // box 4: bi-weekly
  30 * DAY, // box 5: monthly / mastered
];

/** Leitner rule: correct → advance one box (max 5); wrong → back to box 1. */
export function gradeCard(
  card: LeitnerCard,
  correct: boolean,
  now: number,
): LeitnerCard {
  if (correct) {
    const box = Math.min(card.box + 1, 5);
    return {
      ...card,
      box,
      nextReview: now + BOX_INTERVALS_MS[box - 1],
    };
  }
  return {
    ...card,
    box: 1,
    nextReview: now + BOX_INTERVALS_MS[0],
    lapses: card.lapses + 1,
  };
}

export function dueCards(cards: readonly LeitnerCard[], now: number): LeitnerCard[] {
  return cards.filter((c) => c.nextReview <= now);
}

export function boxCounts(cards: readonly LeitnerCard[]): number[] {
  return BOXES.map((b) => cards.filter((c) => c.box === b).length);
}

export function dueCountsByBox(
  cards: readonly LeitnerCard[],
  now: number,
): number[] {
  const due = new Set(dueCards(cards, now).map((c) => c.id));
  return BOXES.map((b) =>
    cards.filter((c) => c.box === b && due.has(c.id)).length,
  );
}
