/* Validators over the hand-authored sources. Each returns nothing or throws
   with a message that names the file. scripts/validate.mjs and
   scripts/generate.mjs run them; tests call them directly. */

import { chatgptPortProblems, readSamples } from "./chatgpt-port.mjs";
import { z } from "zod";
import { exists, gitFiles, listFiles, readJson, readText } from "./fs.mjs";
import { EXTENSIONS_KEY } from "../../schemas/tokens.mjs";
import { themeSchema } from "../../schemas/theme.mjs";
import { portSchema } from "../../schemas/port.mjs";
import { portCapabilitiesSchema, portImportEvidenceSchema, assertCapabilities } from "../../schemas/port-capabilities.mjs";
import { safeKitPath } from "../../schemas/safe-path.mjs";
import { portMappingSchema, assertPortMapping } from "../../schemas/usage.mjs";
import { releaseCatalogueSchema } from "../../schemas/release-comparison.mjs";
import { catalogueSchema, screenshotProvenanceSchema, sourcesSchema } from "../../schemas/provenance.mjs";
import { EXTENSION_ALLOWED_GROUPS, EXTENSION_HUES, HERITAGE_ANSI, REQUIRED_ROLES } from "../../schemas/roles.mjs";
import { cssVar, extensionOf, loadProfile, loadProfiles, loadResolvedProfile, resolveTokens, statusOf } from "./tokens.mjs";
import { formatIssues } from "./schema-issues.mjs";
import { evaluatePair } from "./contrast.mjs";
import { loadDecisions, loadDoc, listDocs } from "./spec.mjs";
import { scanFiles } from "./private-material.mjs";

export class ValidationError extends Error {}

const fail = (message) => {
  throw new ValidationError(message);
};

export const loadManifest = async () => {
  const raw = await readJson("theme.json");
  const parsed = themeSchema(z).safeParse(raw);
  if (!parsed.success) fail(`theme.json:\n${formatIssues(parsed.error.issues)}`);
  return parsed.data;
};

