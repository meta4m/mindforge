import { h, swap } from "../../dom";
import {
  buildRound,
  gradeSelection,
  gradeText,
  OBSERVE_SECONDS,
  RECALL_SECONDS,
  TIER_SIZES,
  type KimRound,
} from "./game";
import { KIM_CATEGORIES, KIM_OBJECTS, type KimCategory } from "../../data/objects";
import type { KimMode, KimSession, KimTier } from "../../types";
import { uid } from "../../storage/store";
import { fuzzyMatch } from "../../lib/fuzzy";
import { researchBlock } from "../../guide";
import { feedbackTone } from "../../sound";
import { moduleArt } from "../../art";

const TIERS: Array<{ id: KimTier; label: string }> = [
  { id: "novice", label: "Novice" },
  { id: "intermediate", label: "Intermediate" },
  { id: "expert", label: "Expert" },
];

/**
 * Mounts the Kim's Game module into `root`.
 * `onFinish` reports each finished round so the dashboard can update.
 * Returns a cleanup function.
 */
export function mountKims(
  root: HTMLElement,
  onFinish: (s: KimSession) => void,
): () => void {
  let tier: KimTier = "intermediate";
  let mode: KimMode = "tray";
  let category: KimCategory | null = null;
  let round: KimRound | null = null;
  let timerId: ReturnType<typeof setInterval> | null = null;
  let timeLeft = 0;
  let totalDur = 0;
  let picked = new Set<string>();
  let trayOrder: string[] = []; // stable tile order for the recall tray
  const textEntries: string[] = [];
  let textInput: HTMLInputElement | null = null;
  let recallStart = 0;
  let firstHitMs: number | null = null;

  const controls = h("div", { class: "kims-controls" });
  const timerEl = h("div", { class: "kims-timer" });
  const phaseEl = h("div", { class: "kims-phase" });

  // Deep link from the dashboard review queue.
  document.addEventListener("mf:open", (e) => {
    const detail = (e as CustomEvent).detail as { tab?: string; refId?: string };
    if (detail.tab !== "kims" || !detail.refId) return;
    if (detail.refId === "novice" || detail.refId === "intermediate" || detail.refId === "expert") {
      tier = detail.refId;
      renderSetup();
    }
  });
  root.append(
    h("h2", {}, h("span", { class: "title-art", "aria-hidden": "true" }, moduleArt("kims")), "Kim's Game"),
    h("p", { class: "muted" }, "Memorize the tray, then recall as many objects as you can."),
    h("details", { class: "guide" },
      h("summary", {}, "How it works"),
      h("div", { class: "guide-body" },
        h("p", {},
          h("strong", {}, "1 · Set up — "),
          "pick a difficulty (Novice = 6 objects, Intermediate = 12, Expert = 20), optionally a category, and how you'll recall: click the right tiles from a distractor tray, or type object names (spelling can be approximate)."),
        h("p", {},
          h("strong", {}, "2 · Observe — "),
          "the tray of objects is shown for 30 s. Study it fast — position, shapes, categories."),
        h("p", {},
          h("strong", {}, "3 · Recall — "),
          "60 s to name everything you remember. You're scored on hits, misses, and false positives (naming something that wasn't there), plus your first-hit reaction time."),
        h("p", { class: "muted tiny" },
          "Goal: raise your accuracy round over round. Every finished round is saved so the dashboard can track your best."),
        researchBlock(
          "Your eyes take in far more than your memory holds on to. In lab tests people usually remember only about four simple objects from a glance, and they can miss large changes happening right in front of them. This game trains you to look deliberately and to keep what you saw.",
          [
            { label: "Luck & Vogel (1997), Nature: The capacity of visual working memory", url: "https://doi.org/10.1038/36846" },
            { label: "Simons & Chabris (1999), Perception: Gorillas in our midst", url: "https://doi.org/10.1068/p281059" },
            { label: "Wikipedia: Kim's Game", url: "https://en.wikipedia.org/wiki/Kim%27s_Game" },
          ]))),
    controls,
    timerEl,
    phaseEl,
  );

  function recordFirstHit(itemId: string) {
    if (firstHitMs !== null || !round) return;
    if (round.shown.some((o) => o.id === itemId)) {
      firstHitMs = Math.round(performance.now() - recallStart);
    }
  }

  function clearTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    timerEl.replaceChildren();
  }

  function runTimer(seconds: number, onEnd: () => void) {
    clearTimer();
    totalDur = seconds;
    timeLeft = seconds;
    // Deadline-based so throttled background tabs cannot stretch the round.
    const deadline = performance.now() + seconds * 1000;
    renderTimer();
    timerId = setInterval(() => {
      const remaining = deadline - performance.now();
      timeLeft = Math.max(0, Math.ceil(remaining / 1000));
      if (remaining <= 0) {
        clearTimer();
        onEnd();
        return;
      }
      renderTimer();
    }, 250);
  }

  function renderTimer() {
    const pct = totalDur ? Math.max(0, timeLeft / totalDur) : 0;
    timerEl.replaceChildren(
      h("div", { class: "timer-bar" },
        h("div", { class: "timer-fill", style: `width:${pct * 100}%` })),
      h("div", { class: "timer-text" }, `${Math.max(0, timeLeft)}s`),
    );
  }

  // ---------- Setup ----------
  function renderSetup() {
    clearTimer();
    picked = new Set();
    textEntries.length = 0;
    textInput = null;

    const tierBtns = h("div", { class: "chip-row" },
      ...TIERS.map((t) =>
        h("button", {
          class: `chip ${t.id === tier ? "active" : ""}`,
          onClick: () => {
            tier = t.id;
            renderSetup();
          },
        },
          t.label, h("span", { class: "muted" }, ` · ${TIER_SIZES[t.id]}`))));

    const catSelect = h("select", {
      class: "select",
      value: category ?? "",
      onChange: (e) => {
        const v = (e.currentTarget as HTMLSelectElement).value;
        category = v === "" ? null : (v as KimCategory);
      },
    },
      h("option", { value: "" }, "All categories"),
      ...KIM_CATEGORIES.map((c) => h("option", { value: c }, c)));

    const modeSelect = h("select", {
      class: "select",
      value: mode,
      onChange: (e) => {
        mode = (e.currentTarget as HTMLSelectElement).value as KimMode;
      },
    },
      h("option", { value: "tray" }, "Click tray (with distractors)"),
      h("option", { value: "text" }, "Type names (fuzzy matching)"));

    controls.replaceChildren(
      h("div", { class: "setup-grid" },
        h("div", {}, h("div", { class: "field-label" }, "Difficulty"), tierBtns),
        h("div", {}, h("div", { class: "field-label" }, "Category"), catSelect),
        h("div", {}, h("div", { class: "field-label" }, "Recall method"), modeSelect)),
      h("div", { class: "btn-row" },
        h("button", { class: "btn primary", onClick: startObservation }, "Start observation")));
    phaseEl.replaceChildren(h("div", { class: "kims-idle" }, "Pick a tier and start."));
  }

  // ---------- Observe ----------
  function startObservation() {
    round = buildRound(KIM_OBJECTS, tier, category, mode);
    picked = new Set();
    textEntries.length = 0;
    firstHitMs = null;
    controls.replaceChildren();
    timerEl.replaceChildren();

    const cols = round.shown.length >= 20 ? 5 : round.shown.length >= 12 ? 4 : 3;
    const grid = h("div", { class: "kims-grid", style: `--cols:${cols}` },
      ...round.shown.map((o) =>
        h("div", { class: "kims-cell" },
          h("div", { class: "kims-glyph" }, o.glyph),
          h("div", { class: "kims-name" }, o.name))));
    phaseEl.replaceChildren(
      h("div", { class: "phase-title" }, "Memorize — the tray disappears soon"),
      grid,
    );
    runTimer(OBSERVE_SECONDS, startRecall);
  }

  // ---------- Recall ----------
  function startRecall() {
    if (!round) return;
    recallStart = performance.now();

    if (mode === "text") {
      phaseEl.replaceChildren(buildTextRecall());
    } else {
      trayOrder = [
        ...round.shown,
        ...round.distractors,
      ].sort(() => Math.random() - 0.5).map((o) => o.id);
      phaseEl.replaceChildren(buildTrayRecall());
    }
    runTimer(RECALL_SECONDS, finishRound);
  }

  function itemById(id: string): string {
    return KIM_OBJECTS.find((o) => o.id === id)?.glyph ?? "?";
  }

  function itemName(id: string): string {
    return KIM_OBJECTS.find((o) => o.id === id)?.name ?? "Unknown object";
  }

  function buildTrayRecall(): HTMLElement {
    const tiles = h("div", { class: "kims-grid tray", role: "group", "aria-label": "Object tray" },
      ...trayOrder.map((id) =>
        h("button", {
          class: "kims-cell tray-tile",
          type: "button",
          "aria-label": itemName(id),
          "aria-pressed": picked.has(id) ? "true" : "false",
          onClick: () => toggleTile(id),
        },
          h("div", { class: "kims-glyph", "aria-hidden": "true" }, itemById(id)))));
    return h("div", {},
      h("div", { class: "phase-title" }, "Recall — click the objects you saw"),
      h("div", { class: "recall-meta" },
        h("span", { class: "recall-count", "aria-live": "polite" }, "0 picked"),
        h("span", { class: "muted tiny" },
          "Click a tile to pick or unpick it, then finish when you're done.")),
      h("div", { class: "tray-label" }, "Tray"),
      tiles,
      h("div", { class: "btn-row" },
        h("button", { class: "btn", onClick: finishRound }, "Finish early")));
  }

  function toggleTile(id: string) {
    if (picked.has(id)) {
      picked.delete(id);
    } else {
      picked.add(id);
      recordFirstHit(id);
    }
    const tiles = phaseEl.querySelectorAll<HTMLElement>(".tray-tile");
    trayOrder.forEach((tid, i) => {
      const el = tiles[i];
      if (!el) return;
      el.classList.toggle("picked", picked.has(tid));
      el.setAttribute("aria-pressed", picked.has(tid) ? "true" : "false");
    });
    const counter = phaseEl.querySelector(".recall-count");
    if (counter) {
      counter.textContent = `${picked.size} picked`;
    }
  }

  function buildTextRecall(): HTMLElement {
    textInput = h("input", {
      class: "input",
      placeholder: "Type an object name (fuzzy ok) + Enter…",
      onKeydown: (e) => {
        if ((e as KeyboardEvent).key === "Enter") commitTextEntry();
      },
    });
    const chips = h("div", { class: "chip-list" });
    return h("div", { class: "kims-text-recall" },
      h("div", { class: "phase-title" }, "Recall — type what you saw"),
      h("div", { class: "recall-box" },
        textInput,
        h("button", { class: "btn", onClick: commitTextEntry }, "Add")),
      chips,
      h("div", { class: "btn-row" },
        h("button", { class: "btn", onClick: finishRound }, "Finish early")));
  }

  function commitTextEntry() {
    if (!textInput || !textInput.value.trim()) return;
    const raw = textInput.value.trim();
    const all = round ? [...round.shown, ...round.distractors] : [];
    const match = fuzzyMatch(raw, all.map((o) => o.name), 0.55);
    const finalName = match ?? raw;
    textEntries.push(finalName);
    const matchedItem = match ? all.find((o) => o.name === match) : undefined;
    if (matchedItem) recordFirstHit(matchedItem.id);
    textInput.value = "";
    const chips = phaseEl.querySelector(".chip-list");
    if (chips) chips.append(h("span", { class: "chip" }, finalName));
    textInput.focus();
  }

  // ---------- Results ----------
  function finishRound() {
    clearTimer();
    if (!round) return;
    const grade = mode === "tray"
      ? gradeSelection(round.shown, round.distractors, picked)
      : gradeText(round.shown, round.distractors, textEntries);
    feedbackTone(grade.accuracy >= 80 ? "good" : "bad");

    const session: KimSession = {
      id: uid(),
      dateISO: new Date().toISOString(),
      tier,
      mode,
      total: grade.total,
      hits: grade.hits,
      missed: grade.missed,
      falsePositives: grade.falsePositives,
      accuracy: grade.accuracy,
      firstHitMs,
    };
    onFinish(session);
    renderResults(grade);
  }

  function renderResults(grade: {
    total: number;
    hits: number;
    missed: string[];
    falsePositives: string[];
    accuracy: number;
  }) {
    const accClass =
      grade.accuracy >= 80 ? "good" : grade.accuracy >= 50 ? "warn" : "bad";
    controls.replaceChildren(
      h("div", { class: "btn-row" },
        h("button", { class: "btn primary", onClick: startObservation }, "Play again"),
        h("button", { class: "btn", onClick: renderSetup }, "New setup")));
    swap(
      phaseEl,
      h("div", { class: "result-head" },
        h("div", { class: `big-stat ${accClass}` }, `${grade.accuracy}%`),
        h("div", {},
          h("div", { class: "muted" }, "accuracy"),
          h("div", { class: "result-line" },
            `Hit ${grade.hits}/${grade.total}` +
            `${grade.falsePositives.length ? ` · ${grade.falsePositives.length} false positive(s)` : ""}` +
            `${firstHitMs !== null ? ` · first hit in ${(firstHitMs / 1000).toFixed(1)}s` : ""}`))),
      grade.missed.length
        ? h("div", {},
            h("div", { class: "result-sub" }, "Missed"),
            h("div", { class: "chip-list" },
              ...grade.missed.map((m) => h("span", { class: "chip bad" }, m))))
        : null,
      grade.falsePositives.length
        ? h("div", {},
            h("div", { class: "result-sub" }, "False positives"),
            h("div", { class: "chip-list" },
              ...grade.falsePositives.map((m) => h("span", { class: "chip warn" }, m))))
        : null,
    );
  }

  renderSetup();

  return () => {
    clearTimer();
    controls.replaceChildren();
    phaseEl.replaceChildren();
    timerEl.replaceChildren();
  };
}
