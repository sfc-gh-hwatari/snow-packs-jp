# サンプル版の作り方

サンプル版 = 元のアプリの画面を、Snowflake にもサーバーにもつながずに、GitHub Pages の静的ファイルだけで
動かしたもの。**画面のコードはできるだけ元のまま**にし、データの出どころだけを差し替える。

前例の 3 パックは公開リポジトリにある。下で「HR の…」などと書いたファイルは、clone して写す。

- A（Lumenswell）: https://github.com/sfc-gh-hwatari/sfguide-lumenswell-activation-hub
- B（HR Intelligence）: https://github.com/sfc-gh-hwatari/sfguide-hr-intelligence
- C（ShelfSight）: https://github.com/sfc-gh-hwatari/sfguide-shelfsight-retail-analytics

## 方式を選ぶ

| 見るところ | A. 合成 API | B. 元の API をブラウザで | C. 1 から作る |
| --- | --- | --- | --- |
| API ルートの数 | 〜40 本 | 何本でも（HR は 74 本） | なし |
| DB | Snowflake SQL | Postgres（node-postgres） | なし |
| データ | SQL の `GENERATOR` などを JS で書き直す | 元の生成スクリプトをそのまま流す | 自分で生成スクリプトを書く |
| 画面の遷移 | 状態だけ（URL が変わらない）なら楽 | App Router の複数ページ → 自前のルーター | 静的 export でページごとに HTML |
| 手間の中心 | `api.ts` で各 API の返り値を再現 | shim と DB のビルド | 画面とエンジン全部 |
| 前例 | Lumenswell | HR Intelligence | ShelfSight |

迷ったら API を 3 本選び、返り値を作る手間を見積もって比べる。Snowflake 方言の SQL（`QUALIFY`、
`FLATTEN`、`OBJECT_CONSTRUCT`、Cortex 関数）が多いと B は使えない（PGlite は Postgres）。

## どの方式でも共通

### ビルドの切り替え

`NEXT_PUBLIC_SAMPLE_MODE=1` のときだけサンプル版の設定にする。Live 版の設定は触らない。

```ts
// next.config.ts（HR）
const sample = process.env.NEXT_PUBLIC_SAMPLE_MODE === "1";
const nextConfig: NextConfig = sample
  ? {
      output: "export",
      basePath: "/sfguide-<name>/try",
      trailingSlash: true,
      // Two entries: with a single one, the webpack app loader receives a string (Next.js 16.4).
      pageExtensions: ["sample.tsx", "sample.ts"],
      images: { unoptimized: true },
      devIndicators: false,
      // B のときは webpack(config) で shim に差し替える（下）
    }
  : { /* 元の設定のまま */ };
```

- `pageExtensions` を `sample.*` にすると、`route.ts` と元の `page.tsx` はビルドから外れる。
  サンプル版の入口は `app/page.sample.tsx`（と必要なら `app/layout.sample.tsx`）だけ
- `package.json` に 2 つ足す:

```json
"dev:sample": "NEXT_PUBLIC_SAMPLE_MODE=1 next dev --webpack",
"build:try": "node scripts/build-try.mjs"
```

### build-try.mjs

HR の `hr-app-v2/scripts/build-try.mjs` を写す。やることは 5 つ。

1. （B のみ）`prepare-sample.mjs`
2. `next build`（B は `--webpack`）を `NEXT_PUBLIC_SAMPLE_MODE=1` で
3. `out/` を `../docs/try/` に写す
4. `node scripts/write-404.mjs` で `docs/404.html` を作る
5. `docs/.nojekyll` を置く（`_next/` を Jekyll に消されないように）

### docs/404.html（ディープリンク）

GitHub Pages は、存在しないパスに**公開フォルダ直下の `404.html`** を返す（ステータスは 404 のまま）。
サブフォルダの `docs/try/404.html` は使われない。

- **URL で画面が変わるアプリ（B、App Router の SPA）**: `docs/404.html` = サンプル版の `index.html` に、
  `/try/` の外なら説明ページへ送る 1 行を足したもの。ルーターが URL を読んでその画面を開く
- **URL が変わらない（A）か、ページごとに HTML がある（C）**: `/try/` の下なら `try/` へ、外なら説明ページへ送るだけ

どちらもこのスキルの `<skill>/scripts/write-404.mjs` を、アプリの `scripts/` に写して使う。

```bash
node scripts/write-404.mjs ../docs sfguide-<name> --app   # B
node scripts/write-404.mjs ../docs sfguide-<name>         # A・C
```

### 定数は 1 か所に

