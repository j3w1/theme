/* The generator registry. Each generator receives the validated context
   (manifest, decisions, profiles, defaultId, components, check), may add
   what it computed for later generators, and returns
   { files, changed, orphans?, note? }. Files it produces are
   listed so the digests generator can hash them and orphan detection can
   prune what no generator claims. */

import { randomUUID } from "node:crypto";
import sync, { promises as fs } from "node:fs";
import { replaceDurableTemp } from "./host-install/files.mjs";
import { join } from "node:path";
import { z } from "zod";
import { evidenceSchema } from "../../schemas/evidence.mjs";
import { eligibilitySchema } from "../../schemas/eligibility.mjs";
import { POLICY_TEXT, releaseOf, eligibilityOf, eligibilityText } from "./eligibility.mjs";
import { repoRoot, digestMap, exists, listFiles, pruneOrphans, readJson, readText, replaceMarkerBlock, sha256, stableJson, writeOrCheck } from "./fs.mjs";
import { statusOf, toCss, toResolvedExport } from "./tokens.mjs";
import { buildCss, buildDensityCss } from "./css.mjs";
import { loadDeclaredPairs, validateDocs, validatePorts, validateReferences } from "./validators.mjs";
import { buildBrief, buildCompact, buildComponentJson, buildFull, buildTokenTables, contrastTable, coverageTable, demoVariantsOf, downloadsTable, portsTable, portGuidesTable, sourceDigestOf } from "./exports.mjs";
import { frontmatterPattern, loadFamilies } from "./spec.mjs";
import { themeSchema } from "../../schemas/theme.mjs";
import { componentSchema } from "../../schemas/component.mjs";
import { portSchema } from "../../schemas/port.mjs";
import { lockSchema } from "../../schemas/lock.mjs";
import { docSchema, familySchema } from "../../schemas/doc.mjs";
import { catalogueSchema, screenshotProvenanceSchema, sourcesSchema } from "../../schemas/provenance.mjs";
import { provenanceExtensionSchema } from "../../schemas/tokens.mjs";
import { usageSchema, portMappingSchema } from "../../schemas/usage.mjs";
import { usageGenerator } from "./usage-generator.mjs";
import { recipeGenerator } from "./recipe-generator.mjs";
import { recipeDependenciesSchema } from "../../schemas/recipe.mjs";
import { uiContractSchema } from "../../schemas/ui-contract.mjs";
import { uiSkillGenerator } from "./ui-skill.mjs";
import { uiCliMetadataGenerator } from "./ui-cli-metadata.mjs";
import { applyUiRules } from "./ui-rules.mjs";
import { uiMetadataGenerator } from "./ui-metadata.mjs";
import { portCapabilitiesSchema, portImportEvidenceSchema, portCatalogueSchema } from "../../schemas/port-capabilities.mjs";
import { portCatalogueGenerator, readPortDescription } from "./port-capabilities.mjs";
import { installerSpecimenGenerator, portArtifactsGenerator } from "./port-artifacts.mjs";
import { guideBlocks, INSTALL_GUIDES } from "./install-guides.mjs";
import { buildChatgptPresets, chatgptReadmeBlock, CHATGPT_SOURCE } from "./chatgpt-port.mjs";
import { releaseComparisonSchema, releaseCatalogueSchema, releaseMigrationSchema } from "../../schemas/release-comparison.mjs";
import { telegramReadmeBlock, telegramCoverageBlock, telegramPublishingBlock } from "./telegram-port.mjs";
import { readCloudConfig } from "../../ports/telegram/src/contract.mjs";
import { collectAllowances, readUiVersion, renderPermanentDifferencesMarkdown } from "../tooling/parity-allowances-lib.mjs";

const write = async (relative, content, { check, changed, files }) => {
  files.push(relative);
  if (await writeOrCheck(relative, content, { check })) changed.push(relative);
};

