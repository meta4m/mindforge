import type { Palace, PalaceLocus } from "../../data/palace";
import { fuzzyMatch } from "../../lib/fuzzy";

/** One item imagined at one stop along the route. */
export interface Placement {
  locus: PalaceLocus;
  item: string;
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Pair `count` shuffled items with the first `count` loci of the palace.
 * Clamps to the palace length and the available word pool.
 */
export function buildRound(
  palace: Palace,
  words: readonly string[],
  count: number,
): Placement[] {
  const n = Math.max(0, Math.min(count, palace.loci.length, words.length));
  const items = shuffle(words).slice(0, n);
  return palace.loci.slice(0, n).map((locus, i) => ({ locus, item: items[i] }));
}

export interface PalaceResult {
  locus: string;
  expected: string;
  answer: string;
  correct: boolean;
}

export interface PalaceGrade {
  total: number;
  hits: number;
  accuracy: number; // 0..100
  results: PalaceResult[];
  missed: string[]; // expected items that were not recalled
}

/**
 * Grade typed recall per stop. An answer counts when it fuzzy-matches the
 * expected item; blank answers are always misses.
 */
export function gradePalace(
  placements: readonly Placement[],
  answers: readonly string[],
): PalaceGrade {
  const results: PalaceResult[] = placements.map((p, i) => {
    const answer = (answers[i] ?? "").trim();
    const correct =
      answer.length > 0 && fuzzyMatch(answer, [p.item], 0.6) !== null;
    return { locus: p.locus.name, expected: p.item, answer, correct };
  });
  const hits = results.filter((r) => r.correct).length;
  const accuracy = results.length
    ? Math.round((hits / results.length) * 100)
    : 0;
  return {
    total: results.length,
    hits,
    accuracy,
    results,
    missed: results.filter((r) => !r.correct).map((r) => r.expected),
  };
}
