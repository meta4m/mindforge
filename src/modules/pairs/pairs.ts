import type { PairSet } from "../../data/pairs";
import { fuzzyMatch } from "../../lib/fuzzy";

export interface Pair {
  prompt: string;
  answer: string;
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Sample `count` pairs from a set (clamped to its size). */
export function buildPairRound(set: PairSet, count: number): Pair[] {
  const n = Math.max(0, Math.min(count, set.pairs.length));
  return shuffle(set.pairs).slice(0, n).map(([prompt, answer]) => ({ prompt, answer }));
}

/** A typed answer counts when it clearly matches the expected one. */
export function checkPairAnswer(expected: string, typed: string): boolean {
  return typed.trim().length > 0 && fuzzyMatch(typed, [expected], 0.6) !== null;
}

export interface PairResult {
  prompt: string;
  expected: string;
  typed: string;
  correct: boolean;
}

export interface PairPass {
  total: number;
  hits: number;
  accuracy: number; // 0..100
  results: PairResult[];
  missed: Pair[];
}

/** Grade one pass over the pairs using the answers typed in order. */
export function gradePass(
  round: readonly Pair[],
  typed: readonly string[],
): PairPass {
  const results: PairResult[] = round.map((p, i) => {
    const answer = typed[i] ?? "";
    return {
      prompt: p.prompt,
      expected: p.answer,
      typed: answer,
      correct: checkPairAnswer(p.answer, answer),
    };
  });
  const hits = results.filter((r) => r.correct).length;
  return {
    total: results.length,
    hits,
    accuracy: results.length ? Math.round((hits / results.length) * 100) : 0,
    results,
    missed: results
      .filter((r) => !r.correct)
      .map((r) => ({ prompt: r.prompt, answer: r.expected })),
  };
}
