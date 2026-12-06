/** Levenshtein distance, two-row DP (O(mn), O(min) memory). */
export function levenshtein(a: string, b: string): number {
  if (a.length < b.length) [a, b] = [b, a];
  if (b.length === 0) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + cost,
      );
    }
    prev = cur;
  }
  return prev[b.length];
}

/** Similarity in [0,1]; 1 = identical. */
export function similarity(a: string, b: string): number {
  const la = a.toLowerCase();
  const lb = b.toLowerCase();
  const maxLen = Math.max(la.length, lb.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(la, lb) / maxLen;
}

/** Best fuzzy match of query against candidates, or null below threshold.
 *  Ties go to the earlier candidate (deterministic). */
export function fuzzyMatch(
  query: string,
  candidates: string[],
  threshold = 0.6,
): string | null {
  const q = query.trim();
  if (!q) return null;
  let best: string | null = null;
  let bestScore = 0;
  for (const c of candidates) {
    const s = similarity(q, c);
    if (s > bestScore) {
      bestScore = s;
      best = c;
    }
  }
  return bestScore >= threshold ? best : null;
}

/** Up to n candidates ranked by similarity (exact matches first). */
export function topSuggestions(
  query: string,
  candidates: string[],
  n = 3,
  threshold = 0.45,
): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return [...new Set(candidates)]
    .map((c) => ({ c, s: similarity(q, c) }))
    .filter((x) => x.s >= threshold)
    .sort((a, b) => b.s - a.s || a.c.length - b.c.length)
    .slice(0, n)
    .map((x) => x.c);
}
