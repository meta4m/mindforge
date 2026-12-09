import { h } from "../../dom";
import type { BlurtRecord } from "../../types";
import { uid, store } from "../../storage/store";
import { FACT_SHEETS } from "../../data/factsheets";
import { compareBlurt, wordCount } from "./flow";
import { diffTexts, sideBySide, type DiffCell } from "../../lib/diff";
import { llmConfigured, llmGapAnalysis } from "../../lib/llm";
import { researchBlock } from "../../guide";
import { feedbackTone } from "../../sound";
import { moduleArt } from "../../art";

/**
 * Mounts the Blurt Pad module.
 * `onFinish` signals the dashboard that a blurt record was saved.
 * Returns a cleanup function.
 */
export function mountBlurt(
  root: HTMLElement,
  onFinish: (r: BlurtRecord) => void,
): () => void {
  let readSeconds = 60;
  let blurtSeconds = 120;
  let sheetId = FACT_SHEETS[0].id;
  let activeSheetId = "";
  let customText = "";
  let sourceText = "";
  let sourceTitle = "";
  let timerId: ReturnType<typeof setInterval> | null = null;
  let blurtEl: HTMLTextAreaElement | null = null;
  let llmBusy = false;
  let finished = false;
  let timerLeft = 0;
  let timerTotal = 1;

  const timerWrap = h("div", { class: "blurt-timer" });
  const phaseEl = h("div", { class: "blurt-phase" });

  // Deep link from the dashboard review queue.
  document.addEventListener("mf:open", (e) => {
    const detail = (e as CustomEvent).detail as { tab?: string; refId?: string };
    if (detail.tab !== "blurt" || !detail.refId) return;
    sheetId = detail.refId;
    renderSetup();
  });
  root.append(
    h("h2", {}, h("span", { class: "title-art", "aria-hidden": "true" }, moduleArt("blurt")), "Blurt Pad"),
    h("p", { class: "muted" },
      "Read a short source, close your eyes to it, then blurt everything you remember. The gap analysis shows what slipped away."),
    h("details", { class: "guide" },
      h("summary", {}, "How it works"),
      h("div", { class: "guide-body" },
        h("p", {},
          h("strong", {}, "1 · Read — "),
          "pick a fact sheet (or paste your own text) and read it for the read timer. No notes, no memorizing-while-writing — just read."),
        h("p", {},
          h("strong", {}, "2 · Blurt — "),
          "the source disappears. Write down everything you remember for the blurt timer, even fragments and rough phrasing. Don't look back."),
        h("p", {},
          h("strong", {}, "3 · Compare — "),
          "you get a keyword-coverage percentage and a side-by-side diff: green is what you captured, red is what you missed, with missed-concept chips listed below."),
        h("p", { class: "muted tiny" },
          "Goal: blurting is active recall — the strongest known memory trainer. Blurt the same source repeatedly and watch coverage climb. Optional: set an LLM key in Settings for semantic gap analysis instead of pure keyword matching."),
        researchBlock(
          "Trying to remember something does more for your memory than rereading it. In experiments, students who tested themselves remembered more a week later than students who studied just as long without a test. Blurting is that test, without the pressure.",
          [
            { label: "Roediger & Karpicke (2006), Psychological Science: Test-enhanced learning", url: "https://doi.org/10.1111/j.1467-9280.2006.01693.x" },
            { label: "Karpicke & Blunt (2011), Science: Retrieval practice beats concept mapping", url: "https://doi.org/10.1126/science.1199327" },
            { label: "Dunlosky et al. (2013): Improving students' learning with effective techniques", url: "https://doi.org/10.1177/1529100612453266" },
          ]))),
    timerWrap,
    phaseEl,
  );

  function runTimer(seconds: number, onTick: () => void, onEnd: () => void) {
    stopTimer();
    timerTotal = seconds;
    timerLeft = seconds;
    // Deadline-based so throttled background tabs cannot stretch the timer.
    const deadline = performance.now() + seconds * 1000;
    onTick();
    timerId = setInterval(() => {
      const remaining = deadline - performance.now();
      timerLeft = Math.max(0, Math.ceil(remaining / 1000));
      if (remaining <= 0) {
        stopTimer();
        onEnd();
        return;
      }
      onTick();
    }, 250);
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    timerWrap.replaceChildren();
  }

  function renderTimerBar() {
    const pct = Math.max(0, timerLeft / timerTotal);
    timerWrap.replaceChildren(
      h("div", { class: "timer-bar" },
        h("div", { class: "timer-fill", style: `width:${pct * 100}%` })),
      h("div", { class: "timer-text" }, `${Math.max(0, timerLeft)}s`),
    );
  }

  // ---------- Setup ----------
  function renderSetup() {
    stopTimer();
    const sheetSelect = h("select", {
      class: "select",
      value: sheetId,
      onChange: (e) => {
        sheetId = (e.currentTarget as HTMLSelectElement).value;
      },
    },
      ...FACT_SHEETS.map((s) => h("option", { value: s.id }, s.title)));

    const custom = h("textarea", {
      class: "textarea",
      rows: 6,
      placeholder: "…or paste your own study text here",
      value: customText,
      onInput: (e) => {
        customText = (e.currentTarget as HTMLTextAreaElement).value;
      },
    });

    const mkDurSelect = (
      label: string,
      value: number,
      opts: number[],
      set: (n: number) => void,
    ) => {
      const s = h("select", {
        class: "select",
        value: String(value),
        onChange: (e) => set(Number((e.currentTarget as HTMLSelectElement).value)),
      },
        ...opts.map((o) => h("option", { value: String(o) }, `${o}s`)));
      return h("div", {}, h("div", { class: "field-label" }, label), s);
    };

    const customSource = customText.trim().length > 120;

    phaseEl.replaceChildren(
      h("div", { class: "setup-grid" },
        h("div", {},
          h("div", { class: "field-label" }, "Fact sheet"),
          sheetSelect,
          h("div", { class: "field-label" }, "Or paste your own text"),
          custom,
          customSource
            ? h("div", { class: "muted tiny" }, "Pasted text will be used instead of the fact sheet.")
            : null),
        h("div", {},
          mkDurSelect("Read timer", readSeconds, [30, 60, 90, 120], (n) => (readSeconds = n)),
          mkDurSelect("Blurt timer", blurtSeconds, [60, 120, 180], (n) => (blurtSeconds = n)))),
      h("div", { class: "btn-row" },
        h("button", {
          class: "btn primary",
          onClick: () => {
            if (customSource) {
              sourceText = customText.trim();
              sourceTitle = "Custom text";
              activeSheetId = "";
            } else {
              const s = FACT_SHEETS.find((x) => x.id === sheetId) ?? FACT_SHEETS[0];
              sourceText = s.text;
              sourceTitle = s.title;
              activeSheetId = s.id;
            }
            startRead();
          },
        }, "Start reading"),
        h("button", { class: "btn", onClick: renderHistory }, "Past sessions")),
    );
  }

  // ---------- Read ----------
  function startRead() {
    finished = false;
    stopTimer();
    phaseEl.replaceChildren(
      h("div", { class: "phase-title" }, `Reading — ${sourceTitle}`),
      h("pre", { class: "source-text" }, sourceText),
      h("div", { class: "btn-row" },
        h("button", { class: "btn primary", onClick: startBlurt }, "Done reading — start blurting")),
    );
    runTimer(readSeconds, renderTimerBar, () => {
      // timer end is a nudge, not a gate: user controls the switch
    });
  }

  // ---------- Blurt ----------
  function startBlurt() {
    finished = false;
    stopTimer();
    blurtEl = h("textarea", {
      class: "textarea blurt-textarea",
      rows: 12,
      placeholder: "Close your eyes to the source. Write down everything you remember…",
    });
    phaseEl.replaceChildren(
      h("div", { class: "phase-title" }, "Blurt — no peeking!"),
      blurtEl,
    );
    blurtEl.focus();
    runTimer(blurtSeconds, renderTimerBar, () => finish());
  }

  // ---------- Results ----------
  function finish() {
    if (finished) return;
    finished = true;
    stopTimer();
    const blurtText = blurtEl?.value ?? "";
    const cmp = compareBlurt(sourceText, blurtText);
    feedbackTone(cmp.coverage >= 70 ? "good" : "bad");
    const record: BlurtRecord = {
      id: uid(),
      dateISO: new Date().toISOString(),
      title: sourceTitle,
      sheetId: activeSheetId || undefined,
      coverage: cmp.coverage,
      sourceWords: wordCount(sourceText),
      blurtWords: wordCount(blurtText),
      omittedKeywords: cmp.omitted.slice(0, 15),
    };
    store.addBlurtRecord(record);
    onFinish(record);
    renderResults(cmp, blurtText);
  }

  function renderDiffPanes(blurtText: string) {
    const segs = diffTexts(sourceText, blurtText);
    const { left, right } = sideBySide(segs);
    const mkPane = (title: string, cells: DiffCell[]): HTMLElement =>
      h("div", { class: "diff-pane" },
        h("div", { class: "diff-title" }, title),
        h("pre", { class: "diff-text" },
          ...cells.map((c) =>
            h("span", { class: `diff-${c.cls}` }, c.text))));
    return h("div", { class: "diff-view" },
      mkPane("Source", left),
      mkPane("Your blurt", right));
  }

  function renderResults(
    cmp: ReturnType<typeof compareBlurt>,
    blurtText: string,
  ) {
    const covClass = cmp.coverage >= 70 ? "good" : cmp.coverage >= 40 ? "warn" : "bad";
    const llmPanel = h("div", { class: "llm-panel" });
    const configured = llmConfigured(store.settings());
    const llmBtn = h("button", {
      class: "btn",
      onClick: async () => {
        if (llmBusy) return;
        llmBusy = true;
        llmPanel.replaceChildren(h("div", { class: "muted" }, "Analyzing with LLM…"));
        const out = await llmGapAnalysis(store.settings(), sourceText, blurtText);
        llmBusy = false;
        llmPanel.replaceChildren(
          out
            ? h("div", { class: "llm-out" }, out)
            : h("div", { class: "muted" },
                "LLM analysis unavailable (network error or bad settings)."));
      },
    }, configured ? "AI gap analysis (optional LLM)" : "AI gap analysis — configure in Settings");
    llmBtn.disabled = !configured;

    phaseEl.replaceChildren(
      h("div", { class: "result-head" },
        h("div", { class: `big-stat ${covClass}` }, `${cmp.coverage}%`),
        h("div", {},
          h("div", { class: "muted" }, "keyword coverage"),
          h("div", { class: "result-line" },
            `${cmp.captured.length}/${cmp.keywords.length} concepts captured · ${wordCount(blurtText)} words blurted`))),
      cmp.omitted.length
        ? h("div", {},
            h("div", { class: "result-sub" }, "Missed concepts"),
            h("div", { class: "chip-list" },
              ...cmp.omitted.map((k) => h("span", { class: "chip bad" }, k))))
        : h("div", { class: "muted" }, "No major concepts missed. Great blurt!"),
      renderDiffPanes(blurtText),
      h("div", { class: "btn-row" }, llmBtn),
      llmPanel,
      h("div", { class: "btn-row" },
        h("button", { class: "btn primary", onClick: renderSetup }, "Blurt again"),
        h("button", { class: "btn", onClick: renderHistory }, "Past sessions")),
    );
  }

  // ---------- History ----------
  function renderHistory() {
    stopTimer();
    const records = store.blurtRecords();
    phaseEl.replaceChildren(
      records.length === 0
        ? h("div", { class: "kims-idle" }, "No blurt sessions yet.")
        : h("div", { class: "blurt-history" },
            ...records.slice(0, 10).map((r) =>
              h("div", { class: "hist-row" },
                h("span", { class: "hist-title" }, r.title),
                h("span", { class: "muted tiny" },
                  new Date(r.dateISO).toLocaleDateString() +
                  ` · ${r.blurtWords} words`),
                h("span", {
                  class: `hist-cov ${r.coverage >= 70 ? "good" : r.coverage >= 40 ? "warn" : "bad"}`,
                }, `${r.coverage}%`)))),
      h("div", { class: "btn-row" },
        h("button", { class: "btn", onClick: renderSetup }, "Back to blurt")));
  }

  renderSetup();

  return () => stopTimer();
}
