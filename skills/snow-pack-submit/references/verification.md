# 確かめ方

「動いた」と言う前に、ここの検査を全部通す。`try/404.html` が効いていないのに気づかず公開したことがある
（`npx serve` で見ていたため。GitHub Pages と 404 の扱いが違う）。

## 準備

```bash
cd <repo>/<app-dir> && npm run build:try                       # docs/try と docs/404.html
node <repo>/tools/serve-pages.mjs <repo>/docs <repo-name> 4390   # run_in_background で
cd <repo>/tools && npm install                                  # 初回だけ。ブラウザが無ければ npx playwright install chromium
```

- ポートは 4390 など。使われていたら別の番号にする
- 開発中は `npm run dev:sample` でもよいが、**最後は必ず `build:try` の成果物を `serve-pages.mjs` で見る**

## 1. 全画面 × 全ロール（smoke.mjs）

```bash
cd <repo>/tools && node smoke.mjs > <作業用のフォルダ>/smoke.txt 2>&1   # run_in_background で。22 画面で約 2 分
```

`pack.config.mjs` の `users[].screens` を、ナビゲーションの表記どおりに全部書く。
各画面で次を数え、1 つでもあれば NG。

- `pageerror`（React の例外など）と `console.error`（方式 B は API ハンドラーの例外もここに出る）
- 4xx・5xx の応答（chunk・画像・DB のアーカイブの取りこぼし）
- 画面の文字列に `errorText`（「エラーが発生」「Failed to」「NaN」「Invalid Date」など）
- 文字数が `minChars` 未満（空の画面）

`all screens clean` になったら、`/tmp/<repo>-smoke/` のスクリーンショットを何枚か read で開いて見る。
文字数が足りていても、表が空・グラフが空・全部 0 ということがある（HR の評価期間がそうだった）。

## 2. AI と書き込みの流れ

パックごとに書く（HR は `tools/interact.mjs`）。`capture-screenshots.mjs` の `shots[].run` に入れてもよい。

- AI のボタンを押して、【サンプル】の応答が出る。応答の中の名前・数字が画面のデータと合っている
- 保存・提出・承認・確定が、一覧や件数に反映される
- CSV のダウンロードが落ちてくる
- 再読み込みで初期状態に戻る（サンプル版の案内の「初期化」ボタンも）

## 3. ディープリンク（deeplink.mjs）

```bash
node deeplink.mjs
```

`pack.config.mjs` の `deeplinks` に、奥の画面の URL（`try/` からの相対）と、そこに出るはずの文字列を 3〜5 個。
URL を直接開いてその画面が出ることと、`try/` の外の存在しないパスが説明ページに行き着くことを見る。
URL が変わらないアプリ（方式 A）なら `deeplinks` は空にし、404 から説明ページへ行くことだけ見る。

## 4. スクリーンショット（capture-screenshots.mjs）

```bash
node capture-screenshots.mjs                 # docs/images/*.jpg
ONLY=agent,attrition node capture-screenshots.mjs
```

撮ったら全部 read で開く。直すもの: 読み込み中のまま、空の枠、ホバーの残り、
スクロールの位置ずれ、【サンプル】が写っていない AI の画面、個人名に見える実名。

## 5. 数字

説明ページ・README・カタログに書いた数字（件数・率・名前）を、データから数え直す
（HR: `sample-data/facts.mjs`、ShelfSight: `scripts/check-figures.mjs`）。画面の表示とも合わせる。

## 6. 公開後（本番の URL で）

Pages のビルドが終わったら（`references/publish.md`）、本番の URL で繰り返す。キャッシュは最大 10 分。

```bash
BASE_URL=https://<owner>.github.io/<repo>/try/ node smoke.mjs
BASE_URL=https://<owner>.github.io/<repo>/try/ node deeplink.mjs
node <カタログ>/scripts/check-catalog.mjs --online
node <カタログ>/scripts/check-pack.mjs <id> --deep=/<repo>/try/<奥の画面>/
```

カタログは `https://sfc-gh-hwatari.github.io/snow-packs-jp/?pack=<id>` で、そのパックの詳細が開くこと、
カードの画像・Try it・View pack・View code が正しいことを、Agentic Browser かスクリーンショットで見る。

## 報告の形

検査ごとに 1 行で、数字を付ける。通らなかったものは隠さない。

```
- 全画面: 22 画面 × 4 ロールでエラーなし
- ディープリンク: 4 画面とも URL から開ける（本番で確認）
- AI: 5 つの流れで【サンプル】の応答を確認
- 既知の残課題: 配置適合がほとんど 0%（元の合成ラベルによる）
```
