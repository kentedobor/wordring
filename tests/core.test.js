import { test } from "node:test";
import assert from "node:assert/strict";
import {
  byNumber, searchKey, matchWords, highlight, makeChoices, schedule, isDue, dueWords,
  pickForQuiz, findGaps, parseJsonReply, INTERVALS, MAX_BOX,
} from "../src/core.js";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 1);
/** Deterministic stand-in for Math.random so shuffles are repeatable. */
const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

test("byNumber: printed numbers in order, unnumbered words first by when they were added", () => {
  const list = [{ no: "0012", createdAt: 1 }, { no: "", createdAt: 5 }, { no: "0003", createdAt: 9 }, { createdAt: 2 }];
  assert.deepEqual(list.sort(byNumber).map((w) => w.no ?? "-"), ["-", "", "0003", "0012"]);
});

test("searchKey folds width, case and katakana", () => {
  assert.equal(searchKey("ＧＯＶ"), "gov");
  assert.equal(searchKey("セイチョウ"), "せいちょう");
});

test("matchWords: every term must match, in English or Japanese", () => {
  const words = [
    { en: "government", ja: "政府；統治", paraphrases: ["administration"] },
    { en: "growth", ja: "成長", example: "Economic growth slowed." },
  ];
  assert.equal(matchWords(words, "  "), null);
  assert.deepEqual(matchWords(words, "政府 統治").map((w) => w.en), ["government"]);
  assert.deepEqual(matchWords(words, "ADMIN").map((w) => w.en), ["government"]);
  assert.deepEqual(matchWords(words, "economic").map((w) => w.en), ["growth"]);
  assert.deepEqual(matchWords(words, "政府 slowed"), []);
});

test("highlight marks inflected forms and escapes HTML", () => {
  assert.equal(highlight("She was considered <the> best.", "consider"), "She was <mark>considered</mark> &lt;the&gt; best.");
  assert.equal(highlight("Prices are rising.", "rise"), "Prices are <mark>rising</mark>.");
});

test("makeChoices: three distinct options, one right, never a paraphrase or a same-meaning word", () => {
  const word = { en: "legal", ja: "法律の", paraphrases: ["lawful"], distractors: ["regal", "lawful", "eagle"] };
  const pool = [word, { en: "lawful", ja: "合法の" }, { en: "statute", ja: "法律の" }, { en: "theory", ja: "理論" }, { en: "firm", ja: "会社" }];
  for (let seed = 1; seed < 50; seed++) {
    const choices = makeChoices(word, pool, seeded(seed));
    assert.equal(choices.length, 3);
    assert.equal(new Set(choices).size, 3);
    assert.ok(choices.includes("legal"));
    assert.ok(!choices.includes("lawful"), "a paraphrase would also be correct");
    assert.ok(!choices.includes("statute"), "same translation would also be correct");
  }
});

test("makeChoices falls back to built-in words when the learner has only one", () => {
  const choices = makeChoices({ en: "solo", ja: "一人" }, [{ en: "solo", ja: "一人" }], seeded(3));
  assert.equal(choices.length, 3);
});

test("schedule: right answers climb the boxes, a miss goes back to box 1 for tomorrow", () => {
  let w = {};
  for (let box = 1; box <= MAX_BOX + 1; box++) {
    w = { ...w, ...schedule(w, true, NOW) };
    const expected = Math.min(box, MAX_BOX);
    assert.equal(w.box, expected);
    assert.equal(w.due, NOW + INTERVALS[expected] * DAY);
  }
  assert.equal(w.right, MAX_BOX + 1);
  const missed = schedule(w, false, NOW);
  assert.deepEqual(missed, { box: 1, due: NOW + DAY, wrong: 1 });
});

test("isDue and dueWords skip words never studied", () => {
  const words = [
    { en: "new" },
    { en: "late", box: 2, right: 2, due: NOW - DAY },
    { en: "later", box: 3, right: 3, due: NOW + DAY },
  ];
  assert.ok(isDue(words[0], NOW));
  assert.deepEqual(dueWords(words, NOW).map((w) => w.en), ["late"]);
});

test("pickForQuiz puts overdue reviews before new and not-yet-due words", () => {
  const words = [
    { en: "future", box: 4, right: 4, due: NOW + 5 * DAY },
    { en: "fresh1" }, { en: "fresh2" },
    { en: "overdue", box: 2, right: 2, due: NOW - 3 * DAY },
  ];
  const picked = pickForQuiz(words, NOW, 3, seeded(7)).map((w) => w.en);
  assert.equal(picked[0], "overdue");
  assert.ok(!picked.includes("future"));
});

test("findGaps lists printed numbers the reader skipped", () => {
  const read = ["0001", "0002", "0004", "0005", "0007"].map((no) => ({ no }));
  assert.deepEqual(findGaps(read), ["0003", "0006"]);
  assert.deepEqual(findGaps([{ no: "" }, { no: "12" }]), []);
});

test("parseJsonReply tolerates prose and code fences around the JSON", () => {
  assert.deepEqual(parseJsonReply('Here you go:\n```json\n{"words":[{"en":"firm"}]}\n```'), { words: [{ en: "firm" }] });
  assert.throws(() => parseJsonReply("no json here"));
});
