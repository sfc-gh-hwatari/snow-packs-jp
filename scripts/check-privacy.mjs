// Lists what in a pack repository could identify a real company or person, or should never be
// published, before the pack goes public. Reads the text files of the repository (pages, README,
// code, sample data); skips node_modules, build output and binary files.
//   node scripts/check-privacy.mjs <pack-repo-dir> [--allow=name1,name2,...]
// NG fails the check (exit 1): secrets. WARN are candidates a person decides on, one by one
// (skills/snow-pack-submit/references/privacy-check.md). --allow drops hits that contain a name
// already confirmed to be fine (a fictional company, a public product name).
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const root = args.find((a) => !a.startsWith("--"));
if (!root) {
  console.error("usage: node scripts/check-privacy.mjs <pack-repo-dir> [--allow=name1,name2,...]");
  process.exit(1);
}
const allow = ["Snowflake", ...(args.find((a) => a.startsWith("--allow="))?.slice("--allow=".length).split(",") ?? [])]
  .map((s) => s.trim().toLowerCase()).filter(Boolean);

const SKIP_DIRS = new Set([".git", "node_modules", ".next", "out", "dist", "build", ".venv", "venv", "__pycache__", ".work",
  "test-results", "playwright-report", ".turbo", ".cache", ".snowflake"]);
const SKIP_PATHS = ["docs/try/_next"]; // bundled copies of the source, which is read instead
// Lockfiles list the authors of third-party packages, not the pack's own content.
const SKIP_FILES = new Set(["package-lock.json", "npm-shrinkwrap.json", "yarn.lock", "pnpm-lock.yaml", "bun.lockb", "poetry.lock", "uv.lock", "Pipfile.lock", "Cargo.lock"]);
// Test fixtures use made-up accounts and passwords; secrets are still looked for there.
const TEST_FILE = /(?:^|\/)(?:__tests__|tests?|spec|e2e)\/|\.(?:test|spec)\.[cm]?[jt]sx?$/;
const TEXT = new Set([".md", ".html", ".htm", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".json", ".csv", ".tsv", ".sql",
  ".py", ".yml", ".yaml", ".toml", ".txt", ".css", ".svg", ".ini", ".cfg", ".sh", ".ipynb", ".env", ".example"]);
const DATA = new Set([".md", ".html", ".htm", ".json", ".csv", ".tsv", ".txt", ".sql"]); // where long numbers are worth a look
const MAX_BYTES = 20 * 1024 * 1024;

