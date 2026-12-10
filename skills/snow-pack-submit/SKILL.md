---
name: snow-pack-submit
description: Builds and lists a pack in the Snow Packs Japan catalog (snow-packs-jp). Use when someone wants to turn a demo app into a pack, add or submit a pack to the catalog, build a browser-only sample (Try it) or a Japanese pack page for one, or update an existing pack. Asks which repository to list, sizes up what is missing, builds the sample and the pack page, checks that no customer names or personal data are published, runs everything locally, and then pushes to main (with push access) or opens a pull request.
---

# パックを作ってカタログに載せる（snow-pack-submit）

Snow Packs Japan（Snowflake App Runtime のユースケースカタログ）に、デモアプリをパックにして載せるまでを
手伝う。1 パック = 1 つの公開リポジトリで、中身は 3 つ。

| 部品 | 場所 | 役割 |
| --- | --- | --- |
| サンプル版（Try it） | `docs/try/` | 元のアプリの画面を、Snowflake なしでブラウザだけで動かす静的ビルド |
| 説明ページ | `docs/index.html` | 日本語。課題・ウォークスルー・Live 版とサンプル版の違い・はじめかた・クレジット |
| カタログ掲載 | カタログの `packs.json` と `assets/packs/<id>-*.jpg` | カードと 960×600 の画像。Try it と View pack のリンク |

**決まりの正本はカタログのリポジトリの `CONTRIBUTING.md`（Must・Should・Must not）と `TEMPLATE.md`（リポジトリの形、
README・説明ページ・BUILD-GUIDE の構成、各トピックの置き場所）。始める前に両方読み、このスキルに書き写さない。**
このスキルと食い違ったら、正本に従う。新規のパックは Must を全部満たす。経過措置の対象（既存のパック）を
直すときは、新しい Must をできるだけ満たし、満たせないものを commit メッセージか PR に書く。
検査と画像づくりはカタログの `scripts/` を使う（誰が載せても同じ検査になるように）。
このスキルの `references/` と `assets/` は、作り方の控えと雛形。

- 応答は日本語。AI コーディングエージェントは「CoCo」と書く
- **カタログで変えるのは `packs.json` と `assets/packs/<id>-*.jpg` だけ。** カタログの画面（`index.html`・
  `styles.css`・`app.js`）・検査（`scripts/`）・スキル（`skills/`）・文書は触らない。変えたいことがあれば、
  メンテナーへの相談（issue か PR）としてユーザーに伝える
- **実在の顧客名・個人名・実データを見つけたら、その場で止めてユーザーに伝える**
- 外に出る操作（リポジトリの公開・push・PR の作成）の前は必ず止まって、ユーザーの了承を得る。
  **force push はしない**
- 公開リポジトリなので、commit メッセージや PR の本文にも社内の情報（社内の URL・メールアドレス・顧客名）を書かない
- 長い処理（ビルド・検査・スクリーンショット）は `run_in_background`。待つあいだに別の作業を進め、節目ごとに
  1 行で状況を伝える。黙って 10 分以上経たない
- 作業用のファイルは、名前のかぶらないフォルダ（例 `/tmp/pack-<id>/`）に置く。リポジトリに作らない

## Step 0 — どのリポジトリを載せるか聞く

**ここから始める。** `ask_user_question` で聞く。

- **どのリポジトリをカタログに載せますか？**（GitHub の URL か、手元のパス）
- 元のデモが他の人のものなら、**作者の了承を得ていますか？**（ライセンスも見る）

手元に無ければ clone する。すでにパックの形（`docs/index.html` と `docs/try/`）があるなら、Step 1 を短く済ませて
Step 4 へ進んでよい。

## Step 1 — 読んで見立てる（止まる）

リポジトリを読み、次を数える。

