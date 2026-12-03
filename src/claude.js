// Talks to the Claude Messages API straight from the browser with the learner's own key.
// There is no server: the key stays in this device's storage and is sent only to api.anthropic.com.
import { parseJsonReply } from "./core.js";

export const MODEL = "claude-sonnet-5-5";

export const READ_PROMPT = `添付は語学学習者が撮影した写真です。画像が2枚ある場合は、同じページを重なりを持たせて2分割したものなので、重なった語は1回だけ数えてください。
写真を隅から隅まで読んで、英単語を書き出してください。
- 単語帳・単語リスト・ノートの場合: 写っている見出し語と熟語を、最初から最後まで全部拾う。複数の段や列もすべて読む。省略や抜粋はしない。訳が写っていればその訳を使い、無ければ自然な日本語訳を付ける。単語に印刷された番号があれば no に入れる。
- 見出し語が無い英文のページの場合: 学習価値の高い単語を最大20語選ぶ。
- 文字が無く物が写っている場合: 写っている物の英語名を付ける。
写真に無い語を作らないこと（物の名前の場合を除く）。読めない語は省く。
次のJSONだけを返す:
{"words":[{"no":"印刷された番号。無ければ空文字","en":"英単語","ja":"日本語訳"}]}`;

export function detailPrompt(list) {
  return `英語学習用の単語カードに情報を足します。次の各語について、指定の訳の意味に合わせて作ってください。
- paraphrases: その意味で言い換えられる英語のパラフレーズを3つ（同じ品詞の語や短いフレーズ）
- distractors: その語と紛らわしいが意味の違う英単語を3つ（綴りが似た語や同じ分野の語）。paraphrases と重複させない
- example: その語をその意味で使った自然な英語の例文（10〜18語程度）
- exampleJa: 例文の日本語訳
次のJSONだけを返す: {"items":[{"en":"元の語","paraphrases":["a","b","c"],"distractors":["a","b","c"],"example":"...","exampleJa":"..."}]}

語:
${JSON.stringify(list.map((w) => ({ en: w.en, ja: w.ja })))}`;
}

/** Errors carry a `code` the views turn into a sentence: network, not_granted, rate_limited, bad_request, server, invalid_json. */
export async function callClaude(key, content, maxTokens) {
  let res;
  try {
    res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, messages: [{ role: "user", content }] }),
    });
  } catch { throw { code: "network" }; }
  if (res.status === 401 || res.status === 403) throw { code: "not_granted" };
  if (res.status === 429 || res.status === 402) throw { code: "rate_limited" };
  if (res.status === 400) {
    const b = await res.json().catch(() => ({}));
    throw { code: /credit|balance/i.test(b?.error?.message || "") ? "rate_limited" : "bad_request" };
  }
  if (!res.ok) throw { code: "server" };
  return res.json();
}

function toBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1]);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

/** Asks for JSON, optionally with photos, and returns the parsed object. */
export function createClient(getKey) {
  return {
    async json(prompt, opts = {}) {
      const images = await Promise.all((opts.images || []).map(async (b) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: await toBase64(b) } })));
      const out = await callClaude(getKey(), [...images, { type: "text", text: prompt }], 16000);
      const text = (out.content || []).filter((c) => c.type === "text").map((c) => c.text).join("");
      if (out.stop_reason === "max_tokens") throw { code: "invalid_json" };
      try { return parseJsonReply(text); } catch { throw { code: "invalid_json" }; }
    },
  };
}
