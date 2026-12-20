import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after, before } from "node:test";
import { parse } from "parse5";
import { build as buildVitePress } from "vitepress";
import { readJson, repoRoot } from "../scripts/lib/fs.mjs";
import { attribute, walkMarkup } from "../scripts/lib/markup.mjs";
import { UI_RULES } from "../scripts/lib/ui-rules.mjs";
import { buildRouteTable } from "../site/lib/routes.mjs";

const siteCheckScript = path.join(repoRoot, "scripts/site-check.mjs");
let buildScratchDir = "";
let distDir = "";

before(async () => {
  const cacheRoot = path.join(repoRoot, ".cache");
  await fs.mkdir(cacheRoot, { recursive: true });
  buildScratchDir = await fs.mkdtemp(path.join(cacheRoot, "site-agent-build-"));
  distDir = path.join(buildScratchDir, "dist");
  const tempDir = path.join(buildScratchDir, ".temp");
  const cacheDir = path.join(buildScratchDir, "vite-cache");
  await buildVitePress(path.join(repoRoot, "site"), {
    outDir: distDir,
    onAfterConfigResolve(siteConfig) {
      siteConfig.tempDir = tempDir;
      siteConfig.cacheDir = cacheDir;
    },
  });
});

after(async () => {
  if (buildScratchDir) {
    await fs.rm(buildScratchDir, { recursive: true, force: true });
  }
});

async function copyDist(t) {
  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-agent-files-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));
  const copyDir = path.join(scratch, "dist");
  await fs.cp(distDir, copyDir, { recursive: true });
  return { scratch, copyDir };
}

function getMarkdownAlternateLinks(html) {
  const doc = parse(html);
  const links = [];
  walkMarkup(doc, (node) => {
    if (node.tagName !== "link") return;
    const rel = (attribute(node, "rel") ?? "").split(/\s+/).map((token) => token.toLowerCase());
    const type = (attribute(node, "type") ?? "").toLowerCase();
    if (rel.includes("alternate") && type === "text/markdown") {
      links.push(attribute(node, "href") ?? "");
    }
  });
  return links;
}

