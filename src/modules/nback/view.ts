import { h, swap } from "../../dom";
import { uid } from "../../storage/store";
import { researchBlock } from "../../guide";
import { feedbackTone } from "../../sound";
import { moduleArt } from "../../art";
import type { NBackSession } from "../../types";
import {
  buildSequence,
  scoreNBack,
  suggestLevel,
  type NBackScore,
  type NBackTrial,
} from "./nback";

const TRIAL_MS = 2400;
const TRIALS = 24;

/**
 * Mounts the N-back working-memory challenge into `root`.
 * `onFinish` reports each completed run so the dashboard can update.
 * Returns a cleanup function.
 */
export function mountNBack(
  root: HTMLElement,
  onFinish: (s: NBackSession) => void,
): () => void {
  let n = 2;
  let sequence: NBackTrial[] = [];
  let pressed: boolean[] = [];
  let trialIndex = -1;
  let timerId: ReturnType<typeof setTimeout> | null = null;
  let playing = false;

  const controls = h("div", { class: "nback-controls" });
  const phaseEl = h("div", { class: "nback-phase" });

  root.append(
    h("h2", {}, h("span", { class: "title-art", "aria-hidden": "true" }, moduleArt("nback")), "N-Back"),
    h("p", { class: "muted" },
      "Hold a stream of letters in mind and spot repeats from n steps back."),
    h("details", { class: "guide" },
      h("summary", {}, "How it works"),
      h("div", { class: "guide-body" },
        h("p", {},
          h("strong", {}, "The task — "),
          "letters appear one at a time. Press Match (or Space) whenever the current letter is the same as the one shown n trials earlier."),
        h("p", {},
          h("strong", {}, "The level — "),
          "n = 1 is a simple repeat; n = 2 means compare with two back; n = 3 is hard. Start at 1 if you are new."),
        h("p", {},
          h("strong", {}, "Adaptive hint — "),
          "after each run the app suggests a level: up at 85% accuracy or better, down below 55%."),
        h("p", { class: "muted tiny" },
          "N-back trains working memory and reliably improves at the trained task; broad transfer to general intelligence is contested, so treat it as focused practice, not a promise."),
        researchBlock(
          "This trains your working memory: the small mental workspace you use to hold something in mind while doing something else with it. It reliably improves at the game itself, but reviews of the research disagree about whether those gains carry over to other mental tasks.",
          [
            { label: "Jaeggi et al. (2008), PNAS: Improving fluid intelligence with training", url: "https://doi.org/10.1073/pnas.0801268105" },
            { label: "Melby-Lervåg & Hulme (2013), Developmental Psychology: Is working memory training effective?", url: "https://doi.org/10.1037/a0028228" },
            { label: "Owen et al. (2010), Nature: Putting brain training to the test", url: "https://doi.org/10.1038/nature09042" },
            { label: "Wikipedia: N-back", url: "https://en.wikipedia.org/wiki/N-back" },
          ]))),
    controls,
    phaseEl,
  );

  function onKey(e: KeyboardEvent) {
    if (!playing || !root.classList.contains("active")) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("input, textarea, select")) return;
    if (e.code === "Space" || e.key === "Enter") {
      e.preventDefault();
      press();
    }
  }

  function clearTimer() {
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  // ---------- Setup ----------
  function renderSetup() {
    playing = false;
    clearTimer();
    document.removeEventListener("keydown", onKey);
    controls.replaceChildren();
    phaseEl.replaceChildren(
      h("div", { class: "setup-grid" },
        h("div", {},
          h("div", { class: "field-label" }, "Level (n)"),
          h("div", { class: "chip-row" },
            ...[1, 2, 3].map((level) =>
              h("button", {
                class: `chip ${level === n ? "active" : ""}`,
                onClick: () => {
                  n = level;
                  renderSetup();
                },
              }, `n = ${level}`)))),
        h("div", {},
          h("div", { class: "field-label" }, "Run length"),
          h("p", { class: "muted" }, `${TRIALS} trials · about ${Math.round((TRIALS * TRIAL_MS) / 1000)} seconds`))),
      h("div", { class: "btn-row" },
        h("button", { class: "btn primary", onClick: start }, "Start run")),
    );
  }

  // ---------- Play ----------
  function start() {
    sequence = buildSequence(TRIALS, n);
    pressed = new Array(TRIALS).fill(false);
    trialIndex = -1;
    playing = true;
    document.addEventListener("keydown", onKey);
    showNextTrial();
  }

  function showNextTrial() {
    clearTimer();
    if (!playing) return;
    // Freeze the run while another tab is open instead of letting it advance
    // out of sight.
    if (!root.classList.contains("active")) {
      timerId = setTimeout(showNextTrial, 500);
      return;
    }
    trialIndex++;
    if (trialIndex >= sequence.length) {
      finish();
      return;
    }
    renderTrial();
    timerId = setTimeout(showNextTrial, TRIAL_MS);
  }

  function renderTrial() {
    const trial = sequence[trialIndex];
    const warmup = trialIndex < n;
    const matchBtn = h("button", {
      class: `btn nback-match ${pressed[trialIndex] ? "pressed" : ""}`,
      onClick: press,
    }, "Match");
    controls.replaceChildren();
    phaseEl.replaceChildren(
      h("div", { class: "palace-progress" },
        `Trial ${trialIndex + 1} of ${sequence.length} · n = ${n}` +
        (warmup ? " · warm-up" : "")),
      h("div", { class: "nback-stage" },
        h("div", { class: "nback-letter" }, trial.stimulus)),
      h("div", { class: "timer-bar" },
        h("div", { class: "timer-fill", style: `width:${((trialIndex + 1) / sequence.length) * 100}%` })),
      h("div", { class: "btn-row nback-actions" }, matchBtn),
      h("p", { class: "muted tiny" },
        warmup
          ? "Warm-up: just remember the letters."
          : "Press Match when this letter is the same as n steps back."),
    );
  }

  function press() {
    if (!playing || trialIndex < 0 || trialIndex >= sequence.length) return;
    if (trialIndex < n) return; // warm-up: nothing to match yet
    if (pressed[trialIndex]) return; // one press per trial
    pressed[trialIndex] = true;
    feedbackTone("tick");
    const btn = phaseEl.querySelector<HTMLElement>(".nback-match");
    if (btn) btn.classList.add("pressed");
  }

  // ---------- Results ----------
  function finish() {
    playing = false;
    clearTimer();
    document.removeEventListener("keydown", onKey);
    const score = scoreNBack(sequence, pressed, n);
    feedbackTone(score.accuracy >= 80 ? "good" : "bad");
    onFinish({
      id: uid(),
      dateISO: new Date().toISOString(),
      n,
      trials: sequence.length,
      hits: score.hits,
      misses: score.misses,
      falseAlarms: score.falseAlarms,
      accuracy: score.accuracy,
    });
    renderResults(score);
  }

  function renderResults(score: NBackScore) {
    const accClass =
      score.accuracy >= 80 ? "good" : score.accuracy >= 55 ? "warn" : "bad";
    const next = suggestLevel(n, score);
    controls.replaceChildren();
    swap(
      phaseEl,
      h("div", { class: "result-head" },
        h("div", { class: `big-stat ${accClass}` }, `${score.accuracy}%`),
        h("div", {},
          h("div", { class: "muted" }, `n = ${n}`),
          h("div", { class: "result-line" },
            `${score.hits}/${score.targets} targets caught`))),
      h("div", { class: "chip-row" },
        h("span", { class: "chip good" }, `hits ${score.hits}`),
        h("span", { class: "chip bad" }, `misses ${score.misses}`),
        h("span", { class: "chip warn" }, `false alarms ${score.falseAlarms}`)),
      next !== n
        ? h("p", { class: "muted" }, `Suggested next level: n = ${next}.`)
        : h("p", { class: "muted" }, "Same level is a good next step."),
      h("div", { class: "btn-row" },
        h("button", { class: "btn primary", onClick: start }, "Play again"),
        h("button", { class: "btn", onClick: renderSetup }, "Change level")),
    );
  }

  renderSetup();

  return () => {
    playing = false;
    clearTimer();
    document.removeEventListener("keydown", onKey);
    controls.replaceChildren();
    phaseEl.replaceChildren();
  };
}
