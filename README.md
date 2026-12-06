# 🧠 MindForge

Interactive memory-training webapp built around three proven techniques:

| Module | Technique | What it does |
| --- | --- | --- |
| **Kim's Game** | Observation & visual recall | Memorize a random object tray for 30 s, then recall it (click a distractor tray or type names with fuzzy matching) against a 60 s timer. |
| **Leitner Flashcards** | Spaced repetition | 5-box engine: correct answers advance a card's interval (daily → 2–3 d → weekly → bi-weekly → monthly); a miss sends it back to Box 1. Prebuilt decks + custom deck/card creation + daily due-queue. |
| **Blurt Pad** | Active recall & gap analysis | Read a short fact sheet (or your own text) on a timer, then blurt everything you remember with the source hidden. Get keyword-coverage scoring, a side-by-side red/green diff, missed-concept chips, and optional LLM semantic analysis. |

## Stack

- Vite + TypeScript, **zero UI framework** — one runtime dependency (`diff-match-patch`).
- All state in `localStorage` behind a `MindForgeStore` interface
  (`src/storage/store.ts`) — the multi-user phase swaps in a Supabase store
  without touching the modules.
- LLM gap analysis is optional (any OpenAI-compatible endpoint, configured in
  Settings). Without a key, everything runs 100% locally.

## Run it

```bash
npm install
npm run dev        # dev server (local only)
npx tsc --noEmit  # fast local verification
```

Full production builds (`npm run build`) run **only in CI**
(see `CICD.md` / `.github/workflows/ci.yml`) — never on the local machine.

## Project layout

```
src/
  main.ts              app shell, tab routing
  dashboard.ts         live stats across all modules
  settings.ts          optional LLM config + data reset
  dom.ts               tiny h()/swap() DOM builders
  storage/store.ts     MindForgeStore interface + LocalStorageStore
  lib/                 fuzzy (Levenshtein), diff (diff-match-patch), llm
  data/                object pool, seed decks, blurt fact sheets
  modules/kims/        game.ts (pure) + view.ts
  modules/leitner/     engine.ts (pure) + view.ts
  modules/blurt/       flow.ts (pure) + view.ts
```

Pure logic files (`game.ts`, `engine.ts`, `flow.ts`) are DOM-free and unit-testable.
