---
name: snow-pack-submit
description: Lists a pack in the Snow Packs Japan catalog (snow-packs-jp). Use when someone wants to add, submit or publish a pack to the catalog, or update an existing pack's catalog entry. Runs the catalog's checks, writes the packs.json entry and card images, walks through what has to be confirmed by a person, then pushes to main (with push access) or opens a pull request. Changes only the catalog part: packs.json and the pack's card images.
---

# パックをカタログに載せる（snow-pack-submit）

Snow Packs Japan のカタログ（`sfc-gh-hwatari/snow-packs-jp`）にパックを載せるまでを手伝う。
**決まりはカタログのリポジトリの `CONTRIBUTING.md` にある。始める前に必ず読み、このスキルに書き写さない。**
検査はリポジトリの `scripts/` を使う（誰が載せても同じ検査になるように）。

- 応答は日本語。AI コーディングエージェントは「CoCo」と書く
- **変えるのはカタログの部分だけ: `packs.json` と `assets/packs/<id>-*.jpg`。** 画面（`index.html`・`styles.css`・
  `app.js`）・検査（`scripts/`）・スキル（`skills/`）・文書は触らない。変えたいことがあれば、メンテナーへの
  相談（issue か PR）としてユーザーに伝える
- push の権限があれば `main` に push、無ければ PR。どちらも検査を通してから。**force push はしない**（他の人の変更が消える）
- カタログのリポジトリは公開。commit メッセージや PR の本文に社内の情報（社内の URL・メールアドレス・顧客名）を書かない
- 外に出る操作（push・PR の作成）の前は必ず止まって、ユーザーの了承を得る

## Step 1 — 前提を確かめる

ユーザーに次を聞くか、パックのリポジトリから読み取る。足りなければ、ここで止まって先に直してもらう。

| 確かめること | 見方 |
| --- | --- |
| パックのリポジトリが公開で、GitHub Pages が出ている | 説明ページ（`https://<owner>.github.io/<repo>/`）が 200 |
| サンプル版（Try it）があるか | `docs/try/` と `https://<owner>.github.io/<repo>/try/`。無ければ説明ページだけで載せる（Try it は出ない） |
| パック側の検査が済んでいる | サンプル版の全画面でエラーが出ない、奥の画面の URL を直接開ける。パックの `tools/`（smoke・deeplink）の結果をもらう |
| 他の人のデモが元か | 元の作者・リポジトリ・ライセンス。作者の了承を得ているか |

## Step 2 — カタログを用意する

```bash
gh auth status                                                     # 使うアカウントを確かめる
gh api repos/sfc-gh-hwatari/snow-packs-jp --jq .permissions.push  # true なら main に push、false なら fork して PR
```

- push できる: `git clone https://github.com/sfc-gh-hwatari/snow-packs-jp.git`（手元にあれば `git switch main && git pull --rebase`）
- push できない: `gh repo fork sfc-gh-hwatari/snow-packs-jp --clone` して、ブランチを作る: `git switch -c pack/<id>`
- `git status --short` を見る。自分のものでない変更があれば触らない（そのままでは commit に混ざるので、ユーザーに伝える）
- `id` は kebab-case。`sfguide-` は付けない

## Step 3 — 項目を書く

1. 画像を作る。パックの `docs/images`（1440×900）から 6〜7 枚を選ぶ。1 枚目がカードの表紙

   ```bash
   node scripts/card-images.mjs <パックのリポジトリ>/docs/images <id> <画像名1> <画像名2> ...
   ```

   作った画像は read で開いて見る（空の表・読み込み中・エラーが写っていないこと）
2. `packs.json` の末尾に 1 件追記する。キーと書き方は `CONTRIBUTING.md` の「5. カタログの項目」。
   既存の項目は並べ替えたり書き換えたりしない
   - `title`・`summary`・`tags` は説明ページから起こし、ユーザーに見せて直してもらう
   - `industry`・`outcome` は選択肢から選ぶ。迷ったらユーザーに聞く
   - `alt` は画面名と、写っている数字・要素を具体的に（画像を見て書く）

## Step 4 — 検査する

```bash
node scripts/check-catalog.mjs --online
node scripts/check-pack.mjs <id> --deep=/<リポジトリ名>/try/<奥の画面>/ [--deep=...]
#   画面ごとの URL が無い（1 枚のページで動く）サンプル版は --no-deep
```

- `--deep` には、パックの実際の画面の URL を 1〜3 個渡す（ログイン後の画面など、いちばん奥のもの）
- **NG** は直してから先へ進む。パック側の問題（説明ページ・サンプル版）なら、パックのリポジトリで直して
  Pages に出してから検査し直す