/* Inputs whose bytes define the source digest: token files, spec, families, decisions. */
const sourceInputs = async (manifest) => {
  const files = new Set();
  for (const p of manifest.profiles) for (const f of p.tokens) files.add(f);
  for (const f of await listFiles("spec")) files.add(f);
  const inputs = [];
  for (const f of [...files].sort()) inputs.push([f, await readText(f)]);
  return inputs;
};

export const schemasGenerator = {
  name: "json schemas",
  async run({ check }) {
    const changed = [];
    const files = [];
    const emit = async (name, schema) => write(`schemas/json/${name}.schema.json`, stableJson(z.toJSONSchema(schema, { unrepresentable: "any" })), { check, changed, files });
    await emit("theme", themeSchema(z));
    await emit("ui-contract", uiContractSchema(z));
    await emit("eligibility", eligibilitySchema(z));
    await emit("token-usage", usageSchema(z));
    await emit("port-mapping", portMappingSchema(z));
    await emit("port-capabilities", portCapabilitiesSchema(z));
    await emit("port-catalogue", portCatalogueSchema(z));
    await emit("port-import-evidence", portImportEvidenceSchema(z));
    await emit("recipe-dependencies", recipeDependenciesSchema(z));
    await emit("release-comparison", releaseComparisonSchema(z));
    await emit("release-catalogue", releaseCatalogueSchema(z));
    await emit("release-migration", releaseMigrationSchema(z));
    await emit("verification-evidence", evidenceSchema(z));
    await emit("component-frontmatter", componentSchema(z));
    await emit("port", portSchema(z));
    await emit("theme.lock", lockSchema(z));
    await emit("doc-frontmatter", docSchema(z));
    await emit("families", familySchema(z));
    await emit("sources", sourcesSchema(z));
    await emit("catalogue", catalogueSchema(z));
    await emit("screenshot-provenance", screenshotProvenanceSchema(z));
    await emit("token-extension", provenanceExtensionSchema(z));
    const orphans = await pruneOrphans("schemas/json", files, { check });
    return { files, changed, orphans };
  },
};

export const tokensGenerator = {
  name: "tokens",
  async run(context) {
    const { manifest, profiles, defaultId, check } = context;
    const changed = [];
    const files = [];
    const resolved = {};
    for (const profile of manifest.profiles) {
      resolved[profile.id] = { status: profile.status, default: profile.default, overlay: profile.overlay ?? null, tokens: toResolvedExport(profiles.get(profile.id), profile) };
    }
    const json = { schemaVersion: 1, theme: manifest.name, version: manifest.version, tokenFormat: manifest.tokenFormat.spec, defaultProfile: defaultId, release: releaseOf(manifest.version), profiles: resolved };
    const resolvedText = stableJson(json);
    const digest = sha256(resolvedText);
    const tables = buildTokenTables(json, digest);
    context.tokenDigest = digest;
    await write("exports/tokens.resolved.json", resolvedText, { check, changed, files });
    await write("exports/token-tables/default.md", tables, { check, changed, files });
    const css = buildCss({ profiles, defaultId });
    await write("exports/tokens.css", css, { check, changed, files });
    await write("site/src/styles/tokens.generated.css", `${css}\n${buildDensityCss(profiles.get(defaultId))}`, { check, changed, files });
    const orphans = await pruneOrphans("exports/token-tables", files, { check });
    return { files, changed, orphans, note: `${profiles.get(defaultId).size} tokens × ${profiles.size} profiles` };
  },
};

export const portTokenDigestGenerator = {
  name: "port token digests",
  async run(context) {
    const { check } = context;
    const tokenDigest = context.tokenDigest ?? sha256(await readText("exports/tokens.resolved.json"));
    const files = [];
    const changed = [];
    const dirs = [...new Set((await listFiles("ports")).map((f) => f.split("/")[1]).filter((d) => d && !d.endsWith(".md")))].sort();
    for (const dir of dirs) {
      const file = `ports/${dir}/port.json`;
      if (!(await exists(file))) continue;
      const port = await readJson(file);
      const updated = { ...port, tokenDigest };
      await write(file, `${JSON.stringify(updated, null, 2)}\n`, { check, changed, files });
    }
    return { files, changed, note: `${files.length} ports` };
  },
};

