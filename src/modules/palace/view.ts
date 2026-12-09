import { h, swap } from "../../dom";
import { store, uid } from "../../storage/store";
import { PALACES, PALACE_WORDS, type Palace } from "../../data/palace";
import { fuzzyMatch } from "../../lib/fuzzy";
import { researchBlock } from "../../guide";
import { feedbackTone } from "../../sound";
import { moduleArt } from "../../art";
import type { CustomPalace, PalaceSession } from "../../types";
import {
  buildRound,
  gradePalace,
  type PalaceGrade,
  type Placement,
} from "./palace";

const COUNTS = [5, 8, 12];

/**
 * Mounts the Memory Palace trainer into `root`.
 * `onFinish` reports each completed walk so the dashboard can update.
 * Returns a cleanup function.
 */
export function mountPalace(
  root: HTMLElement,
  onFinish: (s: PalaceSession) => void,
): () => void {
  let palaceId = PALACES[0].id;
  let count = 5;
  let customText = "";
  let newPalaceName = "";
  let newLociText = "";
  let placements: Placement[] = [];
  let answers: string[] = [];
  let encodeIndex = 0;
  let recallIndex = 0;
  let inputEl: HTMLInputElement | null = null;

  const controls = h("div", { class: "palace-controls" });
  const phaseEl = h("div", { class: "palace-phase" });

  // Deep link from the dashboard review queue.
  document.addEventListener("mf:open", (e) => {
    const detail = (e as CustomEvent).detail as { tab?: string; refId?: string };
    if (detail.tab !== "palace" || !detail.refId) return;
    palaceId = detail.refId;
    renderSetup();
  });

  root.append(
    h("h2", {}, h("span", { class: "title-art", "aria-hidden": "true" }, moduleArt("palace")), "Memory Palace"),
    h("p", { class: "muted" },
      "Place items along a familiar route, then walk it back from memory."),
    h("details", { class: "guide" },
      h("summary", {}, "How it works"),
      h("div", { class: "guide-body" },
        h("p", {},
          h("strong", {}, "1 · Encode — "),
          "walk a familiar route and place one vivid item at each stop. The stranger and more sensory the image (absurd size, color, sound, motion), the better it sticks."),
        h("p", {},
          h("strong", {}, "2 · Recall — "),
          "walk the same route from memory and name what was at each stop. Spelling can be approximate."),
        h("p", {},
          h("strong", {}, "Why it works — "),
          "the method of loci is one of the best-supported memory techniques: the route supplies retrieval cues, so you remember where something was before you remember what it was."),
        h("p", { class: "muted tiny" },
          "Evidence is strongest for the material you practice; broad intelligence gains from memory training are not established."),
        researchBlock(
          "Memory champions don't have unusually good brains; they use strategies. One of the oldest is to place things you want to remember along a familiar route. Brain scans of champions and of ordinary people who learned the technique show it changes how the brain organizes the material, and recall of what you practiced improves.",
          [
            { label: "Maguire et al. (2003), Nature Neuroscience: Routes to remembering", url: "https://doi.org/10.1038/nn988" },
            { label: "Dresler et al. (2017), Neuron: Mnemonic training reshapes brain networks", url: "https://doi.org/10.1016/j.neuron.2017.02.003" },
            { label: "Wikipedia: Method of loci", url: "https://en.wikipedia.org/wiki/Method_of_loci" },
          ]))),
    controls,
    phaseEl,
  );

  function allPalaces(): Palace[] {
    return [
      ...PALACES,
      ...store.customPalaces().map((c: CustomPalace) => ({
        id: c.id,
        name: c.name,
        description: "Your own route",
        loci: c.loci.map((name, i) => ({ id: `${c.id}-${i}`, name })),
      })),
    ];
  }

  function currentPalace() {
    return allPalaces().find((p) => p.id === palaceId) ?? PALACES[0];
  }

  function customWords(): string[] {
    return customText
      .split(/[,\n;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  // ---------- Setup ----------
  function renderSetup() {
    const palace = currentPalace();
    // Offer the preset sizes that fit, plus "all stops" for this palace.
    const countOptions = [...new Set([
      ...COUNTS.filter((c) => c < palace.loci.length),
      palace.loci.length,
    ])].sort((a, b) => a - b);
    if (!countOptions.includes(count)) count = countOptions[countOptions.length - 1];

    const palaceSelect = h("select", {
      class: "select",
      "aria-label": "Palace route",
      onChange: (e) => {
        palaceId = (e.currentTarget as HTMLSelectElement).value;
        renderSetup();
      },
    },
      ...allPalaces().map((p) =>
        h("option", { value: p.id }, `${p.name} · ${p.loci.length} stops`)));
    palaceSelect.value = palaceId;

    const countChips = h("div", { class: "chip-row" },
      ...countOptions.map((c) =>
        h("button", {
          class: `chip ${c === count ? "active" : ""}`,
          onClick: () => {
            count = c;
            renderSetup();
          },
        }, c === palace.loci.length ? `${c} · all` : String(c))));

    const customInput = h("textarea", {
      class: "textarea",
      rows: 4,
      placeholder: "Optional: your own items, one per line or comma-separated",
      value: customText,
      onInput: (e) => {
        customText = (e.currentTarget as HTMLTextAreaElement).value;
      },
    });

    const words = customWords();
    const customHint = words.length >= count
      ? h("div", { class: "muted tiny" }, `${words.length} custom items will be used.`)
      : words.length > 0
        ? h("div", { class: "muted tiny" },
            `Your ${words.length} item(s) are placed first; the built-in pool fills the remaining ${count - words.length}.`)
        : null;

    const isCustom = !PALACES.some((p) => p.id === palaceId);
    const nameInput = h("input", {
      class: "input",
      placeholder: "Palace name (e.g. My office)",
      value: newPalaceName,
      onInput: (e) => {
        newPalaceName = (e.currentTarget as HTMLInputElement).value;
      },
    });
    const lociInput = h("textarea", {
      class: "textarea",
      rows: 4,
      placeholder: "One stop per line, in walking order\nDesk\nKitchen\nMeeting room",
      value: newLociText,
      onInput: (e) => {
        newLociText = (e.currentTarget as HTMLTextAreaElement).value;
      },
    });
    const savePalaceBtn = h("button", {
      class: "btn",
      onClick: () => {
        const name = newPalaceName.trim();
        const loci = newLociText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (!name || loci.length < 3) return;
        const custom: CustomPalace = { id: uid(), name, loci };
        store.addCustomPalace(custom);
        palaceId = custom.id;
        newPalaceName = "";
        newLociText = "";
        renderSetup();
      },
    }, "Save palace");
    const deletePalaceBtn = isCustom
      ? h("button", {
          class: "btn bad",
          onClick: () => {
            if (!confirm("Delete this palace?")) return;
            store.deleteCustomPalace(palaceId);
            palaceId = PALACES[0].id;
            renderSetup();
          },
        }, "Delete this palace")
      : null;

    controls.replaceChildren(
      h("div", { class: "setup-grid" },
        h("div", {}, h("div", { class: "field-label" }, "Palace"), palaceSelect),
        h("div", {}, h("div", { class: "field-label" }, "Stops"), countChips),
        h("div", {},
          h("div", { class: "field-label" }, "Your own items"), customInput, customHint)),
      h("details", { class: "guide" },
        h("summary", {}, "Make your own palace"),
        h("div", { class: "guide-body" },
          h("div", { class: "field-label" }, "Name"), nameInput,
          h("div", { class: "field-label" }, "Stops, in walking order"), lociInput,
          h("p", { class: "muted tiny" }, "A name and at least 3 stops are required."),
          h("div", { class: "btn-row" }, savePalaceBtn, deletePalaceBtn))),
      h("div", { class: "btn-row" },
        h("button", { class: "btn primary", onClick: beginWalk }, "Begin the walk")),
    );
    phaseEl.replaceChildren(
      h("div", { class: "empty-note" }, "Pick a route, then place the first image."));
  }

  // ---------- Encode ----------
  function beginWalk() {
    const custom = customWords();
    // Custom items always make the walk; the built-in pool fills the rest.
    const words = custom.length >= count
      ? custom
      : [...custom, ...PALACE_WORDS.slice(0, count - custom.length)];
    placements = buildRound(currentPalace(), words, count);
    answers = [];
    encodeIndex = 0;
    recallIndex = 0;
    renderEncode();
  }

  function renderEncode() {
    const placement = placements[encodeIndex];
    const last = encodeIndex === placements.length - 1;
    const progress = ((encodeIndex + 1) / placements.length) * 100;
    controls.replaceChildren();
    phaseEl.replaceChildren(
      h("div", { class: "palace-progress" }, `Place ${encodeIndex + 1} of ${placements.length}`),
      h("div", { class: "palace-locus" }, placement.locus.name),
      h("div", { class: "palace-item" }, placement.item),
      h("p", { class: "palace-cue muted" },
        "Make it vivid: absurd size, color, sound, motion."),
      h("div", { class: "timer-bar" },
        h("div", { class: "timer-fill", style: `width:${progress}%` })),
      h("div", { class: "btn-row" },
        h("button", {
          class: "btn primary",
          onClick: () => {
            if (last) startRecall();
            else {
              encodeIndex++;
              renderEncode();
            }
          },
        }, last ? "Start recall" : "Next stop"),
        h("button", {
          class: "btn",
          onClick: () => {
            encodeIndex = 0;
            renderEncode();
          },
        }, "Restart the walk")),
    );
  }

  // ---------- Recall ----------
  function startRecall() {
    recallIndex = 0;
    answers = [];
    renderRecall();
  }

  function renderRecall() {
    const placement = placements[recallIndex];
    const answered = answers[recallIndex] !== undefined;
    const last = recallIndex === placements.length - 1;
    controls.replaceChildren();

    if (!answered) {
      inputEl = h("input", {
        class: "input",
        "aria-label": "Item at this stop",
        placeholder: "What did you leave here?",
        onKeydown: (e) => {
          if ((e as KeyboardEvent).key === "Enter") submitAnswer();
        },
      });
      phaseEl.replaceChildren(
        h("div", { class: "palace-progress" }, `Recall ${recallIndex + 1} of ${placements.length}`),
        h("div", { class: "palace-locus" }, placement.locus.name),
        h("p", { class: "muted" }, "Walk back to this stop. What was there?"),
        h("div", { class: "recall-box" },
          inputEl,
          h("button", { class: "btn", onClick: submitAnswer }, "Check")),
        h("div", { class: "btn-row" },
          h("button", { class: "btn", onClick: skipStop }, "I don't remember")),
      );
      inputEl.focus();
      return;
    }

    const answer = answers[recallIndex];
    const correct = answer.trim().length > 0 && fuzzyMatch(answer, [placement.item], 0.6) !== null;
    const nextBtn = h("button", {
      class: "btn primary",
      onClick: nextStop,
    }, last ? "See results" : "Next stop");

    swap(
      phaseEl,
      h("div", { class: "palace-progress" }, `Recall ${recallIndex + 1} of ${placements.length}`),
      h("div", { class: "palace-locus" }, placement.locus.name),
      h("div", { class: `palace-feedback ${correct ? "good" : "bad"}` },
        `${correct ? "✓" : "✗"} ${placement.item}`),
      correct
        ? null
        : h("p", { class: "muted" },
            answer.trim() ? `You wrote “${answer.trim()}”.` : "No answer."),
      h("div", { class: "btn-row" }, nextBtn),
    );
    nextBtn.focus();
  }

  function submitAnswer() {
    if (!inputEl) return;
    const placement = placements[recallIndex];
    feedbackTone(
      placement && fuzzyMatch(inputEl.value, [placement.item], 0.6)
        ? "good"
        : "bad",
    );
    answers[recallIndex] = inputEl.value;
    renderRecall();
  }

  function skipStop() {
    feedbackTone("bad");
    answers[recallIndex] = "";
    renderRecall();
  }

  function nextStop() {
    if (recallIndex + 1 >= placements.length) finishWalk();
    else {
      recallIndex++;
      renderRecall();
    }
  }

  // ---------- Results ----------
  function finishWalk() {
    const palace = currentPalace();
    const grade = gradePalace(placements, answers);
    const session: PalaceSession = {
      id: uid(),
      dateISO: new Date().toISOString(),
      palaceId: palace.id,
      palaceName: palace.name,
      items: grade.total,
      hits: grade.hits,
      accuracy: grade.accuracy,
      missed: grade.missed,
    };
    onFinish(session);
    renderResults(grade);
  }

  function renderResults(grade: PalaceGrade) {
    const accClass =
      grade.accuracy >= 80 ? "good" : grade.accuracy >= 50 ? "warn" : "bad";
    controls.replaceChildren();
    phaseEl.replaceChildren(
      h("div", { class: "result-head" },
        h("div", { class: `big-stat ${accClass}` }, `${grade.accuracy}%`),
        h("div", {},
          h("div", { class: "muted" }, "stops recalled"),
          h("div", { class: "result-line" },
            `${grade.hits} of ${grade.total} correct`))),
      h("div", { class: "palace-review" },
        ...grade.results.map((r) =>
          h("div", { class: "palace-review-row" },
            h("span", { class: "palace-review-locus" }, r.locus),
            h("span", { class: `palace-review-item ${r.correct ? "good" : "bad"}` }, r.expected),
            r.correct
              ? null
              : h("span", { class: "muted tiny" },
                  r.answer ? `you: ${r.answer}` : "no answer")))),
      h("div", { class: "btn-row" },
        h("button", { class: "btn primary", onClick: beginWalk }, "Walk again"),
        h("button", { class: "btn", onClick: renderSetup }, "New setup")),
    );
  }

  renderSetup();

  return () => {
    controls.replaceChildren();
    phaseEl.replaceChildren();
  };
}
