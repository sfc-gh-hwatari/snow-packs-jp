# Snow Packs Japan にパックを載せる

この文書は、カタログ（https://sfc-gh-hwatari.github.io/snow-packs-jp/ ）にパックを載せるときの決まりです。
push の権限があれば `main` に直接、無ければ PR で載せられます。提出用のスキル
[`snow-pack-submit`](skills/snow-pack-submit/SKILL.md) を呼ぶと、載せたいリポジトリを聞いてから、足りない部品（Try it と
説明ページ）づくり、公開してよいかの確認、手元での起動と検査、カタログへの反映までを順に進めます
（[9. スキルの入れ方](#9-スキルの入れ方)）。

このリポジトリは公開です。commit メッセージや PR の本文・コメントにも、社内の情報を書かないでください。

## 変えてよい範囲

パックを載せる・直すときに変えるのは、カタログの部分（画面の「THE COLLECTION」）だけです。

- 変えるファイルは `packs.json` と `assets/packs/<id>-*.jpg` だけ
- 目的のタイルの件数、業種・業務領域の絞り込み、検索、カードは、`packs.json` から自動で作られます。
  ほかのファイルを触る必要はありません
- 画面のほかの部分（トップの絵、WHY APP RUNTIME、`index.html`・`styles.css`・`app.js`）、検査（`scripts/`）、
  スキル（`skills/`）、この文書を変えたいときは、メンテナーに相談してください（issue か PR）

## 1. 載せられるもの

- Snowflake App Runtime のユースケースとして説明できる業務アプリ。Live 版が App Runtime で動くもの、または
  App Runtime で動かす前提のもの
- 1 パック = 1 つの公開リポジトリ。GitHub Pages で `docs/`（日本語の説明ページ）を出す
- アカウントなしでブラウザから試せるサンプル版（`docs/try/`、カードの Try it）を付ける。
  まだ無いときは説明ページだけで載せられます（Try it は出ません）

## 2. 公開してよいか（いちばん大事）

- **実在の顧客名・個人名・実データを載せない。** データは合成し、固定のシードで毎回同じにする。
  架空の社名が実在の会社とぶつからないか、検索して確かめる
- **社内の情報を載せない。** 社内の Drive・Slack・Snowflake アカウントの URL、社員のメールアドレス、
  パスワードやトークン
- 社員のみのリポジトリにリンクするときは、`packs.json` に `"repoNote": "Snowflake 社員のみ"` を付け、
  説明ページにもそう書く
- 社員のみに共有されている素材（画像・動画など）は、公開してよいかを持ち主に確かめてから使う
- キャラクターやロゴを自分で描き起こさない。使うなら公式の素材を、使ってよい範囲で使う
- 他の人のデモを元にするときは、作者の了承を得て、ライセンスに従う。説明ページと README にクレジット
  （作者・リポジトリ・コミット・ライセンス・公開版で変えた点）を書く
- 説明ページに必ず入れる言葉
  - ヒーローの下:「合成データ・説明用のロジックです。」と、データが架空であること
  - フッター:「これは説明用の例で、現状のまま提供します。Snowflake の公式製品ではなく、Snowflake サポートの対象外です。」
  - AI を使うなら:「AI の出力はサンプルです。」と、画面に「【サンプル】」と出ること

## 3. 文章の決まり

- です・ます調。1 文を短く。誇張しない（「革新的」「シームレス」「劇的に」は使わない）
- AI コーディングエージェントは「CoCo」と書く。「Cortex Code」と書かない
  （公式ドキュメントの URL や画面の表記に残っているものはそのまま写す）
- リンクするドキュメントは日本語版（`docs.snowflake.com/ja/`）。日本語版が無ければ Snowflake Japan の Zenn
  （`zenn.dev/snowflakejp`）。英語版にリンクするのは、日本語の資料が無いときだけ
- Snowflake の機能名は公式の表記: Cortex AI Functions、Cortex Search、Cortex Agents、Cortex Analyst、
  Semantic Views、Snowflake ML、ML Functions、Snowflake Postgres、Snowflake App Runtime、
  Snowpark Container Services、CoCo
- 数字はデータから数えたものだけ。桁区切りを付ける（15,213 名）
- サンプル版の AI の出力は用意した応答にし、画面に「【サンプル】」と出す。「実際に LLM が答えている」とは書かない
- 括弧・コロンは全角（`（）`、`：`）。英数字の前後に半角スペース

## 4. パックの要件

| 部品 | 要件 |
| --- | --- |
| 説明ページ `docs/index.html` | `<html lang="ja">`。節 `#walkthrough`（ウォークスルー）・`#capabilities`（しくみ。Live 版とサンプル版の違い）・`#start`（はじめかた）。2 の必ず入れる言葉。クレジット |
| サンプル版 `docs/try/` | 全画面でエラーが出ない。奥の画面の URL を直接開ける（GitHub Pages が使う 404 ページは公開フォルダ直下の `docs/404.html` だけ）。データは架空で、再読み込みで初期化されることを画面に書く |
| README | 手元で動かす手順だけで動く（カタログの CoCo のプロンプトは README に沿って動かします） |
| スクリーンショット | 説明ページは 1440×900。カタログ用は 960×600 を 6〜7 枚（`scripts/card-images.mjs` で作る）。`alt` は画面名と、写っている数字・要素を具体的に |

## 5. カタログの項目（`packs.json`）

末尾に 1 件追記します。既存の項目は並べ替えたり書き換えたりしないでください。
`app.js` の `validateCatalog()` に 1 つでも通らないと、カタログ全体が表示されなくなります。

| キー | 書き方 |
| --- | --- |
| `id` | kebab-case。`sfguide-` は付けない（例: `hr-intelligence`） |
| `title` | `<名前>：<日本語で何をするか>`（20 字前後） |
| `summary` | 2 文、120〜150 字。何の例か → 何が試せるか |
| `industry` | 小売・製造・金融・メディア・マーケティング・業種共通 から選ぶ |
| `function` | 業務の名前（例: `人事・タレントマネジメント`） |
| `outcome` | `analyze`（購買・売上を分析）／`customer`（顧客に価値）／`govern`（安全に活用）／`efficiency`（業務を効率化） |
| `features` | Snowflake の機能名（公式の表記）3〜5 個。Live 版が App Runtime で動くなら `App Runtime` を入れる |
| `featuresNote` | サンプル版のしくみ（ブラウザだけで動く、AI はサンプル応答）と、Live 版のありか |
| `tags` | 検索に効く語 15〜20 個。日本語と英語、業務の言葉、手法、機能名 |
| `images` | `assets/packs/<id>-N.jpg`（960×600）6〜7 枚、`alt` 付き。1 枚目がカードの表紙 |
| `pagesUrl` | 説明ページ（https） |
| `demoUrl` | サンプル版（https）。無ければ書かない |
| `repoUrl` | View code の行き先。元のデモが公開なら元のデモ、自作なら自分のリポジトリ |
| `repoNote` | `repoUrl` が社員のみなら `"Snowflake 社員のみ"` |
| `sourceUrl` | `repoUrl` が自分の公開リポジトリでないとき、自分の公開リポジトリ |
| `author` | 元のデモの作者（自作なら自分）。ローマ字のフルネーム |
| `updated` | `YYYY-MM` |
| `setup` | `"local"` |

## 6. 載せる流れ

1. 提出用のスキル `snow-pack-submit` を呼び、載せたいリポジトリを伝える。スキルが、足りない部品（サンプル版と
   説明ページ）を作り、公開してよいかを確かめ、手元で起動して検査し、パックのリポジトリを公開して
   （GitHub Pages は `main` の `/docs`）、カタログに出すまでを順に進めます
2. 手で行うときは次のとおり（パックはすでに公開してあるものとします）
   1. パックを確かめる: `node scripts/check-privacy.mjs <パックのリポジトリ>`（7 のとおり）
   2. カタログを最新にする: `git pull --rebase`（push の権限が無ければ fork して、ブランチ `pack/<id>` を作る）
   3. 画像を作る: `node scripts/card-images.mjs <パック>/docs/images <id> <画像名1> <画像名2> ...`
   4. `packs.json` に追記する（5 のとおり）
   5. 検査する（7 のとおり）
   6. 手元で見る: `python3 -m http.server 4391` で `http://localhost:4391/?pack=<id>` を開き、カード・詳細・
      画像・リンク・Try it を確かめる
   7. 変わったファイルが `packs.json` と `assets/packs/<id>-*.jpg` だけか確かめる（`git status --short`）
   8. 出す
      - push の権限があるとき: commit して `git pull --rebase` し、もう一度 `check-catalog.mjs` を通してから
        `git push origin main`
      - 無いとき: fork のブランチを push して PR を出す。本文はテンプレートを埋め、検査の出力をそのまま貼る
3. `main` に入ると、数分で GitHub Pages に反映されます（キャッシュで最大 10 分ほど古い表示が残ります）

- **force push はしないでください。** 他の人の変更が消えます
- `packs.json` がぶつかったら（同じころに別の人が追記したとき）、両方の項目を残して直し、検査し直してから push してください

## 7. 検査

```bash
node scripts/check-privacy.mjs <パックのリポジトリ>                          # 公開してよいかの候補
node scripts/check-catalog.mjs --online
node scripts/check-pack.mjs <id> --deep=/<リポジトリ名>/try/<奥の画面>/    # 画面ごとの URL が無いなら --no-deep
# 公開前に手元の配信で確かめるとき: --page=http://localhost:4390/<リポジトリ名>/ --demo=http://localhost:4390/<リポジトリ名>/try/
```

- `check-privacy.mjs`: パックのリポジトリの文字のファイル（説明ページ・README・コード・サンプルのデータ）から、
  秘密情報（NG）と、会社らしい名前・人名らしいもの・メールアドレス・電話番号・郵便番号・12 桁の番号・社内の URL
  （WARN）を洗い出す。確かめ終えた架空の名前は `--allow=名前1,名前2` で外して見直す
- `check-catalog.mjs`: `packs.json` の形（`validateCatalog()` と同じ規則）、画像が 960×600 か、各ページが 200 か
- `check-pack.mjs`: 説明ページ（`lang`・節・必ず入れる言葉・「CoCo」の表記・クレジット）、リンク切れ、
  日本語版があるのに英語版へのリンク、Try it が開けるか、奥の画面の URL、社内の情報や秘密情報が入っていないか。
  `--page`・`--demo` を付けると、公開前の手元のコピーで同じ検査をする（パック自身のリポジトリへのリンクは
  公開後に確かめ直す）

結果の見方:

- **NG**: 直すまで載せません
- **WARN**: 載せる人が確かめて、問題ない理由を commit メッセージか PR に書きます。架空の名前は、実在の会社や人と
  ぶつからないか検索して確かめます。迷ったらメンテナーに相談してください
- 検査が見ないもの（載せる人が確かめます。PR ならレビューでも見ます）: 公開してよいか（2。検査は候補を出すだけです）、
  文章（3）、App Runtime の事例として成り立つか、画面の見た目、スクリーンショットに写った名前、パック側の全画面の検査の結果

## 8. 公開したあと

- 直すのはパックの持ち主（載せた人）です。メンテナーが壊れているのを見つけたら issue で知らせます
- 直るまでのあいだ、メンテナーがカタログから一時的に外すことがあります
- カタログが表示されなくなったら、原因の commit を `git revert` して push してください（force push はしない）
- 製品の名前や状態（プレビューから一般提供など）が変わったら、表記を直してください（カタログで変えるのは 5 の項目だけ）

## 9. スキルの入れ方

- CoCo Desktop: Agent Settings → Skills → GitHub Skills の「+」に
  `https://github.com/sfc-gh-hwatari/snow-packs-jp/tree/main/skills` を入れる。更新は「Update」
- CoCo CLI: `cortex skill add sfc-gh-hwatari/snow-packs-jp`

入れたスキルは手元で書き換えないでください。直したいところは、メンテナーに相談してください（issue か PR）。
