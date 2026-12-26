/* Writes each port's importable files from its mapping and the resolved
   profile, so a value in ports/<id>/dist/ is never hand-edited
   (spec/portability.md). Emitters are keyed by the manifest's `format`; a
   port whose format has no emitter keeps its committed files as they are.
   Runs before the port catalogue, which hashes these bytes.
   The Claude Code and Codex emitters call the installers' own generators
   (scripts/lib/host-install/generators.mjs) with the port's host.json, so a
   published file and an installed one come from one implementation; their
   mapping.json must agree with host.json key for key. */

import { hexOf as tokenHex, rgb } from "./color.mjs";
import { chatgptAppearance, chatgptRoles, CHATGPT_SOURCE } from "./chatgpt-port.mjs";
import { stringify } from "yaml";
import { exists, readJson, stableJson, writeOrCheck } from "./fs.mjs";
import { toCss, toResolvedExport } from "./tokens.mjs";
import { validatePorts } from "./validators.mjs";
import { claudeThemeText, codexTmTheme } from "./host-install/generators.mjs";
import { makeResolver } from "./host-install/source.mjs";
import { resolveSpecimen } from "./host-install/specimen.mjs";
import { safeKitPath } from "../../schemas/safe-path.mjs";
import { windowsArtifacts } from "./windows-port.mjs";
import { obsidianArtifacts } from "./obsidian-port.mjs";
import { telegramArtifacts } from "./telegram-port.mjs";
import { portArtifactBasename } from "../../schemas/port.mjs";
import { orcaArtifacts } from "./orca-port.mjs";

const ANSI = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"];

// The keys each emitter writes, in the order the file lists them.
export const WARP_YAML_KEYS = ["accent", "cursor", "background", "foreground",
  ...ANSI.map((slot) => `terminal_colors.normal.${slot}`), ...ANSI.map((slot) => `terminal_colors.bright.${slot}`)];
export const GHOSTTY_KEYS = ["background", "foreground", "cursor-color", "cursor-text", "selection-background", "selection-foreground",
  ...Array.from({ length: 16 }, (_, i) => `palette[${i}]`), "split-divider-color", "font-family", "font-size"];

// Weighted encoded sRGB brightness used by Warp and Orca to classify dark themes.
export const encodedBrightness = (hex) => rgb(hex).map((c) => c / 255).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);

/* Native key → value, for the keys an emitter knows, each written once.
   `convert` turns a resolved token into the native value or throws. */
