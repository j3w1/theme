import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const read = (file: string) => readFileSync(fileURLToPath(new URL(file, import.meta.url)), "utf8");
const pkg = JSON.parse(read("../package.json"));
const paths = [".", "./code", "./documents", "./docs", "./docs/vitepress", "./docs/vitepress-config", "./docs/vitepress.css", "./styles.css", "./tokens.css"];

it("publishes the nine UI entry points with Vue required and optional feature peers", () => {
  expect(Object.keys(pkg.exports).sort()).toEqual([...paths].sort());
  expect(pkg.peerDependencies.vue).toBeTruthy();
  expect(pkg.peerDependenciesMeta.vue?.optional).not.toBe(true);
  for (const peer of ["shiki", "pdfjs-dist", "vitepress"]) {
    expect(pkg.peerDependencies[peer]).toBeTruthy();
    expect(pkg.peerDependenciesMeta[peer]?.optional).toBe(true);
  }
});

const peerByPath = new Map([
  [".", "vue"],
  ["./code", "shiki"],
  ["./documents", "pdfjs-dist"],
  ["./docs/vitepress", "vitepress"],
  ["./docs/vitepress-config", "vitepress"],
]);

const rows = Object.keys(pkg.exports).map((path) => {
  const entry = `- \`${pkg.name}${path.slice(1)}\``;
  const peer = peerByPath.get(path);
  if (!peer) return entry;
  const requirement = pkg.peerDependenciesMeta[peer]?.optional ? "optional" : "required";
  return `${entry} — Peer dependency — \`${peer}\` (${requirement}).`;
});

function checkEntryRows(section: string) {
  expect(section).toEqual(`\n\n${rows.join("\n")}\n\n`);
}

it.each(["../README.md", "../../../agents/consume.md"])("keeps %s in sync with package exports", (file) => {
  const parts = read(file).split("\n## Entry points");
  expect(parts).toHaveLength(2);
  const section = parts[1].split("## Import descriptions\n")[0];
  checkEntryRows(section);
  expect(() => checkEntryRows(section.trimEnd() + "\n* `@j3w1/ui/pdf` — viewer\n\n")).toThrow();
  expect(() => checkEntryRows(section.replace("`pdfjs-dist` (optional)", "`pdfjs-dist` (required)"))).toThrow();
  expect(() => checkEntryRows("\n\n - `@j3w1/ui/pdf` — viewer\n" + section.slice(2))).toThrow();
  expect(() => checkEntryRows(section.replace(
    "Peer dependency — `pdfjs-dist` (optional).",
    "This entry point requires PDF.js, even though the manifest lists `pdfjs-dist` (optional).",
  ))).toThrow();
});
