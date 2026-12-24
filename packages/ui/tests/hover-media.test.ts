import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

// Not new URL(`…${file}…`, import.meta.url): Vite rewrites that form and can point it at another file.
const styles = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/styles/components");

/** Every selector with :hover, and whether a (hover: hover) query encloses it. */
function hoverRules(css: string): { selector: string; guarded: boolean }[] {
  const open: string[] = [], found: { selector: string; guarded: boolean }[] = [];
  let head = "";
  for (const char of css.replace(/\/\*[\s\S]*?\*\//g, "")) {
    if (char === "{") {
      const selector = head.trim();
      if (selector.includes(":hover") && !selector.startsWith("@")) {
        found.push({ selector, guarded: open.some(rule => /^@media \(hover: hover\)(?: and [^,]+)?$/.test(rule)) });
      }
      open.push(selector);
      head = "";
    } else if (char === "}") {
      open.pop();
      head = "";
    } else head = char === ";" ? "" : head + char;
  }
  return found;
}

it("tells a guarded hover rule from an unguarded one", () => {
  expect(hoverRules("a:hover { color: red } @media (hover: hover) { b:hover { color: red } }")).toEqual([
    { selector: "a:hover", guarded: false }, { selector: "b:hover", guarded: true },
  ]);
  for (const query of ["not (hover: hover)", "(hover: hover), (pointer: coarse)"]) {
    expect(hoverRules(`@media ${query} { a:hover { color: red } }`)).toEqual([{ selector: "a:hover", guarded: false }]);
  }
});

// Rule mobile.layout: a tapped control must not keep a hover look.
it.each([["j3messagebubble", ".j3-message-bubble"], ["j3prose", ".j3-prose"]])("%s keeps its hover looks under (hover: hover)", (file, root) => {
  const rules = hoverRules(readFileSync(path.join(styles, `${file}.css`), "utf8"));
  expect(rules.length).toBeGreaterThan(0);
  expect(rules.every(rule => rule.selector.includes(root))).toBe(true);
  expect(rules.filter(rule => !rule.guarded)).toEqual([]);
});
