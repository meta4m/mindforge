import { KIM_OBJECTS } from "../data/objects";
import { seedDecks } from "../data/decks";
import type {
  AppSettings,
  BlurtRecord,
  KimSession,
  LeitnerCard,
  LeitnerDeck,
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

  /** Seed prebuilt decks exactly once. */
  ensureSeeded(): void;
}

const PREFIX = "mindforge.";
const SEED_FLAG = PREFIX + "seeded.v1";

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
    const d: AppSettings = { llm: { baseUrl: "", apiKey: "", model: "" } };
    const s = this.read<Partial<AppSettings>>("settings", d);
    return { llm: { ...d.llm, ...s.llm } };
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

  ensureSeeded(): void {
    if (localStorage.getItem(SEED_FLAG)) return;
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