// [level, label, pattern, test, only, notInTests] — test(match) returns false to drop a hit; only limits
// a rule to some file types; notInTests skips test fixtures.
const STOP_PERSON = /^(?:担当者|利用者|会員|顧客|店舗|加盟店|取引先|管理者|責任者|関係者|購入者|応募者|参加者|登録者|お客|皆)/;
// Words that end in 様 without being an honorific (仕様、同様、多様 …).
const NOT_HONORIFIC = /(?:仕|模|同|多|異|今|一|各|両|別|紋|文|有|斯|俺|神|王|奥|人)様$/;
const RULES = [
  ["NG", "AWS のアクセスキー", /AKIA[0-9A-Z]{16}/g],
  ["NG", "秘密鍵", /-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
  ["NG", "GitHub のトークン", /\bgh[pousr]_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{20,}/g],
  ["NG", "Slack のトークン", /\bxox[abposr]-[A-Za-z0-9-]{10,}/g],
  ["WARN", "パスワードやキーらしい値", /\b(?:password|passwd|pwd|secret|api[_-]?key|private[_-]?key|token)\s*[:=]\s*["'][^"'\s]{8,}["']/gi, null, null, true],
  ["WARN", "Snowflake のアカウント名らしい設定", /\baccount\s*[:=]\s*["']?[A-Za-z][A-Za-z0-9_]*-[A-Za-z0-9_]+["']?/gi, null, null, true],
  ["WARN", "会社らしい名前", /(?:株式会社|有限会社|合同会社|一般社団法人|㈱|（株）|\(株\))\s?[^\s、。,，・「」『』()（）【】<>"'`]{1,20}|[^\s、。,，・「」『』()（）【】<>"'`]{1,20}?\s?(?:株式会社|有限会社|合同会社|㈱|（株）|\(株\)|ホールディングス)/g],
  ["WARN", "会社らしい名前", /\b[A-Z][A-Za-z0-9&'.-]*(?: [A-Z][A-Za-z0-9&'.-]*){0,3},? (?:Inc|Corp|Corporation|Co\., ?Ltd|Co\. Ltd|Ltd|LLC|GmbH|K\.K)\.?(?![A-Za-z])/g],
  ["WARN", "人名らしいもの（敬称つき）", /[一-龥々]{2,4}(?:さん|様|氏|先生)/g, (m) => !STOP_PERSON.test(m) && !NOT_HONORIFIC.test(m)],
  // Addresses under domains reserved for examples (example.com and its subdomains, .test, .invalid) are made up.
  ["WARN", "メールアドレス", /[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}/g,
    (m) => !/^(?:git|noreply|no-reply)@|[@.]example\.(?:com|org|net|jp)$|\.(?:test|invalid|example|localhost)$|@users\.noreply\.github\.com$/i.test(m)],
  ["WARN", "電話番号", /(?<![\d-])(?:0\d{1,4}-\d{1,4}-\d{3,4}|0[5789]0\d{8}|\+81[- ]?\d{1,4}[- ]?\d{1,4}[- ]?\d{3,4})(?![\d-])/g],
  ["WARN", "郵便番号", /〒\s?\d{3}-?\d{4}/g],
  ["WARN", "12 桁の番号（マイナンバーなどでないか）", /(?<![\d.\-])\d{4}[- ]?\d{4}[- ]?\d{4}(?![\d.\-])/g, null, DATA],
  ["WARN", "社内の URL", /https?:\/\/(?:(?:drive|docs)\.google\.com|[a-z0-9-]+\.slack\.com|github\.com\/snowflake-corp|app\.snowflake\.com)\/[^\s"'<>)]*/g],
  ["WARN", "Snowflake のアカウントの URL", /https?:\/\/[a-z0-9_-]+(?:\.[a-z0-9_-]+)*\.snowflakecomputing\.com[^\s"'<>)]*/g],
];

const hits = new Map(); // "level|label" -> Map(value -> { count, first })
let files = 0;
let skipped = 0;

function record(level, label, value, where) {
  const key = `${level}|${label}`;
  if (!hits.has(key)) hits.set(key, new Map());
  const values = hits.get(key);
  const seen = values.get(value);
  if (seen) seen.count++;
  else values.set(value, { count: 1, first: where });
}

function scanFile(file, rel) {
  if (SKIP_FILES.has(path.basename(file))) return;
  const ext = path.extname(file).toLowerCase() || (path.basename(file).startsWith(".env") ? ".env" : "");
  if (!TEXT.has(ext) && !path.basename(file).startsWith(".env")) return;
  const size = statSync(file).size;
  if (size > MAX_BYTES) { skipped++; return; }
  const text = readFileSync(file, "utf8");
  if (text.slice(0, 8000).includes("\u0000")) { skipped++; return; }
  files++;
  const isTest = TEST_FILE.test(rel);
  text.split("\n").forEach((line, i) => {
    for (const [level, label, re, test, only, notInTests] of RULES) {
      if (only && !only.has(ext)) continue;
      if (notInTests && isTest) continue;
      for (const m of line.matchAll(re)) {
        const value = m[0].trim();
        if (test && !test(value)) continue;
        if (allow.some((a) => value.toLowerCase().includes(a))) continue;
        record(level, label, value, `${rel}:${i + 1}`);
      }
    }
  });
}

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(root, full).split(path.sep).join("/");
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || SKIP_PATHS.some((p) => rel === p || rel.startsWith(`${p}/`))) continue;
      walk(full);
    } else if (entry.isFile()) {
      scanFile(full, rel);
    }
  }
}

walk(path.resolve(root));

const order = (key) => (key.startsWith("NG|") ? 0 : 1);
let ng = 0;
let warn = 0;
for (const key of [...hits.keys()].sort((a, b) => order(a) - order(b))) {
  const [level, label] = key.split("|");
  const values = [...hits.get(key).entries()].sort((a, b) => b[1].count - a[1].count);
  const total = values.reduce((n, [, v]) => n + v.count, 0);
  if (level === "NG") ng += values.length; else warn += values.length;
  console.log(`${level.padEnd(4)} ${label}: ${values.length} 種類、${total} か所`);
  for (const [value, { count, first }] of values.slice(0, 12)) {
    console.log(`       ${value.length > 80 ? `${value.slice(0, 77)}...` : value}  (${count} か所、最初は ${first})`);
  }
  if (values.length > 12) console.log(`       …ほか ${values.length - 12} 種類`);
}
console.log(`${path.basename(path.resolve(root))}: ${files} files read${skipped ? `, ${skipped} skipped (binary or over 20 MB)` : ""}; ${ng} NG, ${warn} WARN`);
process.exit(ng ? 1 : 0);
