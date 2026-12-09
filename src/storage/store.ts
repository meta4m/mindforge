import { KIM_OBJECTS } from "../data/objects";
import { seedDecks } from "../data/decks";
import { PAIR_SETS } from "../data/pairs";
import { FACT_SHEETS } from "../data/factsheets";
import { initialReviewState } from "../review";
import type {
  AppSettings,
  BlurtRecord,
  KimSession,
  CustomPalace,
  LeitnerCard,
  LeitnerDeck,
  NBackSession,
  PairSession,
  PalaceSession,
  ReviewState,
} from "../types";

/**
 * Persistence boundary for MindForge.
 * Phase 1: LocalStorageStore. Phase 2 (multi-user): a SupabaseStore
 * implementing the same interface, so modules never touch storage directly.
 */
export interface MindForgeStore {
  settings(): AppSettings;
  saveSettings(s: AppSettings): void;

  kimSessions(): KimSession[];
  addKimSession(s: KimSession): void;

  decks(): LeitnerDeck[];
  addDeck(d: LeitnerDeck): void;
  deleteDeck(id: string): void;

  cards(): LeitnerCard[];
  addCard(c: LeitnerCard): void;
  updateCard(c: LeitnerCard): void;
  deleteCard(id: string): void;

  blurtRecords(): BlurtRecord[];
  addBlurtRecord(r: BlurtRecord): void;

  palaceSessions(): PalaceSession[];
  addPalaceSession(s: PalaceSession): void;

  customPalaces(): CustomPalace[];
  addCustomPalace(p: CustomPalace): void;
  deleteCustomPalace(id: string): void;

  pairSessions(): PairSession[];
  addPairSession(s: PairSession): void;

  nbackSessions(): NBackSession[];
  addNBackSession(s: NBackSession): void;

  reviewStates(): ReviewState[];
  saveReviewState(s: ReviewState): void;
  /** One-time migration of past sessions into the review schedule. */
  ensureReviewSchedule(): void;

  /** Portable JSON backup of everything stored for this app. */
  exportData(): string;
  /** Restore a backup. Returns an error message, or null on success. */
  importData(json: string): string | null;

  /** Seed prebuilt decks exactly once. */
  ensureSeeded(): void;
}

const PREFIX = "mindforge.";
const SEED_FLAG = PREFIX + "seeded.v1";
/** Version of the backup file format; bump when the shape changes. */
const BACKUP_VERSION = 1;

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