export const contrastGenerator = {
  name: "contrast report",
  async run({ manifest, profiles, defaultId, components, check }) {
    const changed = [];
    const files = [];
    const pairs = await loadDeclaredPairs({ profiles, defaultId, components });
    const json = {
      schemaVersion: 1,
      theme: manifest.name,
      version: manifest.version,
      profile: defaultId,
      method: "WCAG 2.x relative luminance on resolved sRGB values; translucent colours composited over the surface; pass decided on the unrounded ratio",
      pairs: pairs.map(({ source, label, state, kind, min, fgPath, bgPath, fg, bg, display, pass, waiver }) => ({ source, label, state, kind, min, fg: fgPath, bg: bgPath, fgHex: fg, bgHex: bg, ratio: Number(display), pass, waiver })),
    };
    await write("exports/contrast.json", stableJson(json), { check, changed, files });
    const md = [
      `# Contrast report (${manifest.version}, profile: ${defaultId})`,
      "",
      "Measured on resolved sRGB values with the WCAG 2.x formula. A pass here is a design target for the named role, not an application-wide conformance claim. Waived pairs are listed with their reason.",
      "",
      ...contrastTable(pairs),
      "",
    ].join("\n");
    await write("exports/contrast.md", md, { check, changed, files });
    return { files, changed, note: `${pairs.length} pairs, ${pairs.filter((p) => !p.pass && p.waiver).length} waived, ${pairs.filter((p) => !p.pass && !p.waiver).length} failing`, pairs };
  },
};

export const coverageOf = async (components) => {
  const coverage = {};
  for (const component of components) {
    const variants = demoVariantsOf(component);
    const demonstrated = Boolean(component.demo) && component.variants.every((v) => variants.includes(v.id));
    const tested = await exists(`tests/browser/components/${component.id}.spec.js`);
    coverage[component.id] = { family: component.family, priority: component.priority, maturity: component.maturity, specified: true, demonstrated, tested, testImplemented: tested, states: component.states.length };
  }
  return coverage;
};

export const componentsGenerator = {
  name: "component exports",
  async run(context) {
    const { manifest, profiles, defaultId, components, check } = context;
    const changed = [];
    const files = [];
    const resolved = profiles.get(defaultId);
    const sourceDigest = sourceDigestOf(await sourceInputs(manifest));
    const contrastPairs = await loadDeclaredPairs({ profiles, defaultId, components });
    const coverage = await coverageOf(components);
    for (const component of components) {
      const json = buildComponentJson({ manifest, profileId: defaultId, sourceDigest, resolved, component, contrastPairs, coverage: coverage[component.id] });
      await write(`exports/components/${component.id}.json`, stableJson(json), { check, changed, files });
      await write(`exports/components/${component.id}.brief.txt`, buildBrief({ manifest, profileId: defaultId, sourceDigest, resolved, component }), { check, changed, files });
    }
    const orphans = await pruneOrphans("exports/components", files, { check });
    context.sourceDigest = sourceDigest;
    context.coverage = coverage;
    context.contrastPairs = contrastPairs;
    return { files, changed, orphans, note: `${components.length} components` };
  },
};

