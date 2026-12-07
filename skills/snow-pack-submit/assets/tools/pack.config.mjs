// Settings for the checks and screenshots in this folder. Everything pack-specific is here:
// smoke.mjs, deeplink.mjs and capture-screenshots.mjs only read this file.
// The values below are an example from a published pack (HR Intelligence, sfguide-hr-intelligence);
// replace them all for a new pack.
export default {
  repo: "sfguide-hr-intelligence",
  port: 4390, // node serve-pages.mjs ../docs <repo> <port>

  // Text on screen once the sample has booted (the first screen, or the login page).
  ready: "人事管理者",

  // Signs in as a demo user (the `login` of users[] and shots[]). Delete it if the sample opens
  // without a login; `user` is then ignored.
  async login(page, user) {
    await page.getByText(user).first().click();
    await page.waitForSelector("aside nav", { timeout: 30000 });
  },

  // Opens a screen the way a person would: by its label in the navigation. Open collapsed groups
  // first (HR keeps 評価基準マスタ inside a closed 設定 group). Return false if there is no such link:
  // smoke.mjs then reports the screen instead of checking the previous one again.
  async open(page, label) {
    const nav = page.locator("aside nav");
    let link = nav.locator("a", { hasText: label }).first();
    if (!(await link.count())) {
      const group = nav.locator("button", { hasText: "設定" }).first();
      if (await group.count()) await group.click();
      link = nav.locator("a", { hasText: label }).first();
    }
    if (!(await link.count())) return false;
    await link.click();
    return true;
  },

  // Where a screen's content is: its text is checked for error messages. A screen with less text
  // than minChars is listed for a look (an empty list can be right: "レビュー対象はありません").
  main: "main",
  minChars: 80,
  errorText: /エラーが発生|失敗しました|Failed to|取得できません|Internal Server Error|Cannot read|undefined is not|NaN|Invalid Date/,

  // smoke.mjs: every screen, as every demo user.
  users: [
    {
      id: "admin", login: "人事管理者",
      screens: ["ダッシュボード", "社員一覧", "AIエージェント", "評価管理", "評価横断レビュー", "評価調整会議", "離職予測",
        "異動ダッシュボード", "異動シナリオ作成", "玉突き人事", "異動案レビュー", "確定済み異動", "ガバナンス監査", "評価基準マスタ"],
    },
    { id: "manager", login: "部門マネージャー", screens: ["ダッシュボード", "社員一覧", "離職予測", "評価横断レビュー"] },
    { id: "viewer", login: "一般閲覧者", screens: ["ダッシュボード", "社員一覧", "評価管理"] },
    { id: "linemgr", login: "評価者", screens: ["マイチーム評価"] },
  ],

  // deeplink.mjs: screens opened by URL (relative to try/) and a text each must show, signed in as
  // users[0]. Empty it if the sample's URL never changes (one screen, state-only navigation).
  deeplinks: [
    ["attrition/", "離職予測"],
    ["employees/", "社員一覧"],
    ["evaluations/cross-review/", "評価横断レビュー"],
    ["workforce-overview/", "異動ダッシュボード"],
  ],

  // capture-screenshots.mjs: docs/images/<name>.jpg at 1440x900. `open` is a navigation label;
  // `run` does the rest (fill a form, press the AI button, wait for 【サンプル】).
  shots: [
    { name: "login" },
    { name: "dashboard", login: "人事管理者" },
    { name: "workforce", login: "人事管理者", open: "異動ダッシュボード" },
    {
      name: "agent", login: "人事管理者", open: "AIエージェント",
      async run(page) {
        await page.getByRole("button", { name: "部署ごとの社員数を教えて" }).click();
        await page.waitForSelector("text=上位 10 本部の内訳", { timeout: 20000 });
      },
    },
    { name: "governance", login: "人事管理者", open: "ガバナンス監査" },
  ],
};
