/**
 * Pure-logic smoke tests (no DOM needed).
 * Run with: npm run test
 */
import { levenshtein, similarity, fuzzyMatch, topSuggestions } from "../src/lib/fuzzy";
import { buildRound, gradeSelection, gradeText } from "../src/modules/kims/game";
import { KIM_OBJECTS } from "../src/data/objects";
import { gradeCard, dueCards, BOX_INTERVALS_MS } from "../src/modules/leitner/engine";
import { buildRound as buildPalaceRound, gradePalace } from "../src/modules/palace/palace";
import { PALACES } from "../src/data/palace";
import { buildPairRound, checkPairAnswer, gradePass } from "../src/modules/pairs/pairs";
import { PAIR_SETS } from "../src/data/pairs";
import { buildSequence, scoreNBack, suggestLevel } from "../src/modules/nback/nback";
import { currentStreak, dayKey, practiceDays, trend } from "../src/progress";
import { parseCardLines } from "../src/lib/csv";
import {
  applyReview,
  boxForScore,
  buildQueue,
  initialReviewState,
} from "../src/review";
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
check("fuzzy tied candidates rejected", fuzzyMatch("cat", ["bat", "hat"], 0.5) === null);
check("fuzzy far→null", fuzzyMatch("zzzz", ["key", "cat"], 0.5) === null);
check("fuzzy empty→null", fuzzyMatch("  ", ["key"], 0.5) === null);
check("exact input beats near candidate", fuzzyMatch("cat", ["cat", "bat"], 0.5) === "cat");
check("near-tie fuzzy input rejected", fuzzyMatch("cates", ["cater", "lates"], 0.6) === null);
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
const duplicateNamed = [
  { id: "same-a", name: "same", glyph: "A", cat: "test" },
  { id: "same-b", name: "same", glyph: "B", cat: "test" },
];
const duplicateOnce = gradeText(duplicateNamed, [], ["same"]);
check("one entry claims one duplicate-named item", duplicateOnce.hits === 1 && duplicateOnce.missed.length === 1);
const duplicateTwice = gradeText(duplicateNamed, [], ["same", "same"]);
check("two entries claim both duplicate-named items", duplicateTwice.hits === 2 && duplicateTwice.missed.length === 0);

const expNum = buildRound(KIM_OBJECTS, "expert", "numbers", "tray");
check("expert clamps to pool size", expNum.shown.length <= 10);

// ---------- Memory Palace ----------
const palace = PALACES[0];
const walk = buildPalaceRound(palace, ["umbrella", "lantern", "teapot", "violin", "anchor"], 5);
check("palace round has 5 stops", walk.length === 5);
check("palace stops are distinct loci", new Set(walk.map((p) => p.locus.id)).size === 5);
check("palace items are distinct", new Set(walk.map((p) => p.item)).size === 5);
check("palace clamps to word pool", buildPalaceRound(palace, ["one", "two"], 5).length === 2);
const palaceGrade = gradePalace(
  [
    { locus: { id: "a", name: "Door" }, item: "umbrella" },
    { locus: { id: "b", name: "Hall" }, item: "lantern" },
    { locus: { id: "c", name: "Kitchen" }, item: "teapot" },
  ],
  ["umbrela", "zzz", ""],
);
check("palace fuzzy hit", palaceGrade.results[0].correct === true);
check("palace wrong answer", palaceGrade.results[1].correct === false);
check("palace blank answer", palaceGrade.results[2].correct === false);
check("palace accuracy", palaceGrade.accuracy === 33);
check("palace missed list", palaceGrade.missed.length === 2);

// ---------- Pairs ----------
const pairSet = PAIR_SETS[0];
const pairRound = buildPairRound(pairSet, 5);
check("pair round has 5", pairRound.length === 5);
check("pair round clamps to set", buildPairRound(pairSet, 99).length === pairSet.pairs.length);
const pairGrade = gradePass(
  pairRound,
  pairRound.map((p, i) => (i < 3 ? p.answer : "zzz")),
);
check("pair hits", pairGrade.hits === 3);
check("pair accuracy", pairGrade.accuracy === 60);
check("pair missed", pairGrade.missed.length === 2);
check("pair fuzzy answer", checkPairAnswer("Tokyo", "tokio") === true);
check("pair blank answer", checkPairAnswer("Tokyo", "") === false);

