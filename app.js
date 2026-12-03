import { QUIZ_SIZE, esc, shuffle, norm, byNumber, matchWords, isMissing, highlight, makeChoices, pickForQuiz, schedule, dueWords, findGaps } from "./src/core.js";
import { store } from "./src/store.js";
import { READ_PROMPT, detailPrompt, createClient, callClaude } from "./src/claude.js";
import { DEMO_IMAGE, DEMO_WORDS, DEMO_PAGE } from "./src/demo.js";

/** Link shown under "このアプリについて". */
const REPO_URL = "https://github.com/kentedobor/wordring";
const KEY_NAME = "wordring.apiKey";
const DAY = 24 * 60 * 60 * 1000;

const $ = (s) => document.querySelector(s);
const appEl = $("#app");
const state = {
  view: "list", db: null, sample: null, canPhotoRead: false, ready: false, failed: false,
  words: [], query: "", draft: null, quiz: null, msg: "",
};

const canSpeak = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
function speak(text) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.9;
  speechSynthesis.speak(u);
}
function searchHits() {
  return matchWords(state.words, state.query);
}
function applySearch() {
  const sheet = $("#sheet");
  if (!sheet) return;
  const hits = searchHits(), ids = hits && new Set(hits.map((w) => w.id));
  sheet.querySelectorAll("tbody tr[data-id]").forEach((tr) => { tr.hidden = !!ids && !ids.has(tr.dataset.id); });
  $("#no-hit").hidden = !hits || hits.length > 0;
  $("#search-count").textContent = hits ? `${hits.length}件` : "";
  $("#search-clear").hidden = !state.query;
  $("#search-quiz").hidden = !hits || !hits.length;
  if ($("#search-quiz")) $("#search-quiz").textContent = hits ? `この${hits.length}語でテスト` : "";
}
function wordExtras(w) {
  const ps = Array.isArray(w.paraphrases) ? w.paraphrases : [];
  if (!ps.length && !w.example) return "";
  return `<div class="extras">
    ${ps.length ? `<div class="paras" lang="en">${ps.map((p) => `<span>${esc(p)}</span>`).join("")}</div>` : ""}
    ${w.example ? `<div class="ex" lang="en">${highlight(w.example, w.en)}</div>` : ""}
    ${w.exampleJa ? `<div class="exja">${esc(w.exampleJa)}</div>` : ""}
  </div>`;
}

/* ---------- views ---------- */
function setTabs() {
  $("#tab-list").toggleAttribute("aria-current", false);
  $("#tab-quiz").toggleAttribute("aria-current", false);
  if (state.view === "quiz") $("#tab-quiz").setAttribute("aria-current", "page");
  else $("#tab-list").setAttribute("aria-current", "page");
}
function go(view, patch) { Object.assign(state, patch || {}, { view, msg: "" }); render(); window.scrollTo(0, 0); }

