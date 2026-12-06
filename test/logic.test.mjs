/**
 * Pure-logic smoke tests (no DOM needed).
 * Run with: npm run test
 */
import { levenshtein, similarity, fuzzyMatch, topSuggestions } from "../src/lib/fuzzy";
import { buildRound, gradeSelection, gradeText } from "../src/modules/kims/game";
import { KIM_OBJECTS } from "../src/data/objects";
import { gradeCard, dueCards, BOX_INTERVALS_MS } from "../src/modules/leitner/engine";
import { compareBlurt, extractKeywords, wordCount } from "../src/modules/blurt/flow";
import { diffTexts, sideBySide } from "../src/lib/diff";

let failures = 0;
function check(name, cond) {
  if (!cond) {
    failures++;
    console.log("FAIL:", name);
  } else {
    console.log("ok:  ", name);
  }
}

// ---------- fuzzy ----------
check("levenshtein(kitten,sitting)=3", levenshtein("kitten", "sitting") === 3);
check("levenshtein vs empty", levenshtein("abc", "") === 3);
check("similarity exact=1", similarity("Cat", "cat") === 1);
check("fuzzy 'ky'→'key'", fuzzyMatch("ky", ["dog", "cat", "key"], 0.5) === "key");
check("fuzzy far→null", fuzzyMatch("zzzz", ["key", "cat"], 0.5) === null);
check("fuzzy empty→null", fuzzyMatch("  ", ["key"], 0.5) === null);
check("topSuggestions best first", topSuggestions("ke", ["cake", "cat", "key"], 2)[0] === "key");

// ---------- Kim's Game ----------
const round = buildRound(KIM_OBJECTS, "novice", null, "tray");
check("novice shows 6", round.shown.length === 6);
check("tray has <=8 distractors", round.distractors.length <= 8);
check(
  "shown ∩ distractors = ∅",
  round.shown.every((s) => !round.distractors.some((d) => d.id === s.id)),
);
const picked = new Set(round.shown.slice(0, 4).map((o) => o.id));
const g = gradeSelection(round.shown, round.distractors, picked);
check("hits=4", g.hits === 4);
check("missed=2", g.missed.length === 2);
check("accuracy=67 (4/6 rounded)", g.accuracy === 67);

const g2 = gradeText(round.shown, round.distractors, [
  round.shown[0].name,
  "zzzqq",
]);
check("text exact entry is a hit", g2.hits === 1);
check("junk entry is false positive", g2.falsePositives.includes("zzzqq"));

const expNum = buildRound(KIM_OBJECTS, "expert", "numbers", "tray");
check("expert clamps to pool size", expNum.shown.length <= 10);

// ---------- Leitner engine ----------
const base = { id: "c1", deckId: "d", prompt: "q", answer: "a", box: 1, nextReview: 0, lapses: 0 };
const t0 = 1_000_000;
const promo = gradeCard(base, true, t0);
check("correct → box 2", promo.box === 2);
check("nextReview = now + box-2 interval", promo.nextReview === t0 + BOX_INTERVALS_MS[1]);
check("box 5 is terminal", gradeCard({ ...base, box: 5 }, true, t0).box === 5);
const lapse = gradeCard(promo, false, t0 + 5000);
check("miss → box 1 + lapse++", lapse.box === 1 && lapse.lapses === 1);
check(
  "dueCards filter",
  dueCards(
    [{ ...base, nextReview: t0 }, { ...base, id: "c2", nextReview: t0 + 100 }],
    t0 + 50,
  ).length === 1,
);

// ---------- Blurt flow ----------
const src =
  "The hippocampus stores memories. Sleep consolidates memory. The amygdala tags emotional events.";
const cmp = compareBlurt(src, "hippocampus memories sleep");
check("coverage in [0,100]", cmp.coverage >= 0 && cmp.coverage <= 100);
check("captured includes hippocampus", cmp.captured.includes("hippocampus"));
check("omitted excludes captured", !cmp.omitted.includes("hippocampus"));
check("keyword cap 25", extractKeywords(src).length <= 25);
check("wordCount", wordCount("a b c") === 3 && wordCount("") === 0);

// ---------- diff ----------
const segs = diffTexts("abcdef", "abXdef");
check("diff detects insertion", segs.some((s) => s.op === 1));
check("diff of identical texts", diffTexts("abc", "abc").every((s) => s.op === 0));
const sb = sideBySide(segs);
const leftText = sb.left.map((c) => c.text).join("");
const rightText = sb.right.map((c) => c.text).join("");
check("left = source", leftText === "abcdef");
check("right = blurt", rightText === "abXdef");

// ---------- report ----------
if (failures) {
  console.log(`\n${failures} FAILURE(S)`);
  process.exit(1);
}
console.log("\nALL LOGIC CHECKS PASSED");
