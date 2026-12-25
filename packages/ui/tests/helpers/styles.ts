import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const stylesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../src/styles");

/**
 * Reads packages/ui/src/styles/index.css and recursively expands local `./...` @import rules
 * in exact cascade order (leaving external token imports untouched).
 */
export function readUiStyles(entry = path.join(stylesDir, "index.css")): string {
  const text = readFileSync(entry, "utf8");
  const dir = path.dirname(entry);
  return text
    .split("\n")
    .map((line) => {
      const match = line.match(/^@import\s+["'](\.\/[^"']+)["'];\s*$/);
      return match ? readUiStyles(path.resolve(dir, match[1])) : line;
    })
    .join("\n");
}
