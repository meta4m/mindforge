import type { KimItem } from "../../data/objects";
import type { KimMode, KimTier } from "../../types";
import { fuzzyMatch } from "../../lib/fuzzy";

export const TIER_SIZES: Record<KimTier, number> = {
  novice: 6,
  intermediate: 12,
  expert: 20,
};

export const OBSERVE_SECONDS = 30;
export const RECALL_SECONDS = 60;

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function sample<T>(arr: T[], n: number): T[] {
  return shuffle(arr).slice(0, n);
}

export interface KimRound {
  shown: KimItem[];
  /** items from the pool that were NOT shown; used as tray distractors */
  distractors: KimItem[];
  tier: KimTier;
  mode: KimMode;
}

/** Build a round; clamps item count to the available pool size. */
export function buildRound(
  pool: readonly KimItem[],
  tier: KimTier,
  category: string | null,
  mode: KimMode,
): KimRound {
  const filtered = category
    ? pool.filter((o) => o.cat === category)
    : [...pool];
  const need = Math.min(TIER_SIZES[tier], filtered.length);
  const shown = sample(filtered, need);
  const shownIds = new Set(shown.map((o) => o.id));
  const rest = filtered.filter((o) => !shownIds.has(o.id));
  const distractors =
    mode === "tray" ? sample(rest, Math.min(8, rest.length)) : sample(rest, 0);
  return { shown, distractors, tier, mode };
}

export interface KimGrade {
  total: number;
  hits: number;
  missed: string[]; // names of shown items not recalled
  falsePositives: string[]; // names of distractors / junk entered
  accuracy: number; // 0..100
}

/** Tray mode: picked ids from the tile tray. */
export function gradeSelection(
  shown: readonly KimItem[],
  distractors: readonly KimItem[],
  pickedIds: Iterable<string>,
): KimGrade {
  const picked = new Set(pickedIds);
  const shownIds = new Set(shown.map((o) => o.id));
  const hits = shown.filter((o) => picked.has(o.id)).length;
  const missed = shown
    .filter((o) => !picked.has(o.id))
    .map((o) => o.name);
  const falsePositives = distractors
    .filter((o) => !shownIds.has(o.id) && picked.has(o.id))
    .map((o) => o.name);
  const accuracy = shown.length
    ? Math.round((hits / shown.length) * 100)
    : 0;
  return { total: shown.length, hits, missed, falsePositives, accuracy };
}

/** Text mode: free entries fuzzy-matched against shown + distractor names. */
export function gradeText(
  shown: readonly KimItem[],
  distractors: readonly KimItem[],
  entries: readonly string[],
): KimGrade {
  const shownIds = new Set(shown.map((o) => o.id));
  const claimed = new Set<string>();
  const hits = new Set<string>();
  const falsePositives: string[] = [];
  for (const raw of entries) {
    const normalized = raw.trim();
    // Resolve exact names first, preferring shown records over distractors.
    const available = [...shown, ...distractors].filter((item) => !claimed.has(item.id));
    const exact = available.find((item) => item.name.toLowerCase() === normalized.toLowerCase());
    const matchedName = exact
      ? exact.name
      : fuzzyMatch(normalized, [...new Set(available.map((item) => item.name))], 0.55);
    // Fuzzy matching resolves a unique display name; duplicate records with
    // that name are then claimed one at a time by their distinct IDs.
    const matchedItem = exact ?? (matchedName
      ? available.find((item) => item.name === matchedName)
      : undefined);
    if (matchedItem) {
      claimed.add(matchedItem.id);
      if (shownIds.has(matchedItem.id)) hits.add(matchedItem.id);
      else falsePositives.push(matchedItem.name);
    } else {
      falsePositives.push(normalized || "?");
    }
  }
  const missed = shown.filter((o) => !hits.has(o.id)).map((o) => o.name);
  const accuracy = shown.length
    ? Math.round((hits.size / shown.length) * 100)
    : 0;
  return {
    total: shown.length,
    hits: hits.size,
    missed,
    falsePositives,
    accuracy,
  };
}
