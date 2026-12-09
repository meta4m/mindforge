export type KimTier = "novice" | "intermediate" | "expert";
export type KimMode = "tray" | "text";

export interface KimSession {
  id: string;
  dateISO: string;
  tier: KimTier;
  mode: KimMode;
  total: number;
  hits: number;
  missed: string[];
  falsePositives: string[];
  accuracy: number;
  /** ms from recall phase start to first correct entry, null if none */
  firstHitMs: number | null;
}

export interface LeitnerDeck {
  id: string;
  name: string;
  custom: boolean;
}

export interface LeitnerCard {
  id: string;
  deckId: string;
  prompt: string;
  answer: string;
  box: number; // 1..5
  nextReview: number; // epoch ms
  lapses: number;
}

export interface BlurtRecord {
  id: string;
  dateISO: string;
  title: string;
  /** Fact sheet reviewed; absent on records saved before this field existed. */
  sheetId?: string;
  coverage: number; // 0..100 keyword capture rate
  sourceWords: number;
  blurtWords: number;
  omittedKeywords: string[];
}

export type ReviewModule = "kims" | "leitner" | "blurt" | "palace" | "pairs";

/** One reviewable unit (a whole route, set, tier, sheet, or deck). */
export interface ReviewState {
  /** `${module}:${refId}` */
  id: string;
  module: ReviewModule;
  refId: string;
  label: string;
  box: number; // 1..5
  nextReview: number; // epoch ms
  lapses: number;
  lastScore: number | null;
  lastSeenISO: string | null;
}

export interface PalaceSession {
  id: string;
  dateISO: string;
  palaceId: string;
  palaceName: string;
  items: number;
  hits: number;
  accuracy: number;
  missed: string[];
}

export interface CustomPalace {
  id: string;
  name: string;
  loci: string[];
}

export interface PairSession {
  id: string;
  dateISO: string;
  setName: string;
  /** Built-in set id; absent on records saved before this field existed. */
  setId?: string;
  total: number;
  hits: number;
  accuracy: number;
  missed: string[];
}

export interface NBackSession {
  id: string;
  dateISO: string;
  n: number;
  trials: number;
  hits: number;
  misses: number;
  falseAlarms: number;
  accuracy: number;
}

export interface LlmSettings {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface AppSettings {
  llm: LlmSettings;
  /** Soft feedback tones; off by default. */
  sound: boolean;
}