```ts
// src/sample/config.ts（HR）
export const SAMPLE_MODE = process.env.NEXT_PUBLIC_SAMPLE_MODE === "1";
export const BASE_PATH = SAMPLE_MODE ? "/sfguide-<name>/try" : "";
export const PACK_PAGE = "https://<owner>.github.io/sfguide-<name>/";
export const asset = (p: string) => BASE_PATH + p;
// データの最終日。「今日」から数える既定値はこれに置き換える（空の画面を防ぐ）
export const SAMPLE_TODAY = new Date(2025, 11, 1);
export const periodBase = () => (SAMPLE_MODE ? SAMPLE_TODAY : new Date());
```

`public/` の画像などを `/xxx.png` と書いている箇所は `basePath` が付かないので、`asset()` を通す。

### 画面に出すもの

- **サンプル版の案内**: サイドバーの下かヘッダーの帯に、「サンプル版（ブラウザ内で動作）」「データは架空、
  AI の出力はサンプル」「再読み込みで初期状態に戻ります」「説明ページ」へのリンク。
  HR は `src/sample/SampleNotice.tsx`、Lumenswell は `components/sample-banner.tsx`
- **【サンプル】**: AI・Cortex の応答の先頭に付ける。グラフや表の数字はデータから計算する
- **起動画面**（DB を読み込むなら）: 進み具合（MB）と、データが架空であることの一言。HR の `BootScreen.tsx`
- **ログイン画面の表記**: パスワードのないデモ用の簡易認証であることを書く

### 見た目（「UI も綺麗に」）

カタログでは画面がいちばんに見られる。サンプル版だけに効く CSS で整える（Live 版の CSS は変えない）。

- HR の `src/sample/theme.css`: shadcn の中立色を Snowflake の青に寄せ、カードとサイドバーに薄い影
- ブランドマーク（SVG）を作り、起動画面・サイドバー・説明ページ・favicon で同じものを使う
- スクリーンショットを撮って目で見る。崩れ・空の枠・英語のエラー・NaN・0% の並びがないか

## A. 合成 API（Lumenswell）

写すもの: `app/lib/sample/{install,api,data,rng,texts}.ts`、`app/lib/hosted.ts`、`components/sample-banner.tsx`

- `install.ts`: 同じオリジンの `fetch` を横取りして `handleApi(method, url, body)` に渡す。
  返り値が無ければ元の `fetch` に流す。AI 系の API は 0.7〜1.2 秒待たせる（読み込み中の表示を見せるため）
- `api.ts`: ルートごとに、Live 版と同じ形（Snowflake の大文字の列名）の JSON を返す。
  元の SQL の計算（集計・丸め・並び順）を JS で書き直す。`ROUND` は四捨五入（`rng.ts` の `round`）
- `data.ts`: 元の `sql/*.sql` のデータ生成を、`rng.ts` の固定シード（mulberry32）で再現する。
  `TODAY` を固定する
- `texts.ts`: AI の出力（文面・要約・回答）。入力に応じて差し替える部分だけ関数にする
- 入口: 画面の最上位のコンポーネントの先頭で `import "@/lib/sample/install"`（データ取得より前に入れる）

## B. 元の API をブラウザで動かす（HR）

写すもの: `hr-app-v2/src/sample/` 一式と `hr-app-v2/scripts/{gen-sample-routes,prepare-sample,build-try,write-404}.mjs`

| ファイル | そのまま使える | 書き換える |
| --- | --- | --- |
| `db.ts` | PGlite の起動・待ち行列・複数文の扱い・時刻の読み方 | アーカイブのファイル名 |
| `cookies.ts`、`shims/next-server.ts`、`shims/next-headers.ts`、`shims/next-link.tsx`、`shims/next-navigation.ts` | 全部 | — |
| `router.tsx` | 全部（App Router の `useRouter`・`usePathname`・`useSearchParams`・`useParams`・`Link`） | — |
| `api.ts` | ルートの照合・`middleware` の実行 | 自前で答える API（HR は `/api/agent`） |
| `install.ts` | `fetch` と `window.open` の横取り | — |
| `shims/postgres.ts` | `pgQuery`・`pool.connect` | 元の `@/lib/postgres` の export に合わせる |
| `shims/sf-client.ts` | 形 | Cortex の呼び方とテーブル名の読み替え |
| `shims/session.ts`、`shims/data-path.ts` | — | 元のセッション・分岐に合わせて作る |
| `screens.tsx` | 照合 | 画面の一覧（`src/app/**/page.tsx`） |
| `SampleApp.tsx`、`BootScreen.tsx`、`SampleNotice.tsx`、`theme.css` | 形 | 名前・件数・レイアウト |
| `ai.ts`、`agent.ts`、`search.ts`、`access-log.ts` | — | パックごとに書く（AI のサンプル応答） |

### shim への差し替え（next.config.ts）

