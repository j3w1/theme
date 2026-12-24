/* The site serves the web fonts of fonts/, so it also publishes their licences.
   They stand beside the built fonts as plain text: a .md file would count as a
   Markdown page. */

import { promises as fs } from "node:fs";
import path from "node:path";
import { readJson, repoRoot } from "../../scripts/lib/fs.mjs";

const FONTS = path.join(repoRoot, "fonts");

/* [{ source, target }]: one entry per licence in fonts/manifest.json. */
export async function fontLicences() {
  const { families } = await readJson("fonts/manifest.json");
  return [...new Set(families.map((family) => family.licence))].map((source) => ({
    source: path.join(FONTS, source),
    target: `assets/${path.posix.dirname(source)}-LICENSE.txt`,
  }));
}

export async function emitFontLicences(distDir) {
  await fs.mkdir(path.join(distDir, "assets"), { recursive: true });
  for (const { source, target } of await fontLicences()) await fs.copyFile(source, path.join(distDir, target));
}
