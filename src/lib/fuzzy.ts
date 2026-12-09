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
 *  An exact (case-insensitive) match always wins. Approximate matches need a
 *  unique, clearly leading candidate: ties and near-ties are rejected so a
 *  vague entry can never be silently credited to an arbitrary item. */
export function fuzzyMatch(
  query: string,
  candidates: string[],
  threshold = 0.6,
): string | null {
  const q = query.trim();
  if (!q) return null;
  const normalizedQuery = q.toLowerCase();
  let best: string | null = null;
  let bestScore = 0;
  let secondScore = 0;
  let bestCount = 0;
  const uniqueCandidates = new Set<string>();
  for (const c of candidates) {
    const candidate = c.trim();
    if (!candidate || uniqueCandidates.has(candidate.toLowerCase())) continue;
    uniqueCandidates.add(candidate.toLowerCase());
    if (candidate.toLowerCase() === normalizedQuery) return candidate;
    const score = similarity(q, candidate);
    if (best === null) {
      bestScore = score;
      best = c;
      bestCount = 1;
    } else if (score > bestScore) {
      secondScore = bestScore;
      bestScore = score;
      best = c;
      bestCount = 1;
    } else if (score === bestScore) {
      bestCount++;
    } else if (score > secondScore) {
      secondScore = score;
    }
  }
  if (bestScore < threshold) return null;
  if (bestCount > 1) return null; // tied best candidates: ambiguous
  // A close runner-up means we cannot tell which item was meant.
  if (secondScore > 0 && bestScore - secondScore < 0.08) return null;
  return best;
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
