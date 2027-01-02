import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after, before } from "node:test";
import { parse } from "parse5";
import { readJson, repoRoot } from "../scripts/lib/fs.mjs";
import { attribute, walkMarkup } from "../scripts/lib/markup.mjs";
import { checkBuilt, loadRetired } from "../scripts/lib/release-scan.mjs";
import { buildRouteTable } from "../site/lib/routes.mjs";
import { cleanupSharedSiteDist, getSharedSiteDist } from "./helpers/site-dist.mjs";

const siteCheckScript = path.join(repoRoot, "scripts/site-check.mjs");
let distDir = "";

before(async () => {
  distDir = await getSharedSiteDist();
});

after(async () => {
  await cleanupSharedSiteDist();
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

test("VitePress programmatic build (isolated outDir) emits Markdown twins, alternate links, short llms.txt, and projected components.json without llms-full.txt", async () => {
  const routeTable = await buildRouteTable();
  const uiPkg = await readJson("packages/ui/package.json");
  const d1ComponentsJson = await readJson("exports/ui/components.json");
  const expectedComponentsBytes = Buffer.from(
    `${JSON.stringify({ ...d1ComponentsJson, version: uiPkg.version }, null, 2)}\n`,
    "utf8",
  );

  // 1. dist/components.json projects top-level version to package.version deterministically (never 4.0.0).
  const builtComponentsBytes = await fs.readFile(path.join(distDir, "components.json"));
  assert.equal(
    builtComponentsBytes.equals(expectedComponentsBytes),
    true,
    "dist/components.json must match projected exports/ui/components.json (version -> package.version) byte-for-byte",
  );
  const builtComponentsJson = JSON.parse(builtComponentsBytes.toString("utf8"));
  assert.equal(builtComponentsJson.version, uiPkg.version, "dist/components.json top-level version must match package.version");
  assert.notEqual(builtComponentsJson.version, "4.0.0", "dist/components.json must not carry 4.0.0");

  // 2. Every canonical route has a .md twin and an exact <link rel="alternate" type="text/markdown"> in <head>.
  const escapeRe = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const route of routeTable.routes) {
    const htmlPath = path.join(distDir, route.outputHtml);
    const html = await fs.readFile(htmlPath, "utf8");
    const altLinks = getMarkdownAlternateLinks(html);
    assert.deepEqual(
      altLinks,
      [route.markdownFullPath],
      `${route.outputHtml} must emit exact alternate markdown link ${route.markdownFullPath}`,
    );
    assert.ok(
      html.includes(`https://github.com/j3w1/theme/blob/v${uiPkg.version}/agents/consume.md`),
      `${route.outputHtml} must expose tag-pinned agents/consume.md link in static HTML`,
    );
    if (route.kind === "component") {
      assert.ok(
        html.includes(`https://github.com/j3w1/theme/blob/v${uiPkg.version}/exports/ui/briefs/${route.id}.md`),
        `${route.outputHtml} must expose tag-pinned component brief link in static HTML`,
      );
      assert.ok(
        html.includes(`https://github.com/j3w1/theme/blob/v${uiPkg.version}/exports/ui/contracts/${route.id}.json`),
        `${route.outputHtml} must expose tag-pinned component contract link in static HTML`,
      );
    }

    const twinPath = path.join(distDir, route.markdownPath);
    const twinText = await fs.readFile(twinPath, "utf8");
    assert.match(twinText, /^---\n/, `${route.markdownPath}: missing frontmatter opening`);
    assert.match(twinText, new RegExp(`^title: ${escapeRe(JSON.stringify(route.title))}$`, "m"));
    assert.match(twinText, new RegExp(`^path: ${escapeRe(JSON.stringify(route.path))}$`, "m"));
    assert.match(twinText, new RegExp(`^url: ${escapeRe(JSON.stringify(route.url))}$`, "m"));
    assert.match(twinText, new RegExp(`^package: ${escapeRe(JSON.stringify(uiPkg.name))}$`, "m"));
    assert.match(twinText, new RegExp(`^version: ${escapeRe(JSON.stringify(uiPkg.version))}$`, "m"));
    assert.match(
      twinText,
      new RegExp(`^# ${escapeRe(uiPkg.name)} ${escapeRe(uiPkg.version)} — ${escapeRe(route.title)}$`, "m"),
      `${route.markdownPath} must carry @j3w1/ui <version> — <title> heading (A2)`,
    );
    assert.doesNotMatch(twinText, /\bv?4\.0\.0\b/i, `${route.markdownPath} must not contain 4.0.0`);

    if (route.kind === "component") {
      assert.match(twinText, /^## Example$/m, `${route.markdownPath} must include D1 Example section`);
      assert.match(twinText, /^## API$/m, `${route.markdownPath} must include D1 API section`);
    } else {
      for (const anchor of route.anchors) {
        assert.match(
          twinText,
          new RegExp(`^## .+ \\{#${escapeRe(anchor)}\\}$`, "m"),
          `${route.markdownPath} must retain explicit canonical heading ID {#${anchor}}`,
        );
      }
    }
  }

  const homeTwin = await fs.readFile(path.join(distDir, "index.md"), "utf8");
  assert.match(homeTwin, /^## Start here \{#start-here\}$/m, "index.md must retain ## Start here {#start-here}");

  // 3. dist/llms.txt is a short list of links to repository files at the released version (no llms-full.txt).
  const llmsTxt = await fs.readFile(path.join(distDir, "llms.txt"), "utf8");
  const tag = `v${uiPkg.version}`;
  assert.ok(llmsTxt.includes(`${uiPkg.name} ${uiPkg.version}`), "llms.txt must name @j3w1/ui <version>");
  assert.doesNotMatch(llmsTxt, /\b4\.0\.0\b/, "llms.txt must not mention 4.0.0");
  assert.equal(llmsTxt.includes("llms-full.txt"), false, "llms.txt must not link to llms-full.txt");
  for (const expectedLink of [
    "https://github.com/j3w1/theme/releases",
    `https://github.com/j3w1/theme/blob/${tag}/agents/consume.md`,
    `https://raw.githubusercontent.com/j3w1/theme/${tag}/exports/llms.txt`,
    `https://raw.githubusercontent.com/j3w1/theme/${tag}/theme.json`,
    `https://raw.githubusercontent.com/j3w1/theme/${tag}/exports/ui/components.json`,
    `https://github.com/j3w1/theme/tree/${tag}/exports/ui/briefs`,
    `https://github.com/j3w1/theme/tree/${tag}/exports/ui/contracts`,
    `https://raw.githubusercontent.com/j3w1/theme/${tag}/exports/tokens.resolved.json`,
    `https://raw.githubusercontent.com/j3w1/theme/${tag}/exports/tokens.css`,
    `https://github.com/j3w1/theme/blob/${tag}/AGENTS.md`,
  ]) {
    assert.ok(llmsTxt.includes(expectedLink), `llms.txt missing repository link ${expectedLink}`);
  }
  assert.ok(llmsTxt.split("\n").length <= 25, "site llms.txt must stay a short link list");

  // 4. dist/llms-full.txt is not published on the docs site.
  await assert.rejects(fs.access(path.join(distDir, "llms-full.txt")), "dist/llms-full.txt must not be emitted");

  // 5. Determinism: zero timestamps or commit hashes; regenerated output matches built files byte-for-byte.
  const headShort = spawnSync("git", ["rev-parse", "--short", "HEAD"], { cwd: repoRoot, encoding: "utf8" }).stdout.trim();
  assert.doesNotMatch(llmsTxt, /\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}/, "llms.txt must not embed timestamps");
  assert.doesNotMatch(llmsTxt, /\b[0-9a-f]{40}\b/i, "llms.txt must not embed 40-char commit hashes");
  if (headShort) {
    assert.equal(llmsTxt.includes(headShort), false, "llms.txt must not embed short HEAD SHA");
  }

  const { generateAgentFiles } = await import("../site/lib/agent-files.mjs");
  const first = await generateAgentFiles();
  const second = await generateAgentFiles();
  assert.equal(first.llmsFullTxt, undefined, "generateAgentFiles must not produce llmsFullTxt");
  assert.equal(first.llmsTxt, second.llmsTxt, "llms.txt generation must be deterministic");
  assert.equal(first.llmsTxt, llmsTxt, "dist/llms.txt must match generator output");
});

test("checkAgentDrift, checkDocsLint, and checkAnchors all pass on clean built dist/", async () => {
  const { checkAgentDrift, checkDocsLint, checkAnchors } = await import("../site/lib/agent-files.mjs");

  const drift = await checkAgentDrift(distDir);
  assert.equal(drift.ok, true, `checkAgentDrift failed:\n${JSON.stringify(drift.errors, null, 2)}`);

  const lint = await checkDocsLint(distDir);
  assert.equal(lint.ok, true, `checkDocsLint failed:\n${JSON.stringify(lint.errors, null, 2)}`);
  const styled = await Promise.all(["site/.vitepress/theme", "packages/ui/src/docs"].map((dir) => fs.readdir(path.join(repoRoot, dir), { recursive: true })));
  assert.equal(lint.stats.themeFilesScanned, styled.flat().filter((name) => /\.(?:css|vue)$/.test(name)).length, "the lint reads the site's theme and the package's page frame");
  assert.ok(Array.isArray(lint.inheritedD1Warnings), "checkDocsLint must expose inheritedD1Warnings array");
  assert.equal(
    lint.inheritedD1WarningsCount,
    lint.inheritedD1Warnings.length,
    "checkDocsLint must report inheritedD1WarningsCount matching inheritedD1Warnings.length",
  );
  assert.deepEqual(lint.inheritedD1Warnings, [], "component texts name no internal version, decision or work item");

  const anchors = await checkAnchors(distDir);
  assert.equal(anchors.ok, true, `checkAnchors failed:\n${JSON.stringify(anchors.errors, null, 2)}`);
});

test("the built site publishes the licence of every font it serves", async () => {
  const { fontLicences } = await import("../site/lib/font-licences.mjs");
  const licences = await fontLicences();
  assert.deepEqual(licences.map(({ target }) => target), ["assets/hack-nerd-font-LICENSE.txt", "assets/inter-LICENSE.txt"]);
  for (const { source, target } of licences) {
    assert.ok((await fs.readFile(source)).equals(await fs.readFile(path.join(distDir, target))), `${target} is the licence in fonts/`);
  }
});

test("every built page preloads the regular and bold text fonts", async () => {
  for (const page of ["introduction/index.html", "components/j3button/index.html"]) {
    const html = await fs.readFile(path.join(distDir, page), "utf8");
    const hrefs = [...html.matchAll(/<link [^>]*>/g)].map(([tag]) => tag)
      .filter((tag) => tag.includes('rel="preload"') && tag.includes('as="font"')).map((tag) => tag.match(/href="([^"]+)"/)[1]);
    assert.deepEqual(hrefs.map((href) => href.match(/HackNerdFont-(\w+)\./)?.[1]).sort(), ["Bold", "Regular"], page);
    for (const href of hrefs) await fs.access(path.join(distDir, href.replace(/^\/theme\//, "")));
  }
});

test("the built site has no retired value, stale exception or private material (platform.release-scan)", async () => {
  const { scanned } = await checkBuilt("site", distDir, await loadRetired());
  assert.ok(scanned > 100, `files scanned: ${scanned}`);
});

test("checkAgentDrift detects modified twin, missing twin, orphan .md, modified llms.txt, unexpected llms-full.txt, components.json, and broken alternate link", async (t) => {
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

  // Unexpected retired llms-full.txt
  {
    const { copyDir } = await copyDist(t);
    await fs.writeFile(path.join(copyDir, "llms-full.txt"), "# Retired\n", "utf8");
    const res = await checkAgentDrift(copyDir);
    assert.equal(res.ok, false, "must fail when retired llms-full.txt is present in dist/");
    assert.ok(res.errors.some((e) => e.file === "llms-full.txt" && e.rule === "retired-root-artifact"), "must report retired llms-full.txt");
  }

  // Modified components.json (including fixture carrying stale top-level "version": "4.0.0")
  {
    const { copyDir } = await copyDist(t);
    await fs.writeFile(path.join(copyDir, "components.json"), "{}\n", "utf8");
    const res = await checkAgentDrift(copyDir);
    assert.equal(res.ok, false, "must fail on modified components.json");
    assert.ok(res.errors.some((e) => e.file === "components.json"), "must report components.json drift");
  }
  {
    const { copyDir } = await copyDist(t);
    const builtCatalogue = JSON.parse(await fs.readFile(path.join(copyDir, "components.json"), "utf8"));
    builtCatalogue.version = "4.0.0";
    await fs.writeFile(path.join(copyDir, "components.json"), `${JSON.stringify(builtCatalogue, null, 2)}\n`, "utf8");
    const res = await checkAgentDrift(copyDir);
    assert.equal(res.ok, false, "must fail when dist/components.json carries stale 4.0.0 version");
    assert.ok(res.errors.some((e) => e.file === "components.json"), "must report components.json projection drift");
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

  // Alternate link hidden inside inert <template> in <head> must NOT satisfy checkAgentDrift (a2.7)
  {
    const { copyDir } = await copyDist(t);
    const introHtmlPath = path.join(copyDir, "introduction/index.html");
    const html = await fs.readFile(introHtmlPath, "utf8");
    const wrapped = html.replace(
      /(<link[^>]*type="text\/markdown"[^>]*>)/i,
      "<template>$1</template>",
    );
    await fs.writeFile(introHtmlPath, wrapped, "utf8");
    const res = await checkAgentDrift(copyDir);
    assert.equal(res.ok, false, "inert <template><link rel='alternate'></template> must not count as active link");
    assert.ok(res.errors.some((e) => e.file === "introduction/index.html"), "must report introduction/index.html");
  }

  // 404.html advertising /theme/404.md when 404.md does not exist must fail (a2.7)
  {
    const { copyDir } = await copyDist(t);
    const notFoundPath = path.join(copyDir, "404.html");
    const html = await fs.readFile(notFoundPath, "utf8");
    const patched = html.replace(
      "</head>",
      '<link rel="alternate" type="text/markdown" href="/theme/404.md"></head>',
    );
    await fs.writeFile(notFoundPath, patched, "utf8");
    const res = await checkAgentDrift(copyDir);
    assert.equal(res.ok, false, "404.html advertising missing /theme/404.md must fail checkAgentDrift");
    assert.ok(res.errors.some((e) => e.file === "404.html"), "must report 404.html broken alternate link");
  }

  // 404.html with misplaced Markdown alternate in <body> must fail (a4.10)
  {
    const { copyDir } = await copyDist(t);
    const notFoundPath = path.join(copyDir, "404.html");
    const html = await fs.readFile(notFoundPath, "utf8");
    const patched = html.replace(
      "</body>",
      '<link rel="alternate" type="text/markdown" href="/theme/404.md"></body>',
    );
    await fs.writeFile(notFoundPath, patched, "utf8");
    const res = await checkAgentDrift(copyDir);
    assert.equal(res.ok, false, "404.html misplaced body alternate link must fail checkAgentDrift");
    assert.ok(
      res.errors.some((e) => e.file === "404.html" && e.rule === "misplaced-alternate-link"),
      "must report 404.html misplaced-alternate-link",
    );
  }

  // Symlink entry inside dist/ must fail closed and expected canonical/root symlinks must never be opened (a2.5, a4.4)
  {
    const { copyDir } = await copyDist(t);
    await fs.symlink(path.join(copyDir, "introduction.md"), path.join(copyDir, "orphan.md"));
    const res = await checkAgentDrift(copyDir);
    assert.equal(res.ok, false, "symlink orphan.md in dist/ must fail checkAgentDrift");
    assert.ok(res.errors.some((e) => e.file === "orphan.md" && e.rule === "symlink-entry"), "must report symlink orphan.md");
  }
  {
    const { scratch, copyDir } = await copyDist(t);
    const externalRegular = path.join(scratch, "external-intro.md");
    await fs.copyFile(path.join(copyDir, "introduction.md"), externalRegular);
    await fs.unlink(path.join(copyDir, "introduction.md"));
    await fs.symlink(externalRegular, path.join(copyDir, "introduction.md"));
    const externalDir = path.join(scratch, "dir-target");
    await fs.mkdir(externalDir, { recursive: true });
    await fs.unlink(path.join(copyDir, "components.json"));
    await fs.symlink(externalDir, path.join(copyDir, "components.json"));
    const res = await checkAgentDrift(copyDir);
    assert.equal(res.ok, false, "canonical and root symlinks must fail closed without throwing");
    assert.ok(
      res.errors.some((e) => e.file === "introduction.md" && e.rule === "symlink-entry"),
      "must report introduction.md as symlink-entry",
    );
    assert.ok(
      res.errors.some((e) => e.file === "components.json" && e.rule === "symlink-entry"),
      "must report components.json as symlink-entry without opening directory target",
    );
    assert.equal(
      res.errors.some((e) => e.file === "introduction.md" && e.rule === "twin-drift"),
      false,
      "must not read through symlinked introduction.md",
    );
  }
});

test("checkDocsLint rejects stale/internal labels, split inline HTML, reader attributes, semantic New badges, PostCSS colour literals, symlinks, empty dist, and absent themeDir", async (t) => {
  const { checkDocsLint } = await import("../site/lib/agent-files.mjs");

  const uiPkg = await readJson("packages/ui/package.json");
  const rawJ3Button = await fs.readFile(path.join(repoRoot, "exports/ui/components/j3button.md"), "utf8");
  const normalizedJ3Button = rawJ3Button
    .replaceAll("\r\n", "\n")
    .replace(/^Theme \d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)? · /m, `Theme ${uiPkg.version} · `)
    .trimEnd();
  const j3ButtonLineCounts = new Map();
  for (const line of normalizedJ3Button.split("\n")) {
    j3ButtonLineCounts.set(line, (j3ButtonLineCounts.get(line) ?? 0) + 1);
  }
  const inheritedByComponent = new Map([["j3button", j3ButtonLineCounts]]);

  const tinyThemeRoot = await fs.mkdtemp(path.join(tmpdir(), "site-lint-theme-"));
  t.after(() => fs.rm(tinyThemeRoot, { recursive: true, force: true }));
  const tinyThemeDir = path.join(tinyThemeRoot, "theme");
  await fs.mkdir(tinyThemeDir, { recursive: true });
  await fs.writeFile(path.join(tinyThemeDir, "clean.css"), ".ok { color: var(--color-v5-text); }\n", "utf8");

  const makeTinyLintFixture = async (tCtx) => {
    const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-docs-lint-"));
    tCtx.after(() => fs.rm(scratch, { recursive: true, force: true }));
    const fixtureDist = path.join(scratch, "dist");
    await fs.mkdir(path.join(fixtureDist, "components"), { recursive: true });
    await fs.mkdir(path.join(fixtureDist, "introduction"), { recursive: true });
    await Promise.all([
      fs.writeFile(path.join(fixtureDist, "introduction.md"), "# Introduction\n\nClean page.\n", "utf8"),
      fs.writeFile(path.join(fixtureDist, "install.md"), "# Install\n\nClean page.\n", "utf8"),
      fs.writeFile(path.join(fixtureDist, "colour.md"), "# Colour\n\nClean page.\n", "utf8"),
      fs.writeFile(path.join(fixtureDist, "principles.md"), "# Principles\n\nClean page.\n", "utf8"),
      fs.writeFile(
        path.join(fixtureDist, "components/j3button.md"),
        '---\ntitle: "J3Button"\n---\n\n# J3Button\n\nClean component.\n',
        "utf8",
      ),
      fs.writeFile(
        path.join(fixtureDist, "introduction/index.html"),
        '<!doctype html><html><head><title>Introduction</title></head><body><main id="main"><p>Clean page</p></main></body></html>\n',
        "utf8",
      ),
    ]);
    return { scratch, fixtureDist };
  };

  const markdownCases = [
    ["4.0.0 version mention", "introduction.md", "\nSee version 4.0.0.\n"],
    ["prefixed v4.0.0 version mention", "introduction.md", "\nSee v4.0.0.\n"],
    ["internal mockup v1.38 in site doc twin", "introduction.md", "\nMatches v1.38 layout.\n"],
    ["internal work label C1-02 in site doc twin", "introduction.md", "\nTracked in C1-02.\n"],
    ["decision number D-042", "introduction.md", "\nPer D-042 we keep this.\n"],
    ["Without Vue reference", "install.md", "\nUse Without Vue mode.\n"],
    ["Figma reference", "colour.md", "\nOpen the Figma kit.\n"],
    ["[NEW] badge", "principles.md", "\n[NEW] Feature\n"],
    ["> New callout badge", "principles.md", "\n> New component\n"],
    ["injected non-verbatim v1.38 in component twin", "components/j3button.md", "\nSite-authored note mentioning v1.38.\n"],
    ["injected non-verbatim C1-02 in component twin", "components/j3button.md", "\nSite-authored note mentioning C1-02.\n"],
    ["injected v4.0.0 in component twin", "components/j3button.md", "\nSite-authored note mentioning v4.0.0.\n"],
    ["line-wrapped Without\\nVue in Markdown twin (a4.2)", "introduction.md", "\nUse Without\nVue mode.\n"],
    ["inline HTML <span>D-</span>042 in Markdown twin (a4.2)", "introduction.md", "\nPer <span>D-</span>042.\n"],
    ["inline HTML <span class='badge'>New</span> in Markdown twin (a4.2)", "introduction.md", '\n<span class="badge">New</span>\n'],
  ];

  for (const [label, relFile, injection] of markdownCases) {
    const { fixtureDist } = await makeTinyLintFixture(t);
    await fs.appendFile(path.join(fixtureDist, relFile), injection, "utf8");
    const res = await checkDocsLint(fixtureDist, { themeDir: tinyThemeDir, inheritedByComponent });
    assert.equal(res.ok, false, `checkDocsLint must fail on ${label}`);
    assert.ok(res.errors.some((e) => e.file === relFile), `must report ${relFile} for ${label}`);
  }

  const htmlCases = [
    ["badge-new class in HTML", "introduction/index.html", '<span class="badge-new">New</span>'],
    ["data-new attribute in HTML", "introduction/index.html", '<span data-new="true">Badge</span>'],
    ["semantic badge class with New text (a2.3)", "introduction/index.html", '<span class="badge">New</span>'],
    ["semantic j3-badge class with New text (a2.3)", "introduction/index.html", '<span class="j3-badge">New</span>'],
    ["4.0.0 in HTML", "introduction/index.html", "<p>Release 4.0.0</p>"],
    ["v4.0.0 in HTML (a2.2)", "introduction/index.html", "<p>Release v4.0.0</p>"],
    ["v1.38 in HTML (a2.2)", "introduction/index.html", "<p>Follows v1.38</p>"],
    ["C1-02 in HTML (a2.2)", "introduction/index.html", "<p>Waits for C1-02</p>"],
    ["D-042 in HTML", "introduction/index.html", "<p>Decision D-042</p>"],
    ["Without Vue in HTML", "introduction/index.html", "<p>Without Vue guide</p>"],
    ["split inline <b>4.</b>0.0 (a2.3)", "introduction/index.html", "<p>Version <b>4.</b>0.0</p>"],
    ["split inline <span>D-</span>042 (a2.3)", "introduction/index.html", "<p>Per <span>D-</span>042</p>"],
    ["img[alt*='Figma'] attribute (a2.3)", "introduction/index.html", '<img src="/theme/favicon.svg" alt="Open Figma preview">'],
    ["aria-label Without Vue attribute (a2.3)", "introduction/index.html", '<button aria-label="Without Vue mode">Go</button>'],
    ["title 4.0.0 attribute (a2.3)", "introduction/index.html", '<a href="#principles" title="Version 4.0.0">Link</a>'],
    ["split inline <label>D-</label>042 (a4.3)", "introduction/index.html", "<p><label>D-</label>042</p>"],
    ["input placeholder containing Figma (a4.3)", "introduction/index.html", '<input type="text" placeholder="Search Figma tokens">'],
    ["visible submit input value containing Without Vue (a4.3)", "introduction/index.html", '<input type="submit" value="Without Vue">'],
    ["VitePress VPBadge emitting New (a4.3)", "introduction/index.html", '<span class="VPBadge tip">New</span>'],
    ["a heading inside <details>", "introduction/index.html", "<details><summary>More</summary><div><h3>Rule</h3></div></details>"],
    ["a table inside <details>", "introduction/index.html", "<details><summary>More</summary><table><tr><td>Rule</td></tr></table></details>"],
  ];

  for (const [label, relFile, snippet] of htmlCases) {
    const { fixtureDist } = await makeTinyLintFixture(t);
    const full = path.join(fixtureDist, relFile);
    const html = await fs.readFile(full, "utf8");
    await fs.writeFile(full, html.replace("</main>", `${snippet}</main>`), "utf8");
    const res = await checkDocsLint(fixtureDist, { themeDir: tinyThemeDir, inheritedByComponent });
    assert.equal(res.ok, false, `checkDocsLint must fail on ${label}`);
    assert.ok(res.errors.some((e) => e.file === relFile), `must report ${relFile} for ${label}`);
  }

  const hidden = "<details>\n<summary>More</summary>\n\n### Rule\n\n</details>";
  for (const [label, relFile, add] of [
    ["a heading", "introduction/index.html", "<details><summary>More</summary><h3>Rule</h3></details>"],
    ["a role=table", "introduction/index.html", '<details><summary>More</summary><div role="table">Rule</div></details>'],
    ["a heading in a nested box's summary", "introduction/index.html", "<details><summary>A</summary><details><summary><h3>Rule</h3></summary></details></details>"],
    ["a Markdown heading between blank lines", "introduction.md", `\n${hidden}\n`],
  ]) {
    const { fixtureDist } = await makeTinyLintFixture(t);
    const full = path.join(fixtureDist, relFile);
    const text = await fs.readFile(full, "utf8");
    await fs.writeFile(full, relFile.endsWith(".html") ? text.replace("</main>", `${add}</main>`) : text + add, "utf8");
    const res = await checkDocsLint(fixtureDist, { themeDir: tinyThemeDir, inheritedByComponent });
    assert.ok(res.errors.some((e) => e.file === relFile && e.rule === "normative-in-details"), `${label} inside <details> must fail`);
  }

  {
    const { fixtureDist } = await makeTinyLintFixture(t);
    const full = path.join(fixtureDist, "introduction/index.html");
    const html = await fs.readFile(full, "utf8");
    await fs.writeFile(full, html.replace("</main>", "<details><summary><h3>More</h3></summary><p>Extra note.</p></details></main>"), "utf8");
    const res = await checkDocsLint(fixtureDist, { themeDir: tinyThemeDir, inheritedByComponent });
    assert.deepEqual(res.errors.filter((e) => e.rule === "normative-in-details"), [], "a heading in the visible <summary> is allowed");
  }

  // Raw colour literals in themeDir via PostCSS (a2.4): hex, named colour, oklch, Vue <style>
  for (const [label, fileName, content] of [
    ["hex literal in CSS", "bad.css", ".x { color: #e53935; }\n"],
    ["named colour rebeccapurple in CSS", "bad-named.css", ".x { color: rebeccapurple; }\n"],
    ["oklch() literal in CSS", "bad-oklch.css", ".x { background: oklch(62% 0.1 34); }\n"],
    ["color-mix() literal in CSS", "bad-mix.css", ".x { background: color-mix(in oklch, var(--color-v5-canvas) 80%, white); }\n"],
    ["named colour inside Vue <style>", "Bad.vue", "<template><div /></template>\n<style>.x { color: rebeccapurple; }</style>\n"],
  ]) {
    const { scratch, fixtureDist } = await makeTinyLintFixture(t);
    const fakeThemeDir = path.join(scratch, "theme");
    await fs.mkdir(fakeThemeDir, { recursive: true });
    await fs.writeFile(path.join(fakeThemeDir, fileName), content, "utf8");
    const res = await checkDocsLint(fixtureDist, { themeDir: fakeThemeDir, inheritedByComponent });
    assert.equal(res.ok, false, `checkDocsLint must reject ${label}`);
    assert.ok(res.errors.some((e) => e.file.endsWith(fileName) && e.rule === "raw-colour-literal"), `must report ${fileName} for ${label}`);
  }

  // Fixture-driven positive inheritedD1Warnings test (including Markdown-formatted D1 phrases like `With**out** Vue`) (a4.1, a5.1)
  {
    const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-inherited-fixture-"));
    t.after(() => fs.rm(scratch, { recursive: true, force: true }));
    const fixtureDist = path.join(scratch, "dist");
    await fs.mkdir(path.join(fixtureDist, "components"), { recursive: true });
    await fs.writeFile(
      path.join(fixtureDist, "index.html"),
      '<!doctype html><html><head><title>Fixture</title></head><body><main id="main"><p>Clean page</p></main></body></html>',
      "utf8",
    );
    const inheritedLine = "Inherited component note referencing v1.38 fixture.";
    const inheritedFormattedLine = "Use With**out** Vue mode.";
    await fs.writeFile(
      path.join(fixtureDist, "components/j3button.md"),
      `---\ntitle: J3Button\n---\n\n# J3Button\n\n${inheritedLine}\n\n${inheritedFormattedLine}\n`,
      "utf8",
    );
    const fixtureInherited = new Map([
      [
        "j3button",
        new Map([
          [inheritedLine, 1],
          [inheritedFormattedLine, 1],
        ]),
      ],
    ]);
    const res = await checkDocsLint(fixtureDist, { themeDir: tinyThemeDir, inheritedByComponent: fixtureInherited });
    assert.equal(res.ok, true, `verbatim fixture D1 lines must warn rather than error, got:\n${JSON.stringify(res.errors, null, 2)}`);
    assert.equal(res.inheritedD1WarningsCount, 2);
    assert.ok(
      res.inheritedD1Warnings.some((w) => w.file === "components/j3button.md" && w.rule === "internal-mockup-version" && w.line === 7),
      "must record raw verbatim D1 warning",
    );
    assert.ok(
      res.inheritedD1Warnings.some((w) => w.file === "components/j3button.md" && w.rule === "without-vue" && w.line === 9),
      "must record Markdown-formatted verbatim D1 phrase (`With**out** Vue`) in inheritedD1Warnings",
    );

    // Radio/checkbox submission values are NOT reader-facing text and must not be flagged (a5.3).
    await fs.writeFile(
      path.join(fixtureDist, "index.html"),
      '<!doctype html><html><head><title>Fixture</title></head><body><main id="main"><label><input type="radio" name="src" value="figma">External design file</label><label><input type="checkbox" value="Without Vue">Standalone</label></main></body></html>',
      "utf8",
    );
    const radioRes = await checkDocsLint(fixtureDist, { themeDir: tinyThemeDir, inheritedByComponent: fixtureInherited });
    assert.equal(
      radioRes.ok,
      true,
      `radio/checkbox hidden submission values must not trigger docs-lint, got:\n${JSON.stringify(radioRes.errors, null, 2)}`,
    );

    // Text taken over from a component source may not hide a heading or table either.
    await fs.writeFile(path.join(fixtureDist, "components/j3button.md"), `---\ntitle: J3Button\n---\n\n${hidden}\n`, "utf8");
    const hiddenLines = new Map(hidden.split("\n").filter(Boolean).map((line) => [line, 1]));
    const hiddenRes = await checkDocsLint(fixtureDist, { themeDir: tinyThemeDir, inheritedByComponent: new Map([["j3button", hiddenLines]]) });
    assert.ok(hiddenRes.errors.some((e) => e.file === "components/j3button.md" && e.rule === "normative-in-details"), "an inherited hidden heading is an error, not a warning");

    // A clean component twin with no inherited stale lines reports zero warnings and passes.
    await fs.writeFile(
      path.join(fixtureDist, "components/j3button.md"),
      "---\ntitle: J3Button\n---\n\n# J3Button\n\nClean current description.\n",
      "utf8",
    );
    const cleanRes = await checkDocsLint(fixtureDist, { themeDir: tinyThemeDir, inheritedByComponent: new Map() });
    assert.equal(cleanRes.ok, true, `clean fixture must pass, got:\n${JSON.stringify(cleanRes.errors, null, 2)}`);
    assert.equal(cleanRes.inheritedD1WarningsCount, 0);
  }

  // Colour-bearing image function inside non-colour property (`content: linear-gradient(red, white)`) MUST be rejected (a5.4)
  {
    const { scratch, fixtureDist } = await makeTinyLintFixture(t);
    const fakeThemeDir = path.join(scratch, "theme-gradient");
    await fs.mkdir(fakeThemeDir, { recursive: true });
    await fs.writeFile(
      path.join(fakeThemeDir, "bad-gradient.css"),
      ".x::before { content: linear-gradient(red, white); }\n",
      "utf8",
    );
    const res = await checkDocsLint(fixtureDist, { themeDir: fakeThemeDir, inheritedByComponent });
    assert.equal(res.ok, false, "content: linear-gradient(red, white) must be rejected");
    assert.ok(
      res.errors.some((e) => e.file.endsWith("bad-gradient.css") && e.rule === "raw-colour-literal"),
      "must report raw-colour-literal for linear-gradient inside content",
    );
  }

  // Selector matching hex-like ID (#face), non-colour identifiers (animation-name: white, container-name: white), token values and allowed CSS keywords MUST be accepted (a2.4, a4.8, a5.4)
  {
    const { scratch, fixtureDist } = await makeTinyLintFixture(t);
    const fakeThemeDir = path.join(scratch, "theme-good");
    await fs.mkdir(fakeThemeDir, { recursive: true });
    await fs.writeFile(
      path.join(fakeThemeDir, "good.css"),
      "@keyframes white { from { opacity: 0; } to { opacity: 1; } }\n#face { container-name: white; animation-name: white; color: var(--color-v5-text); background: transparent; border-color: currentColor; outline: none; }\n",
      "utf8",
    );
    const res = await checkDocsLint(fixtureDist, { themeDir: fakeThemeDir, inheritedByComponent });
    assert.equal(res.ok, true, `selector #face, container-name: white and animation-name: white must be accepted, got:\n${JSON.stringify(res.errors, null, 2)}`);
  }

  // Absent themeDir must fail closed (a2.5)
  {
    const { scratch, fixtureDist } = await makeTinyLintFixture(t);
    const missingThemeDir = path.join(scratch, "does-not-exist");
    const res = await checkDocsLint(fixtureDist, { themeDir: missingThemeDir, inheritedByComponent });
    assert.equal(res.ok, false, "absent themeDir must fail checkDocsLint");
  }

  // Empty dist/ must fail closed (a2.5)
  {
    const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-empty-dist-"));
    t.after(() => fs.rm(scratch, { recursive: true, force: true }));
    const res = await checkDocsLint(scratch, { themeDir: tinyThemeDir, inheritedByComponent });
    assert.equal(res.ok, false, "empty dist/ must fail checkDocsLint");
  }

  // Symlink inside dist/ must fail closed (a2.5)
  {
    const { fixtureDist } = await makeTinyLintFixture(t);
    await fs.symlink(path.join(fixtureDist, "introduction.md"), path.join(fixtureDist, "orphan.md"));
    const res = await checkDocsLint(fixtureDist, { themeDir: tinyThemeDir, inheritedByComponent });
    assert.equal(res.ok, false, "symlink inside dist/ must fail checkDocsLint");
    assert.ok(res.errors.some((e) => e.file === "orphan.md"), "must report symlink orphan.md");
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

  // Same-origin broken absolute URL (a2.6)
  {
    const { copyDir } = await copyDist(t);
    const full = path.join(copyDir, "introduction/index.html");
    const html = await fs.readFile(full, "utf8");
    await fs.writeFile(
      full,
      html.replace("</main>", '<a href="https://j3w1.github.io/theme/does-not-exist/">Broken abs</a></main>'),
      "utf8",
    );
    const res = await checkAnchors(copyDir);
    assert.equal(res.ok, false, "checkAnchors must fail on same-origin broken absolute URL");
    assert.ok(res.errors.some((e) => e.file === "introduction/index.html" && e.message.includes("does-not-exist")));
  }

  // Protocol-relative broken same-origin URL (a2.6)
  {
    const { copyDir } = await copyDist(t);
    const full = path.join(copyDir, "introduction/index.html");
    const html = await fs.readFile(full, "utf8");
    await fs.writeFile(
      full,
      html.replace("</main>", '<a href="//j3w1.github.io/theme/does-not-exist/">Broken proto-rel</a></main>'),
      "utf8",
    );
    const res = await checkAnchors(copyDir);
    assert.equal(res.ok, false, "checkAnchors must fail on protocol-relative broken same-origin URL");
    assert.ok(res.errors.some((e) => e.file === "introduction/index.html" && e.message.includes("does-not-exist")));
  }

  // Valid relative path resolving inside /theme/ (../../theme/contrast/), empty #, and query-only ?foo=1 (a2.6)
  {
    const { copyDir } = await copyDist(t);
    const introFull = path.join(copyDir, "introduction/index.html");
    const introHtml = await fs.readFile(introFull, "utf8");
    await fs.writeFile(
      introFull,
      introHtml.replace(
        "</main>",
        '<a href="../../theme/contrast/">Contrast</a><a href="#">Top</a><a href="?foo=1">Query self</a></main>',
      ),
      "utf8",
    );
    // Non-index document in a subdirectory without sub/index.html verifies ?foo=1 resolves to current document, not parent dir.
    const subDoc = path.join(copyDir, "sub/standalone.html");
    await fs.mkdir(path.dirname(subDoc), { recursive: true });
    await fs.writeFile(
      subDoc,
      '<!doctype html><html><body><main id="main"><a href="?foo=1">Self</a></main></body></html>',
      "utf8",
    );
    const res = await checkAnchors(copyDir);
    assert.equal(
      res.ok,
      true,
      `valid ../../theme/contrast/, empty #, and query-only ?foo=1 must pass checkAnchors:\n${JSON.stringify(res.errors, null, 2)}`,
    );
  }

  // Inert <template> id must NOT satisfy #fragment anchor check (a2.7)
  {
    const { copyDir } = await copyDist(t);
    const full = path.join(copyDir, "introduction/index.html");
    const html = await fs.readFile(full, "utf8");
    await fs.writeFile(
      full,
      html.replace("</main>", '<template><div id="template-only"></div></template><a href="#template-only">Template id</a></main>'),
      "utf8",
    );
    const res = await checkAnchors(copyDir);
    assert.equal(res.ok, false, "id inside inert <template> must not satisfy #template-only");
    assert.ok(res.errors.some((e) => e.file === "introduction/index.html" && e.message.includes("#template-only")));
  }

  // Image-map <area href="/theme/missing/"> must be checked alongside <a> (a4.5)
  {
    const { copyDir } = await copyDist(t);
    const full = path.join(copyDir, "introduction/index.html");
    const html = await fs.readFile(full, "utf8");
    await fs.writeFile(
      full,
      html.replace("</main>", '<map name="demo"><area shape="rect" coords="0,0,10,10" href="/theme/missing/" alt="Missing"></map></main>'),
      "utf8",
    );
    const res = await checkAnchors(copyDir);
    assert.equal(res.ok, false, "checkAnchors must fail on broken image-map <area href>");
    assert.ok(
      res.errors.some((e) => e.file === "introduction/index.html" && e.message.includes("/theme/missing/")),
      "must report broken <area href='/theme/missing/'>",
    );
  }

  // Same-origin explicit URL outside /theme/ must fail consistently with root-relative /outside/ (a4.9)
  {
    const { copyDir } = await copyDist(t);
    const full = path.join(copyDir, "introduction/index.html");
    const html = await fs.readFile(full, "utf8");
    const outsideSameOriginUrl = new URL("/outside/", "https://example.test/theme/").href;
    await fs.writeFile(
      full,
      html.replace("</main>", `<a href="${outsideSameOriginUrl}">Outside</a></main>`),
      "utf8",
    );
    const res = await checkAnchors(copyDir, { siteOrigin: "https://example.test", siteBase: "/theme/" });
    assert.equal(res.ok, false, "same-origin link outside /theme/ must fail checkAnchors");
    assert.ok(
      res.errors.some((e) => e.file === "introduction/index.html" && e.rule === "outside-site-base"),
      "must report outside-site-base for same-origin link outside /theme/",
    );
  }

  // Empty dist/ and symlink inside dist/ must fail closed in checkAnchors (a2.5)
  {
    const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-empty-anchors-"));
    t.after(() => fs.rm(scratch, { recursive: true, force: true }));
    const res = await checkAnchors(scratch);
    assert.equal(res.ok, false, "empty dist/ must fail checkAnchors");
  }
  {
    const { copyDir } = await copyDist(t);
    await fs.symlink(path.join(copyDir, "introduction.md"), path.join(copyDir, "orphan.md"));
    const res = await checkAnchors(copyDir);
    assert.equal(res.ok, false, "symlink inside dist/ must fail checkAnchors");
    assert.ok(res.errors.some((e) => e.file === "orphan.md"), "must report symlink orphan.md");
  }
});

test("scripts/site-check.mjs CLI passes on clean dist, prints inheritedD1Warnings details, flushes large JSON failures, and rejects malformed flags before loading agent-files", async (t) => {
  const { formatTextReport, parseArgs } = await import("../scripts/site-check.mjs");
  assert.deepEqual(parseArgs([]), { asJson: false, distDir: null });
  assert.deepEqual(parseArgs(["--json"]), { asJson: true, distDir: null });
  assert.throws(() => parseArgs(["--json", "--json"]), /Duplicate --json/);
  assert.throws(() => parseArgs(["--dist", "a", "--dist", "b"]), /Duplicate --dist/);

  // Deferred import check: site-check.mjs must not statically import ../site/lib/agent-files.mjs (a2.8)
  const cliSource = await fs.readFile(siteCheckScript, "utf8");
  assert.doesNotMatch(
    cliSource,
    /^\s*import\s+[^;]*["']\.\.\/site\/lib\/agent-files\.mjs["']/m,
    "scripts/site-check.mjs must defer importing ../site/lib/agent-files.mjs until after parseArgs succeeds",
  );

  // Fixture text report always verifies count + per-warning file, line, rule, and message (a4.1, a4.6)
  const fixtureText = formatTextReport({
    ok: true,
    errorCount: 0,
    inheritedD1WarningsCount: 1,
    checks: {
      agentDrift: { ok: true, check: "agent-drift", errors: [] },
      docsLint: {
        ok: true,
        check: "docs-lint",
        errors: [],
        inheritedD1Warnings: [
          {
            file: "components/j3button.md",
            line: 42,
            rule: "internal-mockup-version",
            message: 'Inherited D1 internal mockup version (v1.##) found ("v1.38")',
          },
        ],
      },
      anchors: { ok: true, check: "anchors", errors: [] },
    },
  });
  assert.match(fixtureText, /inheritedD1Warnings: 1/);
  assert.match(fixtureText, /\[internal-mockup-version\] components\/j3button\.md:42: Inherited D1/);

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
  assert.equal(
    report.checks.docsLint.inheritedD1WarningsCount,
    report.checks.docsLint.inheritedD1Warnings.length,
  );

  // Plain text output must print inheritedD1Warnings count and each warning's file, line, rule, and message (a2.2, a4.6)
  const passText = spawnSync(process.execPath, [siteCheckScript, "--dist", distDir], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  assert.equal(passText.status, 0, `site-check.mjs text output failed:\n${passText.stdout}\n${passText.stderr}`);
  assert.match(
    passText.stdout,
    new RegExp(`inheritedD1Warnings\\D*${report.checks.docsLint.inheritedD1WarningsCount}`),
    `site-check.mjs text output must print inheritedD1Warnings count (${report.checks.docsLint.inheritedD1WarningsCount}), got:\n${passText.stdout}`,
  );
  for (const warn of report.checks.docsLint.inheritedD1Warnings) {
    assert.ok(
      passText.stdout.includes(`[${warn.rule}] ${warn.file}:${warn.line}: ${warn.message}`),
      `text output missing inherited D1 warning detail for ${warn.file}:${warn.line}`,
    );
  }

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

  // Large JSON failure report on a pipe with a delayed reader must flush completely without truncation (a4.7)
  {
    const partialDist = await fs.mkdtemp(path.join(tmpdir(), "site-partial-dist-"));
    t.after(() => fs.rm(partialDist, { recursive: true, force: true }));
    await fs.writeFile(
      path.join(partialDist, "index.html"),
      '<!doctype html><html><head></head><body><main id="main">Partial</main></body></html>',
      "utf8",
    );
    const { code, stdout } = await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [siteCheckScript, "--dist", partialDist, "--json"], {
        cwd: repoRoot,
        stdio: ["ignore", "pipe", "pipe"],
      });
      child.stdout.pause();
      let out = "";
      let exitedCode = null;
      let ended = false;
      const done = () => {
        if (ended && exitedCode !== null) resolve({ code: exitedCode, stdout: out });
      };
      child.on("error", reject);
      child.stdout.setEncoding("utf8");
      child.stdout.on("data", (chunk) => {
        out += chunk;
      });
      child.stdout.on("end", () => {
        ended = true;
        done();
      });
      // Delay reading stdout until after the writer has begun flushing to catch synchronous process.exit() truncation.
      setTimeout(() => {
        child.stdout.resume();
      }, 150);
      child.on("close", (status) => {
        exitedCode = status;
        done();
      });
    });
    assert.equal(code, 1, "partial dist must exit with status 1");
    assert.ok(stdout.length > 16384, `expected large JSON failure report (>16 KiB), got ${stdout.length} bytes`);
    const parsedPartial = JSON.parse(stdout);
    assert.equal(parsedPartial.ok, false);
    assert.ok(parsedPartial.errorCount > 100);
    // Every diagnostic returned by the CLI across all three checks must carry a 1-based integer line (a6.4)
    for (const checkResult of [
      parsedPartial.checks.agentDrift,
      parsedPartial.checks.docsLint,
      parsedPartial.checks.anchors,
    ]) {
      for (const err of checkResult.errors) {
        assert.ok(
          Number.isInteger(err.line) && err.line >= 1,
          `expected 1-based integer line on ${checkResult.check} diagnostic, got: ${JSON.stringify(err)}`,
        );
      }
    }
  }

  // Duplicate explicit heading ID in Markdown twin must return a file-scoped diagnostic with valid --json output (a5.5)
  {
    const { copyDir } = await copyDist(t);
    await fs.appendFile(
      path.join(copyDir, "introduction.md"),
      "\n## First {#dup-id}\n\n## Second {#dup-id}\n",
      "utf8",
    );
    const dupRes = spawnSync(process.execPath, [siteCheckScript, "--dist", copyDir, "--json"], {
      cwd: repoRoot,
      encoding: "utf8",
    });
    assert.equal(dupRes.status, 1, "duplicate explicit heading ID must fail CLI with status 1");
    const dupReport = JSON.parse(dupRes.stdout);
    assert.equal(dupReport.ok, false);
    assert.ok(
      dupReport.checks.docsLint.errors.some((e) => e.file === "introduction.md" && e.rule === "markdown-render-error"),
      `must report file-scoped markdown-render-error for introduction.md, got: ${JSON.stringify(dupReport.checks.docsLint.errors)}`,
    );
  }

  // Rejects malformed flags strictly with stderr diagnostics before reading/writing (a2.8)
  for (const [badArgs, expectedPattern] of [
    [["--json", "--json"], /Duplicate --json/i],
    [["--dist", "--json"], /Missing or invalid/i],
    [["--dist"], /Missing or invalid/i],
    [["--dist", "   "], /Missing or invalid/i],
    [["--unknown"], /Unknown argument/i],
    [["--dist", "a", "--dist", "b"], /Duplicate --dist/i],
    [["positional"], /Unknown argument/i],
  ]) {
    const res = spawnSync(process.execPath, [siteCheckScript, ...badArgs], {
      cwd: repoRoot,
      encoding: "utf8",
    });
    assert.notEqual(res.status, 0, `expected non-zero exit for malformed args: ${badArgs.join(" ")}`);
    assert.equal(res.stdout, "", `malformed args must not write stdout: ${badArgs.join(" ")}`);
    assert.match(res.stderr, expectedPattern, `expected stderr diagnostic for malformed args: ${badArgs.join(" ")}`);
  }
});

test("A52 regressions (a6.1-a6.5): whole-body D1 Markdown context, fenced badge in Markdown twin, @property colour syntax, exact diagnostic lines, and missing D1 source handling", async (t) => {
  const { checkAgentDrift, checkAnchors, checkDocsLint, emitAgentFiles } = await import("../site/lib/agent-files.mjs");
  const baseComponentsExport = await readJson("exports/ui/components.json");

  // a6.1: Whole-body D1 Markdown rendering preserves wrapped phrases, Vue code fences, and duplicate heading IDs
  // in component twins produced by emitAgentFiles.
  {
    const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-a6-1-d1-context-"));
    t.after(() => fs.rm(scratch, { recursive: true, force: true }));
    const fixtureDist = path.join(scratch, "dist");
    const d1Dir = path.join(scratch, "d1-components");
    await fs.mkdir(d1Dir, { recursive: true });

    const singleComponent = baseComponentsExport.components.find((c) => c.id === "j3button");
    assert.ok(singleComponent, "expected j3button in exports/ui/components.json");
    const miniComponentsExport = {
      ...baseComponentsExport,
      components: [singleComponent],
    };

    const d1Markdown = [
      "# J3Button",
      "",
      `Theme ${baseComponentsExport.package.version} · Action button`,
      "",
      "With**out**",
      "Vue",
      "",
      "```vue",
      '<span class="badge">New</span>',
      "```",
      "",
    ].join("\n");
    await fs.writeFile(path.join(d1Dir, "j3button.md"), d1Markdown, "utf8");

    await emitAgentFiles({
      distDir: fixtureDist,
      inputs: {
        componentsExport: miniComponentsExport,
        d1ComponentsDir: d1Dir,
      },
    });
    await fs.writeFile(
      path.join(fixtureDist, "index.html"),
      '<!doctype html><html><head><title>Clean</title></head><body><main id="main"><p>Clean</p></main></body></html>',
      "utf8",
    );

    const inheritedCounts = new Map();
    for (const line of d1Markdown.trimEnd().split("\n")) {
      inheritedCounts.set(line, (inheritedCounts.get(line) ?? 0) + 1);
    }
    const inheritedByComponent = new Map([["j3button", inheritedCounts]]);

    const res = await checkDocsLint(fixtureDist, { inheritedByComponent });
    assert.equal(res.ok, true, `clean inherited D1 fixture must pass with warnings only, got:\n${JSON.stringify(res.errors, null, 2)}`);
    assert.ok(
      res.inheritedD1Warnings.some((w) => w.file === "components/j3button.md" && w.rule === "without-vue" && w.line >= 1),
      `expected wrapped With**out**/Vue warning in components/j3button.md, got:\n${JSON.stringify(res.inheritedD1Warnings, null, 2)}`,
    );
    assert.equal(
      res.inheritedD1Warnings.some((w) => w.rule === "new-badge-semantic"),
      false,
      `Vue-fenced badge example must NOT produce spurious new-badge-semantic warning, got:\n${JSON.stringify(res.inheritedD1Warnings, null, 2)}`,
    );

    // Duplicate explicit heading ID inside inherited D1 body must emit a file-scoped markdown-render-error at the 2nd heading's exact line.
    const dupD1Markdown = [
      "# J3Button",
      "",
      "## First {#dup-d1}",
      "",
      "## Second {#dup-d1}",
      "",
    ].join("\n");
    await fs.writeFile(path.join(d1Dir, "j3button.md"), dupD1Markdown, "utf8");
    await emitAgentFiles({
      distDir: fixtureDist,
      inputs: {
        componentsExport: miniComponentsExport,
        d1ComponentsDir: d1Dir,
      },
    });
    const dupInheritedCounts = new Map();
    for (const line of dupD1Markdown.trimEnd().split("\n")) {
      dupInheritedCounts.set(line, (dupInheritedCounts.get(line) ?? 0) + 1);
    }
    const dupRes = await checkDocsLint(fixtureDist, {
      inheritedByComponent: new Map([["j3button", dupInheritedCounts]]),
    });
    assert.equal(dupRes.ok, false, "duplicate explicit heading ID in inherited D1 body must fail checkDocsLint");
    const twinDupErr = dupRes.errors.find((e) => e.file === "components/j3button.md" && e.rule === "markdown-render-error");
    const twinLines = (await fs.readFile(path.join(fixtureDist, "components/j3button.md"), "utf8")).split("\n");
    const expectedTwinDupLine = twinLines.indexOf("## Second {#dup-d1}") + 1;
    assert.ok(twinDupErr, `expected markdown-render-error on components/j3button.md, got: ${JSON.stringify(dupRes.errors)}`);
    assert.equal(twinDupErr.line, expectedTwinDupLine, `expected exact 2nd heading line ${expectedTwinDupLine}, got ${twinDupErr.line}`);
  }

  // a6.2: A fenced code block in a Markdown twin quoting HTML badge markup stays inert,
  // while a live badge placed AFTER the closing fence still fails with its exact line number.
  {
    const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-a6-2-fenced-twin-"));
    t.after(() => fs.rm(scratch, { recursive: true, force: true }));
    const fixtureDist = path.join(scratch, "dist");
    await fs.mkdir(fixtureDist, { recursive: true });
    await fs.writeFile(
      path.join(fixtureDist, "index.html"),
      '<!doctype html><html><head><title>Fixture</title></head><body><main id="main"><p>Clean</p></main></body></html>',
      "utf8",
    );
    await fs.writeFile(
      path.join(fixtureDist, "introduction.md"),
      [
        "# Introduction",
        "",
        "```markdown",
        '<span class="badge">New</span>',
        "```",
        "",
      ].join("\n"),
      "utf8",
    );
    const cleanRes = await checkDocsLint(fixtureDist, { inheritedByComponent: new Map() });
    assert.equal(
      cleanRes.ok,
      true,
      `fenced badge example inside introduction.md must not fail docs-lint, got:\n${JSON.stringify(cleanRes.errors, null, 2)}`,
    );

    await fs.appendFile(path.join(fixtureDist, "introduction.md"), '\n<span class="badge">New</span>\n', "utf8");
    const liveLines = (await fs.readFile(path.join(fixtureDist, "introduction.md"), "utf8")).split("\n");
    const expectedLiveBadgeLine = liveLines.lastIndexOf('<span class="badge">New</span>') + 1;
    const liveRes = await checkDocsLint(fixtureDist, { inheritedByComponent: new Map() });
    assert.equal(liveRes.ok, false, "live New badge after closing fence must fail checkDocsLint");
    const badgeErr = liveRes.errors.find((e) => e.file === "introduction.md" && e.rule === "new-badge-semantic");
    assert.ok(
      badgeErr && badgeErr.line === expectedLiveBadgeLine,
      `expected live badge at line ${expectedLiveBadgeLine}, got: ${JSON.stringify(liveRes.errors)}`,
    );
  }

  // a6.3: @property colour registrations reject named colour literals in initial-value, while non-colour registrations pass.
  {
    const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-a6-3-at-property-"));
    t.after(() => fs.rm(scratch, { recursive: true, force: true }));
    const fixtureDist = path.join(scratch, "dist");
    const badThemeDir = path.join(scratch, "theme-bad");
    const goodThemeDir = path.join(scratch, "theme-good");
    await fs.mkdir(fixtureDist, { recursive: true });
    await fs.mkdir(badThemeDir, { recursive: true });
    await fs.mkdir(goodThemeDir, { recursive: true });
    await fs.writeFile(
      path.join(fixtureDist, "index.html"),
      '<!doctype html><html><head><title>Fixture</title></head><body><main id="main"><p>Clean</p></main></body></html>',
      "utf8",
    );
    await fs.writeFile(path.join(fixtureDist, "index.md"), "# Clean\n", "utf8");

    await fs.writeFile(
      path.join(badThemeDir, "prop.css"),
      [
        "/* registration */",
        "@property --demo-colour {",
        '  syntax: "<color>";',
        "  inherits: false;",
        "  initial-value: red;",
        "}",
        "",
      ].join("\n"),
      "utf8",
    );
    const badRes = await checkDocsLint(fixtureDist, { themeDir: badThemeDir, inheritedByComponent: new Map() });
    assert.equal(badRes.ok, false, '@property with syntax: "<color>" and initial-value: red must fail checkDocsLint');
    const propErr = badRes.errors.find((e) => e.file.endsWith("prop.css") && e.rule === "raw-colour-literal");
    assert.ok(propErr && propErr.line === 5, `expected raw-colour-literal on line 5 of prop.css, got: ${JSON.stringify(badRes.errors)}`);

    await fs.writeFile(
      path.join(goodThemeDir, "prop-ident.css"),
      '@property --demo-ident {\n  syntax: "<custom-ident>";\n  inherits: false;\n  initial-value: white;\n}\n',
      "utf8",
    );
    const goodRes = await checkDocsLint(fixtureDist, { themeDir: goodThemeDir, inheritedByComponent: new Map() });
    assert.equal(goodRes.ok, true, `@property <custom-ident> must not false-flag, got:\n${JSON.stringify(goodRes.errors, null, 2)}`);
  }

  // a6.4: Exact parser source lines across HTML lint, Markdown duplicate heading, Vue <style>, and broken anchor.
  {
    const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-a6-4-lines-"));
    t.after(() => fs.rm(scratch, { recursive: true, force: true }));
    const fixtureDist = path.join(scratch, "dist");
    const themeDir = path.join(scratch, "theme");
    await fs.mkdir(fixtureDist, { recursive: true });
    await fs.mkdir(themeDir, { recursive: true });

    await fs.writeFile(
      path.join(fixtureDist, "index.html"),
      [
        "<!doctype html>",
        "<html>",
        "<head><title>Lines</title></head>",
        "<body>",
        "<main id=\"main\">",
        "<p>Line 6 clean</p>",
        "<p>Decision D-042</p>",
        '<a href="/theme/missing-target/">Broken</a>',
        "</main>",
        "</body>",
        "</html>",
      ].join("\n"),
      "utf8",
    );
    await fs.writeFile(
      path.join(fixtureDist, "index.md"),
      [
        "# Title",
        "",
        "## One {#dup}",
        "",
        "## Two {#dup}",
        "",
      ].join("\n"),
      "utf8",
    );
    await fs.writeFile(
      path.join(themeDir, "Bad.vue"),
      [
        "<template>",
        "  <div>ok</div>",
        "</template>",
        "<style>",
        ".x {",
        "  color: rebeccapurple;",
        "}",
        "</style>",
      ].join("\n"),
      "utf8",
    );

    const lintRes = await checkDocsLint(fixtureDist, { themeDir, inheritedByComponent: new Map() });
    assert.equal(lintRes.ok, false);
    const htmlErr = lintRes.errors.find((e) => e.file === "index.html" && e.rule === "decision-number");
    assert.ok(htmlErr && htmlErr.line === 7, `expected HTML decision-number on line 7, got: ${JSON.stringify(lintRes.errors)}`);
    const dupErr = lintRes.errors.find((e) => e.file === "index.md" && e.rule === "markdown-render-error");
    assert.ok(dupErr && dupErr.line === 5, `expected duplicate heading on line 5 (not 1), got: ${JSON.stringify(lintRes.errors)}`);
    const vueErr = lintRes.errors.find((e) => e.file.endsWith("Bad.vue") && e.rule === "raw-colour-literal");
    assert.ok(vueErr && vueErr.line === 6, `expected Vue <style> colour literal on line 6, got: ${JSON.stringify(lintRes.errors)}`);

    const anchorRes = await checkAnchors(fixtureDist);
    assert.equal(anchorRes.ok, false);
    const linkErr = anchorRes.errors.find((e) => e.file === "index.html" && e.rule === "broken-link");
    assert.ok(linkErr && linkErr.line === 8, `expected broken anchor on line 8, got: ${JSON.stringify(anchorRes.errors)}`);
  }

  // a6.5: Omitted D1 component Markdown source produces a file-scoped missing-source diagnostic instead of unhandled ENOENT.
  {
    const { copyDir } = await copyDist(t);
    const ghostComponentsExport = {
      ...baseComponentsExport,
      components: [
        ...baseComponentsExport.components,
        {
          id: "j3ghost",
          name: "J3Ghost",
          group: "Actions",
          description: "Synthetic component with omitted D1 markdown source",
          docsUrl: "https://j3w1.github.io/theme/components/j3ghost/",
          markdownUrl: "https://j3w1.github.io/theme/components/j3ghost.md",
        },
      ],
    };
    const driftRes = await checkAgentDrift(copyDir, {
      inputs: { componentsExport: ghostComponentsExport },
    });
    assert.equal(driftRes.ok, false, "missing D1 component source must fail checkAgentDrift");
    const missingSrc = driftRes.errors.find(
      (e) => e.rule === "missing-source" && e.file === "exports/ui/components/j3ghost.md" && e.line === 1,
    );
    assert.ok(
      missingSrc,
      `expected file-scoped missing-source diagnostic for exports/ui/components/j3ghost.md:1, got:\n${JSON.stringify(driftRes.errors, null, 2)}`,
    );
    for (const err of driftRes.errors) {
      assert.ok(Number.isInteger(err.line) && err.line >= 1, `missing line on drift diagnostic: ${JSON.stringify(err)}`);
    }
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

test("the built CSS keeps the exact sizes of its sources", async () => {
  // A minifier that rounds 0.7187496875rem to 0.71875rem moves glyphs by a pixel. The kit's styles.css and the site's
  // own bundle are both minified, so a rounded number in either build is missing here.
  const exact = (css) => new Set([...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?<![\w.])0*(\d*\.\d{7,})rem/g)].map(([, number]) => Number(number)));
  const read = async (files) => (await Promise.all(files.map((file) => fs.readFile(file, "utf8")))).join("\n");
  const cssIn = async (dir) => (await fs.readdir(dir, { recursive: true })).filter((name) => name.endsWith(".css")).map((name) => path.join(dir, name));
  const sources = exact(await read([
    ...(await cssIn(path.join(repoRoot, "packages/ui/src/styles"))),
    path.join(repoRoot, "site/.vitepress/theme/docs-chrome.css"),
    path.join(repoRoot, "packages/ui/src/docs/vitepress.css"),
  ]));
  const built = exact(await read(await cssIn(distDir)));
  assert.ok(sources.has(0.9999998125), "the sources hold v1.38's exact sizes");
  assert.deepEqual([...sources].filter((number) => !built.has(number)), []);
});

test("a styled underline carries Safari's prefix in the sources, and the build keeps it", async () => {
  const cssIn = async (dir) => (await fs.readdir(dir, { recursive: true })).filter((name) => name.endsWith(".css")).map((name) => path.join(dir, name));
  const read = async (files) => (await Promise.all(files.map((file) => fs.readFile(file, "utf8")))).join("\n");
  const source = await read([...(await cssIn(path.join(repoRoot, "packages/ui/src/styles"))), path.join(repoRoot, "site/.vitepress/theme/docs-chrome.css"), path.join(repoRoot, "packages/ui/src/docs/vitepress.css")]);
  const styled = [...source.matchAll(/(?<!-webkit-)\btext-decoration:\s*([^;}]+)/g)].map(([, value]) => value.trim()).filter((value) => /var\(|wavy|dotted|dashed|double|\d/.test(value));
  assert.ok(styled.length >= 3, "J3CodeEditor marks errors, warnings and notes");
  assert.deepEqual(styled.filter((value) => !source.includes(`-webkit-text-decoration: ${value};\n    text-decoration: ${value};`)), []);
  const built = await read(await cssIn(distDir));
  assert.ok((built.match(/-webkit-text-decoration:underline (?:wavy|dotted)/g) ?? []).length >= 3);
});

test("checkDocsLint enforces content.writing length limits and refuses agent-directed or prop-binding page text with no exception list", async (t) => {
  const { checkDocsLint } = await import("../site/lib/agent-files.mjs");
  const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-writing-lint-"));
  t.after(() => fs.rm(scratch, { recursive: true, force: true }));
  const fixtureDist = path.join(scratch, "dist");
  const tinyThemeDir = path.join(scratch, "theme");
  await fs.mkdir(fixtureDist, { recursive: true });
  await fs.mkdir(tinyThemeDir, { recursive: true });
  await Promise.all([
    fs.writeFile(path.join(fixtureDist, "index.html"), '<!doctype html><html><body><main id="main"><p>Clean</p></main></body></html>\n', "utf8"),
    fs.writeFile(path.join(fixtureDist, "introduction.md"), "# Introduction\n\nClean.\n", "utf8"),
    fs.writeFile(path.join(tinyThemeDir, "clean.css"), ".ok { color: var(--color-v5-text); }\n", "utf8"),
  ]);

  const basePageText = {
    components: {
      j3sample: {
        purpose: "Choose a date.",
        usage: "Pick a date from the calendar.",
        onPhones: "Opens in a bottom sheet.",
        doAndDont: { do: ["Keep labels short."], dont: ["Don't stack two pickers."] },
        anatomy: { parts: ["A compact field and calendar."], note: null },
        a11y: { keys: [], notes: ["Escape closes the calendar."] },
      },
    },
    pages: {
      intro: {
        description: "Short intro.",
        sections: [{ id: "overview", paragraphs: ["Clean short paragraph."], bullets: ["Short bullet."] }],
      },
    },
  };

  const passRes = await checkDocsLint(fixtureDist, { themeDir: tinyThemeDir, inheritedByComponent: new Map(), pageText: basePageText });
  assert.equal(passRes.ok, true, `clean synthetic pageText must pass, got: ${JSON.stringify(passRes.errors)}`);

  const failingCases = [
    ["usage over 30 words", { components: { j3sample: { ...basePageText.components.j3sample, usage: Array(31).fill("word").join(" ") } }, pages: {} }, "writing-too-long"],
    ["onPhones over 30 words", { components: { j3sample: { ...basePageText.components.j3sample, onPhones: Array(31).fill("word").join(" ") } }, pages: {} }, "writing-too-long"],
    ["doAndDont item over 25 words", { components: { j3sample: { ...basePageText.components.j3sample, doAndDont: { do: [Array(26).fill("word").join(" ")], dont: [] } } }, pages: {} }, "writing-too-long"],
    ["anatomy note over 30 words", { components: { j3sample: { ...basePageText.components.j3sample, anatomy: { parts: [], note: Array(31).fill("word").join(" ") } } }, pages: {} }, "writing-too-long"],
    ["doc page paragraph over 40 words", { components: {}, pages: { intro: { description: "Short.", sections: [{ id: "overview", paragraphs: [Array(41).fill("word").join(" ")], bullets: [] }] } } }, "writing-too-long"],
    ["doc page bullet over 25 words", { components: {}, pages: { intro: { description: "Short.", sections: [{ id: "overview", paragraphs: [], bullets: [Array(26).fill("word").join(" ")] }] } } }, "writing-too-long"],
    ["v-model binding in component usage", { components: { j3sample: { ...basePageText.components.j3sample, usage: "Bind v-model:selected to track items." } }, pages: {} }, "writing-prop-list"],
    ["update: event in component usage", { components: { j3sample: { ...basePageText.components.j3sample, usage: "Emits update:modelValue on change." } }, pages: {} }, "writing-prop-list"],
    ["agent-directed wording in doc page", { components: {}, pages: { intro: { description: "Paste this into a coding agent.", sections: [{ id: "overview", paragraphs: ["Clean."], bullets: [] }] } } }, "writing-for-agents"],
    ["retired llms-full.txt reference in doc page", { components: {}, pages: { intro: { description: "Short.", sections: [{ id: "overview", paragraphs: ["Read llms-full.txt for everything."], bullets: [] }] } } }, "writing-for-agents"],
    ["a11y key description over 20 words", { components: { j3sample: { ...basePageText.components.j3sample, a11y: { keys: [["Enter", Array(21).fill("word").join(" ")]], notes: [] } } }, pages: {} }, "writing-too-long"],
    ["doc page description over 25 words", { components: {}, pages: { intro: { description: Array(26).fill("word").join(" "), sections: [{ id: "overview", paragraphs: ["Clean."], bullets: [] }] } } }, "writing-too-long"],
    ["doc page lead over 30 words", { components: {}, pages: { intro: { description: "Short.", lead: Array(31).fill("word").join(" "), sections: [{ id: "overview", paragraphs: ["Clean."], bullets: [] }] } } }, "writing-too-long"],
    ["pixel size in component purpose", { components: { j3sample: { ...basePageText.components.j3sample, purpose: "Compact 24 px field." } }, pages: {} }, "writing-pixel-size"],
    ["pixel size in component do item", { components: { j3sample: { ...basePageText.components.j3sample, doAndDont: { do: ["Keep a 12 px gutter."], dont: [] } } }, pages: {} }, "writing-pixel-size"],
  ];

  for (const [label, pageText, expectedRule] of failingCases) {
    const res = await checkDocsLint(fixtureDist, { themeDir: tinyThemeDir, inheritedByComponent: new Map(), pageText });
    assert.equal(res.ok, false, `checkDocsLint must fail on ${label}`);
    assert.ok(res.errors.some((e) => e.rule === expectedRule), `expected rule ${expectedRule} for ${label}, got: ${JSON.stringify(res.errors)}`);
  }
});