function render() {
  setTabs();
  appEl.classList.toggle("wide", state.ready && state.view === "list");
  const old = $("#sheet"), keep = old ? [old.scrollLeft, old.scrollTop] : null;
  if (!state.ready) { appEl.innerHTML = state.failed ? failedView() : `<p class="note">読み込んでいます…</p>`; return; }
  appEl.innerHTML = ({ list: listView, add: addView, settings: settingsView, reading: readingView, review: reviewView, quiz: quizView }[state.view] || listView)();
  applySearch();
  const now = $("#sheet");
  if (now && keep) { now.scrollLeft = keep[0]; now.scrollTop = keep[1]; }
}
function failedView() {
  return `<header><h1>写真単語リング</h1></header><p class="err">単語データを読み込めませんでした。プライベートブラウズを使っている場合は、通常の画面で開き直してください。</p>`;
}
function mastery(w) {
  const box = w.box || 0, tried = (w.right || 0) + (w.wrong || 0);
  if (!tried) return `<span class="vh">未学習</span>`;
  const days = w.due ? Math.ceil((w.due - Date.now()) / DAY) : 0;
  const when = days <= 0 ? "今日" : days === 1 ? "明日" : `${days}日後`;
  return `<span class="dots" role="img" aria-label="習熟度 ${box} / 5">${"<i class=on></i>".repeat(box)}${"<i></i>".repeat(5 - box)}</span><span class="due${days <= 0 ? " now" : ""}">${when}</span>`;
}
function listView() {
  const ws = state.words, missing = ws.filter(isMissing).length;
  const head = `<header class="masthead"><div><h1 class="brand">写真単語リング</h1><p class="tally"><b>${ws.length}</b><span>words</span></p></div><button class="iconlink" data-act="settings">設定</button></header>${resumeButton()}`;
  if (!ws.length) return head + `<div class="empty"><h2>まだ単語がありません</h2><p>単語帳や教科書のページを撮ると、英単語と日本語訳を読み取って表に並べます。</p><div class="row"><button class="btn primary" data-act="add">写真を追加</button><button class="btn" data-act="load-demo">サンプルで試す</button></div><p class="note">サンプルは24語の単語帳です。APIキーなしで、一覧・検索・テスト・写真の読み取りまで試せます。</p></div>`;
  const demo = ws.some((w) => w.demo);
  return head + `${state.msg ? `<p class="err">${esc(state.msg)}</p>` : ""}
  ${demo ? `<p class="banner">サンプルの単語を表示しています。<button class="iconlink" data-act="clear-demo">サンプルを消す</button></p>` : ""}
  ${state.sample && missing ? `<button class="btn" data-act="enrich" ${state.enriching ? "disabled" : ""}>${state.enriching ? "作成中…" : `パラフレーズと例文を作る（${missing}語）`}</button>` : ""}
  <div class="search">
    <input id="word-search" type="search" value="${esc(state.query)}" placeholder="英語・日本語で検索" aria-label="単語を検索" autocapitalize="none" autocomplete="off" spellcheck="false" enterkeyhint="search">
    <span class="count" id="search-count" aria-live="polite"></span>
    <button class="iconlink" id="search-clear" data-act="search-clear" type="button" hidden>クリア</button>
  </div>
  <button class="btn" id="search-quiz" data-act="search-quiz" type="button" hidden></button>
  <div class="sheet" id="sheet" tabindex="0" role="region" aria-label="単語の一覧"><table>
    <thead><tr><th class="c-no" scope="col">No.</th><th class="c-en" scope="col">英単語</th><th class="c-ja" scope="col">日本語訳</th><th class="c-pa" scope="col">パラフレーズ</th><th class="c-ex" scope="col">例文</th><th class="c-xj" scope="col">例文の訳</th><th class="c-sc" scope="col">習熟</th><th class="c-del" scope="col"><span class="vh">削除</span></th></tr></thead>
    <tbody><tr id="no-hit" hidden><td colspan="8" class="nohit">見つかりませんでした。別の言い方や、単語の一部で探してみてください。</td></tr>${ws.map((w, i) => `<tr data-id="${esc(w.id)}" class="${(w.wrong || 0) > (w.right || 0) ? "weak" : ""}">
      <td class="c-no">${i + 1}</td><td class="c-en" lang="en"><div class="hw"><span>${esc(w.en)}</span>${canSpeak ? `<button class="speak" type="button" data-act="speak" data-text="${esc(w.en)}" aria-label="${esc(w.en)}を読み上げ"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>` : ""}</div></td><td class="c-ja">${esc(w.ja)}</td>
      <td class="c-pa" lang="en">${esc((w.paraphrases || []).join(", "))}</td>
      <td class="c-ex" lang="en">${w.example ? highlight(w.example, w.en) : ""}</td><td class="c-xj">${esc(w.exampleJa)}</td>
      <td class="c-sc">${mastery(w)}</td>
      <td class="c-del"><button class="iconbtn" data-act="del-word" data-id="${esc(w.id)}" aria-label="${esc(w.en)}を削除">×</button></td>
    </tr>`).join("")}</tbody></table></div>
  <form class="manual" id="manual-form">
    <input id="manual-en" placeholder="英単語" aria-label="英単語" autocapitalize="none" lang="en" required>
    <input id="manual-ja" placeholder="日本語訳" aria-label="日本語訳" required>
    <button class="btn" type="submit">単語を追加</button>
  </form>`;
}
function addView() {
  const can = !!state.db;
  return `<header><h1>写真を追加</h1></header>${resumeButton()}
  ${state.msg ? `<p class="err">${esc(state.msg)}</p>` : ""}
  ${!can ? `<p class="err">この端末では単語を保存できません。プライベートブラウズを解除してください。</p>` : ""}
  <div class="section">
    <div class="row">
      <button class="btn primary" data-act="camera" ${can ? "" : "disabled"}>カメラで撮る</button>
      <button class="btn" data-act="library" ${can ? "" : "disabled"}>写真を選ぶ（複数可）</button>
    </div>
    <p class="note">${state.canPhotoRead ? "写真はClaudeに送って読み取ります。保存前に単語と訳を確認して直せます。写真そのものは保存しません。" : "自動読み取りにはAPIキーが必要です。キーがなくても、写真を見ながら手入力できます。"}</p>
    ${state.canPhotoRead ? "" : `<div class="row"><button class="btn" data-act="settings">APIキーを設定</button><button class="btn" data-act="demo-read">サンプル写真で読み取りを試す</button></div>`}
  </div>
  <button class="btn quiet" data-act="list">戻る</button>`;
}
function readingView() {
  return `<header><h1>読み取り中</h1>${batchCount()}</header><div class="busy"><img src="${esc(state.draft.previewUrl)}" alt="選んだ写真"><p class="note">写真から単語と日本語訳を探しています。パラフレーズと例文も作るので、1枚に1分ほどかかることがあります。</p></div><button class="btn quiet" data-act="cancel-batch">やめる</button>`;
}
function readSummary(d) {
  const filled = d.items.filter((i) => i.en.trim());
  if (!filled.length) return "";
  const existing = new Set(state.words.map((w) => norm(w.en)));
  const dup = filled.filter((i) => existing.has(norm(i.en))).length;
  const noJa = filled.filter((i) => i.keep && !i.ja.trim()).length;
  const gaps = d.gaps || [];
  return `<p class="note">写真から${filled.length}語を読み取りました。${dup ? `${dup}語は登録済みなので追加しません。` : ""}${noJa ? `訳が空の${noJa}語は保存されません。` : ""}</p>
  ${gaps.length ? `<p class="err">番号 ${esc(gaps.slice(0, 10).join("、"))}${gaps.length > 10 ? ` ほか${gaps.length - 10}件` : ""} の単語が見つかりませんでした。写真を確認して、行を追加するか撮り直してください。</p>` : ""}`;
}
function reviewView() {
  const d = state.draft;
  const n = d.items.filter((i) => i.keep).length;
  const multi = state.batch && state.batch.drafts.length > 1;
  const last = !state.batch || state.batch.i + 1 >= state.batch.drafts.length;
  return `<header><h1>単語を確認</h1><span class="count">${multi ? `${state.batch.i + 1} / ${state.batch.drafts.length}枚目・` : ""}${n}語を保存</span></header>
  <img class="bigphoto" src="${esc(d.previewUrl)}" alt="撮影した写真">
  ${readSummary(d)}
  ${d.note ? `<p class="note">${esc(d.note)}</p>` : ""}
  ${state.msg ? `<p class="err">${esc(state.msg)}</p>` : ""}
  <div class="review section"><div>${d.items.map((it, i) => `<div class="wordrow">
      <input type="checkbox" id="k${i}" data-keep="${i}" ${it.keep ? "checked" : ""} aria-label="${esc(it.en)}を保存">
      <input type="text" id="e${i}" data-en="${i}" value="${esc(it.en)}" aria-label="英単語" autocapitalize="none" lang="en">
      <input type="text" id="j${i}" data-ja="${i}" value="${esc(it.ja)}" aria-label="日本語訳">
      <div class="extras" style="grid-column:2 / -1">
        <input type="text" id="p${i}" data-para="${i}" value="${esc(it.paraText)}" placeholder="パラフレーズ（カンマ区切り）" aria-label="パラフレーズ" autocapitalize="none" lang="en">
        <input type="text" id="x${i}" data-ex="${i}" value="${esc(it.example)}" placeholder="例文" aria-label="例文" lang="en">
        <input type="text" id="y${i}" data-exja="${i}" value="${esc(it.exampleJa)}" placeholder="例文の訳" aria-label="例文の訳">
      </div>
    </div>`).join("")}</div>
    <button class="btn quiet" data-act="draft-add">行を追加</button>
  </div>
  <div class="row">${multi ? `<button class="btn quiet" data-act="skip-draft" ${d.saving ? "disabled" : ""}>この写真を飛ばす</button>` : `<button class="btn quiet" data-act="cancel-batch">やめる</button>`}<button class="btn primary" data-act="save-draft" ${d.saving ? "disabled" : ""}>${d.saving ? "保存中…" : last ? "保存する" : "保存して次へ"}</button></div>
  ${multi && !last ? `<button class="btn quiet" data-act="cancel-batch" ${d.saving ? "disabled" : ""}>残りの写真をやめる</button>` : ""}`;
}
function quizView() {
  const q = state.quiz;
  if (!q) return quizSetup();
  if (q.done) return quizResult();
  const item = q.items[q.i];
  const answered = q.picked != null;
  const n = q.items.length;
  return `<h1 class="vh">テスト</h1><div class="bar" aria-hidden="true"><i style="width:${((q.i + (answered ? 1 : 0)) / n) * 100}%"></i></div>
  <div class="ringcard"><span class="progress">No. ${q.i + 1} of ${n}</span><div class="prompt">${esc(item.word.ja)}</div></div>
  <div class="choices">${item.choices.map((c, i) => {
    const isRight = norm(c) === norm(item.word.en), isPick = q.picked === i;
    const cls = !answered ? "" : isRight ? "right" : isPick ? "wrong" : "dim";
    const mark = !answered ? "" : isRight ? `<span class="vh">（正解）</span>` : isPick ? `<span class="vh">（不正解）</span>` : "";
    return `<button class="choice ${cls}" data-choice="${i}" type="button" lang="en" ${answered ? "disabled" : ""}><span class="key">${i + 1}</span><span class="word">${esc(c)}</span>${mark}</button>`;
  }).join("")}</div>
  ${answered && wordExtras(item.word) ? `<div class="detail">${wordExtras(item.word)}</div>` : ""}
  ${answered ? `<button class="btn primary" data-act="next" id="next-btn">${q.i + 1 < n ? "次の問題" : "結果を見る"}</button>` : ""}`;
}
function quizSetup() {
  const n = state.words.length;
  const due = dueWords(state.words), fresh = state.words.filter((w) => !w.box && !(w.right || w.wrong));
  const weak = state.words.filter((w) => (w.wrong || 0) > (w.right || 0));
  return `<header><h1>テスト</h1><span class="count">${n}語</span></header>
  <div class="ringcard intro"><div class="prompt">日本語を見て、<br>英単語を三択で選ぶ</div></div>
  ${n ? `<div class="section">
    <div class="queue">
      <div><b>${due.length}</b><span>今日の復習</span></div>
      <div><b>${fresh.length}</b><span>まだ解いていない</span></div>
      <div><b>${weak.length}</b><span>苦手</span></div>
    </div>
    <button class="btn primary" data-act="start-due" ${due.length || fresh.length ? "" : "disabled"}>${due.length ? `今日の復習から${Math.min(QUIZ_SIZE, due.length + fresh.length)}問` : fresh.length ? `新しい単語から${Math.min(QUIZ_SIZE, fresh.length)}問` : "今日の復習は終わりました"}</button>
    <div class="row">
      <button class="btn" data-act="start-all">全単語から${Math.min(QUIZ_SIZE, n)}問</button>
      <button class="btn" data-act="start-weak" ${weak.length ? "" : "disabled"}>苦手だけ</button>
    </div>
    <p class="note">正解すると次の復習日が 1日後 → 3日後 → 7日後 → 14日後 → 30日後 と延び、間違えると翌日に戻ります。</p>
  </div>` : `<div class="empty"><p>テストするには写真から単語を追加してください。</p><button class="btn primary" data-act="add">写真を追加</button></div>`}`;
}
function quizResult() {
  const q = state.quiz;
  const misses = q.items.filter((it) => !it.ok);
  return `<header><h1>結果</h1></header>
  <div class="ringcard"><div class="score">${q.score}<small> / ${q.items.length}</small></div><p class="note">${misses.length ? `${misses.length}語を見直しましょう` : "全問正解です"}</p></div>
  ${misses.length ? `<div class="section"><h2>間違えた単語</h2><div class="misses">${misses.map((m) => `<div class="wordrow" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)"><span class="en" lang="en">${esc(m.word.en)}</span><span class="ja">${esc(m.word.ja)}</span>${wordExtras(m.word)}</div>`).join("")}</div></div>` : ""}
  <div class="row">
    ${misses.length ? `<button class="btn primary" data-act="retry-misses">間違えた単語をもう一度</button>` : ""}
    <button class="btn" data-act="quiz-home">テストを終える</button>
  </div>`;
}