- **WARN** は直すか、「なぜ問題ないか」を commit メッセージ（PR なら本文）に書く。理由はユーザーと決める。
  迷うものはメンテナーに相談するよう勧める

## Step 5 — 人が見る項目をユーザーと確かめる

検査では見られないことを、`CONTRIBUTING.md` の「2. 公開してよいか」に沿って 1 つずつ聞く。
**ここは必ず止まる。** 答えは Step 7 の確認の一覧と、PR なら「確かめたこと」に書く。

- 実在の顧客名・個人名・実データが入っていないか。架空の社名が実在の会社とぶつからないか（`web_search` で調べる）
- 社員のみに共有されている素材を使っていないか。使うなら、持ち主に公開の了承を得たか
- 他の人のデモが元なら、作者の了承とクレジット・ライセンス
- App Runtime のユースケースとして説明できるか

## Step 6 — 手元で見る

```bash
python3 -m http.server 4391     # カタログのリポジトリで。run_in_background で動かす
```

`http://localhost:4391/?pack=<id>` を開き、カード・詳細・画像・リンク・Try it を確かめる。
カードと詳細のスクリーンショットを撮り、ユーザーに見せる（PR なら PR にも付ける）。

## Step 7 — 出す

1. 変わったファイルを確かめる。`packs.json` と `assets/packs/<id>-*.jpg` だけであること。ほかがあれば止まる

   ```bash
   git status --short
   ```

2. そのファイルだけを add して commit する: `git add packs.json assets/packs/<id>-*.jpg`
   （メッセージは英語。例: `List HR Intelligence (HR evaluation, attrition and transfer) with its browser-only sample`。
   WARN を問題なしとしたなら、その理由も本文に書く）
3. 確認の一覧をユーザーに見せる: `.github/pull_request_template.md` の項目（公開してよいか・パックの要件）を
   埋めたものと、検査の結果。**了承を得てから**次へ進む
4. 出す
   - push できるとき: 他の人の変更を取り込んでから、もう一度検査して push する

     ```bash
     git pull --rebase
     node scripts/check-catalog.mjs --online
     git push origin main
     ```

     `git pull --rebase` で `packs.json` がぶつかったら、両方の項目を残して直し、`git add packs.json &&
     git rebase --continue` のあと検査し直す
   - push できないとき: PR を出す。本文はテンプレートを埋め、検査の出力をそのまま貼る

     ```bash
     git push -u origin pack/<id>
     gh pr create --repo sfc-gh-hwatari/snow-packs-jp --title "List <パック名>" --body-file <本文のファイル>
     ```

     PR の URL をユーザーに伝える。レビューで直しを頼まれたら、同じブランチに commit して push する

## Step 8 — 本番で確かめる

- `main` に入ったら（push か merge）、`node scripts/check-catalog.mjs --online` と、本番のカタログ
  `https://sfc-gh-hwatari.github.io/snow-packs-jp/?pack=<id>&v=<時刻>` でカードと詳細を確かめる
  （GitHub Pages のキャッシュで、最大 10 分ほど古い表示が残る）
- カタログが表示されなくなったら、すぐにその commit を `git revert` して push する（force push はしない）
- 直すのはパックの持ち主。壊れたら issue で知らせが来る

## 止まる場所

| 場所 | 理由 |
| --- | --- |
| Step 1 で前提が足りないとき | パックが公開されていないと、カタログの検査が通らない |
| Step 5 | 公開してよいかは、検査では決められない |
| Step 7 でカタログ以外のファイルが変わっているとき | 載せる人が変えてよいのはカタログの部分だけ |
| Step 7 の push・PR の前 | main に入ると数分で公開される。PR も公開される |

検査・画像づくり・手元での確認の前には止まらない（何度やってもよい）。

## つまずいたとき

| 症状 | 原因と対処 |
| --- | --- |
| カタログが真っ白 | `packs.json` が `validateCatalog()` に通らない。`check-catalog.mjs` を通す |
| 奥の画面の URL が GitHub の 404 | パックの `docs/404.html` がない。GitHub Pages は公開フォルダ直下の 404.html しか使わない |
| push が 403 | 書き込めないアカウント。fork して PR を出す |
| push が rejected（non-fast-forward） | 先に別の人が push した。`git pull --rebase` → 検査 → push。force push はしない |
| `card-images.mjs` が動かない | macOS の `sips` を使う。macOS 以外では 960×600 の JPEG を別の方法で作り、`check-catalog.mjs` で寸法を確かめる |
| 本番が古いまま | GitHub Pages のキャッシュ。`?v=<時刻>` を付けて開く |
