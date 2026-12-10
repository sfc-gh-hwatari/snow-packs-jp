# つまずき集

前のパックを作ったときに実際に起きたことと、その対処。症状から引く。

## Next.js のビルド

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| `next/link`・`next/navigation` の差し替えが効かない | Turbopack は Next 自身のモジュールを alias させない | サンプル版は `next build --webpack` / `next dev --webpack` |
| `pageExtensions.flatMap is not a function` で落ちる | `pageExtensions` が 1 つだと webpack のローダーに文字列で渡る（Next 16.4） | `["sample.tsx", "sample.ts"]` と 2 つ書く |
| shim が自分自身や Next の内部まで差し替えて壊れる | 置き換えの対象を絞っていない | `NormalModuleReplacementPlugin` で、import 元が `src/` かつ `src/sample/` の外のときだけ置き換える |
| `export const dynamic = "force-dynamic"` で export が落ちる | 静的 export では使えない | サンプル用の `page.sample.tsx` を別に置く |
| `/` が 404、chunk の URL がずれる | 親ディレクトリの lockfile で Turbopack がルートを取り違える | `turbopack.root` と `outputFileTracingRoot` を `__dirname` に固定する |
| recharts の要素が描かれない | recharts は `<>…</>` の中の子を無視する | 配列で渡す |
| `AGENTS.md` が勝手に増える | `next dev` が書き足す | そのまま commit してよい |

## サンプル版の動き

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| 奥の画面で再読み込みすると GitHub の「Page not found」 | Pages が使う 404 ページは公開フォルダ直下の `docs/404.html` だけ | `build:try` の最後に `scripts/write-404.mjs` で `docs/404.html` を作る |
| 期間などを選ぶ画面が空 | 期間の既定値が「今日」から計算され、データの範囲外 | 基準日を固定する（`SAMPLE_TODAY`・`periodBase()`） |
| 時刻が 9 時間ずれる | PGlite は `TIMESTAMP` をブラウザの時間帯で読む。元は UTC のサーバー | `parsers` で OID 1114・1184 を UTC として読む |
| 複数文の SQL が `multiple commands` で落ちる | node-postgres は引数なしの SQL を simple protocol で送る | 引数がなければ `exec` に切り替える |
| トランザクションの途中に別の要求が割り込む | PGlite は接続が 1 本 | `pool.connect()` が `release()` まで待ち行列を握る |
| 確率が 1.00 と出る（ほかの画面では 99.6%） | 元の表示の不統一 | 同じ値は同じ書式に揃える。スクリーンショットを目で見て探す |
| AI の文面がデータと食い違う | ルールで作る応答の条件の書き漏れ | プロンプトに入った数字から文面を組み立てる。言い切らない |
| CSV のダウンロードが 404 | `window.open("/api/...")` は `fetch` の横取りを通らない | `window.open` も横取りして Blob で落とす |
| 検査では全画面合格なのに、開いていない画面がある | 閉じたグループの中のリンクが見つからず、直前の画面をもう一度検査していた | `tools/smoke.mjs` はリンクが無ければ NG。グループを開く処理は `pack.config.mjs` の `open()` に書く |
| `npx serve` では動くのに本番で 404 | `npx serve` は 404 の扱いが GitHub Pages と違う | 手元の確認は `serve-pages.mjs`（Pages と同じ 404 の扱い） |

## PGlite の DB を作る（方式 B）

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| アーカイブが 78MB（中身は 18MB） | 読み込み時の WAL、索引への挿入、ヒントビット | `wal_level=minimal`・`wal_skip_threshold=0`。同じトランザクションで外部キー → 主キー・索引を落とし、`TRUNCATE`、`COPY … WITH (FREEZE)`、索引を作り直す |
| 制約を落とすところで止まる | 主キーに外部キーがぶら下がっている | 外部キーを先に落とし、最後に付け直す |
| 子プロセスのスクリプトが応答しない | ソケットサーバーが同じプロセスにあり、`spawnSync` で塞いだ | `spawn` を await する |
| 手順の途中からやり直したいのに全部走る | 作業用 DB がメモリにしかない | 作業用 DB は `.work/pgdata` に置き、`--from=<手順>` で再利用する |
| ブラウザで「データ形式が違う」 | ビルド側とアプリ側で PGlite の版が違う | 両方の `package.json` で同じ版に固定する |
| Python の LightGBM が `libomp` で落ちる（Apple Silicon） | uv や venv が x86_64 の Python を選んだ | arm64 の Python で venv を作り直す（例 `/opt/homebrew/bin/python3 -m venv .venv`） |

## 公開

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| push・`gh api` が 403 | 書き込めないアカウントが選ばれている | `gh auth status` で確かめ、`gh auth switch` で切り替える |
| push 直後に古いページが見える | Pages の `cache-control: max-age=600` | `?v=<時刻>` を付けて確かめる。最大 10 分待つ |
| カタログの push が rejected | 先に別の人が push した | `git pull --rebase` → 検査 → push。force push はしない。自分のファイルだけ add する |
| カタログが真っ白 | `packs.json` が `validateCatalog()` に通らない | `scripts/check-catalog.mjs` で先に確かめる。壊したら `git revert` して push |
| 自分の書いていない変更が手元のファイルに混ざる | 別の人や別のセッションが、同じリポジトリを同時に触っている | 編集の前に `git status --short` と更新時刻を見る。他人の未 commit の変更があれば止まって、どちらが仕上げるかをユーザーに聞く。作業用のファイルは、名前のかぶらないフォルダに置く |
| 公式の資料のアニメーションを使いたい | — | 描き直さずにそのまま使い、出典を書く。GIF は MP4 と WebM の `<video>` にすると停止ボタンで止められる（Playwright の Chromium は H.264 を再生できないので WebM も置く） |
| Google Drive のファイルを取り込めない | Drive の MCP のダウンロードはバイナリを文字列にして壊す | ブラウザで Drive を開いて「ダウンロード」し、バイト数を Drive の表示と比べる。社員のみの素材は、公開してよいかを先に確かめる |

## シェル

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| `zsh: event not found` でコマンドが止まる | zsh が `!`（`<!--` や `!==`）を履歴展開する | `!` を含む JS・HTML はファイルに書いてから `node <file>` で流す。`node -e` やヒアドキュメントに `!` を入れない |
