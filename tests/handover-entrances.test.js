import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { readJson, readText, repoRoot } from "../scripts/lib/fs.mjs";
import {
  buildShortStart,
  buildShortStartLinks,
  NO_BUILD_SNIPPET,
  SHORT_START,
  UI_VERSION,
  VUE_VERSION,
} from "../scripts/lib/ui-rules.mjs";
import { loadPageText } from "../scripts/lib/ui-page-text.mjs";
import { generateAgentFiles } from "../site/lib/agent-files.mjs";

test("all seven entrances carry the same generated short start leading to the consumer guide and current version", async () => {
  const manifest = await readJson("theme.json");
  const expected = buildShortStart(manifest.version);
  assert.equal(SHORT_START, expected);
  assert.equal(UI_VERSION, manifest.version);

  const guideUrl = `https://github.com/j3w1/theme/blob/v${manifest.version}/agents/consume.md`;
  const releasesUrl = "https://github.com/j3w1/theme/releases";
  for (const link of buildShortStartLinks(manifest.version)) {
    assert.ok(expected.includes(link), `SHORT_START missing ${link}`);
  }
  assert.ok(expected.includes("**I use the theme**"));
  assert.ok(expected.includes("**I change the theme**"));
  assert.ok(expected.includes(guideUrl));
  assert.ok(expected.includes(releasesUrl));

  const cliMetadata = await readJson("packages/ui/cli/metadata.generated.json");
  const siteAgent = await generateAgentFiles();
  const useWithAgentsTwin = siteAgent.twins.get("use-with-agents.md") ?? "";

  const entrances = [
    ["README.md", await readText("README.md")],
    ["AGENTS.md", await readText("AGENTS.md")],
    ["exports/llms.txt", await readText("exports/llms.txt")],
    ["packages/ui/README.md", await readText("packages/ui/README.md")],
    ["skills/j3w1-ui/SKILL.md", await readText("skills/j3w1-ui/SKILL.md")],
    ["packages/ui/skills/j3w1-ui/SKILL.md", await readText("packages/ui/skills/j3w1-ui/SKILL.md")],
    ["init text (packages/ui/cli/metadata.generated.json)", cliMetadata.agents.content],
  ];

  for (const [name, content] of entrances) {
    assert.ok(content.includes(expected), `${name} must include the exact generated SHORT_START block`);
  }

  // Site llms.txt and /use-with-agents/ stay short lists of links to the repository files at v<version>.
  const tag = `v${manifest.version}`;
  const repoLlmsBlob = `https://github.com/j3w1/theme/blob/${tag}/exports/llms.txt`;
  const repoLlmsRaw = `https://raw.githubusercontent.com/j3w1/theme/${tag}/exports/llms.txt`;
  assert.ok(siteAgent.llmsTxt.includes(guideUrl), "site llms.txt must link to agents/consume.md at the release tag");
  assert.ok(siteAgent.llmsTxt.includes(repoLlmsRaw), "site llms.txt must link to exports/llms.txt at the release tag");
  assert.equal(siteAgent.llmsTxt.includes("llms-full.txt"), false, "site llms.txt must not link to llms-full.txt");
  assert.ok(useWithAgentsTwin.includes(guideUrl), "site /use-with-agents/ twin must link to agents/consume.md at the release tag");
  assert.ok(useWithAgentsTwin.includes(repoLlmsBlob), "site /use-with-agents/ twin must link to exports/llms.txt at the release tag");
  assert.equal(useWithAgentsTwin.includes("llms-full.txt"), false, "site /use-with-agents/ twin must not mention llms-full.txt");
});

test("agents/consume.md puts release choice first, links UX patterns and no-build, and defines the pre-show checklist", async () => {
  const manifest = await readJson("theme.json");
  const consume = await readText("agents/consume.md");

  const releaseIdx = consume.indexOf("## 0. Choose and resolve the release first");
  const textColourIdx = consume.indexOf("## Text colour rule");
  const uxIdx = consume.indexOf("## UX patterns and no-build route");
  const webIdx = consume.indexOf("## Official web implementations");
  const checklistIdx = consume.indexOf("## 7. Validate and report (checklist before showing j3w1)");

  assert.ok(releaseIdx > 0, "agents/consume.md must have ## 0. Choose and resolve the release first");
  assert.ok(releaseIdx < textColourIdx, "release choice must appear before Text colour rule");
  assert.ok(releaseIdx < webIdx, "release choice must appear before Official web implementations");
  assert.ok(uxIdx > textColourIdx && uxIdx < webIdx, "UX patterns must appear before Official web implementations");
  assert.ok(checklistIdx > webIdx, "checklist must appear in step 7");

  for (const phrase of [
    "release.commit",
    "currency unconfirmed",
    "../spec/rules/principles.md",
    "../spec/rules/patterns.md",
    "../spec/rules/messaging.md",
    "../spec/rules/forms.md",
    "../spec/rules/data-feedback.md",
    NO_BUILD_SNIPPET,
    "Zero scanned files means uncovered",
    "412 px",
    "768 px",
    `"version": "${manifest.version}"`,
    `"ref": "v${manifest.version}"`,
  ]) {
    assert.ok(consume.includes(phrase), `agents/consume.md missing required handover phrase: ${phrase}`);
  }
  assert.doesNotMatch(consume, /\bv?0\.1\.0\b/, "agents/consume.md must not carry stale 0.1.0 example versions");

  // Regression (a1.1): every relative Markdown link in agents/consume.md must resolve to an existing repo file.
  const relLinks = [...consume.matchAll(/\]\(([^)]+)\)/g)]
    .map(([, target]) => target)
    .filter((target) => !/^(?:https?:|mailto:|#)/.test(target));
  assert.ok(relLinks.length >= 10, "agents/consume.md must include relative links to rules and examples");
  for (const target of relLinks) {
    const cleanTarget = target.split("#")[0];
    const resolved = path.resolve(repoRoot, "agents", cleanTarget);
    assert.ok(existsSync(resolved), `Broken relative link in agents/consume.md: ${target} -> ${resolved}`);
  }
});