class LocalStorageStore implements MindForgeStore {
  private read<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }

  private write(key: string, value: unknown): void {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  }

  settings(): AppSettings {
    const d: AppSettings = { llm: { baseUrl: "", apiKey: "", model: "" }, sound: false };
    const s = this.read<Partial<AppSettings>>("settings", d);
    return { llm: { ...d.llm, ...s.llm }, sound: s.sound ?? false };
  }

  saveSettings(s: AppSettings): void {
    this.write("settings", s);
  }

  kimSessions(): KimSession[] {
    return this.read<KimSession[]>("kim.sessions", []);
  }

  addKimSession(s: KimSession): void {
    const all = this.kimSessions();
    all.unshift(s);
    this.write("kim.sessions", all.slice(0, 100));
  }

  decks(): LeitnerDeck[] {
    return this.read<LeitnerDeck[]>("leitner.decks", []);
  }

  addDeck(d: LeitnerDeck): void {
    this.write("leitner.decks", [...this.decks(), d]);
  }

  deleteDeck(id: string): void {
    this.write(
      "leitner.decks",
      this.decks().filter((d) => d.id !== id),
    );
    this.write(
      "leitner.cards",
      this.cards().filter((c) => c.deckId !== id),
    );
  }

  cards(): LeitnerCard[] {
    return this.read<LeitnerCard[]>("leitner.cards", []);
  }

  addCard(c: LeitnerCard): void {
    this.write("leitner.cards", [...this.cards(), c]);
  }

  updateCard(c: LeitnerCard): void {
    this.write(
      "leitner.cards",
      this.cards().map((x) => (x.id === c.id ? c : x)),
    );
  }

  deleteCard(id: string): void {
    this.write(
      "leitner.cards",
      this.cards().filter((c) => c.id !== id),
    );
  }

  blurtRecords(): BlurtRecord[] {
    return this.read<BlurtRecord[]>("blurt.records", []);
  }

  addBlurtRecord(r: BlurtRecord): void {
    const all = this.blurtRecords();
    all.unshift(r);
    this.write("blurt.records", all.slice(0, 100));
  }

  palaceSessions(): PalaceSession[] {
    return this.read<PalaceSession[]>("palace.sessions", []);
  }

  addPalaceSession(s: PalaceSession): void {
    const all = this.palaceSessions();
    all.unshift(s);
    this.write("palace.sessions", all.slice(0, 100));
  }

  customPalaces(): CustomPalace[] {
    return this.read<CustomPalace[]>("palace.custom", []);
  }

  addCustomPalace(p: CustomPalace): void {
    this.write("palace.custom", [...this.customPalaces(), p]);
  }

  deleteCustomPalace(id: string): void {
    this.write("palace.custom", this.customPalaces().filter((p) => p.id !== id));
  }

  pairSessions(): PairSession[] {
    return this.read<PairSession[]>("pairs.sessions", []);
  }

  addPairSession(s: PairSession): void {
    const all = this.pairSessions();
    all.unshift(s);
    this.write("pairs.sessions", all.slice(0, 100));
  }

  nbackSessions(): NBackSession[] {
    return this.read<NBackSession[]>("nback.sessions", []);
  }

  addNBackSession(s: NBackSession): void {
    const all = this.nbackSessions();
    all.unshift(s);
    this.write("nback.sessions", all.slice(0, 100));
  }

  reviewStates(): ReviewState[] {
    return this.read<ReviewState[]>("review.states", []);
  }

  saveReviewState(state: ReviewState): void {
    const all = this.reviewStates();
    const i = all.findIndex((x) => x.id === state.id);
    if (i >= 0) all[i] = state;
    else all.push(state);
    this.write("review.states", all);
  }

  ensureReviewSchedule(): void {
    const flag = PREFIX + "review.migrated.v1";
    if (localStorage.getItem(flag)) return;
    const now = Date.now();
    const states: ReviewState[] = [];
    const collect = <T extends { dateISO: string }>(
      items: readonly T[],
      key: (item: T) => string,
      make: (item: T) => ReviewState | null,
    ): void => {
      const seen = new Set<string>();
      for (const item of items) {
        const k = key(item);
        if (seen.has(k)) continue; // newest first: keep the latest per unit
        seen.add(k);
        const state = make(item);
        if (state) states.push(state);
      }
    };
    collect(this.palaceSessions(), (s) => s.palaceId,
      (s) => initialReviewState("palace", s.palaceId, s.palaceName, s.accuracy, s.dateISO, now));
    collect(this.pairSessions(), (s) => s.setId ?? s.setName, (s) => {
      const set = s.setId
        ? PAIR_SETS.find((x) => x.id === s.setId)
        : PAIR_SETS.find((x) => x.name === s.setName);
      return set
        ? initialReviewState("pairs", set.id, set.name, s.accuracy, s.dateISO, now)
        : null;
    });
    collect(this.kimSessions(), (s) => s.tier,
      (s) => initialReviewState("kims", s.tier, `Kim's Game · ${s.tier}`, s.accuracy, s.dateISO, now));
    collect(this.blurtRecords(), (s) => s.sheetId ?? s.title, (s) => {
      const sheet = s.sheetId
        ? FACT_SHEETS.find((x) => x.id === s.sheetId)
        : FACT_SHEETS.find((x) => x.title === s.title);
      return sheet
        ? initialReviewState("blurt", sheet.id, sheet.title, s.coverage, s.dateISO, now)
        : null;
    });
    this.write("review.states", states);
    localStorage.setItem(flag, "1");
  }

  exportData(): string {
    const data: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      // Settings may hold an API key, so they never leave the browser.
      if (key?.startsWith(PREFIX) && key !== PREFIX + "settings") {
        data[key.slice(PREFIX.length)] = localStorage.getItem(key) ?? "";
      }
    }
    return JSON.stringify(
      {
        app: "mindforge",
        version: BACKUP_VERSION,
        exportedAt: new Date().toISOString(),
        data,
      },
      null,
      2,
    );
  }

  importData(json: string): string | null {
    let parsed: { app?: string; version?: number; data?: Record<string, unknown> };
    try {
      parsed = JSON.parse(json) as typeof parsed;
    } catch {
      return "That file isn't valid JSON.";
    }
    if (parsed.app !== "mindforge" || !parsed.data || typeof parsed.data !== "object") {
      return "That file isn't a MindForge backup.";
    }
    if (parsed.version !== BACKUP_VERSION) {
      return `Unsupported backup version (${String(parsed.version)}).`;
    }
    try {
      // Restore, don't merge: drop current app data first.
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key?.startsWith(PREFIX)) localStorage.removeItem(key);
      }
      for (const [key, value] of Object.entries(parsed.data)) {
        if (typeof value === "string") localStorage.setItem(PREFIX + key, value);
      }
    } catch {
      return "The backup could not be written (storage may be full).";
    }
    return null;
  }

  ensureSeeded(): void {
    if (localStorage.getItem(SEED_FLAG)) return;
    // Imported or existing decks mean seeding already happened in spirit.
    if (this.decks().length > 0) {
      localStorage.setItem(SEED_FLAG, "1");
      return;
    }
    const now = Date.now();
    let decks: LeitnerDeck[] = this.decks();
    let cards: LeitnerCard[] = this.cards();
    for (const seed of seedDecks) {
      const deck: LeitnerDeck = { id: uid(), name: seed.name, custom: false };
      decks = [...decks, deck];
      for (const [prompt, answer] of seed.cards) {
        cards = [
          ...cards,
          {
            id: uid(),
            deckId: deck.id,
            prompt,
            answer,
            box: 1,
            nextReview: now,
            lapses: 0,
          },
        ];
      }
    }
    this.write("leitner.decks", decks);
    this.write("leitner.cards", cards);
    localStorage.setItem(SEED_FLAG, "1");
  }
}

export const store: MindForgeStore = new LocalStorageStore();

export const KIM_POOL = KIM_OBJECTS;