export const docsGenerator = {
  name: "markdown exports",
  async run(context) {
    const { manifest, profiles, defaultId, components, check } = context;
    const changed = [];
    const files = [];
    const resolved = profiles.get(defaultId);
    const sourceDigest = context.sourceDigest ?? sourceDigestOf(await sourceInputs(manifest));
    const coverage = context.coverage ?? (await coverageOf(components));
    const contrastPairs = context.contrastPairs ?? (await loadDeclaredPairs({ profiles, defaultId, components }));
    const docs = await validateDocs(manifest);
    const families = await loadFamilies();
    const ports = [];
    for (const port of await validatePorts()) {
      const description = context.portDescriptions?.find(item => item.id === port.id) ?? await readPortDescription(port, await readJson("exports/tokens.resolved.json"));
      ports.push({ ...port, verification: description.verification });
    }
    const { catalogue } = await validateReferences();
    const decisionsMarkdown = (await readText("spec/decisions.md")).replace(frontmatterPattern, "$2");
    const compact = buildCompact({ manifest, profileId: defaultId, sourceDigest, resolved, docs, components, coverage });
    const compactLines = compact.split("\n").length;
    if (compactLines > 300) throw new Error(`theme.compact.md is ${compactLines} lines; the limit is 300`);
    await write("exports/theme.compact.md", compact, { check, changed, files });
    await write("exports/theme.full.md", buildFull({ manifest, profileId: defaultId, sourceDigest, profiles, docs, components, families, coverage, contrastPairs, ports, catalogue, decisionsMarkdown }), { check, changed, files });
    context.ports = ports;
    context.catalogue = catalogue;
    return { files, changed, note: `compact ${compactLines} lines` };
  },
};

export const coverageGenerator = {
  name: "coverage ledger",
  async run(context) {
    const { manifest, components, check } = context;
    const changed = [];
    const files = [];
    const coverage = context.coverage ?? (await coverageOf(components));
    const summary = {};
    for (const [id, c] of Object.entries(coverage)) {
      summary[c.family] ??= { specified: 0, demonstrated: 0, tested: 0, testImplemented: 0, total: 0 };
      summary[c.family].total += 1;
      if (c.specified) summary[c.family].specified += 1;
      if (c.demonstrated) summary[c.family].demonstrated += 1;
      if (c.tested) { summary[c.family].tested += 1; summary[c.family].testImplemented += 1; }
      void id;
    }
    await write("exports/coverage.json", stableJson({ schemaVersion: 1, theme: manifest.name, version: manifest.version, definitions: { specified: "spec/components/<id>.md validates", demonstrated: "<id>.demo.html exists with a fragment for every declared variant and renders on the site", tested: "Compatibility alias for testImplemented; never an execution result", testImplemented: "tests/browser/components/<id>.spec.js exists; does not establish a pass" }, byFamily: summary, components: coverage }), { check, changed, files });
    return { files, changed };
  },
};

const guideStat = (path) => {
  const stat = sync.lstatSync(path, { bigint: true });
  if (!stat.isFile()) throw new Error(`${path} must be a regular file, not a symlink or directory`);
  return stat;
};

const readGuide = async (path, previous) => {
  const initial = guideStat(path);
  const expected = previous ?? initial;
  const { O_RDONLY, O_NOFOLLOW, O_NONBLOCK } = sync.constants;
  const handle = await fs.open(path, O_RDONLY | (O_NOFOLLOW ?? 0) | (O_NONBLOCK ?? 0));
  try {
    const verify = (stat) => {
      if (!stat.isFile() || stat.dev !== expected.dev || stat.ino !== expected.ino || stat.mode !== expected.mode) {
        throw new Error(`${path} changed during generation`);
      }
    };
    verify(initial);
    const before = await handle.stat({ bigint: true });
    verify(before);
    const source = await handle.readFile();
    const after = guideStat(path);
    verify(after);
    // An in-place write keeps the inode and mode. Edits after this check are not detected.
    if (["size", "mtimeNs", "ctimeNs"].some((key) => after[key] !== before[key])) {
      throw new Error(`${path} changed during generation`);
    }
    return { source, stat: expected, hash: sha256(source) };
  } finally {
    await handle.close();
  }
};

const stageGuide = (guide) => {
  const temp = `${guide.path}.${randomUUID()}.tmp`;
  const fd = sync.openSync(temp, "wx", 0o600);
  guide.temp = temp;
  try {
    sync.writeFileSync(fd, guide.output);
    sync.fchmodSync(fd, Number(guide.stat.mode) & 0o777);
    sync.fsyncSync(fd);
  } finally {
    sync.closeSync(fd);
  }
};