/* ---------- quiz logic ---------- */
function startQuiz(words, label) {
  if (!words.length) return;
  const picked = pickForQuiz(words);
  const items = shuffle(picked).map((word) => ({ word, choices: makeChoices(word, state.words), ok: false }));
  go("quiz", { quiz: { items, i: 0, picked: null, score: 0, done: false, label } });
}
function answer(idx) {
  const q = state.quiz;
  if (!q || q.picked != null) return;
  const item = q.items[q.i];
  const ok = norm(item.choices[idx]) === norm(item.word.en);
  q.picked = idx; item.ok = ok; if (ok) q.score++;
  render();
  $("#next-btn")?.focus();
  const w = item.word;
  const field = schedule(w, ok);
  Object.assign(w, field);
  state.db.collection("words").doc(w.id).update(field).catch(() => {});
}

/* ---------- photo flow ---------- */
// Dense pages are sent as two overlapping halves, because a whole page gets downscaled until small print is hard to read.
function makeTiles(file, maxCount) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      URL.revokeObjectURL(url);
      const w = img.width, h = img.height, long = Math.max(w, h);
      const parts = maxCount >= 2 && long > 1600 ? [[0, 0.56], [0.44, 1]] : [[0, 1]];
      const scale = parts.length === 2 ? Math.min(1, 2800 / long) : Math.min(1, 1600 / long);
      try {
        const blobs = await Promise.all(parts.map(([a, b]) => new Promise((ok, no) => {
          const c = document.createElement("canvas");
          const sx = w >= h ? a * w : 0, sy = w >= h ? 0 : a * h;
          const sw = w >= h ? (b - a) * w : w, sh = w >= h ? h : (b - a) * h;
          c.width = Math.round(sw * scale); c.height = Math.round(sh * scale);
          c.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
          c.toBlob((x) => x ? ok(x) : no(new Error("encode")), "image/jpeg", 0.85);
        })));
        resolve(blobs);
      } catch (e) { reject(e); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("decode")); };
    img.src = url;
  });
}
async function fillDetails(draft) {
  const existing = new Set(state.words.map((w) => norm(w.en)));
  const targets = draft.items.filter((i) => !existing.has(norm(i.en)));
  const chunks = [];
  for (let i = 0; i < targets.length; i += 25) chunks.push(targets.slice(i, i + 25));
  const results = await Promise.allSettled(chunks.map((c) => state.sample.json(detailPrompt(c), { modelTier: "default" })));
  let failed = 0;
  results.forEach((r, n) => {
    if (r.status !== "fulfilled") { failed += chunks[n].length; return; }
    const byEn = new Map((Array.isArray(r.value?.items) ? r.value.items : []).map((x) => [norm(x?.en), x]));
    for (const it of chunks[n]) {
      const d = byEn.get(norm(it.en));
      if (!d) { failed++; continue; }
      it.paraText = Array.isArray(d.paraphrases) ? d.paraphrases.map(String).join(", ") : "";
      it.distractors = Array.isArray(d.distractors) ? d.distractors.map(String) : [];
      it.example = String(d.example || ""); it.exampleJa = String(d.exampleJa || "");
    }
  });
  if (failed) draft.note = `${failed}語のパラフレーズと例文を作れませんでした。保存後に一覧のボタンから作れます。`;
}
function batchCount() {
  const b = state.batch;
  return b && b.drafts.length > 1 ? `<span class="count">${b.i + 1} / ${b.drafts.length}枚目</span>` : "";
}
function resumeButton() {
  const b = state.batch;
  if (!b || state.view === "reading" || state.view === "review") return "";
  return `<button class="btn" data-act="resume">追加中の写真に戻る（残り${b.drafts.length - b.i}枚）</button>`;
}
async function loadDemo() {
  const now = Date.now();
  await store.putMany(DEMO_WORDS.map(({ dueInDays, ...w }, i) => ({ ...w, demo: true, no: "", createdAt: now + i, due: dueInDays == null ? undefined : now + dueInDays * DAY })));
}
async function demoRead() {
  const blob = await fetch(DEMO_IMAGE).then((r) => r.blob());
  handleFiles([new File([blob], "sample-page.jpg", { type: "image/jpeg" })], { demo: true });
}
function handleFiles(files, opts = {}) {
  if (!files.length) return;
  if (state.batch) state.batch.drafts.forEach((d) => URL.revokeObjectURL(d.previewUrl));
  const drafts = files.map((file) => ({ file, previewUrl: URL.createObjectURL(file), items: [], note: "", ready: false, failed: false, demo: !!opts.demo }));
  state.batch = { drafts, i: 0, failed: 0, stopped: "" };
  state.draft = drafts[0];
  showCurrent();
  readBatch(state.batch);
}
// Photos are read one at a time ahead of the review, so the next one is usually ready when the current one is saved.
async function readBatch(batch) {
  for (const d of batch.drafts) {
    if (state.batch !== batch) return;
    await readDraft(d, batch);
    d.ready = true;
    if (state.batch === batch && state.draft === d && state.view === "reading") showCurrent();
  }
}
function showCurrent() {
  const d = state.draft;
  if (d.failed) { state.batch.failed++; return nextDraft(); }
  go(d.ready ? "review" : "reading");
}
function nextDraft() {
  const b = state.batch;
  URL.revokeObjectURL(state.draft.previewUrl);
  b.i++;
  if (b.i < b.drafts.length) { state.draft = b.drafts[b.i]; return showCurrent(); }
  state.batch = null; state.draft = null;
  if (b.failed) { go("add"); state.msg = `${b.failed}枚の写真を開けませんでした。JPEGかPNGの写真を選んでください。`; render(); return; }
  go("list");
}
function cancelBatch() {
  if (state.batch) state.batch.drafts.slice(state.batch.i).forEach((d) => URL.revokeObjectURL(d.previewUrl));
  state.batch = null; state.draft = null;
  go("list");
}
async function readDraft(draft, batch) {
  const manual = (note) => { draft.note = note; draft.items = [{ en: "", ja: "", keep: true, distractors: [] }]; };
  if (draft.demo) {
    // Same review flow as a real read, with a pause so it feels like one.
    await new Promise((r) => setTimeout(r, 1400));
    draft.items = DEMO_PAGE.map((w) => ({ ...w, keep: true, paraText: w.paraphrases.join(", "), demo: true }));
    draft.note = "サンプル写真の読み取り結果です。本番ではClaudeが写真から読み取ります。";
    return;
  }
  try { draft.blobs = await makeTiles(draft.file, state.maxImages ?? 2); }
  catch { draft.failed = true; return; }
  if (!state.canPhotoRead) return manual("APIキーが未設定のため、単語を手入力してください。");
  if (batch.stopped) return manual(batch.stopped);
  try {
    const res = await state.sample.json(READ_PROMPT, { images: draft.blobs, modelTier: "default" });
    const list = Array.isArray(res?.words) ? res.words : [];
    const seen = new Set();
    draft.items = list.filter((w) => w && w.en && !seen.has(norm(w.en)) && seen.add(norm(w.en)))
      .map((w) => ({ en: String(w.en).trim(), ja: String(w.ja || "").trim(), no: String(w.no || "").trim(), keep: true, distractors: [], paraText: "", example: "", exampleJa: "" }));
    draft.gaps = findGaps(list);
    if (draft.items.length) await fillDetails(draft);
    else manual("単語を見つけられませんでした。手入力するか、明るい場所で撮り直してください。");
  } catch (e) {
    const note = e?.code === "rate_limited"
      ? "読み取りの回数制限に達しました。時間をおいて撮り直すか、手入力してください。"
      : e?.code === "not_granted" ? "APIキーを確認できませんでした。設定を見直してください。手入力でも保存できます。"
      : e?.code === "invalid_json" ? "単語が多くて読み取りきれませんでした。ページを分けて撮り直してください。"
      : "読み取りに失敗しました。手入力するか、撮り直してください。";
    if (e?.code === "rate_limited" || e?.code === "not_granted") batch.stopped = note;
    manual(note);
  }
}
async function saveDraft() {
  const d = state.draft;
  if (d.saving) return;
  const existing = new Set(state.words.map((w) => norm(w.en)));
  const items = d.items.filter((i) => i.keep && i.en.trim() && i.ja.trim() && !existing.has(norm(i.en)));
  d.saving = true; state.msg = ""; render();
  try {
    const now = Date.now();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      await state.db.collection("words").doc().set({ no: it.no || "", en: it.en.trim(), ja: it.ja.trim(), distractors: it.distractors || [], paraphrases: String(it.paraText || "").split(/[,、]/).map((s) => s.trim()).filter(Boolean), example: String(it.example || "").trim(), exampleJa: String(it.exampleJa || "").trim(), right: 0, wrong: 0, box: 0, createdAt: now + i, ...(it.demo ? { demo: true } : {}) });
    }
    nextDraft();
  } catch {
    d.saving = false; state.msg = "保存できませんでした。通信を確認して、もう一度保存してください。"; render();
  }
}
async function enrich() {
  if (state.enriching) return;
  const targets = state.words.filter(isMissing).slice(0, 25);
  if (!targets.length) return;
  state.enriching = true; state.msg = ""; render();
  try {
    const res = await state.sample.json(`英語学習用の単語カードに情報を足します。次の各語について、指定の訳の意味に合わせて作ってください。
- paraphrases: その意味で言い換えられる英語のパラフレーズを3つ（同じ品詞の語や短いフレーズ）
- example: その語をその意味で使った自然な英語の例文（10〜18語程度）
- exampleJa: 例文の日本語訳
次のJSONだけを返す: {"items":[{"en":"元の語","paraphrases":["a","b","c"],"example":"...","exampleJa":"..."}]}

語:
${JSON.stringify(targets.map((w) => ({ en: w.en, ja: w.ja })))}`, { modelTier: "default" });
    const byEn = new Map((Array.isArray(res?.items) ? res.items : []).map((i) => [norm(i?.en), i]));
    for (const w of targets) {
      const it = byEn.get(norm(w.en));
      if (!it) continue;
      await state.db.collection("words").doc(w.id).update({
        paraphrases: Array.isArray(it.paraphrases) ? it.paraphrases.map(String) : [],
        example: String(it.example || ""), exampleJa: String(it.exampleJa || ""),
      });
    }
  } catch (e) {
    state.msg = e?.code === "rate_limited" ? "回数制限に達しました。時間をおいてもう一度押してください。" : "パラフレーズと例文を作れませんでした。もう一度押してください。";
  }
  state.enriching = false; render();
}

