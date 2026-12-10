# リポジトリの形

> 形の正本はカタログの `TEMPLATE.md`（「リポジトリの形」「各トピックの置き場所」）。ここは作業の控え。食い違ったら TEMPLATE.md に従う。`sql/cleanup.sql` と `data/README.md` も置く（CONTRIBUTING.md の 7）。

1 パック = 1 リポジトリ `<owner>/sfguide-<name>`（公開。`<owner>` は使う人の GitHub アカウント）。GitHub Pages は `main` の `/docs`。

```
sfguide-<name>/
├── README.md          # 日本語。assets/README.template.md から起こす
├── LIVE_SETUP.md      # 元のデモの README（Live 版のセットアップ）。リンク先は guide/ に直す
├── LICENSE            # 元のライセンス。元に無ければ Apache 2.0
├── LEGAL.md           # 元にあれば
├── .gitignore
├── docs/              # GitHub Pages
│   ├── index.html     #   説明ページ（assets/pack-page.html から）
│   ├── 404.html       #   build:try が作る（ディープリンクの受け口）
│   ├── .nojekyll      #   build:try が作る
│   ├── images/        #   スクリーンショット 1440x900 JPEG
│   └── try/           #   サンプル版の静的ビルド（build:try が作る。commit する）
├── guide/             # 元のデモの docs/（Pages と衝突するので移す）
├── tools/             # Playwright の検査とスクリーンショット（assets/tools/ から）
├── sample-data/       # サンプルのデータを作る（方式 B・C で必要なら）
└── <元のアプリ>/      # 元のディレクトリ名のまま（hr-app-v2/、app/ など）
    ├── src/sample/ か lib/sample/   # サンプル版の部品
    └── scripts/build-try.mjs ほか
```

## 元のコードの扱い

- **元のディレクトリ名・ファイル名は変えない。** 元のデモと見比べられるようにする
- 写すときは、元のリポジトリのコミットを控える（README のクレジットに書く。例 `f6cc091`）
- 変えてよいのは 3 種類だけ。どれも README のクレジットに書く
  1. 不具合の修正（Live 版でも壊れているもの）
  2. サンプル版のための最小の分岐（`SAMPLE_MODE` のときだけ動きが変わる）
  3. 社名の置き換え（社員のみのデモを公開するとき）
- 秘密情報（`.env`、接続情報、アカウント名、トークン）は持ち込まない。`git grep -i -E "password|token|secret|account"` で見る

## .gitignore

元の `.gitignore` に足す。

```
node_modules/
.venv/
__pycache__/
.env
.env.*
!.env.example
.snowflake/
**/test-results/
**/playwright-report/
sample-data/.work/
<元のアプリ>/out/
<元のアプリ>/.next/
```

元の `.gitignore` が `*.json` を除外していることがある（HR）。`package.json`・`package-lock.json`・
`tsconfig.json`・`components.json` を `!` で戻す。

## tools/

このスキルの `<skill>/assets/tools/` を写し、`pack.config.mjs` を書き換える（`<skill>` はスキルを呼んだときに示される
フォルダ）。`serve-pages.mjs` も `<skill>/scripts/` から写す（clone した人が手元で同じ確認をできるように）。

```bash
cp <skill>/assets/tools/* <repo>/tools/
cp <skill>/scripts/serve-pages.mjs <repo>/tools/
cd <repo>/tools && npm install   # playwright 1.65.2。ブラウザが無ければ npx playwright install chromium
```

`package.json` の `serve` の `REPO_NAME` を置き換える。

## commit

- 最初の commit は 1 つにまとめる（HR: `Add HR Intelligence, an HR evaluation, attrition and transfer example with a browser-only sample mode`）
- `docs/try/` は commit する（Pages が配る）。DB のアーカイブなどは 1 ファイル 50MB 未満
  （GitHub は 50MB で警告、100MB で拒否）
- 使い捨てのスクリプト（`*.tmp.mjs` など）は commit しない。`git status --short` と
  `git ls-files | grep -i tmp` で見る（HR で 2 つ紛れ込んだ）
- メッセージは英語。何をなぜ変えたかを書く。末尾に CoCo の 2 行を付ける
