# パックのテンプレート

パックのリポジトリの形と、どのファイルに何を書くかを決めた文書です。守る決まり（Must・Should）は
[CONTRIBUTING.md](CONTRIBUTING.md) にあり、ここでは繰り返しません。

公開済みの 4 パックがこの形に沿っています。迷ったら見比べてください。

| パック | サンプル版の方式 | リポジトリ |
| --- | --- | --- |
| ShelfSight：ID-POS 分析 | 1 から作る（生成スクリプト＋ブラウザのエンジン） | [sfguide-shelfsight-retail-analytics](https://github.com/sfc-gh-hwatari/sfguide-shelfsight-retail-analytics) |
| Lumenswell Activation Hub | 合成 API（`/api/*` をブラウザで答える） | [sfguide-lumenswell-activation-hub](https://github.com/sfc-gh-hwatari/sfguide-lumenswell-activation-hub) |
| HR Intelligence | 元の API をブラウザで動かす（PGlite） | [sfguide-hr-intelligence](https://github.com/sfc-gh-hwatari/sfguide-hr-intelligence) |
| 営業ナビ | Live 版の API 応答を記録して返す | [sfguide-sales-navi](https://github.com/sfc-gh-hwatari/sfguide-sales-navi) |

サンプル版の作り方（方式の選び方と写すファイル）は、スキルの [references/sample-mode.md](skills/snow-pack-submit/references/sample-mode.md) にあります。

## リポジトリの形

```text
sfguide-<name>/
├── README.md          # 動かす：サンプル版・Live 版・作られるもの・費用・制限・撤去・作成者
├── BUILD-GUIDE.md     # 理解して合わせる：アーキテクチャ・指標・CoCo で作り直す・自社データの対応（Should）
├── LIVE_SETUP.md      # 元のデモの README（他の人のデモや既存のデモを写したとき）
├── LICENSE            # 自作なら Apache 2.0。元のデモがあれば元のライセンス
├── LEGAL.md           # 元にあれば
├── .gitignore
├── docs/              # GitHub Pages（main の /docs）
│   ├── index.html     #   説明ページ
│   ├── 404.html       #   奥の画面の URL の受け口（サンプル版のビルドが作る）
│   ├── .nojekyll
│   ├── DESIGN.md      #   配色・書体・レイアウトの方針（Should）
│   ├── images/        #   スクリーンショット 1440×900 の JPEG
│   └── try/           #   サンプル版の静的ビルド（commit する）
├── guide/             # 元のデモの docs/（Pages の docs/ とぶつかるので移す）
├── sql/               # セットアップ（番号順に実行）と cleanup.sql
├── data/              # 合成データの生成スクリプトと README.md（シード・仕込んだ筋書き）
├── tools/             # Playwright の検査とスクリーンショット（スキルの assets/tools/ から）
└── <アプリ>/          # 元のディレクトリ名のまま（app/、sales-navi/ など）
    ├── lib/sample/ か src/sample/   # サンプル版の部品
    └── scripts/build-try.mjs ほか   # サンプル版のビルド、facts（説明ページの数字を数える）
```

| ファイル | 中身 |
| --- | --- |
| `README.md` | パックを動かす人のための文書。構成は下の「README の構成」 |
| `BUILD-GUIDE.md` | しくみを理解し、自社に合わせる人のための文書。`docs/` に置かない（Pages は Markdown を表示しないため） |
| `docs/index.html` | 初めて見る人へのプレゼン。構成は下の「説明ページの構成」 |
| `docs/try/` | サンプル版。`npm run build:try` などで作り、commit する。1 ファイル 50MB 未満 |
| `sql/` | Snowflake のオブジェクトと合成データ。上から順に実行する。`cleanup.sql` で全部消せる |
| `data/README.md` | 合成データの作り方・シード・画面で見える筋書き（「12 月 3 日の約束が守られていない」など） |
| `tools/` | `smoke.mjs`・`deeplink.mjs`・`capture-screenshots.mjs` と、パックごとの設定 `pack.config.mjs`、`serve-pages.mjs` |

技術は自由です。公開済みのパックは Next.js（App Runtime の `app.yml`）で、Live 版とサンプル版が同じ画面のコードを使い、
データの出どころだけを切り替えています。

## 各トピックの置き場所は 1 か所

詳しく書くのは 1 か所だけにします。ほかの場所では、1 文とリンクにとどめます。

| トピック | 置き場所 | ほかの場所 |
| --- | --- | --- |
| 課題・場面・スクリーンショット | `docs/index.html` | README は 1〜3 文と、説明ページへのリンク |
| サンプル版を手元で動かす手順 | README | 説明ページの「はじめかた」は 3 行のコマンドだけ |
| 前提条件・Live 版の手順・作られるオブジェクト・費用と所要時間・既知の制限・撤去 | README（元の README を写したなら `LIVE_SETUP.md`） | BUILD-GUIDE と説明ページはリンクする。コマンドを写さない |
| サンプル版のしくみ（何をどう差し替えたか） | README | 説明ページの「しくみ」は Snowflake の機能ごとの表だけ |
| CoCo で自分のデータに合わせる（プロンプト 2〜3 個） | README | 説明ページに同じプロンプトを置いてよい。手順の全体は BUILD-GUIDE |
| アーキテクチャ・データの流れ・ガバナンスのしかた | BUILD-GUIDE | README は箇条書き 3〜5 個とリンク |
| 指標の定義と計算式 | BUILD-GUIDE | アプリと説明ページは値を見せ、定義は書かない |
| 合成データの作り方・シード・筋書き | `data/README.md` | BUILD-GUIDE の指標の表で筋書きの名前を挙げる |
| デザインの方針 | `docs/DESIGN.md` | — |
| クレジット（元のデモ・公開版で変えた点） | README | 説明ページは 1 段落 |
| 決まり（Must・Should）、カタログの項目 | [CONTRIBUTING.md](CONTRIBUTING.md) | — |

## README の構成

1. タイトル（`# <パック名>：<日本語の短い説明>の例`）と、太字の 1 行、2〜3 文の説明（架空の社名があれば書く）
2. リンク：説明ページ／ブラウザで試す（アカウント不要）／Live 版の手順（または元のデモ）
3. スクリーンショット 1 枚
4. 注意書き（引用ブロック。説明ページと同じ言葉：合成データ、AI の出力はサンプル、外部の製品につながないこと）
5. クレジット：元のデモ（作者・リポジトリ・コミット・ライセンス）と、公開版で変えた点（サンプル版の追加、直した不具合、
   サンプル版だけの変更、名前の変更、移したファイル）
6. 画面の表（画面／中身／Live 版で使う Snowflake の機能）とロール
7. サンプル版を手元で動かす（Node.js の版、`npm ci`、`npm run dev:sample` と URL、`npm run build:try`、`tools/serve-pages.mjs` での確認、`tools/` の検査）
8. サンプル版のしくみ（何をどう差し替えたか。ファイル名つき）と、データの作り直し方
9. Live 版
   - 前提条件（エディション・ロール・機能・確かめた版・リージョン）
   - 手順と、作られるオブジェクトの表
   - 最小権限のロールを作るブロック
   - 費用と所要時間の目安
   - 撤去（`sql/cleanup.sql` か、消すものの一覧）
10. 既知の制限
11. CoCo で自分のデータに合わせる（プロンプト 2〜3 個。全体は BUILD-GUIDE へ）
12. ディレクトリ構成
13. ライセンスと免責、最後に作成者の行

```text
作成：Hiroki Watari（Snowflake）· 最終確認：2026年12月
元のデモ：Ryu Yoshida · 公開版：Hiroki Watari（Snowflake）· 最終確認：2026年12月 · レビュー：<名前>
```

## 説明ページの構成

雛形はスキルの [assets/pack-page.html](skills/snow-pack-submit/assets/pack-page.html) です（CSS はそのまま使い、配色はパックに合わせる）。

| 順 | 部分 | 中身 |
| --- | --- | --- |
| 1 | ヘッダー | ブランドマーク・パック名・短い説明。ページ内リンク（ウォークスルー／しくみ／はじめかた／GitHub／Try it） |
| 2 | ヒーロー | eyebrow（業種 · 業務 · 主な機能）、h1（2 行。2 行目をグラデーション）、リード文、ボタン 2 つ、前提・所要時間・費用、メインのスクリーンショット、注意書き、（AI を使うなら）黄色の callout |
| 3 | 課題 | h2 は困りごとを 1 文で。ペルソナ 3 人の一言、データから数えた数字 3 つ、役割分担 2 枚（人が担う／Snowflake が担う） |
| 4 | ウォークスルー `#walkthrough` | 場面 5 つ（左右交互）。h3 は `画面名：何ができるか`、2〜4 文、機能のタグ、スクリーンショットとキャプション（試すときの入り方） |
| 5 | ほかの画面 | 2 列でスクリーンショット 4 枚 |
| 6 | しくみ `#capabilities` | 「Live 版とサンプル版」。Snowflake の機能ごとに、Live 版での使い方とサンプル版での扱いの表。基準日などの補足 |
| 7 | はじめかた `#start` | 1 アカウント不要（clone して `dev:sample`）、2 Live 版を動かす（README へのリンク、権限、課金と撤去）、3 CoCo で自分のデータに合わせる（プロンプト 3 つ）、クレジット |
| 8 | フッター | 作成者の行、ライセンス、免責、実データで使う前の注意 |

スクリーンショットは 1440×900 の JPEG（quality 84）を 8〜11 枚。AI の部分は【サンプル】が写った状態で撮ります。
`<img>` には `width="1440" height="900"` を付け、2 枚目からは `loading="lazy"`。`og:image` はヒーローの画像の絶対 URL です。

## BUILD-GUIDE の構成（Should）

10 分で読めることを目安にします。1 つの節が 1〜2 画面を超えるなら、分ける前に削ります。

1. **成果と使う人**：業務の困りごと、毎日使う人、それぞれが下す判断（短い表）
2. **アーキテクチャ**：元のデータ → Snowflake のオブジェクト → アプリの Mermaid 図（GitHub が描くので画像の更新が要らない）と、
   Snowflake の機能と使っている場所の表。ガバナンス（権限・マスキング・所有者の権限で問い合わせるなど）のしかた。
   オブジェクトの全一覧は README に置く
3. **指標**：1 つの表に、指標・定義・計算式・元のオブジェクト・画面・合成データで見えること。計算式はコードのとおりに写し、
   値をデータで確かめる
4. **CoCo で作り直す**：パックを理解する → そのままデプロイ → 自社データを対応させる → 指標と画面を合わせる →
   ガバナンスを強める → 検証する、の段階ごとに、CoCo のプロンプトと「できたことの確かめ方」
5. **自社データの対応表**：パックのテーブル・列、意味、自社の元データ、備考（指標とポリシーが使う列だけ）
6. **検証**：すでに信頼している数字と指標をどう突き合わせるか。人が頼る前に確かめるガードレール

指標の行の例（営業ナビ）：

| 指標 | 定義 | 計算式 | 元 | 画面 | 合成データでは |
| --- | --- | --- | --- | --- | --- |
| 未返信 | `AI_FILTER` が返信が必要と判定した受信メールのうち、同じスレッドに後から送信が無いもの。経過日数はデモの基準日から数える | `direction = 'inbound' AND needs_reply AND NOT EXISTS (同じ thread_id で sent_at が後の outbound)`、`DATEDIFF(day, sent_at::DATE, as_of_date)` | `CURATED.V_HYGIENE_TASKS`（`task_type = 'UNREPLIED'`） | 今日・案件詳細 | 4 件（最長は株式会社あおば製菓の 8 日） |

## 公開する前に

[CONTRIBUTING.md の 12. 提出前のチェック](CONTRIBUTING.md#12-提出前のチェック) を全部確かめ、上の表のどのトピックも
2 か所に詳しく書いていないことを確かめてください。