1. 画面の数と API ルートの数（`app/api/**/route.ts` など）
2. DB（Snowflake の SQL か、Postgres か、無し）
3. データの作り方（生成スクリプト、SQL の `GENERATOR`、実データ）
4. AI・Cortex の呼び出し箇所（`AI_COMPLETE`、Cortex Search、Agents、Analyst）
5. ライセンスと公開範囲、実在の社名・人名・顧客名があるか
6. すでにある部品（説明ページ・サンプル版・README・スクリーンショット・GitHub Pages）

`references/sample-mode.md` の判定表で方式を選ぶ（A 合成 API ／ B 元の API をブラウザで ／ C 1 から作る）。

**ここは必ず止まる。** 次を `ask_user_question` で決める。

- パック名と `id`（kebab-case。リポジトリ名は `sfguide-<name>`）
- 方式（A・B・C）と、作るもの・見込み
- App Runtime のユースケースとして説明できるか（Streamlit だけ・SQL だけのデモは、新規には載せない。
  `CONTRIBUTING.md` の「1. ユースケースを選ぶ」）
- 足りない Must（撤去の手順、最小権限のロール、README の前提条件・費用・制限、作成者の行など）の一覧と、作るか
- 名前を変えるか（架空の社名が実在の会社とぶつかるなら変える。`web_search` で確かめる）

元のデモが社員のみのリポジトリなら、公開してよいかの判断はユーザーに委ねる。

## Step 2 — パックのリポジトリを用意する

`references/repo-layout.md` の形にする。他の人のデモなら、使う人のアカウントに写す（作者の了承が前提）。

- 元のディレクトリ名・ファイル名は変えない。写したときの元のコミットを控える（クレジットに書く）
- 元の README は `LIVE_SETUP.md`、元の `docs/` は `guide/` に移す（Pages の `docs/` と衝突するため）
- `LICENSE`（元のライセンス。無ければ Apache 2.0）、元にあれば `LEGAL.md`
- `.gitignore` に `node_modules/`、`.venv/`、`sample-data/.work/`、`.env*`
- 秘密情報（接続情報・トークン・アカウント名）は持ち込まない。ローカル実行の接続先がコードの既定値に
  書かれていたら、環境変数で必ず渡す形に直す
- 顧客との打ち合わせ用のデモなら、顧客を思わせる名前（リポジトリ名・DB 名・ファイル名）と顧客向けの資料を外し、
  元のリポジトリにはリンクしない
- `sql/cleanup.sql`（セットアップで作ったものを全部消す）と、合成データの説明（`data/README.md`）が無ければ作る

GitHub のリポジトリはまだ作らない（Step 6）。

## Step 3 — 足りない部品を作る

足りないものだけ作る。`references/sample-mode.md` と `references/pack-page.md` を読む。

1. **サンプル版**（`docs/try/`、`docs/404.html`）: `NEXT_PUBLIC_SAMPLE_MODE=1` のときだけサンプル版。
   Live 版のビルドと動きは変えない。AI の出力はサンプル応答にし、画面に「【サンプル】」と出す。
   データは固定シードで毎回同じにする。画面に「サンプル版」の案内を出す
2. **検査の道具**: このスキルの `assets/tools/*` をパックの `tools/` に写し、`pack.config.mjs` を書き換える。
   `scripts/serve-pages.mjs` も `tools/` に写す
3. **スクリーンショット**: `tools/capture-screenshots.mjs` で 1440×900 の JPEG を `docs/images/` に。
   撮ったら全部 read で開いて見る
4. **説明ページ**（`docs/index.html`）: `assets/pack-page.html` を雛形にする。`{{OWNER}}` などの差し込み欄を
   埋める。必ず入れる言葉（`CONTRIBUTING.md` の「3. 説明ページ」）を入れる
5. **README**: `assets/README.template.md` を雛形にし、構成は `TEMPLATE.md` の「README の構成」に合わせる。
   **README の手順だけで手元で動く**ようにする。前提条件・作られるオブジェクト・最小権限・費用と所要時間・
   既知の制限・撤去・CoCo のプロンプト・作成者の行（`CONTRIBUTING.md` の「9. README と BUILD-GUIDE」）を入れる。
   作成者の行は説明ページのフッターと同じにする