export const validateManifest = async () => {
  const manifest = await loadManifest();
  releaseCatalogueSchema(z).parse(await readJson("site/releases.json"));
  const paths = [
    ...Object.values(manifest.spec),
    ...Object.values(manifest.agents),
    manifest.exports.dir,
    manifest.ports.catalogue,
    manifest.ports.dir,
    manifest.references.catalogue,
    manifest.references.sources,
    manifest.license.file,
    ...manifest.profiles.flatMap((p) => p.tokens),
  ];
  for (const p of paths) if (!(await exists(p))) fail(`theme.json references ${p}, which does not exist`);
  const pkg = await readJson("package.json");
  if (pkg.version !== manifest.version) fail(`package.json version ${pkg.version} differs from theme.json ${manifest.version}`);
  if (await exists("CHANGELOG.md")) {
    const changelog = await readText("CHANGELOG.md");
    const head = changelog.match(/^## \[([^\]]+)\]/m)?.[1];
    if (head && head !== "Unreleased" && head !== manifest.version) fail(`CHANGELOG.md head entry ${head} differs from theme.json ${manifest.version}`);
  }
  return manifest;
};

export const validateDecisions = async () => {
  const decisions = await loadDecisions();
  if (!decisions.size) fail("spec/decisions.md has no decision rows");
  return decisions;
};

export const validateTokens = async ({ manifest, decisions } = {}) => {
  manifest ??= await loadManifest();
  decisions ??= await loadDecisions();
  const profiles = await loadProfiles(manifest);
  const defaultId = manifest.profiles.find((p) => p.default).id;
  const problems = [];

  for (const profile of manifest.profiles) {
    const resolved = profiles.get(profile.id);
    for (const role of REQUIRED_ROLES) if (!resolved.has(role)) problems.push(`profile ${profile.id}: required role ${role} is missing`);
    for (let i = 0; i < 16; i += 1) {
      const token = resolved.get(`color.primitive.ansi.${i}`);
      if (token && token.resolved.hex !== HERITAGE_ANSI[i]) problems.push(`profile ${profile.id}: color.primitive.ansi.${i} is ${token.resolved.hex}, expected ${HERITAGE_ANSI[i]}`);
    }
    const vars = new Map();
    for (const path of resolved.keys()) {
      const v = cssVar(path);
      if (vars.has(v)) problems.push(`profile ${profile.id}: ${path} and ${vars.get(v)} both map to ${v}`);
      vars.set(v, path);
    }
    for (const [path, token] of resolved) {
      if (token.type !== "color" || !path.startsWith("color.") || path.startsWith("color.primitive.")) continue;
      const group = path.split(".")[1];
      if (EXTENSION_HUES.includes(token.resolved.hex) && !EXTENSION_ALLOWED_GROUPS.includes(group)) {
        problems.push(`profile ${profile.id}: ${path} uses extension hue ${token.resolved.hex} outside the allowed groups (${EXTENSION_ALLOWED_GROUPS.join(", ")})`);
      }
      const ext = extensionOf(token);
      if (ext?.status === "approved" && !ext.approval?.decision) problems.push(`profile ${profile.id}: ${path} is approved without a decision`);
      if (ext?.approval?.decision) {
        const decision = decisions.get(ext.approval.decision);
        if (!decision) problems.push(`${path}: unknown decision ${ext.approval.decision}`);
        else if (ext.status === "approved" && decision.status !== "accepted") problems.push(`${path}: approved but ${ext.approval.decision} is ${decision.status}`);
      }
      if (profile.id === defaultId) {
        for (const target of token.chain) {
          const t = resolved.get(target);
          if (statusOf(t) === "proposed" && statusOf(token) !== "proposed") problems.push(`default profile: ${path} depends on proposed value ${target}`);
        }
      }
    }
    if (profile.overlay) {
      const base = profiles.get(profile.overlay);
      const flat = await loadProfile(profile.tokens);
      for (const [path, decl] of flat) {
        if (decl.overrides && !base.has(path)) problems.push(`overlay ${profile.id} overrides ${path}, which ${profile.overlay} does not define`);
      }
    }
  }
  for (const [path, token] of profiles.get(defaultId)) {
    const ext = extensionOf(token);
    if (path.startsWith("color.primitive.") && ext && !ext.origin) problems.push(`${path}: primitives must record an origin`);
  }
  if (problems.length) fail(`tokens:\n  ${problems.join("\n  ")}`);
  return { profiles, defaultId };
};

/* Contrast pairs declared in spec/contrast.json. */
export const loadDeclaredPairs = async ({ profiles, defaultId }) => {
  const resolved = profiles.get(defaultId);
  const surface = resolved.get("color.surface.canvas").resolved;
  const pairs = [];
  const colorOf = (path, where) => {
    const token = resolved.get(path);
    if (!token) fail(`${where}: unknown token ${path}`);
    if (token.type !== "color") fail(`${where}: ${path} is not a color`);
    return token.resolved;
  };
  if (await exists("spec/contrast.json")) {
    const declared = await readJson("spec/contrast.json");
    for (const pair of declared.pairs ?? []) {
      pairs.push({ source: "spec/contrast.json", label: pair.label, fgPath: pair.fg, bgPath: pair.bg, ...evaluatePair({ fg: colorOf(pair.fg, "spec/contrast.json"), bg: colorOf(pair.bg, "spec/contrast.json"), min: pair.min ?? 4.5, kind: pair.kind ?? "text", surface, label: pair.label, waiver: pair.waiver ?? null }) });
    }
  }
  return pairs;
};

export const validateContrast = async (context) => {
  const pairs = await loadDeclaredPairs(context);
  const failures = pairs.filter((p) => !p.pass && !p.waiver);
  if (failures.length) fail(`contrast:\n  ${failures.map((p) => `${p.label ?? p.source}: ${p.fg} on ${p.bg} = ${p.display} < ${p.min}`).join("\n  ")}`);
  return pairs;
};

export const validateDocs = async (manifest) => {
  manifest ??= await loadManifest();
  const docs = [];
  for (const file of await listDocs()) docs.push(await loadDoc(file));
  for (const key of ["identity", "foundations", "accessibility", "portability", "decisions"]) {
    const file = manifest.spec[key];
    if (!(await exists(file))) fail(`spec: ${file} (theme.json spec.${key}) is missing`);
  }
  const ids = new Set();
  for (const doc of docs) {
    if (ids.has(doc.id)) fail(`spec: duplicate doc id ${doc.id}`);
    ids.add(doc.id);
    if (/\]\(\/|href="\//.test(doc.body)) fail(`${doc.file}: root-absolute links are forbidden (base path)`);
  }
  return docs;
};

export const validatePorts = async ({ requireArtifacts = true, generatedFormats = [] } = {}) => {
  const ports = [];
  const dirs = new Set((await listFiles("ports")).map((f) => f.split("/")[1]).filter((d) => d && !d.endsWith(".md")));
  for (const dir of dirs) {
    const file = `ports/${dir}/port.json`;
    if (!(await exists(file))) fail(`${file} is missing; every port directory needs a manifest`);
    const parsed = portSchema(z).safeParse(await readJson(file));
    if (!parsed.success) fail(`${file}:\n${formatIssues(parsed.error.issues)}`);
    const port = parsed.data;
    if (port.id !== dir) fail(`${file}: id ${port.id} must equal the directory name`);
    const needsArtifacts = requireArtifacts || !generatedFormats.includes(port.format);
    for (const f of port.files) if (!safeKitPath(f.path) || (needsArtifacts && !(await exists(`ports/${dir}/${f.path}`)))) fail(`${file}: artifact path is unsafe or absent`);
    for (const e of port.evidence) if (!safeKitPath(e.path) || !(await exists(`ports/${dir}/${e.path}`))) fail(`${file}: evidence path is unsafe or absent`);
    if (!(await exists(`ports/${dir}/mapping.json`))) fail(`${file}: mapping.json is missing`);
    const mapping = portMappingSchema(z).safeParse(await readJson(`ports/${dir}/mapping.json`));
    if (!mapping.success) fail(`${file}: invalid mapping.json: ${formatIssues(mapping.error.issues)}`);
    const profile = (await loadManifest()).profiles.find((p) => p.id === port.profile);
    if (!profile) fail(`${file}: unknown profile ${port.profile}`);
    assertPortMapping({ ...port, mapping: mapping.data }, (await loadResolvedProfile(profile.tokens)).keys());
    if (port.capabilitiesPath) {
      const capabilities = portCapabilitiesSchema(z).parse(await readJson(`ports/${dir}/${port.capabilitiesPath}`));
      assertCapabilities({ ...port, mapping: mapping.data }, capabilities);
      if (capabilities.verificationPath) {
        const evidenceFile = `ports/${dir}/${capabilities.verificationPath}`;
        if (!(await exists(evidenceFile))) fail(`${file}: import evidence is absent`);
        portImportEvidenceSchema(z).parse(await readJson(evidenceFile));
      }
    }
    if (port.format === "chatgpt-appearance") {
      const problems = chatgptPortProblems(port, readSamples());
      if (problems.length) fail(`${file}: ${problems.join("; ")}`);
    }
    if (!(await exists(`ports/${dir}/README.md`))) fail(`${file}: README.md is missing`);
    ports.push(port);
  }
  return ports.sort((a, b) => a.id.localeCompare(b.id));
};

export const validateReferences = async () => {
  const sources = sourcesSchema(z).safeParse(await readJson("references/sources.json"));
  if (!sources.success) fail(`references/sources.json:\n${formatIssues(sources.error.issues)}`);
  const catalogue = catalogueSchema(z).safeParse(await readJson("references/catalogue.json"));
  if (!catalogue.success) fail(`references/catalogue.json:\n${formatIssues(catalogue.error.issues)}`);
  const problems = [];
  const localFiles = new Set();
  for (const entry of catalogue.data.entries) {
    if (entry.source && !sources.data.repositories[entry.source.repository]) problems.push(`catalogue ${entry.id}: repository ${entry.source.repository} is not in sources.json`);
    if (entry.source && !sources.data.repositories[entry.source.repository]?.files.includes(entry.source.path)) problems.push(`catalogue ${entry.id}: ${entry.source.path} is not listed under ${entry.source.repository} in sources.json`);
    if (entry.path) {
      if (!(await exists(entry.path))) problems.push(`catalogue ${entry.id}: ${entry.path} does not exist`);
      localFiles.add(entry.path);
    }
  }
  const images = await listFiles("references", { filter: (f) => /\.(png|webp)$/.test(f) });
  for (const image of images) {
    if (!localFiles.has(image)) problems.push(`${image} is not catalogued in references/catalogue.json`);
    const dir = image.slice(0, image.lastIndexOf("/"));
    const provFile = `${dir}/provenance.json`;
    if (!(await exists(provFile))) {
      problems.push(`${image}: ${provFile} is missing`);
      continue;
    }
    const prov = await readJson(provFile);
    const entry = (Array.isArray(prov) ? prov : [prov]).find((p) => `${dir}/${p.file}` === image);
    if (!entry) problems.push(`${image}: no entry in ${provFile}`);
    else {
      const parsed = screenshotProvenanceSchema(z).safeParse(entry);
      if (!parsed.success) problems.push(`${provFile} (${entry.file}):\n${formatIssues(parsed.error.issues)}`);
    }
  }
  if (problems.length) fail(`references:\n  ${problems.join("\n  ")}`);
  return { sources: sources.data, catalogue: catalogue.data };
};

export const validatePrivateMaterial = async () => {
  const findings = await scanFiles(gitFiles().filter((f) => !f.startsWith("node_modules/")), { textOnly: true });
  if (findings.length) fail(`private material:\n  ${findings.map((f) => `${f.file}: ${f.problem}`).join("\n  ")}`);
};

/* The validation sequence, in dependency order. Each step reads what the
   earlier steps put into the shared context and loads it itself when run
   alone, so `npm run validate spec` and a full run agree. */
const STEPS = {
  manifest: async (context) => { context.manifest = await validateManifest(); },
  decisions: async (context) => { context.decisions = await validateDecisions(); },
  tokens: async (context) => { Object.assign(context, await validateTokens(context)); },
  docs: async (context) => { await validateDocs(context.manifest); },
  spec: async (context) => {
    const tokens = context.profiles ? { profiles: context.profiles, defaultId: context.defaultId } : await validateTokens();
    await validateContrast(tokens);
  },
  ports: async (context) => { await validatePorts({ requireArtifacts: context.requirePortArtifacts ?? true, generatedFormats: context.generatedPortFormats ?? [] }); },
  references: async () => { await validateReferences(); },
  private: async () => { await validatePrivateMaterial(); },
};

/* Each validator on its own, for scripts/validate.mjs. */
export const VALIDATORS = Object.fromEntries(Object.entries(STEPS).map(([name, step]) => [name, () => step({})]));

/* Every validator in order; returns the context the generators build from. */
export const validateAll = async ({ requirePortArtifacts = true, generatedPortFormats = [] } = {}) => {
  const context = { requirePortArtifacts, generatedPortFormats };
  for (const step of Object.values(STEPS)) await step(context);
  const { manifest, decisions, profiles, defaultId } = context;
  return { manifest, decisions, profiles, defaultId };
};

export { resolveTokens, EXTENSIONS_KEY, loadProfiles };
