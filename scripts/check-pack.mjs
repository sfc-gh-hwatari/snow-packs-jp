// Checks one pack before it is listed: the pack page, the links on it, the browser sample (Try it), and
// that nothing meant to stay inside Snowflake is published. Reads the pack's entry from packs.json.
//   node scripts/check-pack.mjs <pack-id> [--deep=/path/ ...] [--no-deep] [--page=<url>] [--demo=<url>]
//   e.g. node scripts/check-pack.mjs hr-intelligence --deep=/sfguide-hr-intelligence/try/attrition/
// --no-deep says the sample has no per-screen URLs (one page), so there are no deep links to check.
// --page and --demo check another copy of the pages instead of the published ones, e.g. the local
// serve-pages.mjs before the pack is published:
//   --page=http://localhost:4390/sfguide-x/ --demo=http://localhost:4390/sfguide-x/try/ --deep=/sfguide-x/try/home/
// Links to the pack's own repository and pages are then not checked (they may not exist yet).
// NG fails the check (exit 1). WARN needs a person's judgment: write down why it is fine.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = fileURLToPath(new URL("..", import.meta.url));
const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--"));
const deepLinks = args.filter((a) => a.startsWith("--deep=")).map((a) => a.slice("--deep=".length));
const noDeep = args.includes("--no-deep");
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
if (!id) {
  console.error("usage: node scripts/check-pack.mjs <pack-id> [--deep=/path/ ...] [--no-deep] [--page=<url>] [--demo=<url>]");
  process.exit(1);
}
const pack = JSON.parse(readFileSync(path.join(DIR, "packs.json"), "utf8")).find((p) => p.id === id);
if (!pack) {
  console.error(`${id} is not in packs.json`);
  process.exit(1);
}
const pageUrl = option("page") ?? pack.pagesUrl;
const demoUrl = option("demo") ?? pack.demoUrl;
const local = Boolean(option("page") || option("demo"));
// The pack's own repository and pages: before it is published they answer 404.
const ownRepo = (() => {
  const m = /^https:\/\/([^.]+)\.github\.io\/([^/]+)\//.exec(pack.pagesUrl ?? "");
  return m ? `https://github.com/${m[1]}/${m[2]}` : null;
})();
const own = [pack.pagesUrl, pack.demoUrl, pack.sourceUrl, ownRepo].filter(Boolean);
const isOwn = (link) => own.some((prefix) => link === prefix || link.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`) || link.startsWith(`${prefix}#`));

const results = [];
const report = (level, msg) => results.push([level, msg]);

async function get(url, method = "GET") {
  try {
    const res = await fetch(url, { method, redirect: "follow", signal: AbortSignal.timeout(20000), headers: { "user-agent": "snow-packs-check" } });
    return { status: res.status, body: method === "GET" ? await res.text() : "" };
  } catch (e) {
    return { status: 0, body: "", error: e.cause?.code ?? e.message };
  }
}
const fresh = (url) => `${url}${url.includes("?") ? "&" : "?"}v=${Date.now()}`;
const visibleText = (html) => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ");
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function eachLimit(items, limit, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(limit, queue.length) }, async () => {
    while (queue.length) await fn(queue.shift());
  }));
}

// ---------- Nothing that should stay inside Snowflake ----------

