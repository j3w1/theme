import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const read = (file: string) => readFileSync(fileURLToPath(new URL(file, import.meta.url)), "utf8");
const pkg = JSON.parse(read("../package.json"));
const paths = [".", "./code", "./documents", "./docs", "./styles.css", "./tokens.css"];

it("publishes the six UI entry points with Vue required and optional feature peers", () => {
  expect(Object.keys(pkg.exports).sort()).toEqual([...paths].sort());
  expect(pkg.peerDependencies.vue).toBeTruthy();
  expect(pkg.peerDependenciesMeta.vue?.optional).not.toBe(true);
  for (const peer of ["shiki", "pdfjs-dist"]) {
    expect(pkg.peerDependencies[peer]).toBeTruthy();
    expect(pkg.peerDependenciesMeta[peer]?.optional).toBe(true);
  }
});

const peerByPath = new Map([
  ["", "vue"],
  ["/code", "shiki"],
  ["/documents", "pdfjs-dist"],
]);

// Keep one entry per line so alternate bullets or extra prose cannot disappear
// from the comparison. Each feature names its peer and requirement explicitly.
function checkEntryRows(section: string) {
  for (const row of section.trim().split("\n")) {
    const match = /^- `([^`]+)` — (.+)$/.exec(row);
    if (!match) throw new Error(`Unexpected entry point row: ${row}`);
    const [, name, description] = match;
    const peer = peerByPath.get(name.slice(pkg.name.length));
    const requirements = description.match(/\b(required|optional)\b/gi) ?? [];
    if (!peer) {
      expect(requirements).toEqual([]);
      continue;
    }
    const requirement = pkg.peerDependenciesMeta[peer]?.optional ? "optional" : "required";
    expect(requirements).toEqual([requirement]);
    expect(description).toContain(`\`${peer}\` (${requirement})`);
  }
}

it.each(["../README.md", "../../../agents/consume.md"])("keeps %s in sync with package exports", (file) => {
  const section = read(file).split(/^## Entry points$/m)[1]?.split(/^## /m)[0];
  expect(section).toBeDefined();
  const imports = Array.from(section.matchAll(/^- `([^`]+)`/gm), (match) => match[1]);
  const expected = Object.keys(pkg.exports).map((key) => pkg.name + key.slice(1));
  expect(imports.sort()).toEqual(expected.sort());
  checkEntryRows(section);
  expect(() => checkEntryRows(section.trimEnd() + "\n* `@j3w1/ui/pdf` — viewer")).toThrow();
  expect(() => checkEntryRows(section.replace("`pdfjs-dist` (optional)", "`pdfjs-dist` (required)"))).toThrow();
});
