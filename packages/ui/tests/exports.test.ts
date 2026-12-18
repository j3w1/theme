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

it.each(["../README.md", "../../../agents/consume.md"])("keeps %s in sync with package exports", (file) => {
  const section = read(file).split(/^## Entry points$/m)[1]?.split(/^## /m)[0];
  expect(section).toBeDefined();
  const imports = Array.from(section.matchAll(/^- `([^`]+)`/gm), (match) => match[1]);
  const expected = Object.keys(pkg.exports).map((key) => pkg.name + key.slice(1));
  expect(imports.sort()).toEqual(expected.sort());
});