const SECRETS = [
  [/AKIA[0-9A-Z]{16}/, "an AWS access key"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "a private key"],
  [/\bgh[pousr]_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{20,}/, "a GitHub token"],
  [/\bxox[abposr]-[A-Za-z0-9-]{10,}/, "a Slack token"],
];
const INTERNAL = [
  [/https?:\/\/(?:drive|docs)\.google\.com\/[^\s"'<>)]+/g, "a Google Drive or Docs link"],
  [/https?:\/\/[a-z0-9-]+\.slack\.com\/[^\s"'<>)]*/g, "a Slack link"],
  [/https?:\/\/github\.com\/snowflake-corp\/[^\s"'<>)]*/g, "an employees-only repository"],
  [/https?:\/\/[a-z0-9_-]+(?:\.[a-z0-9_-]+)*\.snowflakecomputing\.com[^\s"'<>)]*/g, "a Snowflake account URL"],
  [/https?:\/\/app\.snowflake\.com\/[^\s"'<>)]+/g, "a Snowsight link into an account"],
  [/[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}/g, "an email address"],
  [/社外秘|社内限定|Confidential|Internal only/gi, "a confidentiality marking"],
];

function scan(where, content) {
  for (const [re, what] of SECRETS) if (re.test(content)) report("NG", `${where}: contains ${what}`);
  for (const [re, what] of INTERNAL) {
    const hits = [...new Set(content.match(re) ?? [])].filter((hit) => !/^(?:noreply|no-reply)@|@example\.(?:com|org)$/i.test(hit));
    if (!hits.length) continue;
    if (what === "an employees-only repository" && pack.repoNote) {
      report("OK", `${where}: links to an employees-only repository, marked with repoNote "${pack.repoNote}"`);
    } else {
      report("WARN", `${where}: ${what}: ${hits.slice(0, 3).join(", ")}${hits.length > 3 ? ` (+${hits.length - 3})` : ""}`);
    }
  }
}

scan("packs.json entry", JSON.stringify(pack));

// ---------- Pack page ----------

const AI_FEATURES = ["Cortex AI Functions", "Cortex Agents", "Cortex Analyst", "Cortex Search"];
// The page has to say that what the AI shows in the sample is canned; the wording may vary.
const AI_NOTICE = /AI の出力はサンプル|サンプル応答|【サンプル】|「サンプル」と表示|事前に用意/;
const page = await get(fresh(pageUrl));
if (page.status !== 200) {
  report("NG", `pack page ${pageUrl} answered ${page.status || page.error}`);
} else {
  const html = page.body;
  const text = visibleText(html);
  if (!/<html[^>]*\blang="ja"/.test(html)) report("NG", 'pack page: <html lang="ja"> is missing');
  for (const notice of ["合成データ・説明用のロジックです。", "Snowflake の公式製品ではなく", "Snowflake サポートの対象外"]) {
    if (!text.includes(notice)) report("NG", `pack page: the notice "${notice}" is missing`);
  }
  for (const section of ["walkthrough", "capabilities", "start"]) {
    if (!html.includes(`id="${section}"`)) report("NG", `pack page: section #${section} is missing`);
  }
  if (text.includes("Cortex Code")) report("NG", 'pack page: write "CoCo", not "Cortex Code"');
  if (pack.features.some((f) => AI_FEATURES.includes(f)) && !AI_NOTICE.test(text)) {
    report("WARN", 'pack page: uses AI features but never says the sample\'s AI output is canned ("AI の出力はサンプルです。")');
  }
  if (!/元のデモ|作者|ライセンス|Apache|MIT/.test(text)) report("WARN", "pack page: no credit or license found");
  scan("pack page", html);

  // Links: broken ones fail; English docs pages that have a Japanese version should link to it.
  const allLinks = [...new Set([...html.matchAll(/href="(https:\/\/[^"#]+)/g)].map((m) => m[1].replace(/&amp;/g, "&")))]
    .filter((link) => !link.startsWith("https://github.com/snowflake-corp/"));
  const links = local ? allLinks.filter((link) => !isOwn(link)) : allLinks;
  if (links.length < allLinks.length) {
    report("WARN", `${allLinks.length - links.length} links to the pack's own repository and pages were not checked (--page/--demo); check again after publishing`);
  }
  let broken = 0;
  await eachLimit(links, 6, async (link) => {
    let res = await get(link, "HEAD");
    if (res.status === 0 || res.status >= 400) res = await get(link);
    if ([401, 403, 429].includes(res.status)) report("WARN", `link ${link} refused the automated check (${res.status}); open it by hand`);
    else if (res.status === 0 || res.status >= 400) { broken++; report("NG", `broken link ${link} (${res.status || res.error})`); }
    if (/^https:\/\/docs\.snowflake\.com\/en\//.test(link)) {
      const ja = link.replace("/en/", "/ja/");
      if ((await get(ja, "HEAD")).status === 200) report("WARN", `link ${link}: a Japanese page exists, link ${ja}`);
    }
  });
  report(broken ? "NG" : "OK", `pack page: ${links.length} links checked, ${broken} broken`);
}

// ---------- Try it ----------

if (!demoUrl) {
  report("WARN", "no demoUrl: the card shows no Try it button");
} else {
  const demo = await get(fresh(demoUrl));
  if (demo.status !== 200 || !/<script/i.test(demo.body)) {
    report("NG", `Try it ${demoUrl} answered ${demo.status || demo.error}${demo.status === 200 ? " without any script" : ""}`);
  } else {
    report("OK", "Try it loads");
    scan("Try it", demo.body);
  }
  // A deep link must open the sample itself: 200, or the 404 page that GitHub Pages serves from the
  // root of the publishing folder (docs/404.html) when that page is the sample app.
  const { origin, pathname } = new URL(demoUrl);
  const appScript = new RegExp(`<script[^>]+src="[^"]*${escapeRe(pathname)}`, "i");
  for (const deep of deepLinks) {
    if (!deep.startsWith(pathname)) {
      report("WARN", `deep link ${deep} is outside the sample (${pathname}); give a screen under it`);
      continue;
    }
    const res = await get(fresh(new URL(deep, origin).href));
    if (res.status === 200 || (res.status === 404 && appScript.test(res.body))) report("OK", `deep link ${deep} opens the sample`);
    else report("NG", `deep link ${deep} answered ${res.status || res.error} without the sample (is docs/404.html the sample app?)`);
  }
  if (noDeep && deepLinks.length) report("NG", "give either --deep links or --no-deep, not both");
  else if (noDeep) report("OK", "the sample has no per-screen URLs (--no-deep), so there are no deep links to check");
  else if (!deepLinks.length) report("WARN", "no --deep links given: deep links were not checked (use --no-deep if the sample is one page)");
}

for (const [level, msg] of results) console.log(`${level.padEnd(4)} ${msg}`);
const count = (level) => results.filter((r) => r[0] === level).length;
console.log(`${id}${local ? " (local copy)" : ""}: ${count("NG")} NG, ${count("WARN")} WARN, ${count("OK")} OK`);
process.exit(count("NG") ? 1 : 0);