test("site:build emits Markdown twins, alternate links, llms.txt, llms-full.txt, and components.json", async () => {
  const routeTable = await buildRouteTable();
  const uiPkg = await readJson("packages/ui/package.json");
  const d1ComponentsBytes = await fs.readFile(path.join(repoRoot, "exports/ui/components.json"));

  // 1. dist/components.json must match D1 exports/ui/components.json byte-for-byte.
  const builtComponentsBytes = await fs.readFile(path.join(distDir, "components.json"));
  assert.equal(
    builtComponentsBytes.equals(d1ComponentsBytes),
    true,
    "dist/components.json must match exports/ui/components.json byte-for-byte",
  );

  // 2. Every canonical route has a .md twin and an exact <link rel="alternate" type="text/markdown"> in <head>.
  for (const route of routeTable.routes) {
    const htmlPath = path.join(distDir, route.outputHtml);
    const html = await fs.readFile(htmlPath, "utf8");
    const altLinks = getMarkdownAlternateLinks(html);
    assert.deepEqual(
      altLinks,
      [route.markdownFullPath],
      `${route.outputHtml} must emit exact alternate markdown link ${route.markdownFullPath}`,
    );

    const twinPath = path.join(distDir, route.markdownPath);
    const twinText = await fs.readFile(twinPath, "utf8");
    assert.match(twinText, /^---\n/, `${route.markdownPath}: missing frontmatter opening`);
    assert.match(twinText, new RegExp(`^title: ${JSON.stringify(route.title).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
    assert.match(twinText, new RegExp(`^path: ${JSON.stringify(route.path).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
    assert.match(twinText, new RegExp(`^url: ${JSON.stringify(route.url).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
    assert.match(twinText, new RegExp(`^version: ${JSON.stringify(uiPkg.version).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
    assert.doesNotMatch(twinText, /\b4\.0\.0\b/, `${route.markdownPath} must not contain 4.0.0`);

    if (route.kind === "component") {
      assert.match(
        twinText,
        new RegExp(`^# ${uiPkg.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} ${uiPkg.version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} — ${route.title}$`, "m"),
        `${route.markdownPath} must source heading from D1 component doc`,
      );
      assert.match(twinText, /^## Example$/m, `${route.markdownPath} must include D1 Example section`);
      assert.match(twinText, /^## API$/m, `${route.markdownPath} must include D1 API section`);
    }
  }

  // 3. dist/llms.txt names @j3w1/ui <version>, includes shared reuse rules, links to llms-full.txt & components.json,
  //    and lists every canonical route twin in exact sidebar order.
  const llmsTxt = await fs.readFile(path.join(distDir, "llms.txt"), "utf8");
  assert.ok(llmsTxt.includes(`${uiPkg.name} ${uiPkg.version}`), "llms.txt must name @j3w1/ui <version>");
  assert.doesNotMatch(llmsTxt, /\b4\.0\.0\b/, "llms.txt must not mention 4.0.0");
  assert.ok(llmsTxt.includes(UI_RULES), "llms.txt must include shared UI_RULES from scripts/lib/ui-rules.mjs");
  assert.ok(llmsTxt.includes(`${routeTable.site.url}llms-full.txt`), "llms.txt must link to llms-full.txt");
  assert.ok(llmsTxt.includes(`${routeTable.site.url}components.json`), "llms.txt must link to components.json");

  let prevLlmsIndex = -1;
  for (const route of routeTable.routes) {
    const idx = llmsTxt.indexOf(`(${route.markdownUrl})`);
    assert.ok(idx > prevLlmsIndex, `llms.txt route order violated at ${route.path} (${route.markdownUrl})`);
    prevLlmsIndex = idx;
  }

  // 4. dist/llms-full.txt concatenates every canonical twin in exact canonical sidebar reading order.
  const llmsFullTxt = await fs.readFile(path.join(distDir, "llms-full.txt"), "utf8");
  assert.ok(llmsFullTxt.includes(`${uiPkg.name} ${uiPkg.version}`), "llms-full.txt must name @j3w1/ui <version>");
  assert.doesNotMatch(llmsFullTxt, /\b4\.0\.0\b/, "llms-full.txt must not mention 4.0.0");

  let prevFullIndex = -1;
  for (const route of routeTable.routes) {
    const marker = `MARKDOWN: ${route.markdownUrl}`;
    const idx = llmsFullTxt.indexOf(marker);
    assert.ok(idx > prevFullIndex, `llms-full.txt sidebar order violated at ${route.path}`);
    prevFullIndex = idx;
  }

  // 5. Determinism: zero timestamps or commit hashes; regenerated output matches built files byte-for-byte.
  const headShort = spawnSync("git", ["rev-parse", "--short", "HEAD"], { cwd: repoRoot, encoding: "utf8" }).stdout.trim();
  for (const [name, content] of [["llms.txt", llmsTxt], ["llms-full.txt", llmsFullTxt]]) {
    assert.doesNotMatch(content, /\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}/, `${name} must not embed timestamps`);
    assert.doesNotMatch(content, /\b[0-9a-f]{40}\b/i, `${name} must not embed 40-char commit hashes`);
    if (headShort) {
      assert.equal(content.includes(headShort), false, `${name} must not embed short HEAD SHA`);
    }
  }

  const { generateAgentFiles } = await import("../site/lib/agent-files.mjs");
  const first = await generateAgentFiles();
  const second = await generateAgentFiles();
  assert.equal(first.llmsTxt, second.llmsTxt, "llms.txt generation must be deterministic");
  assert.equal(first.llmsFullTxt, second.llmsFullTxt, "llms-full.txt generation must be deterministic");
  assert.equal(first.llmsTxt, llmsTxt, "dist/llms.txt must match generator output");
  assert.equal(first.llmsFullTxt, llmsFullTxt, "dist/llms-full.txt must match generator output");
});

test("checkAgentDrift, checkDocsLint, and checkAnchors all pass on clean built dist/", async () => {
  const { checkAgentDrift, checkDocsLint, checkAnchors } = await import("../site/lib/agent-files.mjs");

  const drift = await checkAgentDrift(distDir);
  assert.equal(drift.ok, true, `checkAgentDrift failed:\n${JSON.stringify(drift.errors, null, 2)}`);

  const lint = await checkDocsLint(distDir);
  assert.equal(lint.ok, true, `checkDocsLint failed:\n${JSON.stringify(lint.errors, null, 2)}`);

  const anchors = await checkAnchors(distDir);
  assert.equal(anchors.ok, true, `checkAnchors failed:\n${JSON.stringify(anchors.errors, null, 2)}`);
});

test("checkAgentDrift detects modified twin, missing twin, orphan .md, modified llms.txt, llms-full.txt, components.json, and broken alternate link", async (t) => {
  const { checkAgentDrift } = await import("../site/lib/agent-files.mjs");

  // Modified twin
  {
    const { copyDir } = await copyDist(t);
    await fs.appendFile(path.join(copyDir, "introduction.md"), "\nTampered line.\n", "utf8");
    const res = await checkAgentDrift(copyDir);
    assert.equal(res.ok, false, "must fail on modified twin");
    assert.ok(res.errors.some((e) => e.file === "introduction.md"), "must report introduction.md drift");
  }

  // Missing twin
  {
    const { copyDir } = await copyDist(t);
    await fs.unlink(path.join(copyDir, "components/j3button.md"));
    const res = await checkAgentDrift(copyDir);
    assert.equal(res.ok, false, "must fail on missing twin");
    assert.ok(res.errors.some((e) => e.file === "components/j3button.md"), "must report missing twin");
  }

  // Orphan .md file
  {
    const { copyDir } = await copyDist(t);
    await fs.writeFile(path.join(copyDir, "orphan.md"), "# Orphan\n", "utf8");
    const res = await checkAgentDrift(copyDir);
    assert.equal(res.ok, false, "must fail on orphan .md file");
    assert.ok(res.errors.some((e) => e.file === "orphan.md"), "must report orphan.md");
  }

  // Modified llms.txt
  {
    const { copyDir } = await copyDist(t);
    await fs.appendFile(path.join(copyDir, "llms.txt"), "\n# Drift\n", "utf8");
    const res = await checkAgentDrift(copyDir);
    assert.equal(res.ok, false, "must fail on modified llms.txt");
    assert.ok(res.errors.some((e) => e.file === "llms.txt"), "must report llms.txt drift");
  }

  // Modified llms-full.txt
  {
    const { copyDir } = await copyDist(t);
    await fs.appendFile(path.join(copyDir, "llms-full.txt"), "\n# Drift\n", "utf8");
    const res = await checkAgentDrift(copyDir);
    assert.equal(res.ok, false, "must fail on modified llms-full.txt");
    assert.ok(res.errors.some((e) => e.file === "llms-full.txt"), "must report llms-full.txt drift");
  }

  // Modified components.json
  {
    const { copyDir } = await copyDist(t);
    await fs.writeFile(path.join(copyDir, "components.json"), "{}\n", "utf8");
    const res = await checkAgentDrift(copyDir);
    assert.equal(res.ok, false, "must fail on modified components.json");
    assert.ok(res.errors.some((e) => e.file === "components.json"), "must report components.json drift");
  }

  // Missing alternate link in HTML
  {
    const { copyDir } = await copyDist(t);
    const introHtmlPath = path.join(copyDir, "introduction/index.html");
    const html = await fs.readFile(introHtmlPath, "utf8");
    const stripped = html.replace(/<link[^>]*type="text\/markdown"[^>]*>/gi, "");
    await fs.writeFile(introHtmlPath, stripped, "utf8");
    const res = await checkAgentDrift(copyDir);
    assert.equal(res.ok, false, "must fail on missing alternate markdown link");
    assert.ok(res.errors.some((e) => e.file === "introduction/index.html"), "must report missing link in HTML");
  }
});

test("checkDocsLint rejects 4.0.0, D-042, Without Vue, Figma, New badges, and raw theme colour literals", async (t) => {
  const { checkDocsLint } = await import("../site/lib/agent-files.mjs");

  const markdownCases = [
    ["4.0.0 version mention", "introduction.md", "\nSee version 4.0.0.\n"],
    ["decision number D-042", "introduction.md", "\nPer D-042 we keep this.\n"],
    ["Without Vue reference", "install.md", "\nUse Without Vue mode.\n"],
    ["Figma reference", "colour.md", "\nOpen the Figma kit.\n"],
    ["[NEW] badge", "principles.md", "\n[NEW] Feature\n"],
    ["> New callout badge", "principles.md", "\n> New component\n"],
  ];

  for (const [label, relFile, injection] of markdownCases) {
    const { copyDir } = await copyDist(t);
    await fs.appendFile(path.join(copyDir, relFile), injection, "utf8");
    const res = await checkDocsLint(copyDir);
    assert.equal(res.ok, false, `checkDocsLint must fail on ${label}`);
    assert.ok(res.errors.some((e) => e.file === relFile), `must report ${relFile} for ${label}`);
  }

  const htmlCases = [
    ["badge-new class in HTML", "introduction/index.html", '<span class="badge-new">New</span>'],
    ["data-new attribute in HTML", "introduction/index.html", '<span data-new="true">Badge</span>'],
    ["4.0.0 in HTML", "introduction/index.html", "<p>Release 4.0.0</p>"],
    ["D-042 in HTML", "introduction/index.html", "<p>Decision D-042</p>"],
    ["Without Vue in HTML", "introduction/index.html", "<p>Without Vue guide</p>"],
  ];

  for (const [label, relFile, snippet] of htmlCases) {
    const { copyDir } = await copyDist(t);
    const full = path.join(copyDir, relFile);
    const html = await fs.readFile(full, "utf8");
    await fs.writeFile(full, html.replace("</main>", `${snippet}</main>`), "utf8");
    const res = await checkDocsLint(copyDir);
    assert.equal(res.ok, false, `checkDocsLint must fail on ${label}`);
    assert.ok(res.errors.some((e) => e.file === relFile), `must report ${relFile} for ${label}`);
  }

  // Raw colour literal in themeDir
  {
    const { scratch, copyDir } = await copyDist(t);
    const fakeThemeDir = path.join(scratch, "theme");
    await fs.mkdir(fakeThemeDir, { recursive: true });
    await fs.writeFile(path.join(fakeThemeDir, "bad.css"), ".x { color: #e53935; }\n", "utf8");
    const res = await checkDocsLint(copyDir, { themeDir: fakeThemeDir });
    assert.equal(res.ok, false, "checkDocsLint must fail on raw hex colour literal in theme dir");
    assert.ok(res.errors.some((e) => e.file.endsWith("bad.css")), "must report bad.css");
  }
});

test("checkAnchors rejects broken internal links and missing #fragment anchors", async (t) => {
  const { checkAnchors } = await import("../site/lib/agent-files.mjs");

  // Broken internal link
  {
    const { copyDir } = await copyDist(t);
    const full = path.join(copyDir, "introduction/index.html");
    const html = await fs.readFile(full, "utf8");
    await fs.writeFile(
      full,
      html.replace("</main>", '<a href="/theme/does-not-exist/">Broken</a></main>'),
      "utf8",
    );
    const res = await checkAnchors(copyDir);
    assert.equal(res.ok, false, "checkAnchors must fail on broken internal link");
    assert.ok(res.errors.some((e) => e.file === "introduction/index.html" && e.message.includes("/theme/does-not-exist/")));
  }

  // Broken same-page #missing-anchor
  {
    const { copyDir } = await copyDist(t);
    const full = path.join(copyDir, "introduction/index.html");
    const html = await fs.readFile(full, "utf8");
    await fs.writeFile(
      full,
      html.replace("</main>", '<a href="#missing-anchor">Broken anchor</a></main>'),
      "utf8",
    );
    const res = await checkAnchors(copyDir);
    assert.equal(res.ok, false, "checkAnchors must fail on broken same-page #missing-anchor");
    assert.ok(res.errors.some((e) => e.file === "introduction/index.html" && e.message.includes("#missing-anchor")));
  }

  // Broken cross-page #missing-anchor
  {
    const { copyDir } = await copyDist(t);
    const full = path.join(copyDir, "index.html");
    const html = await fs.readFile(full, "utf8");
    await fs.writeFile(
      full,
      html.replace("</main>", '<a href="/theme/introduction/#missing-anchor">Broken cross-page anchor</a></main>'),
      "utf8",
    );
    const res = await checkAnchors(copyDir);
    assert.equal(res.ok, false, "checkAnchors must fail on broken cross-page #missing-anchor");
    assert.ok(res.errors.some((e) => e.file === "index.html" && e.message.includes("#missing-anchor")));
  }
});

test("scripts/site-check.mjs CLI passes on clean dist, fails on broken dist, and rejects malformed flags", async (t) => {
  const { parseArgs } = await import("../scripts/site-check.mjs");
  assert.deepEqual(parseArgs([]), { asJson: false, distDir: null });
  assert.deepEqual(parseArgs(["--json"]), { asJson: true, distDir: null });

  const pass = spawnSync(process.execPath, [siteCheckScript, "--dist", distDir, "--json"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  assert.equal(pass.status, 0, `site-check.mjs --json failed:\n${pass.stdout}\n${pass.stderr}`);
  const report = JSON.parse(pass.stdout);
  assert.equal(report.ok, true);
  assert.equal(report.checks.agentDrift.ok, true);
  assert.equal(report.checks.docsLint.ok, true);
  assert.equal(report.checks.anchors.ok, true);

  // Fails with non-zero exit on broken copy
  const { copyDir } = await copyDist(t);
  await fs.writeFile(path.join(copyDir, "orphan.md"), "# Orphan\n", "utf8");
  const fail = spawnSync(process.execPath, [siteCheckScript, "--dist", copyDir, "--json"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  assert.notEqual(fail.status, 0, "site-check.mjs must exit non-zero on drift");
  const failReport = JSON.parse(fail.stdout);
  assert.equal(failReport.ok, false);
  assert.equal(failReport.checks.agentDrift.ok, false);

  // Rejects malformed flags strictly before reading/writing
  for (const badArgs of [
    ["--dist", "--json"],
    ["--dist"],
    ["--dist", "   "],
    ["--unknown"],
    ["--dist", "a", "--dist", "b"],
    ["positional"],
  ]) {
    const res = spawnSync(process.execPath, [siteCheckScript, ...badArgs], {
      cwd: repoRoot,
      encoding: "utf8",
    });
    assert.notEqual(res.status, 0, `expected non-zero exit for malformed args: ${badArgs.join(" ")}`);
  }
});

test("scripts/ci/select.mjs classifies site-check.mjs and site-agent-files.test.js as core paths", async () => {
  const { plan } = await import("../scripts/ci/select.mjs");
  const registry = await readJson("scripts/ci/proofs.json");
  const p = plan({
    registry,
    event: "pull_request",
    paths: [
      "site/lib/agent-files.mjs",
      "site/.vitepress/config.mts",
      "scripts/site-check.mjs",
      "tests/site-agent-files.test.js",
    ],
  });
  assert.deepEqual(p.ports, [], `expected 0 ports for core site agent files, got: ${p.ports.join(", ")} (reasons: ${p.reasons.join("; ")})`);
});
