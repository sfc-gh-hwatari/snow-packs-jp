# 公開する

**push の前に必ず止まって、ユーザーの了承を得る。** パックのリポジトリも GitHub Pages もカタログも一般公開。
`<owner>` は使う人の GitHub アカウント（またはその人が属する組織）、`<repo>` は `sfguide-<name>`。

## gh のアカウント

```bash
gh auth status          # どのアカウントで操作するか
gh auth switch          # 複数でログインしていて、違うアカウントが選ばれているとき
```

push や `gh api` が 403 になったら、書き込めないアカウントが選ばれている。切り替えるか、
`GH_TOKEN="$(gh auth token --user <アカウント>)"` を付けて実行する。

## 1. パックのリポジトリを作って push

```bash
cd <repo>
git status --short
git ls-files | grep -i -E "tmp|scratch|\.env$"      # 余計なものが無いこと（何も出なければよい）
gh repo create <owner>/<repo> --public --source . --remote origin --push \
  --description "<英語の 1 文。例: HR evaluation, attrition and transfer example with a browser-only sample mode>" \
  --homepage "https://<owner>.github.io/<repo>/"
```

## 2. GitHub Pages を有効にする

```bash
gh api -X POST repos/<owner>/<repo>/pages -f "source[branch]=main" -f "source[path]=/docs"
gh api repos/<owner>/<repo>/pages/builds/latest --jq .status     # built になるまで待つ（1〜3 分）
curl -s -o /dev/null -w "%{http_code}\n" "https://<owner>.github.io/<repo>/?v=$(date +%s)"   # 200
```

API で有効にできないときは、リポジトリの Settings → Pages で `main` と `/docs` を選ぶ。
2 回目からの push は、自動でビルドされる。存在しない URL は 404 になり、中身は `docs/404.html`。

## 3. 本番の URL で検査する

```bash
node <カタログ>/scripts/check-pack.mjs <id> --deep=/<repo>/try/<奥の画面>/   # 画面ごとの URL が無いなら --no-deep
cd <repo>/tools && BASE_URL=https://<owner>.github.io/<repo>/try/ node smoke.mjs
cd <repo>/tools && BASE_URL=https://<owner>.github.io/<repo>/try/ node deeplink.mjs
```

`check-pack.mjs` は `packs.json` の項目を読むので、手順 4 の項目を手元のカタログに書いてから回す。
GitHub Pages は最大 10 分ほど古い内容を返すことがある。`?v=<時刻>` を付けて確かめる。

## 4. カタログに載せる

カタログのリポジトリ（`<カタログ>`）で行う。**変えるのは `packs.json` と `assets/packs/<id>-*.jpg` だけ。**

```bash
cd <カタログ>
git status --short                                   # 自分のものでない変更があれば触らない
node scripts/card-images.mjs <repo>/docs/images <id> <画像名1> <画像名2> ...
# packs.json の末尾に 1 件追記する（CONTRIBUTING.md の「10. カタログの項目」）
node scripts/check-catalog.mjs --online
node scripts/check-pack.mjs <id> --deep=/<repo>/try/<奥の画面>/
git status --short                                   # packs.json と assets/packs/<id>-*.jpg だけであること
```

確認の一覧（`.github/pull_request_template.md` の項目）を埋めて、検査の結果と一緒にユーザーに見せる。
了承を得てから出す。

- push の権限があるとき

  ```bash
  git add packs.json assets/packs/<id>-*.jpg
  git commit -F <作業用のフォルダ>/commit.txt   # メッセージは英語。write ツールで書く
  git pull --rebase && node scripts/check-catalog.mjs --online
  git push origin main
  ```

  `packs.json` がぶつかったら、両方の項目を残して直し、`git add packs.json && git rebase --continue` のあと検査し直す。
- push の権限が無いとき: fork のブランチ `pack/<id>` を push し、
  `gh pr create --repo sfc-gh-hwatari/snow-packs-jp --title "List <パック名>" --body-file <本文>` で PR を出す

メッセージの例: `List HR Intelligence (HR evaluation, attrition and transfer) with its browser-only sample`。
**force push はしない。**

## 5. 公開後の確認

`references/verification.md` の「6. 公開後」を本番の URL で行う。カタログは
`https://sfc-gh-hwatari.github.io/snow-packs-jp/?pack=<id>&v=<時刻>` で、カード・詳細・画像・Try it・View pack・
View code を確かめる。

## 直すとき（公開済みのパック）

- サンプル版: 直す → `npm run build:try` → 検査 → パックのリポジトリに push。`docs/404.html` も作り直される
- カタログの画像: `card-images.mjs` で作り直し、同じファイル名で上書きして push
- カタログの文言: `packs.json` のそのパックの項目だけ直す。`check-catalog.mjs` と `check-pack.mjs` を通してから push
- カタログが表示されなくなったら: 原因の commit を `git revert` して push する（force push はしない）
