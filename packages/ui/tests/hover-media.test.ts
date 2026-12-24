import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

/** Every selector with :hover, and whether a (hover: hover) query encloses it. */
function hoverRules(css: string): { selector: string; guarded: boolean }[] {
  const open: string[] = [], found: { selector: string; guarded: boolean }[] = [];
  let head = "";
  for (const char of css.replace(/\/\*[\s\S]*?\*\//g, "")) {
    if (char === "{") {
      const selector = head.trim();
      if (selector.includes(":hover") && !selector.startsWith("@")) {
        found.push({ selector, guarded: open.some(rule => /^@media[^{]*\(hover: hover\)/.test(rule)) });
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
});

// Rule mobile.layout: a tapped control must not keep a hover look.
it.each([["j3messagebubble", 4], ["j3prose", 2]] as const)("%s keeps its hover looks under (hover: hover)", (file, count) => {
  const rules = hoverRules(readFileSync(fileURLToPath(new URL(`../src/styles/components/${file}.css`, import.meta.url)), "utf8"));
  expect(rules).toHaveLength(count);
  expect(rules.filter(rule => !rule.guarded)).toEqual([]);
});