/* ---------- events ---------- */
document.addEventListener("click", (e) => {
  const choice = e.target.closest("[data-choice]");
  if (choice && !choice.disabled) return answer(Number(choice.dataset.choice));
  const el = e.target.closest("[data-act]");
  if (!el || el.disabled) return;
  const id = el.dataset.id;
  ({
    add: () => go("add"),
    list: () => go("list"),
    camera: () => $("#pick-camera").click(),
    library: () => $("#pick-library").click(),
    "start-all": () => startQuiz(state.words),
    "start-weak": () => startQuiz(state.words.filter((w) => (w.wrong || 0) > (w.right || 0))),
    "start-due": () => { const d = dueWords(state.words); startQuiz(d.length ? [...d, ...state.words.filter((w) => !w.box && !(w.right || w.wrong))] : state.words.filter((w) => !w.box && !(w.right || w.wrong))); },
    next: () => {
      const q = state.quiz;
      if (q.i + 1 < q.items.length) { q.i++; q.picked = null; } else q.done = true;
      render(); window.scrollTo(0, 0);
    },
    "retry-misses": () => startQuiz(state.quiz.items.filter((m) => !m.ok).map((m) => m.word)),
    "quiz-home": () => go("quiz", { quiz: null }),
    "save-draft": saveDraft,
    "draft-add": () => { state.draft.items.push({ en: "", ja: "", keep: true, distractors: [] }); render(); },
    enrich: () => enrich(),
    "load-demo": () => loadDemo().catch(() => { state.msg = "サンプルを読み込めませんでした。"; render(); }),
    "clear-demo": () => store.deleteWhere((w) => w.demo),
    "demo-read": () => demoRead().catch(() => { state.msg = "サンプル写真を開けませんでした。通信を確認してください。"; render(); }),
    "search-clear": () => { state.query = ""; const i = $("#word-search"); if (i) { i.value = ""; i.focus(); } applySearch(); },
    "search-quiz": () => { const hits = searchHits(); if (hits && hits.length) startQuiz(hits); },
    settings: () => go("settings"),
    "save-key": saveKey,
    "clear-key": () => { setKey(""); state.keyMsg = ""; render(); },
    "export-words": exportWords,
    "import-words": () => $("#pick-import").click(),
    speak: () => speak(el.dataset.text),
    resume: () => showCurrent(),
    "skip-draft": () => nextDraft(),
    "cancel-batch": () => cancelBatch(),
    "del-word": () => { state.db.collection("words").doc(id).delete().catch(() => { state.msg = "削除できませんでした。"; render(); }); },
  }[el.dataset.act] || (() => {}))();
});
document.addEventListener("input", (e) => {
  const t = e.target, d = state.draft;
  if (t.id === "word-search") { state.query = t.value; applySearch(); return; }
  if (!d) return;
  if (t.dataset.en != null) d.items[t.dataset.en].en = t.value;
  if (t.dataset.ja != null) d.items[t.dataset.ja].ja = t.value;
  if (t.dataset.para != null) d.items[t.dataset.para].paraText = t.value;
  if (t.dataset.ex != null) d.items[t.dataset.ex].example = t.value;
  if (t.dataset.exja != null) d.items[t.dataset.exja].exampleJa = t.value;
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.keep != null) { state.draft.items[t.dataset.keep].keep = t.checked; render(); }
  if (t.id === "pick-import") { const f = t.files[0]; t.value = ""; if (f) importWords(f); }
  if (t.id === "pick-camera" || t.id === "pick-library") { const fs = [...t.files]; t.value = ""; handleFiles(fs); }
});
document.addEventListener("submit", (e) => {
  if (e.target.id !== "manual-form") return;
  e.preventDefault();
  const en = $("#manual-en").value.trim(), ja = $("#manual-ja").value.trim();
  if (!en || !ja) return;
  state.db.collection("words").doc().set({ en, ja, distractors: [], right: 0, wrong: 0, createdAt: Date.now() })
    .catch(() => { state.msg = "追加できませんでした。もう一度試してください。"; render(); });
});
document.addEventListener("keydown", (e) => {
  if (state.view !== "quiz" || !state.quiz || state.quiz.done || /INPUT/.test(e.target.tagName)) return;
  if (state.quiz.picked == null && ["1", "2", "3"].includes(e.key)) answer(Number(e.key) - 1);
});
$("#tab-list").onclick = () => go("list");
$("#tab-add").onclick = () => go("add");
$("#tab-quiz").onclick = () => go("quiz");

