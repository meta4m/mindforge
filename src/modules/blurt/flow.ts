/** Keyword extraction + gap analysis for the Blurt Pad. Pure, no DOM. */

const STOPWORDS = new Set(
  (
    "a an the and or but if then else when while of to in on at by for with " +
    "is are was were be been being have has had do does did can could will " +
    "would should may might must this that these those it its it's i you we " +
    "they he she them his her your our their about into over under again " +
    "because from as not no nor so than too very just also only own same " +
    "some such any all both each few more most other out up down"
  ).split(/\s+/),
);

export function extractKeywords(text: string, topN = 25): string[] {
  const freq = new Map<string, number>();
  const tokens = text.toLowerCase().match(/[a-z0-9][a-z0-9'-]*/g) ?? [];
  for (const t of tokens) {
    if (t.length < 3 || STOPWORDS.has(t)) continue;
    freq.set(t, (freq.get(t) ?? 0) + 1);
  }
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)
    .slice(0, topN)
    .map((e) => e[0]);
}

export interface BlurtComparison {
  keywords: string[];
  captured: string[];
  omitted: string[];
  coverage: number; // 0..100
}

/**
 * Coverage = share of the source's key concepts present in the blurt.
 * A keyword counts as captured if it appears as a complete token, ignoring
 * case and surrounding punctuation.
 */
export function compareBlurt(source: string, blurt: string): BlurtComparison {
  const keywords = extractKeywords(source);
  const blurtTokens = new Set(blurt.toLowerCase().match(/[a-z0-9][a-z0-9'-]*/g) ?? []);
  const captured = keywords.filter((k) => blurtTokens.has(k));
  const omitted = keywords.filter((k) => !blurtTokens.has(k));
  const coverage = keywords.length
    ? Math.round((captured.length / keywords.length) * 100)
    : 0;
  return { keywords, captured, omitted, coverage };
}

export function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}