6. **数字の確かめ**: 説明ページに書く数字は、データから数えるスクリプト（例 `scripts/facts.mjs`）で出す。
   できることは約束でなく可能性として、合成データでの結果は「このサンプルデータでは」と限定して書く
7. **BUILD-GUIDE**（Should）: 作るなら `TEMPLATE.md` の「BUILD-GUIDE の構成」。作らないなら、理由を PR か commit に書く

**全画面でエラーがゼロになったら、見た目を作り込む前に一度見せる**（URL とスクリーンショット 2〜3 枚）。
時間がかかりそうなら、説明ページとカタログを先に出してよい（`demoUrl` を省けば Try it は出ない）。

## Step 4 — 公開してよいかを確かめる（止まる）

`references/privacy-check.md` のとおり。

```bash
node <カタログ>/scripts/check-privacy.mjs <repo>
```

1. NG（パスワード・トークン・鍵）は消す
2. WARN（会社らしい名前・人名らしいもの・メール・電話番号・社内の URL）は 1 つずつ判断する。
   架空の名前は `web_search` で実在とぶつからないか調べる。問題なしとしたものは `--allow` に足して検査し直す
3. **残りをユーザーに 1 つずつ聞く**（`CONTRIBUTING.md` の「5. 公開してよいか」）。
   実在の顧客名・実データが見つかったら、ここで止める

## Step 5 — ローカルで起動して確かめる

`references/verification.md` のとおり。**手元の確認は `serve-pages.mjs`**（`npx serve` は 404 の扱いが
GitHub Pages と違い、奥の URL の不具合を見逃す）。

```bash
cd <repo>/<app-dir> && npm run build:try
node <repo>/tools/serve-pages.mjs <repo>/docs <repo-name> 4390   # run_in_background で
cd <repo>/tools && npm install                                   # 初回だけ
node smoke.mjs        # 全画面 × 全ロール。all screens clean になること
node deeplink.mjs     # 奥の画面の URL を直接開ける
node <カタログ>/scripts/check-pack.mjs <id> --page=http://localhost:4390/<repo-name>/ \
  --demo=http://localhost:4390/<repo-name>/try/ --deep=/<repo-name>/try/<奥の画面>/
```

そのあとカタログに項目を作り、手元のカタログで見る。

```bash
cd <カタログ> && git status --short      # 自分のものでない変更があれば触らない
git switch main && git pull --rebase    # push の権限が無ければ fork して pack/<id> ブランチ
node scripts/card-images.mjs <repo>/docs/images <id> <画像名1> <画像名2> ...
# packs.json の末尾に 1 件追記（CONTRIBUTING.md の「10. カタログの項目」）
node scripts/check-catalog.mjs --online
python3 -m http.server 4391             # run_in_background で。http://localhost:4391/?pack=<id>
```

カードと詳細のスクリーンショットを撮り、ユーザーに見せる。NG があれば直して、ここをやり直す。

最後に `CONTRIBUTING.md` の「12. 提出前のチェック」を 1 つずつ確かめる。Live 版をセットアップから動かして撤去する項目は、
アカウントに書き込むので、どのアカウントで行うかを先にユーザーに聞く。行わなかったら、そう報告と PR に書く。

## Step 6 — 公開する（止まる）

`references/publish.md` のとおり。**push の前に毎回止まって了承を得る。**

1. パックのリポジトリを公開（`gh repo create … --public`）して push
2. GitHub Pages を `main` / `/docs` で有効にし、ビルドが終わるのを待つ
3. 本番の URL で `check-pack.mjs`・`smoke.mjs`・`deeplink.mjs` を回す
4. カタログに出す。変わったファイルが `packs.json` とそのパックの画像だけかを確かめ、確認の一覧
   （`.github/pull_request_template.md` の項目）と検査の結果、満たしていない Should とその理由を見せてから、`main` に push
   （権限が無ければ PR）。commit メッセージにも WARN の理由と満たしていない Should を書く