// ---------- N-Back ----------
const seqTargets = buildSequence(10, 2, 0.3, () => 0);
check("nback target sequence", seqTargets.filter((t) => t.isTarget).length === 8);
const seqNoTargets = buildSequence(10, 2, 0.3, () => 0.99);
check("nback non-target sequence", seqNoTargets.filter((t) => t.isTarget).length === 0);
const seq = [
  { stimulus: "A", isTarget: false },
  { stimulus: "B", isTarget: false },
  { stimulus: "A", isTarget: true },
  { stimulus: "C", isTarget: false },
  { stimulus: "B", isTarget: true },
];
const score1 = scoreNBack(seq, [false, false, true, false, false], 2);
check("nback hit and miss", score1.hits === 1 && score1.misses === 1);
check("nback correct rejection", score1.correctRejections === 1 && score1.falseAlarms === 0);
check("nback accuracy", score1.accuracy === 67);
const score2 = scoreNBack(seq, [false, false, true, true, false], 2);
check("nback false alarm", score2.falseAlarms === 1 && score2.accuracy === 33);
check("nback suggests level up", suggestLevel(1, { accuracy: 90 }) === 2);
check("nback suggests level down", suggestLevel(3, { accuracy: 40 }) === 2);

// ---------- CSV import ----------
const csvRows = parseCardLines("Japan, Tokyo\nFrance, Paris\n\nbad line\nIndia, New Delhi");
check("csv parses comma rows", csvRows.length === 3);
check("csv trims fields", csvRows[0].prompt === "Japan" && csvRows[0].answer === "Tokyo");
check(
  "csv parses TSV from Anki",
  parseCardLines("Capital of Japan\tTokyo\textra")[0].answer === "Tokyo",
);
check("csv respects quoted commas", parseCardLines('Q, "a, b"')[0].answer === "a, b");
check("csv skips incomplete rows", parseCardLines("onlyprompt").length === 0);

// ---------- progress ----------
const noon = new Date(2026, 11, 7, 12, 0, 0); // Dec 7 2026, local noon
const daysAgo = (offset) => {
  const d = new Date(noon);
  d.setDate(d.getDate() - offset);
  return d.toISOString();
};
check("dayKey is local YYYY-MM-DD", dayKey(new Date(2026, 0, 5)) === "2026-01-05");
check("streak counts today backwards", currentStreak(practiceDays([daysAgo(0), daysAgo(1), daysAgo(2)]), noon) === 3);
check("streak survives an unpracticed today", currentStreak(practiceDays([daysAgo(1), daysAgo(2)]), noon) === 2);
check("streak breaks on a gap", currentStreak(practiceDays([daysAgo(0), daysAgo(2)]), noon) === 1);
check("no practice means no streak", currentStreak(practiceDays([daysAgo(5)]), noon) === 0);
check("trend is oldest first", trend([30, 20, 10]).join(",") === "10,20,30");

// ---------- review schedule ----------
check(
  "boxForScore thresholds",
  boxForScore(59) === 1 && boxForScore(60) === 2 && boxForScore(75) === 3 &&
    boxForScore(85) === 4 && boxForScore(93) === 5,
);
const t1 = 5_000_000_000;
const seededReview = initialReviewState("palace", "home", "Your home", 85, new Date(t1).toISOString(), t1);
check("initial box from score", seededReview.box === 4);
check("initial interval", seededReview.nextReview === t1 + BOX_INTERVALS_MS[3]);
check("pass advances a box", applyReview(seededReview, "palace", "home", "Your home", 90, t1 + 10).box === 5);
const failedReview = applyReview(seededReview, "palace", "home", "Your home", 40, t1 + 10);
check("miss resets to box 1", failedReview.box === 1 && failedReview.lapses === 1);
check("first review starts from score", applyReview(undefined, "pairs", "capitals", "Capitals", 95, t1).box === 5);
const q = buildQueue(
  [
    { ...seededReview, nextReview: t1 - 1 },
    { ...seededReview, id: "future", refId: "future", nextReview: t1 + 999999 },
  ],
  [
    { deckId: "d", deckName: "Deck", count: 2 },
    { deckId: "e", deckName: "Empty", count: 0 },
  ],
  false,
  t1,
);
check("queue merges sources", q.length === 3);
check("queue excludes future reviews", !q.some((e) => e.refId === "future"));
check("queue orders by urgency", q[0].tab === "palace" && q[1].label === "Deck" && q[2].tab === "nback");
check("queue empty when caught up", buildQueue([], [], true, t1).length === 0);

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
const boundaryCmp = compareBlurt("cat catalog", "catalog");
check("Blurt keyword matching respects token boundaries", boundaryCmp.captured.includes("catalog") && !boundaryCmp.captured.includes("cat"));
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
