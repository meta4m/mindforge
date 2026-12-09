/**
 * Cross-module review scheduling (pure logic).
 *
 * Each reviewable unit is a whole set: a palace route, a pair set, a Kim's
 * tier, a Blurt fact sheet, or a Leitner deck. Units follow the same Leitner
 * box intervals as flashcards. N-Back is a daily challenge, not reviewable
 * material, so it stays outside the schedule.
 */
import type { ReviewModule, ReviewState } from "./types";
import { BOX_INTERVALS_MS } from "./modules/leitner/engine";

export type ReviewTab = ReviewModule | "nback";

/** A score at or above this counts as a pass and advances the unit. */
export const PASS_SCORE = 80;

export function reviewId(module: ReviewModule, refId: string): string {
  return `${module}:${refId}`;
}

/** Starting box for a unit with no prior schedule. */
export function boxForScore(score: number): number {
  if (score < 60) return 1;
  if (score < 75) return 2;
  if (score < 85) return 3;
  if (score < 93) return 4;
  return 5;
}

/** Seed a schedule from the last known session (used by migration). */
export function initialReviewState(
  module: ReviewModule,
  refId: string,
  label: string,
  score: number,
  lastSeenISO: string,
  now: number,
): ReviewState {
  const box = boxForScore(score);
  const seen = new Date(lastSeenISO).getTime();
  const base = Number.isNaN(seen) ? now : seen;
  return {
    id: reviewId(module, refId),
    module,
    refId,
    label,
    box,
    nextReview: base + BOX_INTERVALS_MS[box - 1],
    lapses: 0,
    lastScore: score,
    lastSeenISO,
  };
}

/**
 * Apply a finished whole-set session: pass advances one box (max 5),
 * a miss drops to box 1. A first session starts from its score.
 */
export function applyReview(
  existing: ReviewState | undefined,
  module: ReviewModule,
  refId: string,
  label: string,
  score: number,
  now: number,
): ReviewState {
  const passed = score >= PASS_SCORE;
  const box = !existing
    ? boxForScore(score)
    : passed
      ? Math.min(existing.box + 1, 5)
      : 1;
  return {
    id: reviewId(module, refId),
    module,
    refId,
    label,
    box,
    nextReview: now + BOX_INTERVALS_MS[box - 1],
    lapses: (existing?.lapses ?? 0) + (passed ? 0 : 1),
    lastScore: score,
    lastSeenISO: new Date(now).toISOString(),
  };
}

export interface LeitnerDue {
  deckId: string;
  deckName: string;
  count: number;
}

export interface QueueEntry {
  tab: ReviewTab;
  refId: string;
  label: string;
  detail: string;
  dueAt: number;
  kind: "review" | "challenge";
}

/**
 * Merge persisted review states, Leitner decks with due cards, and the
 * daily N-Back challenge into one list ordered by urgency.
 */
export function buildQueue(
  states: readonly ReviewState[],
  leitnerDue: readonly LeitnerDue[],
  nbackDoneToday: boolean,
  now: number,
): QueueEntry[] {
  const entries: QueueEntry[] = [];
  for (const s of states) {
    if (s.nextReview > now) continue;
    entries.push({
      tab: s.module,
      refId: s.refId,
      label: s.label,
      detail: s.lastScore === null ? "not practiced yet" : `last ${s.lastScore}%`,
      dueAt: s.nextReview,
      kind: "review",
    });
  }
  for (const d of leitnerDue) {
    if (d.count <= 0) continue;
    entries.push({
      tab: "leitner",
      refId: d.deckId,
      label: d.deckName,
      detail: `${d.count} card${d.count === 1 ? "" : "s"} due`,
      dueAt: now,
      kind: "review",
    });
  }
  if (!nbackDoneToday) {
    entries.push({
      tab: "nback",
      refId: "",
      label: "N-Back",
      detail: "today's run",
      dueAt: now + 1,
      kind: "challenge",
    });
  }
  return entries.sort((a, b) => a.dueAt - b.dueAt || a.label.localeCompare(b.label));
}
