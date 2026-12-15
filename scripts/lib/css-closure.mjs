/* Resolves relative CSS @import closures for maintained standalone recipes and
   component CSS contract tests, rejecting external, absolute, escaping, or
   circular imports. */

import { promises as fs } from "node:fs";
import path from "node:path";
import postcss from "postcss";

export async function cssSourceClosure(root, entries, { read = (name) => fs.readFile(path.join(root, name), "utf8") } = {}) {
  const files = new Map();
  const visiting = new Set();
  const visit = async (relative) => {
    const name = path.posix.normalize(relative);
    if (name.startsWith("../") || path.posix.isAbsolute(name) || name.includes("\\")) throw new Error(`Unsafe CSS dependency: ${name}`);
    if (visiting.has(name)) throw new Error(`Circular CSS dependency: ${name}`);
    if (files.has(name)) return;
    visiting.add(name);
    const content = await read(name);
    if (typeof content !== "string") throw new Error(`Missing CSS dependency: ${name}`);
    const tree = postcss.parse(content.replaceAll("\r\n", "\n"));
    const imports = [];
    tree.walkAtRules("import", (rule) => {
      const match = /^["']([^"']+)["']$/.exec(rule.params);
      if (!match || /^(?:[a-z]+:|\/)/i.test(match[1])) throw new Error(`Unsupported CSS import: ${name}: ${rule.params}`);
      imports.push(path.posix.join(path.posix.dirname(name), match[1]));
      rule.remove();
    });
    for (const dependency of imports) await visit(dependency);
    visiting.delete(name);
    files.set(name, tree.toString());
  };
  for (const entry of entries) await visit(entry);
  return files;
}