## Step 7 — 本番で確かめて報告する

- 説明ページ・Try it・奥の画面の URL・カタログのカードと詳細を、本番の URL で確かめる
  （Pages のキャッシュで最大 10 分ほど古い表示が残る。`?v=<時刻>` を付ける）
- カタログが表示されなくなったら、その commit を `git revert` して push する
- 報告は短く。公開 URL 3 つ（説明ページ・Try it・カタログ）、確かめたこと、残課題
- 新しいつまずきがあれば、`references/gotchas.md` に足す PR をメンテナーに出すことを提案する

## 止まる場所

| 場所 | 理由 |
| --- | --- |
| Step 0 | どのリポジトリを載せるかは、本人しか知らない |
| Step 1 の見立て | 方式・名前・公開範囲で作業量が大きく変わる |
| Step 3 の途中経過 | 見た目を作り込む前に、方向が合っているかを見てもらう |
| Step 4 | 公開してよいかは、検査では決められない |
| 実在の顧客名・実データを見つけたとき | 公開できない。判断はユーザー |
| Step 5 でカタログ以外のファイルが変わっているとき | 載せる人が変えてよいのはカタログの部分だけ |
| Step 6 の push の前 | 公開は外に出る。`main` に入ると数分でカタログに出る |

ビルド・検査・スクリーンショットの撮り直しの前には止まらない（何度やってもよい）。

## 部品の一覧

| 場所 | 中身 |
| --- | --- |
| `references/sample-mode.md` | 方式 A・B・C の選び方と作り方、写すファイル |
| `references/repo-layout.md` | リポジトリの形、元のコードの扱い、commit |
| `references/pack-page.md` | 説明ページ・README の構成、必ず入れる言葉、文章の決まり |
| `references/verification.md` | 検査の回し方と合格の条件、報告の形 |
| `references/privacy-check.md` | 公開してよいかの確かめ方（自動の検査と人の判断） |
| `references/publish.md` | リポジトリの公開・Pages・カタログへの反映、直すとき |
| `references/gotchas.md` | 症状別のつまずき集 |
| `assets/pack-page.html`、`assets/README.template.md` | 説明ページと README の雛形 |
| `assets/tools/` | Playwright の検査（smoke・deeplink・capture）。設定は `pack.config.mjs` |
| `scripts/serve-pages.mjs` | `docs/` を GitHub Pages と同じように配る（404 の扱いも同じ） |
| `scripts/write-404.mjs` | `docs/404.html` を作る（`--app` でサンプル版そのもの） |

カタログのリポジトリ側: `CONTRIBUTING.md`（決まり）、`TEMPLATE.md`（リポジトリの形と構成）、
`.github/pull_request_template.md`（確認の一覧）、`.github/workflows/`（PR ごとと毎週の検査）、
`scripts/{check-catalog,check-pack,check-privacy,card-images}.mjs`（検査と画像づくり）。

## つまずいたとき

`references/gotchas.md` に症状別の対処がある。よく出るのは次のとおり。

| 症状 | 原因と対処 |
| --- | --- |
| 奥の画面の URL が GitHub の 404 | `docs/404.html` がない。Pages は公開フォルダ直下の 404.html しか使わない |
| `next/link`・`next/navigation` の差し替えが効かない | Turbopack は alias できない。`next build --webpack` |
| webpack で `pageExtensions.flatMap is not a function` | `pageExtensions` が 1 つ。2 つにする |
| カタログが真っ白 | `packs.json` が `validateCatalog()` に通らない。`check-catalog.mjs` を通す |
| push が 403 | 書き込めないアカウント。`gh auth status` で確かめ、`gh auth switch` で切り替える。無ければ fork して PR |
| push が rejected（non-fast-forward） | 先に別の人が push した。`git pull --rebase` → 検査 → push |
| 本番が古いまま | GitHub Pages のキャッシュ。`?v=<時刻>` を付けて開く |
