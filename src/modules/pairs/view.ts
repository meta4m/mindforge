import { h, swap } from "../../dom";
import { uid } from "../../storage/store";
import { PAIR_SETS, type PairSet } from "../../data/pairs";
import { researchBlock } from "../../guide";
import { feedbackTone } from "../../sound";
import { moduleArt } from "../../art";
import type { PairSession } from "../../types";
import {
  buildPairRound,
  checkPairAnswer,
  gradePass,
  type Pair,
  type PairPass,
} from "./pairs";

const COUNTS = [5, 8, 12];

/**
 * Mounts the paired-associate trainer into `root`.
 * `onFinish` reports the first completed pass so the dashboard can update.
 * Returns a cleanup function.
 */
export function mountPairs(
  root: HTMLElement,
  onFinish: (s: PairSession) => void,
): () => void {
  let setId = PAIR_SETS[0].id;
  let count = 5;
  let customText = "";
  let round: Pair[] = [];
  let roundSetName = "";
  let roundSetId = "";
  let typed: string[] = [];
  let index = 0;
  let inputEl: HTMLInputElement | null = null;
  let firstPass = true;
  let saved = false;

  const controls = h("div", { class: "pairs-controls" });
  const phaseEl = h("div", { class: "pairs-phase" });

  // Deep link from the dashboard review queue.
  document.addEventListener("mf:open", (e) => {
    const detail = (e as CustomEvent).detail as { tab?: string; refId?: string };
    if (detail.tab !== "pairs" || !detail.refId) return;
    setId = detail.refId;
    renderSetup();
  });

  root.append(
    h("h2", {}, h("span", { class: "title-art", "aria-hidden": "true" }, moduleArt("pairs")), "Pairs"),
    h("p", { class: "muted" },
      "Study short pairs, then recall the second half of each from the first."),
    h("details", { class: "guide" },
      h("summary", {}, "How it works"),
      h("div", { class: "guide-body" },
        h("p", {},
          h("strong", {}, "1 · Study — "),
          "read the whole set once, slowly. Try linking each pair with an image or a sound."),
        h("p", {},
          h("strong", {}, "2 · Quiz — "),
          "the prompt is shown and you type its partner. Spelling can be approximate."),
        h("p", {},
          h("strong", {}, "3 · Repeat misses — "),
          "pairs you missed come back for another pass, which is where most of the learning happens."),
        h("p", { class: "muted tiny" },
          "Paired-associate learning is a classic verbal-memory paradigm; gains are strongest for the pairs you practice."),
        researchBlock(
          "Linking one thing to another is the basic unit of memory. Two habits make those links stick: spreading practice out over time instead of cramming, and testing yourself instead of just rereading. Both are built into this exercise.",
          [
            { label: "Cepeda et al. (2006), Psychological Bulletin: Distributed practice in verbal recall tasks", url: "https://doi.org/10.1037/0033-2909.132.3.354" },
            { label: "Dunlosky et al. (2013): Improving students' learning with effective techniques", url: "https://doi.org/10.1177/1529100612453266" },
            { label: "Wikipedia: Spacing effect", url: "https://en.wikipedia.org/wiki/Spacing_effect" },
          ]))),
    controls,
    phaseEl,
  );

  function currentSet(): PairSet {
    return PAIR_SETS.find((s) => s.id === setId) ?? PAIR_SETS[0];
  }

  function customPairs(): Pair[] {
    return customText
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .flatMap((line) => {
        const m = line.match(/^(.+?)\s*(?:=>|->|=|→)\s*(.+)$/);
        if (!m) return [];
        const prompt = m[1].trim();
        const answer = m[2].trim();
        return prompt && answer ? [{ prompt, answer }] : [];
      });
  }

  // ---------- Setup ----------
  function renderSetup() {
    const set = currentSet();
    const countOptions = [...new Set([
      ...COUNTS.filter((c) => c < set.pairs.length),
      set.pairs.length,
    ])].sort((a, b) => a - b);
    if (!countOptions.includes(count)) count = countOptions[countOptions.length - 1];

    const setSelect = h("select", {
      class: "select",
      "aria-label": "Pair set",
      onChange: (e) => {
        setId = (e.currentTarget as HTMLSelectElement).value;
        renderSetup();
      },
    },
      ...PAIR_SETS.map((s) => h("option", { value: s.id }, `${s.name} · ${s.pairs.length}`)));
    setSelect.value = setId;

    const countChips = h("div", { class: "chip-row" },
      ...countOptions.map((c) =>
        h("button", {
          class: `chip ${c === count ? "active" : ""}`,
          onClick: () => {
            count = c;
            renderSetup();
          },
        }, c === set.pairs.length ? `${c} · all` : String(c))));

    const customInput = h("textarea", {
      class: "textarea",
      rows: 4,
      placeholder: "Optional: your own pairs, one per line as prompt = answer",
      value: customText,
      onInput: (e) => {
        customText = (e.currentTarget as HTMLTextAreaElement).value;
      },
    });

    const custom = customPairs();
    const customHint = custom.length >= count
      ? h("div", { class: "muted tiny" }, `${custom.length} custom pairs will be used.`)
      : custom.length > 0
        ? h("div", { class: "muted tiny" },
            `${custom.length} custom pair(s) — at least ${count} are needed to use them.`)
        : null;

    controls.replaceChildren(
      h("div", { class: "setup-grid" },
        h("div", {}, h("div", { class: "field-label" }, "Pair set"), setSelect),
        h("div", {}, h("div", { class: "field-label" }, "Pairs"), countChips),
        h("div", {},
          h("div", { class: "field-label" }, "Your own pairs"), customInput, customHint)),
      h("div", { class: "btn-row" },
        h("button", { class: "btn primary", onClick: beginStudy }, "Study pairs")),
    );
    phaseEl.replaceChildren(
      h("div", { class: "empty-note" }, "Pick a set and start studying."));
  }

  // ---------- Study ----------
  function beginStudy() {
    const set = currentSet();
    const custom = customPairs();
    const useCustom = custom.length >= count;
    round = buildPairRound(
      useCustom ? { id: "custom", name: "Custom pairs", pairs: custom.map((p) => [p.prompt, p.answer]) } : set,
      count,
    );
    roundSetName = useCustom ? "Custom pairs" : set.name;
    roundSetId = useCustom ? "custom" : set.id;
    typed = [];
    index = 0;
    firstPass = true;
    saved = false;
    renderStudy();
  }

  function renderStudy() {
    controls.replaceChildren();
    phaseEl.replaceChildren(
      h("div", { class: "palace-progress" }, `Study ${round.length} pairs`),
      h("div", { class: "pair-study-list" },
        ...round.map((p) =>
          h("div", { class: "pair-study-row" },
            h("span", { class: "pair-prompt" }, p.prompt),
            h("span", { class: "pair-arrow", "aria-hidden": "true" }, "→"),
            h("span", { class: "pair-answer" }, p.answer)))),
      h("div", { class: "btn-row" },
        h("button", { class: "btn primary", onClick: () => startQuiz() }, "Start quiz")),
    );
  }

  // ---------- Quiz ----------
  function startQuiz(repeat?: Pair[]) {
    if (repeat) {
      round = repeat;
      firstPass = false;
    }
    typed = [];
    index = 0;
    renderQuiz();
  }

  function renderQuiz() {
    const pair = round[index];
    const answer = typed[index];
    const answered = answer !== undefined;
    const last = index === round.length - 1;
    controls.replaceChildren();

    if (!answered) {
      inputEl = h("input", {
        class: "input",
        "aria-label": "Your answer",
        placeholder: "Type the pair…",
        onKeydown: (e) => {
          if ((e as KeyboardEvent).key === "Enter") submit();
        },
      });
      phaseEl.replaceChildren(
        h("div", { class: "palace-progress" }, `Pair ${index + 1} of ${round.length}`),
        h("div", { class: "palace-locus" }, pair.prompt),
        h("p", { class: "muted" }, "What was paired with this?"),
        h("div", { class: "recall-box" },
          inputEl,
          h("button", { class: "btn", onClick: submit }, "Check")),
        h("div", { class: "btn-row" },
          h("button", { class: "btn", onClick: skip }, "I don't remember")),
      );
      inputEl.focus();
      return;
    }

    const correct = checkPairAnswer(pair.answer, answer);
    const nextBtn = h("button", {
      class: "btn primary",
      onClick: next,
    }, last ? "See results" : "Next pair");
    swap(
      phaseEl,
      h("div", { class: "palace-progress" }, `Pair ${index + 1} of ${round.length}`),
      h("div", { class: "palace-locus" }, pair.prompt),
      h("div", { class: `palace-feedback ${correct ? "good" : "bad"}` },
        `${correct ? "✓" : "✗"} ${pair.answer}`),
      correct
        ? null
        : h("p", { class: "muted" },
            answer.trim() ? `You wrote “${answer.trim()}”.` : "No answer."),
      h("div", { class: "btn-row" }, nextBtn),
    );
    nextBtn.focus();
  }

  function submit() {
    if (!inputEl) return;
    const pair = round[index];
    feedbackTone(
      pair && checkPairAnswer(pair.answer, inputEl.value) ? "good" : "bad",
    );
    typed[index] = inputEl.value;
    renderQuiz();
  }

  function skip() {
    feedbackTone("bad");
    typed[index] = "";
    renderQuiz();
  }

  function next() {
    if (index + 1 >= round.length) finishPass();
    else {
      index++;
      renderQuiz();
    }
  }

  // ---------- Results ----------
  function finishPass() {
    const grade = gradePass(round, typed);
    if (firstPass && !saved) {
      saved = true;
      onFinish({
        id: uid(),
        dateISO: new Date().toISOString(),
        setName: roundSetName,
        setId: roundSetId,
        total: grade.total,
        hits: grade.hits,
        accuracy: grade.accuracy,
        missed: grade.results
          .filter((r) => !r.correct)
          .map((r) => `${r.prompt} → ${r.expected}`),
      });
    }
    renderResults(grade);
  }

  function renderResults(grade: PairPass) {
    const accClass =
      grade.accuracy >= 80 ? "good" : grade.accuracy >= 50 ? "warn" : "bad";
    controls.replaceChildren();
    swap(
      phaseEl,
      h("div", { class: "result-head" },
        h("div", { class: `big-stat ${accClass}` }, `${grade.accuracy}%`),
        h("div", {},
          h("div", { class: "muted" }, "pairs recalled"),
          h("div", { class: "result-line" },
            `${grade.hits} of ${grade.total} correct`))),
      h("div", { class: "palace-review" },
        ...grade.results.map((r) =>
          h("div", { class: "palace-review-row" },
            h("span", { class: "palace-review-locus" }, r.prompt),
            h("span", { class: `palace-review-item ${r.correct ? "good" : "bad"}` }, r.expected),
            r.correct
              ? null
              : h("span", { class: "muted tiny" },
                  r.typed.trim() ? `you: ${r.typed.trim()}` : "no answer")))),
      h("div", { class: "btn-row" },
        grade.missed.length
          ? h("button", {
              class: "btn primary",
              onClick: () => startQuiz(grade.missed),
            }, `Repeat ${grade.missed.length} missed`)
          : null,
        h("button", { class: "btn", onClick: beginStudy }, "New round"),
        h("button", { class: "btn", onClick: renderSetup }, "New setup")),
    );
  }

  renderSetup();

  return () => {
    controls.replaceChildren();
    phaseEl.replaceChildren();
  };
}
