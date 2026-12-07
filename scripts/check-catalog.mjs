// Checks packs.json before a PR: the same rules as validateCatalog() in app.js (a pack that fails
// them blanks the whole catalog), plus that every card image exists and is 960x600. With --online,
// also that each pack's pages answer 200.
//   node scripts/check-catalog.mjs [--online]
// If app.js changes its rules (OUTCOMES, required keys, image pattern), update this file too.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const DIR = path.resolve(args.find((a) => !a.startsWith("--")) ?? fileURLToPath(new URL("..", import.meta.url)));
const ONLINE = args.includes("--online");
const OUTCOMES = ["analyze", "customer", "govern", "efficiency"];
const REQUIRED = ["id", "title", "summary", "industry", "function", "author", "updated"];

const appJs = readFileSync(path.join(DIR, "app.js"), "utf8");
for (const id of OUTCOMES) {
  if (!appJs.includes(`id: "${id}"`)) console.warn(`warning: outcome "${id}" not found in app.js; the rules may have changed`);
}

const problems = [];
const fail = (pack, msg) => problems.push(`${pack?.id ?? "?"}: ${msg}`);

function safeUrl(value, optional = false) {
  if (optional && (value === "" || value === undefined)) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

// Width and height from a JPEG's SOF segment (or a PNG's IHDR), without extra packages.
function imageSize(file) {
  const b = readFileSync(file);
  if (b[0] === 0x89 && b.toString("ascii", 1, 4) === "PNG") return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xff) { i++; continue; }
    const marker = b[i + 1];
    const len = b.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
    i += 2 + len;
  }
  return null;
}

const packs = JSON.parse(readFileSync(path.join(DIR, "packs.json"), "utf8"));
if (!Array.isArray(packs)) throw new Error("packs.json must be an array");
const ids = new Set();
for (const pack of packs) {
  for (const key of REQUIRED) if (typeof pack[key] !== "string" || !pack[key].trim()) fail(pack, `missing "${key}"`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(pack.id ?? "")) fail(pack, "id must be kebab-case");
  if (ids.has(pack.id)) fail(pack, "duplicate id");
  ids.add(pack.id);
  if (!Array.isArray(pack.features) || !pack.features.length) fail(pack, "features must be a non-empty array");
  if (!safeUrl(pack.pagesUrl)) fail(pack, "pagesUrl must be https");
  if (!safeUrl(pack.repoUrl)) fail(pack, "repoUrl must be https");
  if (!safeUrl(pack.demoUrl, true)) fail(pack, "demoUrl must be https or absent");
  if (!safeUrl(pack.sourceUrl, true)) fail(pack, "sourceUrl must be https or absent");
  if (pack.repoNote !== undefined && (typeof pack.repoNote !== "string" || !pack.repoNote.trim())) fail(pack, "repoNote must be a non-empty string");
  if (pack.outcome !== undefined && !OUTCOMES.includes(pack.outcome)) fail(pack, `outcome must be one of ${OUTCOMES.join(", ")}`);
  if (!/^\d{4}-\d{2}$/.test(pack.updated ?? "")) fail(pack, 'updated should look like "2026-12"');
  if (pack.images !== undefined) {
    if (!Array.isArray(pack.images) || pack.images.length > 8) fail(pack, "images must be an array of at most 8");
    for (const image of pack.images ?? []) {
      if (!/^assets\/packs\/[a-z0-9-]+\.(jpg|png|webp)$/.test(image?.src ?? "") || !image.alt) {
        fail(pack, `bad image entry ${JSON.stringify(image)}`);
        continue;
      }
      const file = path.join(DIR, image.src);
      if (!existsSync(file)) { fail(pack, `${image.src} does not exist`); continue; }
      const size = image.src.endsWith(".webp") ? null : imageSize(file);
      if (size && (size.w !== 960 || size.h !== 600)) fail(pack, `${image.src} is ${size.w}x${size.h}, expected 960x600`);
    }
  }
}

if (ONLINE) {
  for (const pack of packs) {
    for (const key of ["pagesUrl", "demoUrl"]) {
      if (!pack[key]) continue;
      const res = await fetch(`${pack[key]}?v=${Date.now()}`, { redirect: "follow" }).catch((e) => ({ status: String(e) }));
      if (res.status !== 200) fail(pack, `${key} ${pack[key]} answered ${res.status}`);
    }
  }
}

for (const p of problems) console.log(`NG  ${p}`);
console.log(problems.length ? `${problems.length} problems in ${packs.length} packs` : `packs.json ok: ${packs.length} packs${ONLINE ? ", all pages answer 200" : ""}`);
process.exit(problems.length ? 1 : 0);