export const updateAgentGuides = async (root, check) => {
  const guides = [];
  for (const [file, policy] of [["agents/consume.md", POLICY_TEXT], ["AGENTS.md", undefined]]) {
    const path = join(root, file);
    const { source, stat, hash } = await readGuide(path);
    const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(source);
    guides.push({ file, path, stat, source, hash, output: Buffer.from(applyUiRules(text, policy)) });
  }
  const updates = guides.filter(({ source, output }) => !source.equals(output));
  const written = [];
  let failure;
  try {
    if (!check) for (const guide of updates) stageGuide(guide);
    // Check both snapshots after staging, before publishing either file.
    for (const { file, path, stat, hash } of guides.toReversed()) {
      const current = await readGuide(path, stat);
      if (current.hash !== hash) {
        throw new Error(`${file} changed during generation`);
      }
    }
    if (!check) {
      for (const guide of updates) {
        replaceDurableTemp(guide.temp, guide.path);
        delete guide.temp;
        written.push(guide.file);
      }
    }
  } catch (error) {
    failure = written.length
      ? new Error(`${error.message}. ${written.join(", ")} already updated. Re-run generation.`, { cause: error })
      : error;
  }
  for (const { temp } of updates) {
    if (!temp) continue;
    try {
      sync.rmSync(temp, { force: true });
    } catch (error) {
      if (failure) failure.message += `\nCleanup of ${temp} failed: ${error.message}`;
      else failure = error;
    }
  }
  if (failure) throw failure;
  return { files: guides.map((guide) => guide.file), changed: updates.map((guide) => guide.file) };
};

export const readmeGenerator = {
  name: "README blocks",
  async run(context) {
    const { manifest, components, profiles, defaultId, check } = context;
    const { files, changed } = await updateAgentGuides(repoRoot, check);
    files.push("README.md");
    const coverage = context.coverage ?? (await coverageOf(components));
    const ports = context.ports ?? (await validatePorts());
    let readme = await readText("README.md");
    if (readme.includes("<!-- ports:start -->")) readme = replaceMarkerBlock(readme, "ports", portsTable(ports).join("\n"));
    if (readme.includes("<!-- ports-list:start -->")) {
      const list = ports.map((p) => `- [${p.displayName}](ports/${p.id}/README.md) — ${p.summary ?? p.id}`);
      readme = replaceMarkerBlock(readme, "ports-list", list.join("\n"));
    }
    if (readme.includes("<!-- downloads:start -->")) readme = replaceMarkerBlock(readme, "downloads", downloadsTable(manifest, ports).join("\n"));
    if (readme.includes("<!-- coverage:start -->")) readme = replaceMarkerBlock(readme, "coverage", components.length ? coverageTable(components, coverage).join("\n") : "No components are specified yet.");
    const resolved = profiles.get(defaultId);
    const keyRoles = ["color.surface.canvas", "color.surface.default", "color.surface.raised", "color.text.default", "color.text.bright", "color.text.prose", "color.text.muted", "color.text.subtle", "color.border.control", "color.border.default", "color.interaction.focus.ring", "color.interaction.selection.bg", "color.action.primary.bg", "color.status.danger.text", "color.status.warning.text", "color.status.success.text", "color.status.info.text"];
    const rows = keyRoles.map((path) => {
      const token = resolved.get(path);
      return `| \`${path}\` | \`${toCss(token.type, token.resolved)}\` | ${statusOf(token)}; ${eligibilityText(eligibilityOf(manifest.profiles.find((p) => p.id === defaultId), token, resolved))} | ${token.description ?? ""} |`;
    });
    if (readme.includes("<!-- tokens:start -->")) readme = replaceMarkerBlock(readme, "tokens", ["| Role | Value | Status | Use |", "| --- | --- | --- | --- |", ...rows].join("\n"));
    readme = replaceMarkerBlock(readme, "version", `Specification version **${manifest.version}** (${releaseOf(manifest.version).stability}; ${manifest.profiles.map((p) => `${p.id}: ${p.status}`).join(", ")}).\n\n${POLICY_TEXT}`);
    {
      const guide = "ports/chatgpt/README.md";
      const port = await readJson("ports/chatgpt/port.json");
      const exported = toResolvedExport(profiles.get(port.profile), manifest.profiles.find((p) => p.id === port.profile));
      const built = buildChatgptPresets(await readJson(CHATGPT_SOURCE), exported, manifest, { status: port.status });
      const text = replaceMarkerBlock(await readText(guide), "presets", chatgptReadmeBlock(built));
      files.push(guide);
      if (await writeOrCheck(guide, text, { check })) changed.push(guide);
    }
    for (const guide of INSTALL_GUIDES) {
      let text = await readText(guide);
      if (guide === "ports/README.md") text = replaceMarkerBlock(text, "guides", portGuidesTable(ports).join("\n"));
      for (const [name, body] of Object.entries(guideBlocks(manifest, guide))) text = replaceMarkerBlock(text, name, body);
      files.push(guide);
      if (await writeOrCheck(guide, text, { check })) changed.push(guide);
    }
    {
      const cloud = await readCloudConfig();
      const guide = "ports/telegram/README.md";
      const text = replaceMarkerBlock(await readText(guide), "install", telegramReadmeBlock(manifest, cloud));
      files.push(guide);
      if (await writeOrCheck(guide, text, { check })) changed.push(guide);
      const publishing = "ports/telegram/PUBLISHING.md";
      const card = replaceMarkerBlock(await readText(publishing), "cloud", telegramPublishingBlock(manifest, cloud));
      files.push(publishing);
      if (await writeOrCheck(publishing, card, { check })) changed.push(publishing);
      const notes = "ports/telegram/IMPLEMENTATION.md";
      const table = replaceMarkerBlock(await readText(notes), "coverage", telegramCoverageBlock(await readJson("ports/telegram/mapping.json")));
      files.push(notes);
      if (await writeOrCheck(notes, table, { check })) changed.push(notes);
    }
    if (await writeOrCheck("README.md", readme, { check })) changed.push("README.md");
    return { files, changed };
  },
};

