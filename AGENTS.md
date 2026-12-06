# MindForge — Agent Guide

Memory-training webapp: **Kim's Game** (visual recall), **Leitner Flashcards**
(spaced repetition), **Blurt Pad** (active recall + gap analysis).
Vite + vanilla TypeScript, no framework. All state is local (`localStorage`)
behind the `MindForgeStore` interface — the multi-user phase swaps in a
Supabase store implementing the same interface.

## Commands

- `npm run dev` — dev server
- `npx tsc --noEmit` — fast local type check (the only local verification needed)
- `npm run test` — pure-logic smoke tests (fuzzy, Leitner engine, diff, blurt flow)
- `npm run build` — **CI only**, forbidden locally (see below)

## Structure

- `src/modules/<name>/{game|engine|flow}.ts` — pure logic, no DOM
- `src/modules/<name>/view.ts` — DOM rendering for that module
- `src/storage/store.ts` — persistence layer (`LocalStorageStore` today)
- `src/lib/` — fuzzy matching (Levenshtein), diff, LLM client
- `src/data/` — object pool, seed decks, blurt fact sheets

## CI/CD Standards

- This project inherits CI/CD standards from `CICD.md`.
- Local builds (`npm run build`) are strictly forbidden; production
  compilation is offloaded to `.github/workflows/ci.yml`.
