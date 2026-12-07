# Snow Packs Japan

Snowflake App Runtime のユースケースカタログです。Snowflake の中で動く業務アプリを、アカウントなしで
ブラウザから試せるサンプルと一緒に並べています。

- カタログ: https://sfc-gh-hwatari.github.io/snow-packs-jp/
- パックを載せる: [CONTRIBUTING.md](CONTRIBUTING.md)（push の権限があれば `main` に、無ければ PR で。変えるのは `packs.json` とカードの画像だけです。提出用のスキルは [`skills/snow-pack-submit`](skills/snow-pack-submit/SKILL.md)）

## 中身

| 場所 | 中身 |
| --- | --- |
| `index.html`・`styles.css`・`app.js` | カタログの画面。ビルドは無く、GitHub Pages がそのまま配ります |
| `packs.json` | パックの一覧。`app.js` の `validateCatalog()` に通らないと、カタログ全体が表示されません |
| `assets/packs/` | カードの画像（960×600） |
| `scripts/` | 載せる前の検査（`check-privacy.mjs`・`check-catalog.mjs`・`check-pack.mjs`）と、カードの画像づくり（`card-images.mjs`） |
| `skills/snow-pack-submit/` | 載せたいリポジトリを受け取り、Try it と説明ページづくりから、公開してよいかの確認、手元での検査、カタログへの反映までを進める CoCo のスキル |

手元で見る: `python3 -m http.server 4391` で http://localhost:4391/ を開きます。

これは説明用の例で、現状のまま提供します。Snowflake の公式製品ではなく、Snowflake サポートの対象外です。