export const parityPermanentDifferencesGenerator = {
  name: "parity-permanent-differences",
  async run({ check }) {
    const changed = [];
    const files = [];
    const collected = await collectAllowances();
    const errors = [...collected.schemaErrors, ...collected.commentOnlyErrors];
    if (errors.length) {
      throw new Error(`invalid parity allowances:\n  ${errors.join("\n  ")}`);
    }
    const version = readUiVersion();
    const md = renderPermanentDifferencesMarkdown({ entries: collected.entries, version });
    await write("exports/parity/permanent-differences.md", md, { check, changed, files });
    const permanentCount = collected.entries.filter((e) => e.removalTrigger === "permanent").length;
    return { files, changed, note: `${permanentCount} permanent` };
  },
};

export const digestsGenerator = {
  name: "digests",
  async run({ manifest, check }) {
    const changed = [];
    const files = [];
    const entries = await digestMap(await listFiles("exports", { filter: (f) => f !== "exports/digests.json" }));
    await write("exports/digests.json", stableJson({ schemaVersion: 1, theme: manifest.name, version: manifest.version, algorithm: "sha256 over the file bytes with LF line endings, base64", files: entries }), { check, changed, files });
    return { files, changed, note: `${Object.keys(entries).length} files` };
  },
};

export const GENERATORS = [schemasGenerator, tokensGenerator, portTokenDigestGenerator, contrastGenerator, componentsGenerator, portArtifactsGenerator, usageGenerator, installerSpecimenGenerator, portCatalogueGenerator, recipeGenerator, docsGenerator, coverageGenerator, readmeGenerator, uiMetadataGenerator, uiSkillGenerator, uiCliMetadataGenerator, parityPermanentDifferencesGenerator, digestsGenerator];