const nativeValues = ({ port, mapping, resolved }, keys, convert) => {
  const values = new Map();
  for (const [role, native] of Object.entries(mapping.mappings)) {
    const token = resolved.get(role);
    if (!token) throw new Error(`ports/${port.id}: ${role} is not in the ${port.profile} profile`);
    for (const key of native) {
      if (!keys.includes(key)) throw new Error(`ports/${port.id}: ${key} is not a key the ${port.format} emitter writes`);
      if (values.has(key)) throw new Error(`ports/${port.id}: ${key} is mapped twice`);
      values.set(key, convert(key, token, role));
    }
  }
  return values;
};
const hexOf = (port, role, token) => {
  const value = (token.resolved?.alpha ?? 1) < 1 ? null : tokenHex(token);
  if (!/^#[0-9a-f]{6}$/.test(value ?? "")) throw new Error(`ports/${port.id}: ${role} is not an opaque colour`);
  return value;
};
const header = (manifest, port, mark = "#") =>
  `${mark} j3w1 theme ${manifest.version}, ${port.profile} profile, for ${port.displayName}.\n` +
  `${mark} Generated from ports/${port.id}/mapping.json by npm run generate; do not edit.\n`;

// AGY uses the terminal background. Keep the native key order stable for direct imports.
const antigravityTheme = args => {
  const colors = "bg fg userFg accent border agentFg addFg addBg addWordBg removeFg removeBg removeWordBg lineNumFg toolFg taskFg errorFg warningFg linkFg mutedFg dimFg hoverBg searchBg searchActiveBg".split(" ");
  const code = "keyword string comment number type func atom variable builtin operator meta property tag".split(" ");
  const keys = ["cursor", ...colors.map(k => "colors." + k), ...code.map(k => "code." + k)];
  const values = nativeValues(args, keys, (_, token, role) => hexOf(args.port, role, token));
  if (values.size !== keys.length) throw new Error("AGY requires a mapping for every theme key");
  const group = (name, fields) => Object.fromEntries(fields.map(k => [k, values.get(name + "." + k)]));
  return stableJson({ name: "j3w1", base: "dark", light: false, paintScreen: false,
    cursor: values.get("cursor"), colors: group("colors", colors), code: group("code", code) });
};

const warpYaml = ({ manifest, port, mapping, resolved }) => {
  const values = nativeValues({ port, mapping, resolved }, WARP_YAML_KEYS, (key, token, role) => hexOf(port, role, token));
  const theme = { name: "j3w1 theme" };
  for (const key of WARP_YAML_KEYS) {
    if (!values.has(key)) continue;
    if (key === "terminal_colors.normal.black") theme.details = encodedBrightness(values.get("background")) < 0.5 ? "darker" : "lighter";
    const parts = key.split(".");
    let node = theme;
    for (const part of parts.slice(0, -1)) node = node[part] ??= {};
    node[parts.at(-1)] = values.get(key);
  }
  return header(manifest, port) + stringify(theme, { lineWidth: 0 });
};

const ghosttyConfig = ({ manifest, port, mapping, resolved }) => {
  const values = nativeValues({ port, mapping, resolved }, GHOSTTY_KEYS, (key, token, role) => {
    if (key === "font-family") {
      if (token.type !== "fontFamily") throw new Error(`ports/${port.id}: ${role} is not a font family`);
      return [token.resolved].flat()[0];
    }
    if (key === "font-size") {
      // 5.0 type sizes are rem at a 16 px root; Ghostty takes whole px.
      const { value, unit } = token.type === "dimension" ? token.resolved : {};
      if (unit !== "px" && unit !== "rem") throw new Error(`ports/${port.id}: ${role} is not a px or rem size`);
      return String(unit === "rem" ? Math.round(value * 16) : value);
    }
    return hexOf(port, role, token);
  });
  const lines = GHOSTTY_KEYS.filter((key) => values.has(key)).map((key) => {
    const palette = /^palette\[(\d+)\]$/.exec(key);
    return palette ? `palette = ${palette[1]}=${values.get(key)}` : `${key} = ${values.get(key)}`;
  });
  return header(manifest, port) + lines.join("\n") + "\n";
};

/* The native key -> token pairs a host map writes: a Claude Code theme role
   per key, and for a TextMate theme `globals.<key>` and `<scope
   name>.foreground` / `.background`. */
export const hostEntries = (format, host) => {
  if (format === "claude-theme-json") return Object.entries(host.roles).map(([key, { token }]) => [key, token]);
  if (format === "codex-tmtheme") return [
    ...Object.entries(host.globals).map(([key, token]) => [`globals.${key}`, token]),
    ...host.scopes.flatMap((scope) => ["foreground", "background"].filter((k) => scope[k]).map((k) => [`${scope.name}.${k}`, scope[k]])),
  ];
  throw new Error(`no host map entries for format ${format}`);
};

/* mapping.json and host.json describe one file, so they must agree: every
   mapped key is a key the host map writes with that role, and every key the
   host map writes belongs to its role's mapping, or to an unmapped role whose
   reason names the key (a value the file carries that the host does not
   paint, such as a TextMate theme's editor globals in Codex). */
/* Whether a reason names a key whole: a key ends at anything but a key
   character, and a full stop ends it only at the end of a sentence. */
export const namesKey = (reason, key) => new RegExp(`(^|[^A-Za-z0-9._-])${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^A-Za-z0-9._-]|\\.(?=\\s|$))`).test(reason ?? "");

export const assertHostMapping = (port, mapping, entries) => {
  const written = new Map(entries);
  for (const [role, keys] of Object.entries(mapping.mappings)) {
    for (const key of keys) if (written.get(key) !== role) throw new Error(`ports/${port.id}: mapping.json maps ${role} to ${key}, but host.json writes ${written.has(key) ? written.get(key) : "nothing"} there`);
  }
  for (const [key, role] of entries) {
    if (mapping.mappings[role]?.includes(key)) continue;
    // An unmapped reason may name the key it carries, as a whole key.
    if (namesKey(mapping.unmapped[role], key)) continue;
    throw new Error(`ports/${port.id}: host.json writes ${role} at ${key}, which mapping.json neither maps nor names in the role's unmapped reason`);
  }
};

const hostContext = ({ manifest, port, host, exported }) => ({
  roles: { [port.format === "codex-tmtheme" ? "codex" : "claude-code"]: host },
  resolver: makeResolver(exported, { profile: port.profile }),
  theme: { version: manifest.version, profile: port.profile },
});

const claudeThemeJson = (args) => {
  assertHostMapping(args.port, args.mapping, hostEntries("claude-theme-json", args.host));
  return claudeThemeText(hostContext(args));
};

const codexTmThemeFile = (args) => {
  assertHostMapping(args.port, args.mapping, hostEntries("codex-tmtheme", args.host));
  return codexTmTheme(hostContext(args));
};

/* ChatGPT: the presets in src/presets.json, resolved; the mapping must name
   exactly the roles the presets use. */
const chatgptFile = ({ manifest, port, mapping, exported, source }) => {
  const wanted = chatgptRoles(source);
  const mapped = mapping.mappings;
  const same = JSON.stringify(Object.keys(wanted).sort()) === JSON.stringify(Object.keys(mapped).sort())
    && Object.entries(wanted).every(([role, keys]) => JSON.stringify(keys) === JSON.stringify(mapped[role]));
  if (!same) throw new Error(`ports/${port.id}: mapping.json mappings must equal the roles and settings src/presets.json uses`);
  return chatgptAppearance({ manifest, exported, port })(source);
};

// Keep the existing text renderers intact; only their result envelope changes.
const singleArtifact = render => args => [{ path: args.port.files[0]?.path, text: render(args) }];
export const PORT_EMITTERS = { "antigravity-theme-json": singleArtifact(antigravityTheme), "warp-yaml": singleArtifact(warpYaml), "ghostty-config": singleArtifact(ghosttyConfig), "orca-theme": args => orcaArtifacts(args, ghosttyConfig), "claude-theme-json": singleArtifact(claudeThemeJson), "codex-tmtheme": singleArtifact(codexTmThemeFile), "chatgpt-appearance": singleArtifact(chatgptFile), "obsidian-theme": obsidianArtifacts, "windows-theme": windowsArtifacts, "telegram-theme": telegramArtifacts };

// Validate the complete set before any write. Paths stay relative to a port,
// under dist/, with the same portable filename policy as other exports.
export const assertPortArtifacts = (port, artifacts) => {
  const safe = name => safeKitPath(name) && name.startsWith("dist/");
  const declared = port.files.map(file => file.path);
  if (declared.some(name => !safe(name))) throw new Error(`ports/${port.id}: unsafe declared artifact path`);
  if (new Set(declared).size !== declared.length) throw new Error(`ports/${port.id}: duplicate declared artifact paths`);
  if (new Set(declared.map(portArtifactBasename)).size !== declared.length) throw new Error(`ports/${port.id}: duplicate declared artifact basenames (case-insensitive)`);
  if (!Array.isArray(artifacts) || artifacts.some(file => !file || !safe(file.path) || !((typeof file.text === "string" && Object.keys(file).sort().join(",") === "path,text") || (file.bytes instanceof Uint8Array && Object.keys(file).sort().join(",") === "bytes,path")))) throw new Error(`ports/${port.id}: invalid emitted artifact; expected safe path and text`);
  const emitted = artifacts.map(file => file.path);
  if (new Set(emitted).size !== emitted.length) throw new Error(`ports/${port.id}: duplicate emitted artifact paths`);
  if (new Set(emitted.map(portArtifactBasename)).size !== emitted.length) throw new Error(`ports/${port.id}: duplicate emitted artifact basenames (case-insensitive)`);
  const missing = declared.filter(name => !emitted.includes(name));
  const extra = emitted.filter(name => !declared.includes(name));
  if (missing.length || extra.length) throw new Error(`ports/${port.id}: artifact set mismatch; missing: ${missing.join(", ") || "none"}; extra: ${extra.join(", ") || "none"}`);
};

export const portArtifactsGenerator = {
  name: "port artifacts",
  async run({ manifest, profiles, check }) {
    const files = [], changed = [], outputs = [];
    for (const port of await validatePorts({ requireArtifacts: false, generatedFormats: Object.keys(PORT_EMITTERS) })) {
      const emit = PORT_EMITTERS[port.format];
      if (!emit) continue;
      const mapping = await readJson(`ports/${port.id}/${port.mappingPath}`);
      const hostFile = `ports/${port.id}/host.json`;
      const host = (await exists(hostFile)) ? await readJson(hostFile) : null;
      const source = port.format === "chatgpt-appearance" ? await readJson(CHATGPT_SOURCE) : port.format === "orca-theme" ? await readJson("ports/orca/src/theme.json") : null;
      const profile = manifest.profiles.find((p) => p.id === port.profile);
      const exported = toResolvedExport(profiles.get(port.profile), profile);
      const artifacts = emit({ manifest, port, mapping, host, exported, source, resolved: profiles.get(port.profile) });
      assertPortArtifacts(port, artifacts);
      // Preserve existing AGY GitHub import links with the same generated bytes.
      if (port.id === "antigravity-cli") outputs.push({ path: "examples/antigravity-cli/j3w1.json", text: artifacts[0].text });
      outputs.push(...artifacts.map(({ path, text, bytes }) => ({ path: `ports/${port.id}/${path}`, text: bytes ?? text })));
    }
    for (const { path, text } of outputs) {
      files.push(path);
      if (await writeOrCheck(path, text, { check })) changed.push(path);
    }
    return { files, changed, note: `${files.length} generated` };
  },
};

/* ports/orca/install/specimen.json: the Test specimen with every Claude Code
   role and Codex scope resolved to its token, so the Windows installer reads
   one folder. Every token it names must be an eligible role of the default
   profile. */
const SPECIMEN_SOURCE = "ports/orca/src/specimen.json";
const SPECIMEN_FILE = "ports/orca/install/specimen.json";
export const installerSpecimenGenerator = {
  name: "installer specimen",
  async run({ manifest, profiles, defaultId, check }) {
    const specimen = resolveSpecimen(await readJson(SPECIMEN_SOURCE), { claude: await readJson("ports/claude-code/host.json"), codex: await readJson("ports/codex/host.json") });
    const resolver = makeResolver(toResolvedExport(profiles.get(defaultId), manifest.profiles.find((p) => p.id === defaultId)), { profile: defaultId });
    for (const section of specimen.sections) for (const line of section.lines ?? []) for (const segment of line) {
      for (const key of ["fgToken", "bgToken"]) if (segment[key]) resolver.color(segment[key]);
    }
    return { files: [SPECIMEN_FILE], changed: (await writeOrCheck(SPECIMEN_FILE, stableJson(specimen), { check })) ? [SPECIMEN_FILE] : [] };
  },
};