/* ---------- boot ---------- */
function isTyping() { return document.activeElement && document.activeElement.tagName === "INPUT" && document.activeElement.type !== "file"; }
function rerenderIfSafe() {
  // Live updates must not wipe a quiz in progress or a half-typed form.
  if (state.view === "list" && !isTyping()) render();
  else if (state.view === "quiz" && !state.quiz) render();
}

/* ---------- settings ---------- */
function settingsView() {
  const has = !!state.apiKey;
  return `<header><h1>設定</h1><span class="count">${state.words.length}語</span></header>
  <div class="section"><h2>写真の読み取り</h2>
    <p class="note">写真の読み取りと例文の作成にClaude APIを使います。キーはこの端末の中だけに保存され、Anthropic以外には送りません。利用料はAPIの従量課金で、Claudeの月額プランとは別です。</p>
    ${has ? `<p class="ok">APIキーは設定済みです</p><button class="btn quiet" data-act="clear-key">キーを削除</button>`
      : `<div class="field"><label for="key-input">Claude APIキー</label><input id="key-input" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="sk-ant-..."></div>
    <button class="btn primary" data-act="save-key" ${state.keyBusy ? "disabled" : ""}>${state.keyBusy ? "確認中…" : "確認して保存"}</button>`}
    ${state.keyMsg ? `<p class="err">${esc(state.keyMsg)}</p>` : ""}
  </div>
  <div class="section"><h2>単語データ</h2>
    <p class="note">単語はこの端末の中に保存されます。機種変更やデータ消去に備えて、ときどき書き出してください。読み込むと新しい単語を追加し、すでにある単語は成績を残したままファイルの順番に並べ替えます。</p>
    ${state.msg ? `<p class="ok">${esc(state.msg)}</p>` : ""}
    <div class="row"><button class="btn" data-act="export-words">書き出す</button><button class="btn" data-act="import-words">読み込む</button></div>
  </div>
  <div class="section about"><h2>このアプリについて</h2>
    <p class="note">単語帳を撮るだけで、英単語・訳・パラフレーズ・例文がそろった自分専用の単語帳を作るPWAです。データはすべてこの端末に保存され、サーバーはありません。</p>
    ${REPO_URL ? `<a class="iconlink" href="${esc(REPO_URL)}" target="_blank" rel="noopener">ソースコード（GitHub）</a>` : ""}
  </div>
  <button class="btn quiet" data-act="list">一覧に戻る</button>`;
}
function readKey() { try { return localStorage.getItem(KEY_NAME) || ""; } catch { return ""; } }
function setKey(k) {
  state.apiKey = k;
  try { k ? localStorage.setItem(KEY_NAME, k) : localStorage.removeItem(KEY_NAME); } catch {}
  state.sample = k ? client : null;
  state.canPhotoRead = !!k;
}
async function saveKey() {
  const k = ($("#key-input")?.value || "").trim();
  if (!k) { state.keyMsg = "APIキーを入力してください。"; return render(); }
  state.keyBusy = true; state.keyMsg = ""; render();
  try { await callClaude(k, [{ type: "text", text: "OK" }], 1); setKey(k); }
  catch (e) {
    state.keyMsg = e.code === "not_granted" ? "このキーは使えませんでした。コピーし直して、もう一度試してください。"
      : e.code === "rate_limited" ? "利用制限中か残高不足の可能性があります。Claude Consoleを確認してください。"
      : "確認できませんでした。通信状態を確かめて、もう一度試してください。";
  }
  state.keyBusy = false; render();
}
async function exportWords() {
  const data = state.words.map(({ id, photoId, ...w }) => w);
  const name = `wordring-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([JSON.stringify(data, null, 1)], name, { type: "application/json" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
  } catch (e) { if (e.name === "AbortError") return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function importWords(file) {
  try {
    const list = JSON.parse(await file.text());
    if (!Array.isArray(list)) throw 0;
    const seen = new Set(state.words.map((w) => norm(w.en)));
    let added = 0, order = Date.now();
    for (const w of list) {
      if (!w || !w.en || !w.ja) continue;
      if (seen.has(norm(w.en))) {
        // Already on this device: keep its scores and take the order from the file.
        const cur = state.words.find((x) => norm(x.en) === norm(w.en));
        if (cur && Number(w.createdAt)) await store.collection("words").doc(cur.id).update({ createdAt: Number(w.createdAt), no: String(w.no || "") });
        continue;
      }
      seen.add(norm(w.en));
      await store.collection("words").doc().set({
        no: String(w.no || ""), en: String(w.en), ja: String(w.ja),
        distractors: Array.isArray(w.distractors) ? w.distractors.map(String) : [],
        paraphrases: Array.isArray(w.paraphrases) ? w.paraphrases.map(String) : [],
        example: String(w.example || ""), exampleJa: String(w.exampleJa || ""),
        right: Number(w.right) || 0, wrong: Number(w.wrong) || 0, box: Number(w.box) || 0, ...(Number(w.due) ? { due: Number(w.due) } : {}),
        createdAt: Number(w.createdAt) || order++,
      });
      added++;
    }
    state.msg = `${added}語を追加しました。`;
  } catch { state.msg = "このファイルは読み込めませんでした。書き出したJSONファイルを選んでください。"; }
  render();
}

const client = createClient(() => state.apiKey);

/* ---------- boot ---------- */
(async function boot() {
  render();
  try {
    await store.open();
    state.db = store;
    setKey(readKey());
    store.subscribe((all) => {
      state.words = all.sort(byNumber);
      state.ready = true;
      rerenderIfSafe();
      if (state.view === "list" || state.view === "settings") render();
    });
    await store.publish();
    navigator.storage?.persist?.().catch(() => {});
  } catch { state.failed = true; render(); }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