```ts
const SRC = path.resolve("src") + path.sep;
const SAMPLE = path.resolve("src/sample") + path.sep;
const shim = (f: string) => path.resolve("src/sample/shims", f);
const SWAPS: Record<string, string> = {
  "@/lib/postgres": shim("postgres.ts"),
  "@/lib/sf-client": shim("sf-client.ts"),
  "next/server": shim("next-server.ts"),
  "next/headers": shim("next-headers.ts"),
  "next/navigation": shim("next-navigation.ts"),
  "next/link": shim("next-link.tsx"),
};
// sample 側の設定に:
webpack(config, { webpack }) {
  config.plugins.push(new webpack.NormalModuleReplacementPlugin(/.*/, (resource) => {
    const target = SWAPS[resource.request];
    const issuer = resource.contextInfo?.issuer ?? "";
    if (target && issuer.startsWith(SRC) && !issuer.startsWith(SAMPLE)) resource.request = target;
  }));
  return config;
},
```

**Turbopack ではできない**（`next/link`・`next/navigation` を alias させない）。`dev:sample` も `--webpack`。

### PGlite の読み込み

- `@electric-sql/pglite` はアプリと `sample-data/` で**同じ版に固定**（HR は 0.6.1）
- `prepare-sample.mjs` が `node_modules/@electric-sql/pglite/dist` の `index.js`・`chunk-*.js`・`*.wasm`・
  `pglite.data` を `public/sample/pglite/` に写す。バンドラーを通さず、実行時に
  `new Function("u", "return import(u)")` で読む（webpack が WASM を壊さないように）
- DB は `dumpDataDir("gzip")` で作ったアーカイブを `PGlite.create({ loadDataDir: blob })` で開く

### DB を作る（sample-data/build.mjs）

HR の `sample-data/build.mjs` を写して、手順 1 の中身を元のデモの手順に合わせる。

1. **元の手順をそのまま流す**: 作業用 DB（`.work/pgdata`）を `PGLiteSocketServer` で 127.0.0.1:55432 に出し、
   元の SQL と生成スクリプトを README の順に実行する。元のスクリプトは書き換えない。Python は
   `run_original.py` が読み込んで `CONN_PARAMS["sslmode"]` だけ `disable` にしてから `main()` を呼び、
   Node の pg は `node -r ./no-ssl.cjs` で `ssl: false` にする（ローカルのサーバーに TLS はない）。
   子プロセスは `spawn` を await する（サーバーが同じプロセスにいるので `spawnSync` だと固まる）
2. **Snowflake 側の結果を作る**: ML の予測などは、元の特徴量 SQL とラベル式を Postgres に移して手元で学習する
   （HR の `build_ml_results.py`）。時間で区切る。合わなければ「サンプルデータで学習したもの」と書いて先へ
3. **配る DB**: 新しい PGlite（`wal_level = minimal`、`wal_skip_threshold = 0`）に、1 つのトランザクションで
   外部キー → 主キー・索引を落とす → `TRUNCATE` → `COPY … FROM '/dev/blob' WITH (FREEZE)` → 主キー → 外部キー・索引を作り直す →
   シーケンスを合わせる。`ANALYZE`・`CHECKPOINT` のあと `dumpDataDir("gzip")`

画面が読まない大きなテーブルは空にしてよい（HR は ML の入力 3 表）。README にそう書く。
アーカイブは 25MB 程度までを目安にし、それ以上削るのに 20 分以上かけない。

### Cortex のサンプル応答（ai.ts）

- プロンプトに入った値（氏名・数値・要因）を正規表現で取り出し、決まった型の文面に流し込む
- 返す形は元の API が `JSON.parse` するなら JSON。採点などの数値はプロンプトの内容から決まるようにし、
  同じ入力に同じ答えを返す
- 先頭に【サンプル】を付ける
- 「部署ごとの社員数」のような定型の質問は、SQL をブラウザ内の DB で実行して表で返す（HR の `agent.ts`）

## C. 1 から作る（ShelfSight）

- 生成スクリプト（`scripts/generate-data.mjs`、固定シード）で `public/data/` にマスタ（`masters.json`）と
  取引（`tx.bin`、列ごとの配列）を書き出す。サンプルの 1 レシートを `WEIGHT`（320）件分として数え、
  ファイルを小さくしたまま地域チェーンの規模に見せる
- 計算はブラウザのエンジン（`lib/sample-engine.ts`）がレシートを走査して行う。Live 版で Semantic View に
  置き換える前提で、指標の定義を 1 か所にまとめる
- 自然言語の質問（Ask）は、用意した質問の一覧（`lib/ask.ts` の `QUESTIONS`）にキーワードで当てはめ、
  文面は事前に書き、数字はエンジンで計算する。Live 版が流す SQL も添える。【サンプル】を付ける
- 静的ビルドは `npm run build:example`（`scripts/build-hosted-example.mjs`）。画面ごとに HTML が出るので
  `write-404.mjs` は `--app` なしでよい
- 説明ページの数字は `scripts/check-figures.mjs` で、Ask の答えは `scripts/check-ask.mjs` で確かめる