test("listed stale statements and floating install pins are corrected", async () => {
  const manifest = await readJson("theme.json");
  assert.equal(manifest.font.family, "Hack Nerd Font");
  assert.doesNotMatch(JSON.stringify(manifest), /SauceCodePro/);

  for (const licenseFile of ["LICENSE.md", "packages/ui/LICENSE.md"]) {
    const license = await readText(licenseFile);
    assert.doesNotMatch(license, /SauceCodePro|Source Code Pro/, `${licenseFile} must not reference SauceCodePro`);
    assert.match(license, /Hack Nerd Font/, `${licenseFile} must reference Hack Nerd Font`);
    assert.match(license, /Inter/, `${licenseFile} must reference Inter`);
  }

  const llms = await readText("exports/llms.txt");
  assert.doesNotMatch(llms, /complete copy distributions/i, "exports/llms.txt must not offer removed copy distributions");

  const installVue = await readText("site/.vitepress/theme/pages/install.vue");
  assert.doesNotMatch(installVue, /@j3w1\/ui@5\b|vue@3\.5\b/, "install.vue must not hardcode floating major/minor pins");

  const pageText = await loadPageText();
  const homeCmd = pageText.pages.home.sections[0].paragraphs[1];
  assert.equal(homeCmd, `\`pnpm add -E @j3w1/ui@${manifest.version} vue@${VUE_VERSION}\``);

  const installRows = pageText.pages.install.sections.find((s) => s.id === "install-the-package").tables[0].rows;
  for (const [, addCmd, updateCmd] of installRows) {
    assert.ok(addCmd.includes(`@j3w1/ui@${manifest.version}`), `install command must pin @j3w1/ui@${manifest.version}: ${addCmd}`);
    assert.ok(addCmd.includes(`vue@${VUE_VERSION}`), `install command must pin vue@${VUE_VERSION}: ${addCmd}`);
    assert.ok(updateCmd.includes(`@j3w1/ui@${manifest.version}`), `update command must pin @j3w1/ui@${manifest.version}: ${updateCmd}`);
    assert.doesNotMatch(updateCmd, /@latest/, `update command must not float on @latest: ${updateCmd}`);
  }

  const noBuildCode = pageText.pages.install.sections.find((s) => s.id === "use-a-component").code;
  assert.equal(noBuildCode.text, NO_BUILD_SNIPPET);

  // Use with agents stays a short list of repository links at the release tag (agent instructions live in agents/consume.md).
  const agentsPage = pageText.pages["use-with-agents"];
  assert.deepEqual(agentsPage.sections.map((s) => s.id), ["repository-files"]);
  const agentsBullets = agentsPage.sections[0].bullets.join("\n");
  assert.ok(agentsBullets.includes(`https://github.com/j3w1/theme/blob/v${manifest.version}/agents/consume.md`), "use-with-agents must link to agents/consume.md at v<version>");
  assert.ok(agentsBullets.includes(`https://github.com/j3w1/theme/blob/v${manifest.version}/exports/llms.txt`), "use-with-agents must link to exports/llms.txt at v<version>");
  assert.ok(agentsBullets.includes(`https://github.com/j3w1/theme/tree/v${manifest.version}/exports/ui/briefs`), "use-with-agents must link to exports/ui/briefs at v<version>");
  assert.ok(agentsBullets.includes(`https://github.com/j3w1/theme/tree/v${manifest.version}/exports/ui/contracts`), "use-with-agents must link to exports/ui/contracts at v<version>");
  assert.ok(agentsBullets.includes("https://github.com/j3w1/theme/releases"), "use-with-agents must link to GitHub Releases");
});
