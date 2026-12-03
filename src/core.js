// Pure logic with no DOM or storage access, so it can be unit-tested in Node.

/** Used only as wrong answers when too few words have been saved yet. */
export const FALLBACK = ["abandon", "acquire", "adequate", "allocate", "ambiguous", "anticipate", "coherent", "comply", "consequence", "contradict", "decline", "derive", "diminish", "emerge", "evaluate", "fluctuate", "implement", "inevitable", "justify", "maintain", "negligible", "obtain", "perceive", "reluctant", "significant", "substantial", "sustain", "undermine", "vague", "widespread"];
export const QUIZ_SIZE = 10;
const DAY = 24 * 60 * 60 * 1000;
/** Days until the next review for each Leitner box (box 0 = not learned yet). */
export const INTERVALS = [0, 1, 3, 7, 14, 30];
export const MAX_BOX = INTERVALS.length - 1;

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
export function shuffle(a, rand = Math.random) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function norm(s) { return String(s || "").trim().toLowerCase(); }

/** Printed wordbook number first; words without one keep the order they were added in. */
export function byNumber(a, b) {
  const na = /^\d+$/.test(a.no || "") ? Number(a.no) : null, nb = /^\d+$/.test(b.no || "") ? Number(b.no) : null;
  if (na !== null && nb !== null && na !== nb) return na - nb;
  if ((na === null) !== (nb === null)) return na === null ? -1 : 1;
  return (a.createdAt || 0) - (b.createdAt || 0);
}

/* ---------- search ---------- */
/** Folds case, full/half width and katakana into hiragana so either spelling matches. */
export function searchKey(s) {
  return String(s || "").normalize("NFKC").toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}
export function wordKey(w) {
  return searchKey([w.en, w.ja, ...(w.paraphrases || []), w.example, w.exampleJa].join("\n"));
}
/** Every space-separated term must appear somewhere in the word. Returns null for an empty query. */
export function matchWords(words, query) {
  const terms = searchKey(query).split(/[\s　]+/).filter(Boolean);
  if (!terms.length) return null;
  return words.filter((w) => { const k = wordKey(w); return terms.every((t) => k.includes(t)); });
}

/* ---------- display helpers ---------- */
export function isMissing(w) { return !w.example || !(Array.isArray(w.paraphrases) && w.paraphrases.length); }
/** Marks the headword (and its inflections) inside an example sentence. */
export function highlight(text, en) {
  const stem = String(en || "").trim().replace(/e$/i, "");
  if (!stem) return esc(text);
  const re = new RegExp("\\b(" + stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\w*)", "gi");
  return String(text).split(re).map((s, i) => (i % 2 ? `<mark>${esc(s)}</mark>` : esc(s))).join("");
}

/* ---------- quiz ---------- */
/**
 * Three choices: the answer, one look-alike from Claude, and the learner's own words.
 * Paraphrases and words with the same translation are never wrong answers, because they are also right.
 */
export function makeChoices(word, pool, rand = Math.random) {
  const taken = new Set([norm(word.en), ...(Array.isArray(word.paraphrases) ? word.paraphrases.map(norm) : [])]);
  const out = [];
  const take = (list, max) => {
    for (const w of shuffle(list, rand)) {
      if (out.length >= max) break;
      const k = norm(w);
      if (k && !taken.has(k)) { taken.add(k); out.push(String(w).trim()); }
    }
  };
  const look = Array.isArray(word.distractors) ? word.distractors : [];
  take(look, 1);
  take(pool.filter((w) => norm(w.ja) !== norm(word.ja) && !(w.paraphrases || []).map(norm).includes(norm(word.en))).map((w) => w.en), 2);
  take(look, 2);
  take(FALLBACK, 2);
  return shuffle([word.en, ...out.slice(0, 2)], rand);
}

/* ---------- spaced repetition (Leitner boxes) ---------- */
export function isDue(w, now = Date.now()) { return !w.due || w.due <= now; }
export function isNew(w) { return !w.box && !(w.right || w.wrong); }
/** Overdue words come first, then words never studied, then the rest by mistakes. */
export function priority(w, now = Date.now(), rand = Math.random) {
  const overdue = w.due ? Math.max(0, (now - w.due) / DAY) : 0;
  return (!isNew(w) && isDue(w, now) ? 10 : 0) + Math.min(overdue, 10) + (isNew(w) ? 6 : 0) + (w.wrong || 0) * 1.5 - (w.box || 0) + rand();
}
export function pickForQuiz(words, now = Date.now(), size = QUIZ_SIZE, rand = Math.random) {
  return words.slice().sort((a, b) => priority(b, now, rand) - priority(a, now, rand)).slice(0, size);
}
/** Right answers move a word up one box and push its review further out; a miss sends it back to box 1, due tomorrow. */
export function schedule(w, ok, now = Date.now()) {
  const box = ok ? Math.min((w.box || 0) + 1, MAX_BOX) : 1;
  const due = now + INTERVALS[box] * DAY;
  return ok ? { box, due, right: (w.right || 0) + 1 } : { box, due, wrong: (w.wrong || 0) + 1 };
}
export function dueWords(words, now = Date.now()) { return words.filter((w) => !isNew(w) && isDue(w, now)); }

/* ---------- reading ---------- */
/** Printed numbers missing between the lowest and highest one read from a page. */
export function findGaps(list) {
  const nums = list.map((w) => String(w.no || "").trim()).filter((s) => /^\d+$/.test(s));
  if (nums.length < 3) return [];
  const have = new Set(nums.map(Number)), vals = [...have], lo = Math.min(...vals), hi = Math.max(...vals), width = nums[0].length;
  if (hi - lo > 300) return [];
  const gaps = [];
  for (let n = lo; n <= hi; n++) if (!have.has(n)) gaps.push(String(n).padStart(width, "0"));
  return gaps;
}
/** Pulls the first {...} block out of a model reply, which may wrap the JSON in prose or a code fence. */
export function parseJsonReply(text) {
  const i = text.indexOf("{"), j = text.lastIndexOf("}");
  if (i < 0 || j <= i) throw new Error("no json");
  return JSON.parse(text.slice(i, j + 1));
}
