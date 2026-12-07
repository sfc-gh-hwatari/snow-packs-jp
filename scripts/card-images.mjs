// Makes the catalog card images (960x600 JPEG) from a pack's screenshots (docs/images, 1440x900).
//   node scripts/card-images.mjs <pack-docs-images-dir> <pack-id> <name1> <name2> ...
//   e.g. node scripts/card-images.mjs ../sfguide-hr-intelligence/docs/images hr-intelligence \
//          dashboard myteam cross-review attrition workforce agent
// Writes assets/packs/<pack-id>-1.jpg, -2.jpg ... in the order given (the first is the card's
// cover). Uses macOS sips; both sizes are 16:10, so nothing is cropped.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = fileURLToPath(new URL("..", import.meta.url));
const [imagesDir, id, ...names] = process.argv.slice(2);
if (!imagesDir || !id || !names.length) {
  console.error("usage: node scripts/card-images.mjs <pack-docs-images-dir> <pack-id> <name1> [name2 ...]");
  process.exit(1);
}
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error(`pack id must be kebab-case: ${id}`);
if (names.length > 8) throw new Error("the catalog shows at most 8 images per pack");
const out = path.join(DIR, "assets/packs");
mkdirSync(out, { recursive: true });
names.forEach((name, i) => {
  const src = path.join(path.resolve(imagesDir), name.endsWith(".jpg") ? name : `${name}.jpg`);
  if (!existsSync(src)) throw new Error(`${src} not found`);
  const dest = path.join(out, `${id}-${i + 1}.jpg`);
  execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "82", "-z", "600", "960", src, "--out", dest], { stdio: "ignore" });
  console.log(`${path.relative(DIR, dest)}  <-  ${path.basename(src)}`);
});
console.log(`add ${names.length} entries to "images" in packs.json, in this order, each with a Japanese alt that says what the screen shows`);
