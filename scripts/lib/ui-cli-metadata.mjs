import { lstat } from "node:fs/promises";
import { join } from "node:path";
import postcss from "postcss";
import ui from "../../packages/ui/package.json" with { type: "json" };
import { listFiles, readJson, readText, repoRoot, stableJson, writeOrCheck } from "./fs.mjs";
import { UI_GUIDANCE } from "./ui-rules.mjs";

const NATIVE_CONTROL_SPECS = [
  { tag: "button", type: null, component: "J3Button" },
  { tag: "fieldset", type: null, component: "J3Fieldset" },
  { tag: "input", type: "checkbox", component: "J3Checkbox" },
  { tag: "input", type: "radio", component: "J3Radio" },
  { tag: "input", type: "range", component: "J3Range" },
  { tag: "input", type: null, component: "J3Input" },
  { tag: "select", type: null, component: "J3Select" },
  { tag: "textarea", type: null, component: "J3Textarea" },
  { tag: "dialog", type: null, component: "J3Dialog" },
  { tag: "kbd", type: null, component: "J3Kbd" },
  { tag: "progress", type: null, component: "J3Progress" },
];

const normalizeHex = (raw) => {
  const lower = String(raw ?? "").trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(lower)) {
    return `#${lower[1]}${lower[1]}${lower[2]}${lower[2]}${lower[3]}${lower[3]}`;
  }
  if (/^#[0-9a-f]{4}$/.test(lower)) {
    return `#${lower[1]}${lower[1]}${lower[2]}${lower[2]}${lower[3]}${lower[3]}${lower[4]}${lower[4]}`;
  }
  if (/^#[0-9a-f]{6}$/.test(lower) || /^#[0-9a-f]{8}$/.test(lower)) return lower;
  return null;
};

const extractCoreClasses = (cssText) => {
  const root = postcss.parse(cssText);
  const classes = new Set();
  root.walkRules((rule) => {
    for (const match of rule.selector.matchAll(/\.(j3-[a-z0-9][a-z0-9_-]*)/g)) {
      classes.add(match[1]);
    }
  });
  return [...classes].sort();
};

const COLOR_VALUE_RE = /^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|oklch|oklab|hwb|lab|lch|color)\()/i;
const DURATION_VALUE_RE = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?m?s$/i;

const extractCssTokens = (cssText) => {
  const root = postcss.parse(cssText);
  const rawValues = new Map();
  root.walkDecls((decl) => {
    if (!decl.prop.startsWith("--")) return;
    rawValues.set(decl.prop, decl.value.trim());
  });

  const resolveVar = (prop, seen = new Set()) => {
    if (seen.has(prop)) return null;
    seen.add(prop);
    const val = rawValues.get(prop);
    if (val === undefined) return null;
    const alias = val.match(/^var\(\s*(--[a-z0-9_-]+)\s*\)$/i);
    if (alias) return resolveVar(alias[1], seen);
    return val;
  };

  const colorTokens = new Set();
  const durationTokens = new Set();
  for (const prop of rawValues.keys()) {
    const resolved = resolveVar(prop);
    if (!resolved) continue;
    if (COLOR_VALUE_RE.test(resolved)) colorTokens.add(prop);
    if (DURATION_VALUE_RE.test(resolved)) durationTokens.add(prop);
  }
  return {
    colorTokens: [...colorTokens].sort(),
    durationTokens: [...durationTokens].sort(),
  };
};

const buildCliMetadata = async () => {
  const componentsDoc = await readJson("exports/ui/components.json");
  const resolved = await readJson("exports/tokens.resolved.json");
  const tokensCss = await readText("exports/tokens.css");
  const styleFiles = await listFiles("packages/ui/src/styles", { filter: (f) => f.endsWith(".css") });
  const stylesCss = (await Promise.all(styleFiles.map((file) => readText(file)))).join("\n");

  const defaultProfile = resolved.profiles?.[resolved.defaultProfile];
  const paletteHex = new Set();
  for (const token of Object.values(defaultProfile?.tokens ?? {})) {
    if (token?.type !== "color") continue;
    if (token.deprecated) continue;
    if (token.status === "proposed") continue;
    if (token.eligibility?.action !== "use") continue;
    const hex = normalizeHex(token?.value?.hex ?? token?.css);
    if (hex) paletteHex.add(hex);
  }

  const { colorTokens, durationTokens } = extractCssTokens(tokensCss);
  const components = (componentsDoc.components ?? [])
    .map((c) => ({ name: c.name, id: c.id, import: c.import }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const shippedNames = new Set(components.map((c) => c.name));

  // Only name replacements that are actually exported in components.json.
  const nativeControls = NATIVE_CONTROL_SPECS.map((spec) => ({
    tag: spec.tag,
    type: spec.type,
    kit: shippedNames.has(spec.component) ? spec.component : null,
  }));

  return {
    schemaVersion: 1,
    package: {
      name: ui.name,
      version: ui.version,
    },
    agents: {
      markerStart: "<!-- ui-rules:start -->",
      markerEnd: "<!-- ui-rules:end -->",
      content: UI_GUIDANCE,
    },
    components,
    nativeControls,
    palette: {
      hex: [...paletteHex].sort(),
      tokens: colorTokens,
    },
    durations: {
      tokens: durationTokens,
    },
    coreClasses: extractCoreClasses(stylesCss),
  };
};

export const uiCliMetadataGenerator = {
  name: "UI CLI metadata",
  async run({ check }) {
    const file = "packages/ui/cli/metadata.generated.json";
    let current = repoRoot;
    for (const part of file.split("/")) {
      current = join(current, part);
      const stat = await lstat(current).catch((error) => {
        if (error.code !== "ENOENT") throw error;
      });
      if (stat?.isFile() && stat.nlink > 1) throw new Error(`Refusing hard link in generated CLI metadata path: ${current}`);
      if (stat?.isSymbolicLink()) throw new Error(`Refusing symlink in generated CLI metadata path: ${current}`);
    }
    const metadata = await buildCliMetadata();
    const changed = [];
    if (await writeOrCheck(file, stableJson(metadata), { check })) changed.push(file);
    return {
      files: [file],
      changed,
      note: `${metadata.components.length} components, ${metadata.palette.hex.length} palette colours, ${metadata.coreClasses.length} core classes`,
    };
  },
};
