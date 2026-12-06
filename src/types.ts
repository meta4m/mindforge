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
  coverage: number; // 0..100 keyword capture rate
  sourceWords: number;
  blurtWords: number;
  omittedKeywords: string[];
}

export interface LlmSettings {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface AppSettings {
  llm: LlmSettings;
}
