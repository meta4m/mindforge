# MindForge

A local-first memory-training web app: six short practices for attention, recall, and
spaced repetition, wrapped in a calm, installable PWA.

**Live app:** https://meta4m.github.io/mindforge/

[![CI](https://github.com/meta4m/mindforge/actions/workflows/ci.yml/badge.svg)](https://github.com/meta4m/mindforge/actions/workflows/ci.yml)
[![Deploy](https://github.com/meta4m/mindforge/actions/workflows/deploy.yml/badge.svg)](https://github.com/meta4m/mindforge/actions/workflows/deploy.yml)

There are no accounts and no backend. Progress lives in your browser's
`localStorage`, and the app works offline once installed. An optional AI feature
can be enabled with your own API key.

## The six practices

| Module | What it trains | How it works |
| --- | --- | --- |
| **Kim's Game** | Visual observation and recall | Memorize a tray of objects for 30 s, then recall them in 60 s by clicking tiles from a distractor tray or typing names (fuzzy matching). Scored on hits, misses, false positives, and first-hit time. |
| **Leitner Flashcards** | Spaced repetition | Five boxes with growing intervals (1 day → 2.5 days → 1 week → 2 weeks → 1 month). A correct answer advances a card; a miss returns it to Box 1. Ships with seed decks; supports custom decks, cards, and CSV/TSV import. |
| **Blurt Pad** | Active recall and gap analysis | Read a fact sheet (or paste your own text) on a timer, hide it, then write everything you remember. You get keyword coverage, a red/green diff, missed-concept chips, and optional LLM semantic analysis. |
| **Memory Palace** | Mnemonic encoding (method of loci) | Place vivid items along a familiar route, then walk the route back from memory. Includes three built-in routes and custom palaces. |
| **Pairs** | Paired-associate learning | Study a set of short pairs, type the partner for each prompt, then repeat the ones you missed. |
| **N-Back** | Working memory | A letter stream where you press Match when the current letter repeats from *n* steps back. Levels 1–3 with an adaptive suggestion after each run. |

## Around the practices

- **Cross-module review queue** – whole sets (palace routes, pair sets, Kim's tiers,
  Blurt sheets, Leitner decks) are scheduled with the same box intervals. A pass
  (≥ 80%) advances a set; a miss brings it back. Past sessions are migrated into the
  schedule on first launch. Due items appear on the dashboard and in the **Review** tab,
  and deep-link into the right unit.
- **Daily streak and sparklines** – consecutive practice days plus per-module accuracy
  trends on the dashboard.
- **Light and dark themes** – follows the system preference; the topbar toggle
  overrides and remembers your choice.
- **Installable PWA** – manifest, service worker, generated icons; installable over
  HTTPS and usable offline.
- **Keyboard shortcuts** – `1`–`9` switch sections; in Leitner review, `Space` flips,
  `J` = got it, `K` = missed; in N-Back, `Space` = Match.
- **Optional sound cues** – soft WebAudio tones, off by default.
- **Backup and restore** – versioned JSON export/import in Settings.
- **Accessibility** – labelled controls, visible focus, `aria-pressed` tiles, reduced
  motion support, and keyboard-reachable games.

## Tech stack

- **Vite 6 + TypeScript (strict)** with no UI framework.
- Runtime dependencies: `diff-match-patch` for text diffing and two Fontsource
  variable-font packages: **Fraunces** (display) and **Figtree** (body).
- **vite-plugin-pwa** (Workbox) for the manifest and service worker.

## Getting started

Requirements: **Node.js 22+** and npm.

```bash
npm install
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run typecheck` | Type-check with `tsc --noEmit` |
| `npm run test` | Run the pure-logic test suite |
| `npm run build` | Produce the production build in `dist/` |
| `npm run preview` | Serve the built app locally (the PWA/service worker only runs from a build) |

> This repository follows a local-machine policy where production builds run only in
> CI (see [`CICD.md`](./CICD.md)). If you clone it elsewhere, `npm run build` works
> normally.

## Testing

`npm run test` bundles `test/logic.test.mjs` with esbuild and runs it in Node. It
covers the DOM-free logic: fuzzy matching, Kim's round building and grading, palace
rounds and grading, pair rounds, n-back sequence generation and scoring, Leitner
promotion and due filtering, Blurt keyword comparison, CSV parsing, review
scheduling, streak math, and text diffing.

The views are not unit-tested (no DOM test environment); the TypeScript compiler and
manual browser checks cover them.

## Project structure

```
src/
  main.ts               App shell, navigation, theme, keyboard shortcuts
  dashboard.ts          Stats, streak, review queue, practice cards
  reviewView.ts         Full Review tab
  settings.ts           LLM config, sound preference, backup/restore
  guide.ts              Shared "What the research says" block
  art.ts                Per-module vector art
  charts.ts             SVG sparklines
  progress.ts           Streak and trend helpers
  review.ts             Cross-module review scheduling (pure)
  sound.ts              Optional WebAudio feedback tones
  keys.ts               Keyboard helpers
  dom.ts                Tiny h()/swap() DOM builders
  types.ts              Shared data types
  storage/store.ts      MindForgeStore interface + LocalStorageStore
  lib/                  fuzzy (Levenshtein), diff, csv, llm
  data/                 Object pool, seed decks, fact sheets, pair sets, palaces
  modules/<name>/       Pure logic (game/engine/flow/palace/pairs/nback) + view.ts
test/logic.test.mjs     Pure-logic smoke tests
public/icons/           PWA icons
```

Each practice keeps its rules in a pure, DOM-free file and its rendering in
`view.ts`. Persistence goes through `MindForgeStore`, so a server-backed store could
replace `LocalStorageStore` without touching the modules.

## Data, privacy, and backups

- Everything is stored under the `mindforge.` prefix in `localStorage` on your device.
  Nothing is sent to a server by the app itself.
- Clearing site data deletes your progress. Use **Settings → Backup → Export** to save a
  versioned JSON file and **Import** to restore or move it to another device. Importing
  replaces current data. Backups exclude LLM settings and API keys.
- The app has no analytics, accounts, or tracking.

## Optional AI gap analysis (bring your own key)

Blurt Pad can ask a language model for semantic feedback on your recall. In
**Settings**, set an OpenAI-compatible base URL (for example
`https://api.openai.com/v1`), an API key, and a model name. The key is stored only in
your browser's `localStorage`.

After a blurt, press **AI gap analysis** on the results screen. The app sends the
source text and your blurt directly from the browser to
`<baseUrl>/chat/completions` and shows the reply.

Example (Gemini): base URL `https://generativelanguage.googleapis.com/v1beta/openai`
and model `gemini-3.5-flash-lite` (use a model your key exposes; older models may be
retired for new users).

Practical notes:
- The provider must allow browser (CORS) requests, since there is no backend proxy.
- The key never leaves your device except in requests to that provider; it is not in
  backups.
- Failures are silent by design: without a valid configuration or network, the app
  falls back to the local keyword analysis.
- No streaming, timeout, or retry logic is implemented.

## PWA and deployment

The PWA is generated at build time (`vite-plugin-pwa`): `manifest.webmanifest`,
`sw.js`, and the icons in `public/icons/`. The Vite `base` is `./`, so the build works
from any sub-path.

Deployment uses GitHub Pages via [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml).
To deploy your own copy:

1. Push the repository to GitHub.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Push to `main` (or run the workflow manually). It type-checks, tests, builds, and
   publishes `dist/`.

## Keyboard shortcuts

| Where | Keys |
| --- | --- |
| Anywhere (not typing) | `1`–`9` switch sections |
| Leitner review | `Space` flip · `J` got it · `K` missed |
| N-Back run | `Space` match |
| Text recall inputs | `Enter` submit |

## Research notes

The in-app guides link to the sources behind each practice, including:

- Visual working memory: [Luck & Vogel (1997), *Nature*](https://doi.org/10.1038/36846) ·
  [Simons & Chabris (1999), *Perception*](https://doi.org/10.1068/p281059)
- Spacing: [Cepeda et al. (2006), *Psychological Bulletin*](https://doi.org/10.1037/0033-2909.132.3.354)
- Retrieval practice: [Roediger & Karpicke (2006)](https://doi.org/10.1111/j.1467-9280.2006.01693.x) ·
  [Karpicke & Blunt (2011), *Science*](https://doi.org/10.1126/science.1199327)
- Method of loci: [Maguire et al. (2003)](https://doi.org/10.1038/nn988) ·
  [Dresler et al. (2017), *Neuron*](https://doi.org/10.1016/j.neuron.2017.02.003)
- Working-memory training: [Jaeggi et al. (2008), *PNAS*](https://doi.org/10.1073/pnas.0801268105) ·
  [Melby-Lervåg & Hulme (2013)](https://doi.org/10.1037/a0028228) ·
  [Owen et al. (2010), *Nature*](https://doi.org/10.1038/nature09042)

The app makes deliberately modest claims: training reliably improves the tasks you
practice; broad transfer to general intelligence is contested.

## Contributing

Issues and pull requests are welcome. Before opening a PR, run:

```bash
npm run typecheck
npm run test
```

Keep pure logic in the module's logic file and DOM work in `view.ts`, and add a test
for any scoring or scheduling change.

## License

[MIT](./LICENSE) © 2026 meta4m.
