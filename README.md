# 写真単語リング

単語帳のページを撮るだけで、英単語・日本語訳・パラフレーズ・例文がそろった自分専用の単語帳を作り、間隔反復で復習できるPWAです。

**デモ:** https://kentedobor.github.io/wordring/
APIキーがなくても、最初の画面の「サンプルで試す」から一覧・検索・テスト・写真の読み取りまで体験できます。

![test](https://github.com/kentedobor/wordring/actions/workflows/test.yml/badge.svg)

| 単語表 | 三択テスト | 写真の読み取り | 今日の復習 |
|---|---|---|---|
| ![単語表](docs/list.png) | ![三択テスト](docs/quiz.png) | ![写真の読み取り](docs/photo-review.png) | ![今日の復習](docs/review-queue.png) |

---

## 作った理由

IELTSの勉強で紙の単語帳を使っていますが、通勤の満員電車では本を開けず、せっかくのスキマ時間に単語を覚えられませんでした。

スマホなら片手で使えますが、単語帳の内容をアプリに打ち込み直すのは、数百語になると続きません。そこで「単語帳のページを撮るだけで、スマホで使える単語帳になる」アプリを作りました。

- 撮るだけで、英単語と訳を読み取って登録
- 満員電車でも片手で答えられる三択テスト
- 電波の届きにくい地下鉄でも使えるオフライン対応
- IELTSのライティングとスピーキングで求められる言い換え（パラフレーズ）と例文を自動で追加

そこで「撮るだけで入力が終わり、言い換えと例文まで付いて、忘れたころに出題される」単語帳を作りました。

## 主な機能

- **写真から読み取り:** 複数枚をまとめて選べます。読み取った単語は、保存前に確認・修正できます。
- **単語表:** 見出しと英単語の列を固定したスプレッドシート形式です。読み上げボタン付き。
- **検索:** 英語・日本語のどちらでも引けます。全角半角・大文字小文字・ひらがなカタカナの違いは区別しません。
- **三択テスト:** 日本語訳を見て英単語を選びます。解答後に、パラフレーズと例文を表示します。
- **間隔反復:** 正解するたびに次の復習日を延ばし、間違えた単語は翌日に戻します。
- **オフライン対応:** ホーム画面に追加すると、通信なしでも一覧とテストが使えます。
- **データの書き出しと読み込み:** 機種変更に備えて、JSONで持ち運べます。

## 設計で考えたこと

### 1. サーバーを持たない

単語は端末のIndexedDBにだけ保存し、バックエンドは作っていません。

- **理由:** 個人の学習記録を預からずに済み、運用コストもかからないためです。GitHub Pagesに置くだけで動きます。
- **トレードオフ:** 端末間で同期できないので、代わりにJSONの書き出しと読み込みを用意しました。読み込みでは、同じ単語の学習記録を残したまま並び順だけを合わせます。

### 2. APIキーは利用者の端末に置く

写真の読み取りには、利用者自身のClaude APIキーを使います。キーは端末のlocalStorageにだけ保存し、`api.anthropic.com` 以外には送りません。

- **注意点:** ブラウザから直接APIを呼ぶため、キーが端末の中に存在します。そのため、Claude Consoleで利用上限を設定することを案内しています。
- **本番で多くの人に使ってもらうなら:** 中継サーバーでキーを持ち、利用者ごとに回数を制限する構成に変えます。

### 3. 読み落としを減らす

最初の版では、1ページ40語のうち25語しか取れないことがありました。原因を切り分けて、次の5つで対策しました。

| 原因 | 対策 |
|---|---|
| 1回の読み取りに25語の上限を設けていた | 上限をなくし、ページの語をすべて書き出すよう指示を変更 |
| ページ全体を縮小すると、小さい文字が読みにくい | 長辺1600pxを超える写真は、重なりを持たせて2分割して送る |
| 「単語の書き出し」と「例文作り」を一度に頼むと、出力が重くなる | 1回目は単語だけを書き出し、2回目に25語ずつ並列で例文などを作る |
| 抜けに気づけない | 単語帳の印刷番号を読み取り、欠番を確認画面に表示する（`findGaps`） |
| 同じページを撮り直すと重複する | 登録済みの単語は保存から除き、件数を表示する |

### 4. 三択の誤答が「実は正解」にならないようにする

パラフレーズや同じ訳を持つ単語を誤答に混ぜると、正解が2つある問題になります。`makeChoices` では、これらを誤答の候補から外しています。誤答は「綴りの似た語1つ＋自分の単語帳の語」で作り、足りないときだけ組み込みの語で補います。

### 5. 間隔反復（ライトナー方式）

各単語は箱0〜5のどこかに入っています。正解すると1つ上の箱に移り、次の復習まで 1 → 3 → 7 → 14 → 30日 と間隔が延びます。間違えると箱1に戻り、翌日に再出題されます。

出題順は「復習日を過ぎた単語」「まだ解いていない単語」「間違いの多い単語」の順です。ルールは純粋関数（`schedule` / `pickForQuiz`）にまとめ、テストで確認しています。

### 6. 見た目：自分で蛍光ペンを引いた単語帳

画面には、紙・インクの黒・蛍光ペンの黄色の3色だけを使っています。正解すると選んだ単語に蛍光ペンが引かれ、不正解は赤ペンの取り消し線で示します。

- **書体:** 日本語は教科書にも使われるBIZ UDPゴシック、英単語は辞書のようなセリフ体（Newsreader）です。
- **ダークモード:** 端末の設定に合わせて切り替わります。蛍光ペンの上の文字は、どちらのテーマでも読めるよう色を分けています。
- **アクセシビリティ:** 正誤は色だけでなく、取り消し線と読み上げ用のラベルでも伝えます。キーボードの1〜3キーで解答でき、動きを減らす設定ではアニメーションを止めます。

## 技術構成

ビルドツールを使わない、素のJavaScript（ES Modules）です。依存パッケージはありません。

```
index.html          画面の骨組み
app.js              画面描画とイベント処理
src/core.js         テスト対象の純粋関数（検索、三択、間隔反復、欠番検出など）
src/store.js        IndexedDBへの保存
src/claude.js       Claude APIの呼び出しとプロンプト
src/demo.js         お試し用のサンプルデータ
sw.js               オフライン用のService Worker
tests/core.test.js  ユニットテスト（node:test）
```

## 動かし方

```bash
npm start        # http://localhost:8000 で開く（Python 3が必要）
npm test         # ユニットテスト（Node.js 20以上）
```

GitHubにpushすると、GitHub Actionsで自動的にテストが走ります。

### GitHub Pagesで公開する

1. Settings > Pages で、Source を「Deploy from a branch」、Branch を `main` と `/ (root)` にします。
2. ファイルを変えたら、`sw.js` の `VERSION` も上げてください。インストール済みのアプリが更新を受け取れるようにするためです。

## 今後やりたいこと

- 端末間の同期（ログインなしで共有できる仕組みを検討中）
- TypeScriptへの移行と、主要な画面遷移のE2Eテスト
- APIキーを持たずに使える中継サーバー
- 発音記号と、間違えやすい単語どうしの比較表示

---

## English summary

**Photo Vocabulary Ring** is an offline-first PWA that turns a photo of a printed wordbook into a personal deck with translations, paraphrases and example sentences, then schedules reviews with a Leitner spaced-repetition system.

- No backend: words stay in IndexedDB on the device; the learner's own Claude API key is used only for reading photos.
- Reading accuracy: overlapping image tiles, a two-pass prompt (extract words, then enrich in parallel batches of 25) and gap detection from printed entry numbers.
- Quiz design: paraphrases and same-meaning words are excluded from wrong answers so every question has exactly one right answer.
- Vanilla JS with ES modules, no build step; pure logic is unit-tested with `node:test` and runs in GitHub Actions.
- Try it without an API key via "サンプルで試す" (Try the sample) on the first screen.
