// Pure parts of the v1.38 parity tool (scripts/tooling/parity.mjs): arguments, the reference and output
// refusals, value comparison, the allow-list and the summary. No browser here, so the root tests can run it.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { types } from "node:util";
import { PNG } from "pngjs";
import { parseAst } from "vite";
import { hasComparison } from "./parity-capture.mjs";
import { checkSvgAA, svgCaptures } from "./parity-svg-aa.mjs";

export const decodePng = bytes => PNG.sync.read(bytes);
export const repoRoot = fileURLToPath(new URL("../../", import.meta.url));
export const REFERENCE_SHA256 = "84219155f71cec216df92aa094a9cbcc12388e34c9db8add71e6c23786dbdb10";

// The matrix Job C's done-when names; nothing else is accepted.
export const WIDTHS = [1440, 1280, 1024, 412, 1600];
export const DEFAULT_WIDTHS = [1440, 1280, 1024, 412];
export const DPRS = [1, 1.25, 1.5, 2];
export const SCALES = [0.8, 1, 2];
// The text scales --scale accepts: the Job C matrix plus ruling A16's 1.15 and 1.3.
export const TEXT_SCALES = [0.8, 1, 1.15, 1.3, 2];
export const TOUCH_WIDTH = 412;
// A267: the widths a state may name as its own single capture (state.at). 384 is not part of any run's matrix.
export const OWN_WIDTHS = [412, 384];
export const DRIVES = ["rest", "hover", "focus", "pressed"];
export const MARGIN = 4;
export const MAX_DATA_DEPTH = 32;
export const RASTER_ONLY_MAX_PIXELS = 2000;
export const RASTER_ONLY_MAX_PERCENT = 1;
export const NOT_COMPARABLE_OVERFLOW = "not comparable (crop exceeds viewport)";
export const NOT_COMPARABLE_PREFIX = "not comparable: ";
// A191: a state may apply to one pointer type only. The status of its captures on the other one.
export const POINTERS = ["touch", "fine"];
export const NOT_APPLICABLE = "not applicable";
// What a description's kit.width gives the kit holder: the v1.38 specimen's parent content box (A15: the container width
// is page layout, so the kit takes the same width). The specimen's own width is never given to the kit: the kit would
// then be compared with v1.38's width instead of its own (#214 review a2.1).
export const WIDTH_MODES = ["container"];
// The tool records each side's input facts under this part name, so a description may not list a part by it.
export const RESERVED_PARTS = ["input"];
export const MEASURED_STYLE_PROPERTIES = Object.freeze([
  "padding-top", "padding-right", "padding-bottom", "padding-left",
  ...["top", "right", "bottom", "left"].flatMap(side => [`border-${side}-width`, `border-${side}-style`, `border-${side}-color`]),
  "border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius",
  "outline-style", "outline-width", "outline-color", "outline-offset",
  "font-family", "font-size", "font-weight", "font-style", "line-height", "color",
  "background-color", "background-image", "box-shadow", "opacity",
]);
const VALUE_ONLY_PROPERTIES = new Set([...MEASURED_STYLE_PROPERTIES, "font-face"]);
// The kit holder honours the tool's reduced motion (visualOptions.reducedMotion): every transition under the fixture is
// near zero, so a capture never catches a mid-transition frame, and transitionend still fires.
export const KIT_MOTION_CSS = "@media (prefers-reduced-motion: reduce) { #parity *, #parity *::before, #parity *::after { " +
  "transition-duration: 0.01ms !important; transition-delay: 0s !important; } }";

// A132: only the components whose D-082 references were confirmed in runs with this switch use it. It also changes
// fractional-DPR text, so every other component keeps the browser its pins were recorded with.
// A170: the five operations charts take their first pins from runs with the switch.
// A236: so do J3ChatRow and J3Composer, whose round edges changed between runs without it.
const SKIA_SWITCH_COMPONENTS = new Set([
  "j3chatrow", "j3composer", "j3documentgallery", "j3funnel", "j3gantt", "j3graph", "j3heatmap", "j3milestonetrack",
  "j3uptimebar",
]);
// Partial repaint moved round edges and icons of the chat pair between runs (A251, A253), as it did
// short lines at J3SheetViewer's frozen cells (A264), and drew the search icon of J3TextViewer in two forms (A256).
// J3Chart draws its donut ring in full too (A478).
const FULL_RASTER_COMPONENTS = new Set(["j3chart", "j3chatrow", "j3composer", "j3sheetviewer", "j3textviewer"]);
export const parityBrowserArgs = id => [
  ...(SKIA_SWITCH_COMPONENTS.has(id) ? ["--disable-skia-runtime-opts"] : []),
  ...(FULL_RASTER_COMPONENTS.has(id) ? ["--disable-partial-raster"] : []),
];

/** The page compare draws whole pages, on both sides with both switches: without them icons and round edges changed between runs. */
export const PAGE_BROWSER_ARGS = ["--disable-skia-runtime-opts", "--disable-partial-raster"];

/** A refusal: the tool exits 2 and writes nothing. */
export class Refusal extends Error {}

const USAGE = `Usage: node scripts/tooling/parity.mjs --v138 <docs-site-v1.38.html> --out <directory> --component <id>
  [--states rest,hover,...] [--widths ${DEFAULT_WIDTHS.join(",")}] [--dpr 1] [--scale ${TEXT_SCALES.join(",")}] [--touch]
  [--port 4183] [--previous <summary.json|directory>] [--break-kit-border]`;

function list(value, allowed, name, parse = Number) {
  const items = String(value).split(",").map(item => item.trim()).filter(Boolean).map(parse);
  if (!items.length) throw new Refusal(`--${name} needs at least one value`);
  for (const item of items) {
    if (allowed && !allowed.includes(item)) throw new Refusal(`--${name} ${item} is not one of ${allowed.join(", ")}`);
  }
  return [...new Set(items)];
}

export function parseArgs(argv) {
  const options = { widths: DEFAULT_WIDTHS, dprs: [1], scales: [1], touch: false, port: 4183, breakKitBorder: false };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const value = () => {
      if (i + 1 >= argv.length || argv[i + 1].startsWith("--")) throw new Refusal(`${flag} needs a value\n${USAGE}`);
      return argv[++i];
    };
    if (flag === "--v138") options.reference = value();
    else if (flag === "--out") options.out = value();
    else if (flag === "--component") options.component = value();
    else if (flag === "--states") options.states = list(value(), null, "states", String);
    else if (flag === "--widths") options.widths = list(value(), WIDTHS, "widths");
    else if (flag === "--dpr") options.dprs = list(value(), DPRS, "dpr");
    else if (flag === "--scale") options.scales = list(value(), TEXT_SCALES, "scale");
    else if (flag === "--touch") options.touch = true;
    else if (flag === "--port") options.port = list(value(), null, "port")[0];
    else if (flag === "--previous") options.previous = value();
    else if (flag === "--break-kit-border") options.breakKitBorder = true;
    else throw new Refusal(`Unknown argument ${flag}\n${USAGE}`);
  }
  for (const name of ["reference", "out", "component"]) {
    if (!options[name]) throw new Refusal(`Missing --${name === "reference" ? "v138" : name}\n${USAGE}`);
  }
  if (!/^[a-z0-9-]+$/.test(options.component)) throw new Refusal(`Component id ${options.component} is not kebab-case`);
  if (!Number.isInteger(options.port) || options.port < 1024 || options.port > 65535) throw new Refusal("--port must be 1024-65535");
  return options;
}

// The nearest existing ancestor's real path, so a symlink cannot hide the repository.
function realish(target) {
  let current = path.resolve(target);
  const rest = [];
  while (!existsSync(current)) {
    rest.unshift(path.basename(current));
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return path.join(realpathSync(current), ...rest);
}

// Only "..", "../…" or another root leave the parent: a child named "..x" is inside it (#193 a2.1).
const inside = (child, parent) => {
  const relative = path.relative(parent, child);
  return !(relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative));
};

/** The output directory: outside the repository and beside-the-reference folders, empty or absent. */
export function checkOutput(out, { repo = repoRoot, reference } = {}) {
  const resolved = realish(out);
  if (inside(resolved, realish(repo))) throw new Refusal(`Output ${resolved} is inside the repository ${repo}; give an evidence directory`);
  const folder = reference && realish(path.dirname(reference));
  if (folder && folder !== path.parse(folder).root && inside(resolved, folder)) {
    throw new Refusal(`Output ${resolved} is inside the reference's folder; the reference stays read-only`);
  }
  if (existsSync(resolved) && readdirSync(resolved).length) throw new Refusal(`Output ${resolved} is not empty; give a new directory`);
  return resolved;
}

/** The pinned v1.38 page bytes, or a refusal when the file has any other SHA-256. */
export function readReference(file) {
  let bytes;
  try { bytes = readFileSync(file); } catch (error) { throw new Refusal(`Cannot read the v1.38 page ${file}: ${error.message}`); }
  const sha = createHash("sha256").update(bytes).digest("hex");
  if (sha !== REFERENCE_SHA256) throw new Refusal(`Refused ${file}: SHA-256 ${sha} is not the pinned v1.38 page ${REFERENCE_SHA256}`);
  return bytes;
}

// A description sets only the component's declared API (#214 reviews a3 and a4). Vue falls any undeclared key through to
// the root: style and class in any spelling, a binding prefix (^style sets the attribute, .style the property), data-*
// attributes the kit styles by, and every on… handler, which can run before the capture. A list of forbidden keys
// cannot be complete, so the tool takes the component's declared props from its generated contract
// (exports/ui/contracts/<id>.json) and refuses every other key. id is the one attribute a description may set: the
// kit's hook (a class hook is refused). A copy name is a declared prop, or slot (the default slot's text).
// A component's own fixture (parity-text.ts and the like) may take inputs of its own. It declares them in its source as
// one top-level `export const parityInputs = ["v138Class", ...]` of string literals, read from the parsed module (a
// comment or a string does not count), reviewed with the fixture. A description key is a declared prop, the id hook
// or one of those inputs. The tool hands the inputs to the fixture apart from the props (input.inputs), so an input
// never reaches the component through the props a fixture forwards. An input is a plain name that is not a binding
// Vue or the DOM gives meaning to. Every value a description passes is data: no function, no class instance, no
// accessor, no cycle and no Vue internal (__v_ key) at any depth, so a VNode-shaped object cannot mount an element,
// and the slot is text (#214 reviews a5 and a6).
const RESERVED_INPUTS = new Set(["style", "class", "classname", "key", "ref", "id", "slot", "is", "innerhtml", "outerhtml", "innertext", "textcontent"]);
const inputName = name => /^[a-z][A-Za-z0-9]*$/.test(name) && !RESERVED_INPUTS.has(name.toLowerCase()) && !/^on/i.test(name);
const patternNames = (pattern, names = []) => {
  if (!pattern || typeof pattern !== "object") return names;
  if (pattern.type === "Identifier") { names.push(pattern.name); return names; }
  if (pattern.type === "RestElement") return patternNames(pattern.argument, names);
  if (pattern.type === "AssignmentPattern") return patternNames(pattern.left, names);
  if (pattern.type === "ArrayPattern") { for (const element of pattern.elements ?? []) patternNames(element, names); return names; }
  if (pattern.type === "ObjectPattern") {
    for (const prop of pattern.properties ?? []) patternNames(prop.type === "RestElement" ? prop.argument : prop.value, names);
    return names;
  }
  return names;
};
/** The inputs a fixture declares in its own source; [] when it declares none. */
export const fixtureInputs = (fixture, root = path.join(repoRoot, "packages/ui")) => {
  const file = path.join(root, fixture);
  let source;
  try {
    if (!statSync(file).isFile()) throw new Error("not a file");
    source = readFileSync(file, "utf8");
  } catch { throw new Refusal(`The kit fixture ${fixture} is not a readable file`); }
  let program;
  try { program = parseAst(source, { lang: /\.tsx?$/.test(file) ? "ts" : "js" }); } catch (error) {
    throw new Refusal(`The kit fixture ${fixture} does not parse (${String(error.message).split("\n")[0]})`);
  }
  const refuse = why => { throw new Refusal(`The kit fixture ${fixture} ${why}`); };
  const declarations = [];
  for (const node of program.body) {
    if (node.type === "ExportAllDeclaration") {
      if ((node.exported?.name ?? node.exported?.value) === "parityInputs") {
        refuse("must declare parityInputs as export const parityInputs = [...]");
      }
      continue;
    }
    if (node.type !== "ExportNamedDeclaration") continue;
    if ((node.specifiers ?? []).some(spec => (spec.exported?.name ?? spec.exported?.value) === "parityInputs")) {
      refuse("must declare parityInputs as export const parityInputs = [...]");
    }
    if (node.declaration && node.declaration.type !== "VariableDeclaration" &&
      (node.declaration.id?.name ?? node.declaration.id?.value) === "parityInputs") {
      refuse("must declare parityInputs as export const parityInputs = [...]");
    }
    for (const declaration of node.declaration?.declarations ?? []) {
      if (declaration.id?.type === "Identifier" && declaration.id.name === "parityInputs") {
        declarations.push({ kind: node.declaration.kind, init: declaration.init });
      } else if (patternNames(declaration.id).includes("parityInputs")) {
        refuse("must declare parityInputs as export const parityInputs = [...]");
      }
    }
  }
  if (!declarations.length) return [];
  if (declarations.length > 1) refuse("declares parityInputs more than once");
  const [{ kind, init }] = declarations;
  if (kind !== "const" || init?.type !== "ArrayExpression" ||
    !init.elements.every(element => element?.type === "Literal" && typeof element.value === "string")) {
    refuse("must declare parityInputs as a const array of string literals");
  }
  const names = init.elements.map(element => element.value);
  const bad = names.filter(name => !inputName(name));
  if (bad.length) refuse(`declares inputs that are reserved or not plain names: ${bad.join(", ")}`);
  return names;
};
/** A merged kit input split into the component's props and the fixture's own inputs. */
export const splitInputs = (merged, inputs) => {
  const props = {};
  const own = {};
  for (const [key, value] of Object.entries(merged)) (inputs.includes(key) ? own : props)[key] = value;
  return { props, inputs: own };
};
export const declaredProps = (componentName, root = repoRoot) => {
  const file = path.join(root, "exports/ui/contracts", `${String(componentName).toLowerCase()}.json`);
  if (!existsSync(file)) return null;
  let contract;
  try { contract = JSON.parse(readFileSync(file, "utf8")).component; } catch (error) {
    throw new Refusal(`The contract ${path.relative(repoRoot, file)} does not parse (${error.message}); run pnpm run generate`);
  }
  if (contract?.name !== componentName) return null;
  return new Set(Object.keys(contract.props ?? {}));
};
const isArrayIndex = key => /^(0|[1-9][0-9]*)$/.test(key) && Number(key) < 4294967295;
/** The path of the first value in a description's input that is not plain data, and why, or null. */
export const notData = (root, rootWhere, maxDepth = MAX_DATA_DEPTH) => {
  const seen = new Set();
  const stack = [{ kind: "visit", value: root, where: rootWhere, depth: 0 }];
  while (stack.length) {
    const frame = stack.pop();
    if (frame.kind === "exit") {
      seen.delete(frame.object);
      continue;
    }
    const { value, where, depth } = frame;
    if (value === null || ["string", "number", "boolean"].includes(typeof value)) continue;
    if (typeof value !== "object") return `${where} is not plain data`;
    if (seen.has(value)) return `${where} is cyclic`;
    if (depth >= maxDepth) return `${where} exceeds the maximum data depth (${maxDepth})`;
    const array = Array.isArray(value);
    if (array ? Object.getPrototypeOf(value) !== Array.prototype : !plain(value)) return `${where} is not plain data`;
    seen.add(value);
    stack.push({ kind: "exit", object: value });
    const keys = Reflect.ownKeys(value);
    for (let i = keys.length - 1; i >= 0; i--) {
      const key = keys[i];
      if (array && key === "length") continue;
      const at = array ? `${where}[${String(key)}]` : `${where}.${String(key)}`;
      if (typeof key !== "string" || (array && !isArrayIndex(key)) || key.startsWith("__v")) return `${at} is not plain data`;
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!("value" in descriptor)) return `${at} is an accessor, not plain data`;
      stack.push({ kind: "visit", value: descriptor.value, where: at, depth: depth + 1 });
    }
  }
  return null;
};

/**
 * Single-read deep-frozen plain-data snapshot (rejects getters/accessors, symbols, non-enumerable keys, cycles,
 * non-plain prototypes, and depth > maxDepth) so validation and downstream consumers read identical immutable values.
 */
export function snapshotPlainData(root, rootWhere, maxDepth = MAX_DATA_DEPTH) {
  const seen = new Set();
  const clone = (value, where, depth) => {
    if (value === undefined || value === null || ["string", "number", "boolean"].includes(typeof value)) return value;
    if (typeof value !== "object") throw new Refusal(`${where} is not plain data`);
    if (types.isProxy(value)) throw new Refusal(`${where} is not plain data`);
    if (seen.has(value)) throw new Refusal(`${where} is cyclic`);
    if (depth >= maxDepth) throw new Refusal(`${where} exceeds the maximum data depth (${maxDepth})`);
    const array = Array.isArray(value);
    if (array ? Object.getPrototypeOf(value) !== Array.prototype : !plain(value)) {
      throw new Refusal(`${where} is not plain data`);
    }
    seen.add(value);
    try {
      const keys = Reflect.ownKeys(value);
      if (array) {
        const lenDesc = Object.getOwnPropertyDescriptor(value, "length");
        if (!lenDesc || !("value" in lenDesc) || typeof lenDesc.value !== "number" ||
          !Number.isInteger(lenDesc.value) || lenDesc.value < 0 || lenDesc.value > 0xffffffff ||
          keys.length - 1 !== lenDesc.value) {
          throw new Refusal(`${where} is not plain data`);
        }
        const out = new Array(lenDesc.value);
        for (const key of keys) {
          if (key === "length") continue;
          const at = `${where}[${String(key)}]`;
          if (typeof key !== "string" || !isArrayIndex(key) || Number(key) >= lenDesc.value) throw new Refusal(`${at} is not plain data`);
          const desc = Object.getOwnPropertyDescriptor(value, key);
          if (!desc || !("value" in desc) || !desc.enumerable) throw new Refusal(`${at} must be an enumerable plain data property`);
          out[Number(key)] = clone(desc.value, at, depth + 1);
        }
        return Object.freeze(out);
      }
      const out = {};
      for (const key of keys) {
        const at = `${where}.${String(key)}`;
        if (typeof key !== "string" || key.startsWith("__v")) throw new Refusal(`${at} is not plain data`);
        const desc = Object.getOwnPropertyDescriptor(value, key);
        if (!desc || !("value" in desc) || !desc.enumerable) throw new Refusal(`${at} must be an enumerable plain data property`);
        Object.defineProperty(out, key, {
          value: clone(desc.value, at, depth + 1),
          enumerable: true,
          writable: false,
          configurable: false,
        });
      }
      return Object.freeze(out);
    } finally {
      seen.delete(value);
    }
  };
  return clone(root, rootWhere, 0);
}
export const undeclaredKeys = (props, declared, extra = ["id"]) => Object.keys(props).filter(key => !extra.includes(key) && !declared.has(key));

/** One component's description from packages/ui/tests/parity/<id>.mjs, snapshotted and checked. */
export async function loadComponent(id, dir = path.join(repoRoot, "packages/ui/tests/parity")) {
  const file = path.join(dir, `${id}.mjs`);
  if (!existsSync(file)) throw new Refusal(`No parity description ${path.relative(repoRoot, file)}`);
  const raw = (await import(pathToFileURL(file).href)).default;
  const spec = snapshotPlainData(raw, id);
  validateComponent(spec, id);
  return spec;
}

const plain = value => value !== null && typeof value === "object" && !types.isProxy(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value));

/** The parts measured in one state: the component's own, which every state has, and those only this state draws. */
export const partsOf = (component, state) => ({ ...component.parts, ...state.parts });

export function validateComponent(spec, id, options = {}) {
  const strictAllowances = options?.strictAllowances === true;
  const fail = message => { throw new Refusal(`Parity description ${id}: ${message}`); };
  if (spec?.id !== id) fail("id differs from the file name");
  if (typeof spec.route !== "string" || !spec.route.startsWith("/components/")) fail("route must be a /components/ path");
  if (typeof spec.v138?.hash !== "string" || !spec.v138.hash) fail("v138.hash is required");
  if (typeof spec.kit?.fixture !== "string" || !spec.kit.fixture.startsWith("/tests/browser/")) fail("kit.fixture must be in /tests/browser/");
  if (!/^J3[A-Za-z0-9]+$/.test(spec.kit.component ?? "")) fail("kit.component must be a J3 component");
  if (!spec.parts?.root) fail("parts.root is required");
  const reserved = Object.keys(spec.parts).filter(name => RESERVED_PARTS.includes(name.toLowerCase()));
  if (reserved.length) fail(`part name ${reserved.join(", ")} is reserved for the tool's input facts; rename the part`);
  if (spec.kit.width !== undefined && !WIDTH_MODES.includes(spec.kit.width)) fail(`kit.width must be one of ${WIDTH_MODES.join(", ")}`);
  const declared = declaredProps(spec.kit.component);
  if (!declared) fail(`kit.component ${spec.kit.component} has no contract in exports/ui/contracts (none named ${spec.kit.component}); run pnpm run generate`);
  const inputs = fixtureInputs(spec.kit.fixture);
  const both = inputs.filter(name => declared.has(name));
  if (both.length) fail(`the kit fixture's parityInputs ${both.join(", ")} are also ${spec.kit.component} props`);
  const undeclared = (where, props, extra = ["id"]) => {
    const keys = undeclaredKeys(props, declared, [...extra, ...inputs]);
    if (keys.length) {
      fail(`${where} ${keys.join(", ")} are not ${spec.kit.component} props: a description sets only declared props, an id hook and its fixture's parityInputs (a prop added since the last pnpm run generate needs it)`);
    }
  };
  const data = (where, value) => { const found = notData(value, where); if (found) fail(found); };
  data("kit.props", spec.kit.props ?? {});
  data("kit.copy", spec.kit.copy ?? {});
  if (spec.kit.slot !== undefined && typeof spec.kit.slot !== "string") fail("kit.slot must be a string, the default slot's text");
  if (spec.kit.props !== undefined) {
    if (!plain(spec.kit.props)) fail("kit.props must be a plain object");
    undeclared("kit.props", spec.kit.props);
  }
  if (spec.kit.copy !== undefined && !plain(spec.kit.copy)) fail("kit.copy must be a plain object");
  undeclared("kit.copy", spec.kit.copy ?? {}, ["slot"]);
  for (const [name, copy] of Object.entries(spec.kit.copy ?? {})) {
    if (!plain(copy)) fail(`kit.copy.${name} must be a plain object naming a part`);
    if (!spec.parts[copy.part] || (typeof copy.attribute !== "string" && copy.text !== true)) {
      fail(`kit.copy.${name} names no part attribute or text`);
    }
  }
  const states = Object.entries(spec.states ?? {});
  if (!states.length) fail("no states");
  for (const [name, state] of states) {
    for (const side of ["v138", "kit"]) {
      if (!DRIVES.includes(driveOf(state, side))) fail(`state ${name} ${side} drive must be one of ${DRIVES.join(", ")}`);
    }
    if (typeof state.inventory !== "string" || typeof state.v138 !== "string" || typeof state.kit !== "string") {
      fail(`state ${name} needs inventory, v138 and kit selectors`);
    }
    // Per-state kit props, merged over kit.props for this state only; a copied v1.38 value keeps its own name.
    if ("props" in state) {
      if (!plain(state.props)) fail(`state ${name} props must be a plain object`);
      undeclared(`state ${name} props`, state.props);
      data(`state ${name} props`, state.props);
      const clash = Object.keys(state.props).filter(key => Object.hasOwn(spec.kit.copy ?? {}, key));
      if (clash.length) fail(`state ${name} props ${clash.join(", ")} are copied from v1.38 too`);
    }
    // Parts only this state draws. They add to the shared parts and never replace one.
    if ("parts" in state) {
      if (!plain(state.parts) || !Object.values(state.parts).every(part => typeof part === "string" && part)) {
        fail(`state ${name} parts must map names to selectors`);
      }
      const taken = Object.keys(state.parts).filter(part => Object.hasOwn(spec.parts, part) || RESERVED_PARTS.includes(part.toLowerCase()));
      if (taken.length) fail(`state ${name} parts ${taken.join(", ")} are already listed or reserved; rename them`);
    }
    // A drive target is a listed part, the same on both sides or { v138, kit }.
    if ("target" in state) {
      const target = state.target;
      const named = typeof target === "string" ? [target] : plain(target) && Object.keys(target).length &&
        Object.keys(target).every(side => ["v138", "kit"].includes(side)) ? Object.values(target) : null;
      if (!named || !named.every(part => typeof part === "string" && Object.hasOwn(partsOf(spec, state), part))) {
        fail(`state ${name} target must name a listed part, or { v138, kit } parts`);
      }
    }
    // A213: point the mouse at the target's first line, for a link that wraps so its box centre misses the text.
    if (Object.hasOwn(state, "hoverPoint")) {
      if (state.hoverPoint !== "first-line") fail(`state ${name} hoverPoint must be "first-line" when specified`);
      if (!["v138", "kit"].some(side => ["hover", "pressed"].includes(driveOf(state, side)))) {
        fail(`state ${name} hoverPoint needs a hover or pressed drive`);
      }
    }
    // A55.1: per-specimen scroll-container layer flag (declared boolean only, never heuristic).
    if ("scrollLayer" in state && typeof state.scrollLayer !== "boolean") {
      fail(`state ${name} scrollLayer must be a boolean`);
    }
    // Opt-in taller pointer viewport per text scale, for a specimen that does not fit the default one.
    if ("viewportHeight" in state) {
      const heights = state.viewportHeight;
      if (!plain(heights) || !Object.keys(heights).length) {
        fail(`state ${name} viewportHeight must be a non-empty { [text scale]: px } object`);
      }
      data(`state ${name} viewportHeight`, heights);
      for (const [scale, height] of Object.entries(heights)) {
        if (!TEXT_SCALES.some(value => String(value) === scale)) {
          fail(`state ${name} viewportHeight scale ${scale} must be one of ${TEXT_SCALES.join(", ")}`);
        }
        // One height for every width, or { [viewport width]: px } when a taller window would move the other widths (#782).
        const values = plain(height) ? Object.values(height) : [height];
        if (plain(height) && (!values.length || !Object.keys(height).every(width => /^[1-9]\d*$/.test(width)))) {
          fail(`state ${name} viewportHeight scale ${scale} must be px or a non-empty { [viewport width]: px } object`);
        }
        if (!values.every(value => Number.isInteger(value) && value > POINTER_HEIGHT && value <= MAX_POINTER_HEIGHT)) {
          fail(`state ${name} viewportHeight must be a whole number above ${POINTER_HEIGHT} and at most ${MAX_POINTER_HEIGHT} px`);
        }
      }
    }
    // A191: the one pointer type the state applies to, with its ruling; absent, it runs on every profile.
    if (Object.hasOwn(state, "pointer")) {
      const problem = pointerProblem(state);
      if (problem) fail(`state ${name} pointer ${problem}`);
    }
    if ("v138Remeasure" in state && (typeof state.v138Remeasure !== "string" || !state.v138Remeasure.trim())) {
      fail(`state ${name} v138Remeasure must be a non-empty CSS selector`);
    }
    // A267: the state's one capture, at its own width; absent, it runs on every profile.
    if (Object.hasOwn(state, "at")) {
      if (!hasPlainOwnData(state.at) || Object.keys(state.at).some(key => !["width", "ruling"].includes(key))) {
        fail(`state ${name} at must be a plain { width, ruling } object`);
      }
      if (!OWN_WIDTHS.includes(state.at.width)) fail(`state ${name} at.width must be one of ${OWN_WIDTHS.join(", ")}`);
      if (typeof state.at.ruling !== "string" || !extractRulings(state.at.ruling).length) {
        fail(`state ${name} at.ruling must cite an Analyst A-number (such as A267)`);
      }
      if (Object.hasOwn(state, "pointer")) fail(`state ${name} has one fine-pointer capture (at), so it takes no pointer limit`);
    }
    // #683: the v1.38 page of this state, when it is not the component's own.
    if (Object.hasOwn(state, "v138Hash") && !(typeof state.v138Hash === "string" && /^[a-z0-9-]+$/.test(state.v138Hash))) {
      fail(`state ${name} v138Hash must name a v1.38 page`);
    }
    // A133 (#451): optional click-the-trigger-then-capture-live-popover step on v1.38 (descriptor-snapshotted, a1.3).
    if (Object.hasOwn(state, "v138Open")) {
      const openDesc = Object.getOwnPropertyDescriptor(state, "v138Open");
      if (!openDesc || !("value" in openDesc) || !openDesc.enumerable) {
        fail(`state ${name} v138Open must be an enumerable plain data property`);
      }
      let openSnap;
      try {
        openSnap = snapshotPlainData(openDesc.value, `state ${name} v138Open`);
      } catch (error) {
        fail(error.message);
      }
      if (!plain(openSnap)) fail(`state ${name} v138Open must be a plain object`);
      const openKeys = Object.keys(openSnap);
      const badOpen = openKeys.filter(k => !["trigger", "selector", "whenHidden", "pointer"].includes(k));
      if (badOpen.length) fail(`state ${name} v138Open has unknown keys ${badOpen.join(", ")}`);
      if (typeof openSnap.trigger !== "string" || !openSnap.trigger.trim()) {
        fail(`state ${name} v138Open.trigger must be a non-empty CSS selector`);
      }
      if (Object.hasOwn(openSnap, "selector") && (typeof openSnap.selector !== "string" || !openSnap.selector.trim())) {
        fail(`state ${name} v138Open.selector must be a non-empty CSS selector`);
      }
      if (Object.hasOwn(openSnap, "whenHidden") && typeof openSnap.whenHidden !== "boolean") {
        fail(`state ${name} v138Open.whenHidden must be a boolean`);
      }
      if (Object.hasOwn(openSnap, "pointer") && openSnap.pointer !== "touch") {
        fail(`state ${name} v138Open.pointer must be "touch" when specified`);
      }
    }
  }
  const allowDesc = plain(spec) ? Object.getOwnPropertyDescriptor(spec, "allow") : null;
  if (!allowDesc) fail("allow must be a list");
  if (!("value" in allowDesc) || !allowDesc.enumerable) fail("allow must be an enumerable plain data property");
  const rawAllow = allowDesc.value;
  if (!Array.isArray(rawAllow) || Object.getPrototypeOf(rawAllow) !== Array.prototype) fail("allow must be a list");
  for (const key of Reflect.ownKeys(rawAllow)) {
    if (key === "length") continue;
    if (typeof key !== "string" || !isArrayIndex(key)) fail(`allow.${String(key)} is not plain data`);
  }
  const allowSnapshot = [];
  for (let i = 0; i < rawAllow.length; i++) {
    const rawDesc = Object.getOwnPropertyDescriptor(rawAllow, String(i));
    if (!rawDesc || !("value" in rawDesc) || !rawDesc.enumerable) {
      fail(`allow[${i}] must be an enumerable plain data entry`);
    }
    const rawEntry = rawDesc.value;
    if (!plain(rawEntry)) fail("every allow-list entry names its ruling");
    const entryObj = {};
    for (const key of Reflect.ownKeys(rawEntry)) {
      if (typeof key !== "string" || key.startsWith("__v")) fail(`allow[${i}].${String(key)} is not plain data`);
      const desc = Object.getOwnPropertyDescriptor(rawEntry, key);
      if (!desc || !("value" in desc) || !desc.enumerable) {
        fail(`allow[${i}].${key} must be an enumerable plain data property`);
      }
      Object.defineProperty(entryObj, key, {
        value: desc.value,
        enumerable: true,
        writable: false,
        configurable: false,
      });
    }
    allowSnapshot.push(Object.freeze(entryObj));
  }
  const seenAllowIds = new Set();
  for (const entry of allowSnapshot) {
    if (!plain(entry) || typeof entry.ruling !== "string" || !entry.ruling.trim()) fail("every allow-list entry names its ruling");
    const unknown = Object.keys(entry).filter(key => !ALLOW_KEYS.includes(key));
    if (unknown.length) fail(`allow entry "${entry.ruling}" has unknown keys ${unknown.join(", ")}`);
    if ("id" in entry || strictAllowances) {
      if (typeof entry.id !== "string" || !ALLOWANCE_ID_RE.test(entry.id)) {
        fail(`allow entry "${entry.ruling}" id must be a non-empty kebab-case string`);
      }
      if (seenAllowIds.has(entry.id)) fail(`allow entry "${entry.ruling}" duplicates id ${entry.id}`);
      seenAllowIds.add(entry.id);
    }
    if (strictAllowances && !extractRulings(entry.ruling).length) {
      fail(`allow entry "${entry.ruling}" ruling must cite an Analyst A-number (such as A18 or A50.2)`);
    }
    if ("removalTrigger" in entry || strictAllowances) {
      const trigger = entry.removalTrigger;
      const validTrigger = trigger === "permanent" || (typeof trigger === "number" && Number.isSafeInteger(trigger) && trigger > 0);
      if (!validTrigger) {
        fail(`allow entry "${entry.ruling}" removalTrigger must be a positive integer issue number or "permanent"`);
      }
    }
    if ("cause" in entry && (typeof entry.cause !== "string" || !entry.cause.trim())) {
      fail(`allow entry "${entry.ruling}" cause must be a non-empty string`);
    }
    if (entry.removalTrigger === "permanent" && (typeof entry.cause !== "string" || !entry.cause.trim())) {
      fail(`allow entry "${entry.ruling}" is permanent and must include a non-empty plain-word cause`);
    }
    if ("kind" in entry && entry.kind !== "named" && entry.kind !== "not-comparable") {
      fail(`allow entry "${entry.ruling}" kind must be "named" or "not-comparable" when specified`);
    }
    if ("reason" in entry && !isNotComparableEntry(entry)) {
      fail(`allow entry "${entry.ruling}" reason is supported only on kind "not-comparable" entries`);
    }
    if ("count" in entry && (typeof entry.count !== "number" || !Number.isSafeInteger(entry.count) || entry.count <= 0)) {
      fail(`allow entry "${entry.ruling}" count must be a positive whole number`);
    }
    if ("scope" in entry) {
      if (!isNamedEntry(entry) && !isNotComparableEntry(entry)) {
        fail(`allow entry "${entry.ruling}" scope is supported only on kind "named" or "not-comparable" entries; use state/width/dpr/scale/touch or pixels keys`);
      }
      if ("state" in entry || "width" in entry || "dpr" in entry || "scale" in entry || "touch" in entry) {
        fail(`allow entry "${entry.ruling}" mixes scope with scalar state/width/dpr/scale/touch`);
      }
      let scopeSnap;
      try {
        scopeSnap = snapshotPlainData(entry.scope, "scope");
      } catch (error) {
        fail(`allow entry "${entry.ruling}" ${error.message}`);
      }
      const scopeErr = scopeProblem(scopeSnap, spec, entry);
      if (scopeErr) fail(`allow entry "${entry.ruling}" scope ${scopeErr}`);
    }
    if (!("pixels" in entry) && !isShiftEntry(entry) && !isNamedEntry(entry) && !isNotComparableEntry(entry) && !(typeof entry.part === "string" && entry.part && typeof entry.property === "string" && entry.property)) {
      fail(`allow entry "${entry.ruling}" needs part and property, pixels, shift, kind "named", or kind "not-comparable"`);
    }
    if (entry.state !== undefined && (typeof entry.state !== "string" || (entry.state !== "*" && !Object.hasOwn(spec.states, entry.state)))) {
      fail(`allow entry "${entry.ruling}" names unknown state ${entry.state}`);
    }
    const named = !entry.state || entry.state === "*" ? Object.values(spec.states) : [spec.states[entry.state]];
    // "::backdrop" is a live sheet's scrim (A168), which is compared by value and is not a measured part.
    const scrim = entry.part === "::backdrop" && Object.values(spec.states).some(state => state?.v138Open);
    if (entry.part !== undefined && !scrim &&
        (typeof entry.part !== "string" || !named.some(state => Object.hasOwn(partsOf(spec, state), entry.part)))) {
      fail(`allow entry "${entry.ruling}" names unknown part ${entry.part}`);
    }
    if (strictAllowances) {
      if (entry.width !== undefined && !WIDTHS.includes(entry.width)) fail(`allow entry "${entry.ruling}" width must be one of ${WIDTHS.join(", ")}`);
      if (entry.dpr !== undefined && !DPRS.includes(entry.dpr)) fail(`allow entry "${entry.ruling}" dpr must be one of ${DPRS.join(", ")}`);
      if (entry.scale !== undefined && !TEXT_SCALES.includes(entry.scale)) fail(`allow entry "${entry.ruling}" scale must be one of ${TEXT_SCALES.join(", ")}`);
      if (entry.touch !== undefined && typeof entry.touch !== "boolean") fail(`allow entry "${entry.ruling}" touch must be a boolean`);
      if (entry.touch === true && entry.width !== undefined && entry.width !== TOUCH_WIDTH) {
        fail(`allow entry "${entry.ruling}" touch contradicts width ${entry.width}`);
      }
    }
    // An allowance pins exactly what it rules on, so a later kit change it did not rule on still fails (#193 a2.2).
    // A present pixels key, null included, is a pixel entry and must be a non-empty plain object (#193 a4.1).
    if (isNamedEntry(entry)) {
      if ("part" in entry || "property" in entry || "v138" in entry || "kit" in entry || "pixels" in entry || "rectDelta" in entry || "shift" in entry) {
        fail(`allow entry "${entry.ruling}" mixes kind "named" with a value, pixels, rectDelta or shift`);
      }
      if (typeof entry.cause !== "string" || !entry.cause.trim()) {
        fail(`allow entry "${entry.ruling}" kind "named" must include a non-empty plain-word cause`);
      }
      if (!("removalTrigger" in entry)) {
        fail(`allow entry "${entry.ruling}" kind "named" must include removalTrigger`);
      }
    } else if (isNotComparableEntry(entry)) {
      const ncErr = notComparableEntryProblem(entry, { spec });
      if (ncErr) fail(`allow entry "${entry.ruling}" ${ncErr}`);
    } else if ("pixels" in entry) {
      if ("part" in entry || "property" in entry || "v138" in entry || "kit" in entry || "rectDelta" in entry || "shift" in entry) {
        fail(`allow entry "${entry.ruling}" mixes pixels with a value, rectDelta or shift`);
      }
      const rawPins = entry.pixels;
      if (!plain(rawPins) || !Object.keys(rawPins).length) {
        fail(`allow entry "${entry.ruling}" pixels must map each profile name to its exact crop sizes and kit SHA-256`);
      }
      let pins;
      try {
        pins = snapshotPlainData(rawPins, "pixels");
      } catch (error) {
        fail(`allow entry "${entry.ruling}" ${error.message}`);
      }
      if ("count" in entry && entry.count !== Object.keys(pins).length) {
        fail(`allow entry "${entry.ruling}" count (${entry.count}) does not match pinned profile count (${Object.keys(pins).length})`);
      }
      const requireV138Sha = entry.removalTrigger === "permanent" || (strictAllowances && typeof entry.removalTrigger !== "number");
      for (const [name, pin] of Object.entries(pins)) {
        const why = pixelPinProblem(name, pin, { requireV138Sha });
        if (why) fail(`allow entry "${entry.ruling}" pixels ${name}: ${why}`);
        if (isOrZeroPin(pin) && entry.removalTrigger !== "permanent") fail(`allow entry "${entry.ruling}" pixels ${name}: orZero needs removalTrigger "permanent"`);
        if (Array.isArray(pin.kitSha256) && entry.removalTrigger !== "permanent") fail(`allow entry "${entry.ruling}" pixels ${name}: a kitSha256 list needs removalTrigger "permanent"`);
        // A pin its own scope excludes would never apply and never go stale (#193 a4.4).
        const pinned = parseProfileName(name);
        for (const key of ["width", "dpr", "scale", "touch"]) {
          if (entry[key] !== undefined && entry[key] !== pinned[key]) fail(`allow entry "${entry.ruling}" pixels ${name} contradicts its ${key} ${entry[key]}`);
        }
      }
    } else if ("rectDelta" in entry) {
      if ("v138" in entry || "kit" in entry || "shift" in entry) {
        fail(`allow entry "${entry.ruling}" mixes rectDelta with exact values or shift`);
      }
      if (!RECT_PROPERTIES.includes(entry.property)) {
        fail(`allow entry "${entry.ruling}" rectDelta property must be one of ${RECT_PROPERTIES.join(", ")}`);
      }
      if (typeof entry.rectDelta !== "number" || !Number.isFinite(entry.rectDelta) || entry.rectDelta === 0) {
        fail(`allow entry "${entry.ruling}" rectDelta must be a non-zero finite number`);
      }
      if (entry.dpr !== undefined && !isFractionalMatrixDpr(entry.dpr)) {
        fail(`allow entry "${entry.ruling}" rectDelta applies only to fractional matrix DPRs (${DPRS.filter(d => !Number.isInteger(d)).join(", ")})`);
      }
      if (entry.width !== undefined && !WIDTHS.includes(entry.width)) {
        fail(`allow entry "${entry.ruling}" rectDelta width must be one of ${WIDTHS.join(", ")}`);
      }
      if (entry.scale !== undefined && !TEXT_SCALES.includes(entry.scale)) {
        fail(`allow entry "${entry.ruling}" rectDelta scale must be one of ${TEXT_SCALES.join(", ")}`);
      }
      if (entry.touch !== undefined && typeof entry.touch !== "boolean") {
        fail(`allow entry "${entry.ruling}" rectDelta touch must be a boolean`);
      }
      if (entry.touch === true && entry.width !== undefined && entry.width !== TOUCH_WIDTH) {
        fail(`allow entry "${entry.ruling}" rectDelta touch contradicts width ${entry.width}`);
      }
    } else if ("shift" in entry) {
      if ("part" in entry || "property" in entry || "v138" in entry || "kit" in entry) {
        fail(`allow entry "${entry.ruling}" mixes shift with a value`);
      }
      const shiftDesc = Object.getOwnPropertyDescriptor(entry, "shift");
      if (!shiftDesc || !("value" in shiftDesc) || !shiftDesc.enumerable) {
        fail(`allow entry "${entry.ruling}" shift must be an enumerable plain data property`);
      }
      const parsedShift = parseShift(shiftDesc.value);
      if (parsedShift.error) fail(`allow entry "${entry.ruling}" shift ${parsedShift.error}`);
      if (entry.dpr !== undefined && !DPRS.includes(entry.dpr)) {
        fail(`allow entry "${entry.ruling}" shift dpr must be one of ${DPRS.join(", ")}`);
      }
      if (entry.width !== undefined && !WIDTHS.includes(entry.width)) {
        fail(`allow entry "${entry.ruling}" shift width must be one of ${WIDTHS.join(", ")}`);
      }
      if (entry.scale !== undefined && !TEXT_SCALES.includes(entry.scale)) {
        fail(`allow entry "${entry.ruling}" shift scale must be one of ${TEXT_SCALES.join(", ")}`);
      }
      if (entry.touch !== undefined && typeof entry.touch !== "boolean") {
        fail(`allow entry "${entry.ruling}" shift touch must be a boolean`);
      }
      if (entry.touch === true && entry.width !== undefined && entry.width !== TOUCH_WIDTH) {
        fail(`allow entry "${entry.ruling}" shift touch contradicts width ${entry.width}`);
      }
    } else {
      for (const side of ["v138", "kit"]) {
        if (!["string", "number"].includes(typeof entry[side])) fail(`allow entry "${entry.ruling}" must pin the exact ${side} value`);
      }
    }
  }
}

export const ALLOWANCE_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const RUNNER_CLASS_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ANALYST_RULING_RE = /\bA\d+(?:\.\d+|[a-z])?\b/g;
export const extractRulings = text => [...new Set(String(text ?? "").match(ANALYST_RULING_RE) ?? [])];
export const isNamedEntry = entry => entry?.kind === "named";
export const isNotComparableEntry = entry => entry?.kind === "not-comparable";
export const isRunnerClassPin = pin => plain(pin) && Object.hasOwn(pin, "byRunnerClass");
export const isOrZeroPin = pin => plain(pin) && pin.orZero === true;
export const isPassAtZeroPin = pin => plain(pin) && Object.keys(pin).length === 1 && pin.passAtZero === true;

const RESERVED_RUNNER_CLASS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function validRunnerClass(value) {
  if (typeof value !== "string") return null;
  const cls = value.toLowerCase();
  return RUNNER_CLASS_RE.test(cls) && !RESERVED_RUNNER_CLASS_KEYS.has(cls) ? cls : null;
}

/** Extracts the lowercase runner class (e.g. "aws", "azure") from a kernel release string or plain parity environment (A126). */
export function runnerClassOf(releaseOrEnv) {
  let raw = "";
  if (typeof releaseOrEnv === "string") {
    raw = releaseOrEnv;
  } else if (releaseOrEnv !== null && typeof releaseOrEnv === "object" && !types.isProxy(releaseOrEnv) && plain(releaseOrEnv)) {
    const osDesc = Object.getOwnPropertyDescriptor(releaseOrEnv, "os");
    const rcDesc = Object.getOwnPropertyDescriptor(releaseOrEnv, "runnerClass");
    const osVal = osDesc && "value" in osDesc && osDesc.enumerable ? osDesc.value : null;
    if (Array.isArray(osVal) && !types.isProxy(osVal) && Object.getPrototypeOf(osVal) === Array.prototype) {
      const kDesc = Object.getOwnPropertyDescriptor(osVal, "2");
      if (kDesc && "value" in kDesc && typeof kDesc.value === "string") raw = kDesc.value;
    } else if (rcDesc && "value" in rcDesc && rcDesc.enumerable && typeof rcDesc.value === "string") {
      raw = rcDesc.value;
    } else {
      return null;
    }
  } else {
    return null;
  }
  const release = raw.trim();
  if (!release) return null;
  const cloudMatch = /^\d+\.\d+(?:\.\d+)*-\d+-([A-Za-z][A-Za-z0-9-]*)$/.exec(release);
  if (cloudMatch) return validRunnerClass(cloudMatch[1]);
  const direct = validRunnerClass(release);
  if (direct) return direct;
  const tail = /-([A-Za-z][A-Za-z0-9-]*)$/.exec(release);
  return tail ? validRunnerClass(tail[1]) : null;
}

const ALLOW_KEYS = [
  "id", "kind", "reason", "ruling", "cause", "removalTrigger", "scope", "count",
  "state", "width", "dpr", "scale", "touch", "part", "property", "v138", "kit", "pixels", "rectDelta", "shift",
];
const SCOPE_KEYS = ["states", "widths", "dprs", "scales", "touch"];
const RECT_PROPERTIES = ["x", "y", "width", "height"];
const PIN_KEYS = ["v138Size", "kitSize", "v138Sha256", "kitSha256", "changed", "maxChannelDelta"];

function scopeProblem(scope, spec, entry) {
  if (!plain(scope)) return "must be a plain object";
  const unknown = Object.keys(scope).filter(k => !SCOPE_KEYS.includes(k));
  if (unknown.length) return `has unknown keys ${unknown.join(", ")}`;
  if ("states" in scope) {
    if (!Array.isArray(scope.states) || !scope.states.length) return "states must be a non-empty array";
    const seen = new Set();
    for (const s of scope.states) {
      if (typeof s !== "string" || !Object.hasOwn(spec.states, s)) return `names unknown state ${String(s)}`;
      if (seen.has(s)) return `duplicates state ${s}`;
      seen.add(s);
    }
    if (entry.state && entry.state !== "*" && !scope.states.includes(entry.state)) return `states contradicts state ${entry.state}`;
  }
  if ("widths" in scope) {
    if (!Array.isArray(scope.widths) || !scope.widths.length) return "widths must be a non-empty array";
    const seen = new Set();
    for (const w of scope.widths) {
      if (!WIDTHS.includes(w)) return `width ${String(w)} must be one of ${WIDTHS.join(", ")}`;
      if (seen.has(w)) return `duplicates width ${w}`;
      seen.add(w);
    }
    if (entry.width !== undefined && !scope.widths.includes(entry.width)) return `widths contradicts width ${entry.width}`;
  }
  if ("dprs" in scope) {
    if (!Array.isArray(scope.dprs) || !scope.dprs.length) return "dprs must be a non-empty array";
    const seen = new Set();
    for (const d of scope.dprs) {
      if (!DPRS.includes(d)) return `dpr ${String(d)} must be one of ${DPRS.join(", ")}`;
      if (seen.has(d)) return `duplicates dpr ${d}`;
      seen.add(d);
    }
    if (entry.dpr !== undefined && !scope.dprs.includes(entry.dpr)) return `dprs contradicts dpr ${entry.dpr}`;
  }
  if ("scales" in scope) {
    if (!Array.isArray(scope.scales) || !scope.scales.length) return "scales must be a non-empty array";
    const seen = new Set();
    for (const sc of scope.scales) {
      if (!TEXT_SCALES.includes(sc)) return `scale ${String(sc)} must be one of ${TEXT_SCALES.join(", ")}`;
      if (seen.has(sc)) return `duplicates scale ${sc}`;
      seen.add(sc);
    }
    if (entry.scale !== undefined && !scope.scales.includes(entry.scale)) return `scales contradicts scale ${entry.scale}`;
  }
  if ("touch" in scope) {
    if (!Array.isArray(scope.touch) || !scope.touch.length) return "touch must be a non-empty array";
    const seen = new Set();
    for (const t of scope.touch) {
      if (typeof t !== "boolean") return "touch values must be booleans";
      if (seen.has(t)) return `duplicates touch ${t}`;
      seen.add(t);
    }
    if (entry.touch !== undefined && !scope.touch.includes(entry.touch)) return `touch contradicts touch ${entry.touch}`;
    if (scope.touch.length === 1 && scope.touch[0] === true && scope.widths && scope.widths.some(w => w !== TOUCH_WIDTH)) {
      return "touch [true] contradicts non-412 widths";
    }
  }
  return null;
}

/** Validates and extracts a two-field plain-data one-device-pixel shift { dx, dy } in a single read (A54). */
function parseShift(shift) {
  if (!plain(shift)) return { error: "must be a plain object { dx, dy }" };
  const keys = Reflect.ownKeys(shift);
  if (keys.length !== 2 || !keys.includes("dx") || !keys.includes("dy")) {
    return { error: "must have only own data properties dx and dy" };
  }
  const dxDesc = Object.getOwnPropertyDescriptor(shift, "dx");
  const dyDesc = Object.getOwnPropertyDescriptor(shift, "dy");
  if (!dxDesc || !("value" in dxDesc) || !dxDesc.enumerable || !dyDesc || !("value" in dyDesc) || !dyDesc.enumerable) {
    return { error: "dx and dy must be enumerable plain data properties" };
  }
  const rawDx = dxDesc.value;
  const rawDy = dyDesc.value;
  if (!Number.isInteger(rawDx) || !Number.isInteger(rawDy)) return { error: "dx and dy must be whole device pixels" };
  if (Math.abs(rawDx) + Math.abs(rawDy) !== 1) return { error: "must shift by exactly one device pixel horizontally or vertically" };
  return { dx: rawDx === 0 ? 0 : rawDx, dy: rawDy === 0 ? 0 : rawDy };
}

/** A profile name's width, touch, DPR and scale, or null when it is not one. */
export function parseProfileName(name) {
  const match = /^w(\d+)(-touch)?-dpr(\d+(?:\.\d+)?)-s(\d+(?:\.\d+)?)$/.exec(name);
  if (!match) return null;
  const parsed = { width: Number(match[1]), touch: Boolean(match[2]), dpr: Number(match[3]), scale: Number(match[4]) };
  if (!Number.isFinite(parsed.width) || !Number.isFinite(parsed.dpr) || !Number.isFinite(parsed.scale)) return null;
  if (profileName(parsed) !== name) return null;
  return parsed;
}

/**
 * A255: why a v138Sha256 list is not exactly two different checksums beside an exact changed count, or null.
 * A264: where the count belongs to the form, changed is a list of two different counts in the checksums' order.
 */
function v138FormsProblem(pin) {
  const forms = pin.v138Sha256;
  if (forms.length !== 2 || forms[0] === forms[1]) return "v138Sha256 list must hold exactly two different checksums";
  if (!forms.every(form => typeof form === "string" && /^[0-9a-f]{64}$/.test(form))) return "v138Sha256 must be 64 hex digits";
  if (pin.changed === undefined) return "v138Sha256 list needs the exact changed count";
  if (Array.isArray(pin.changed) && (pin.changed.length !== 2 || pin.changed[0] === pin.changed[1])) {
    return "changed list must hold exactly two different counts, in the checksums' order";
  }
  return null;
}

/**
 * A386: why a kitSha256 list is not exactly two different checksums with a changed list of two counts in the same order,
 * or null. It stands beside one v138Sha256 only, so a pin never accepts more than two exact pairs.
 */
function kitFormsProblem(pin, allowed) {
  if (!allowed || Array.isArray(pin.v138Sha256) || Object.hasOwn(pin, "orZero")) {
    return "kitSha256 must be 64 hex digits here: a list of two kit forms needs one v138Sha256, no orZero and no byRunnerClass";
  }
  const forms = pin.kitSha256;
  if (forms.length !== 2 || forms[0] === forms[1]) return "kitSha256 list must hold exactly two different checksums";
  if (!forms.every(form => typeof form === "string" && /^[0-9a-f]{64}$/.test(form))) return "kitSha256 must be 64 hex digits";
  if (!Array.isArray(pin.changed) || pin.changed.length !== 2 || pin.changed[0] === pin.changed[1]) {
    return "kitSha256 list needs a changed list of exactly two different counts, in the checksums' order";
  }
  return null;
}

/** Validates one exact pixel pin (crop sizes, kitSha256, optional v138Sha256/changed/maxChannelDelta). */
function singlePixelPinProblem(pin, { requireV138Sha = false, allowOrZero = false, allowV138Forms = false, allowKitForms = false } = {}) {
  if (!plain(pin)) return "must be a plain object";
  const unknown = Object.keys(pin).filter(key => !PIN_KEYS.includes(key) && !(allowOrZero && key === "orZero"));
  if (unknown.length) return `has unknown keys ${unknown.join(", ")}`;
  if (Object.hasOwn(pin, "orZero")) {
    // A291: the capture is drawn in one of two exact forms, so the pin must name all of the second one.
    if (pin.orZero !== true) return "orZero must be true";
    const missing = ["v138Sha256", "kitSha256", "changed", "maxChannelDelta"].filter(key => pin[key] === undefined);
    if (missing.length) return `orZero needs ${missing.join(", ")}`;
    // A255's two v1.38 forms and A291's two kit forms were ruled one by one; together they would accept more.
    if (Array.isArray(pin.v138Sha256)) return "orZero needs one v138Sha256, not a list";
  }
  if (![pin.v138Size, pin.kitSize].every(size => typeof size === "string" && /^\d+x\d+$/.test(size))) return "needs v138Size and kitSize such as 168x128";
  // The count alone does not pin the kit image (#193 a4.3): kitSha256 is required, changed is an extra pin.
  if (pin.kitSha256 === undefined) return "needs kitSha256";
  const kitForms = Array.isArray(pin.kitSha256);
  if (kitForms) {
    const why = kitFormsProblem(pin, allowKitForms);
    if (why) return why;
  } else if (!/^[0-9a-f]{64}$/.test(pin.kitSha256)) return "kitSha256 must be 64 hex digits";
  const count = value => Number.isInteger(value) && value > 0;
  if (Array.isArray(pin.changed)) {
    if (!Array.isArray(pin.v138Sha256) && !kitForms) return "a changed list needs a v138Sha256 list or a kitSha256 list";
    if (!pin.changed.every(count)) return "changed must be a positive whole number";
  } else if (pin.changed !== undefined && !count(pin.changed)) return "changed must be a positive whole number";
  if (requireV138Sha && pin.v138Sha256 === undefined) return "needs v138Sha256 (both image shas required on permanent pins)";
  if (Array.isArray(pin.v138Sha256)) {
    const why = allowV138Forms ? v138FormsProblem(pin) : "v138Sha256 must be one checksum here";
    if (why) return why;
  } else if (pin.v138Sha256 !== undefined && !/^[0-9a-f]{64}$/.test(pin.v138Sha256)) return "v138Sha256 must be 64 hex digits";
  if (pin.maxChannelDelta !== undefined && !(Number.isInteger(pin.maxChannelDelta) && pin.maxChannelDelta > 0 && pin.maxChannelDelta <= 255)) {
    return "maxChannelDelta must be a whole number from 1 to 255";
  }
  return null;
}

/** Validates an A126 byRunnerClass pin set (exact {v138Sha256, kitSha256} pair required on every non-zero branch). */
function byRunnerClassPinProblem(pin) {
  const keys = Object.keys(pin);
  if (keys.length !== 1) return "byRunnerClass cannot be mixed with top-level pin keys";
  const byClass = pin.byRunnerClass;
  if (!plain(byClass)) return "byRunnerClass must be a plain object keyed by runner class";
  const classes = Object.keys(byClass);
  if (!classes.length) return "byRunnerClass must declare at least one runner class";
  let nonZeroCount = 0;
  for (const cls of classes) {
    if (!RUNNER_CLASS_RE.test(cls) || RESERVED_RUNNER_CLASS_KEYS.has(cls)) {
      return `byRunnerClass key "${cls}" must be a lowercase kebab-case runner class`;
    }
    const branch = byClass[cls];
    if (!plain(branch)) return `byRunnerClass.${cls} must be a plain object`;
    if (Object.hasOwn(branch, "passAtZero")) {
      if (!isPassAtZeroPin(branch)) return `byRunnerClass.${cls} passAtZero must be { passAtZero: true } with no other keys`;
    } else {
      // A126: every non-zero runner-class branch unconditionally requires an exact { v138Sha256, kitSha256 } pair.
      const why = singlePixelPinProblem(branch, { requireV138Sha: true });
      if (why) return `byRunnerClass.${cls} ${why}`;
      nonZeroCount += 1;
    }
  }
  if (nonZeroCount === 0) return "byRunnerClass must include at least one non-zero exact pixel pin";
  return null;
}

/** Why a pixel pin is not exact, or null: a profile of the Job C matrix, both crop sizes, and the SHA-256s (or A126 byRunnerClass set). */
function pixelPinProblem(name, pin, { requireV138Sha = false } = {}) {
  const parsed = parseProfileName(name);
  if (!parsed) return "is not a profile name such as w1440-dpr1-s1";
  const { width, touch, dpr, scale } = parsed;
  if (!WIDTHS.includes(width) || !DPRS.includes(dpr) || !TEXT_SCALES.includes(scale) || (touch && width !== TOUCH_WIDTH)) {
    return "is not a profile of the Job C matrix";
  }
  if (profileName({ width, touch, dpr, scale }) !== name) return "is not a profile name such as w1440-dpr1-s1";
  if (!plain(pin)) return "must be a plain object";
  if (Object.hasOwn(pin, "byRunnerClass")) {
    return byRunnerClassPinProblem(pin);
  }
  return singlePixelPinProblem(pin, { requireV138Sha, allowOrZero: true, allowV138Forms: true, allowKitForms: true });
}

/** A state's driver on one side: one driver for both, or { v138, kit } when the v1.38 page draws it held. */
export const driveOf = (state, side) => typeof state.drive === "string" ? state.drive : state.drive?.[side];

/** The part a state drives on one side: its target, the same for both or { v138, kit }, else the root. */
export const targetOf = (state, side) => (typeof state.target === "string" ? state.target : state.target?.[side]) ?? "root";

/** The kit props for one state: kit.props, then the state's own props, then the values copied from v1.38. */
export const kitProps = (component, state, copied = {}) => ({ ...component.kit.props, ...state.props, ...copied });

/** The kit holder's width for a capture, from the v1.38 widths measured in it, or null without kit.width. */
export const holderWidth = (component, widths) => component.kit.width ? widths[component.kit.width] : null;

/** The kit scroller content size matching v1.38's scrollable dimensions even when scrollTop/scrollLeft are 0 (A59b). */
export const scrollerContentSize = box => {
  const left = Number.isFinite(box?.left) ? box.left : 0;
  const top = Number.isFinite(box?.top) ? box.top : 0;
  const width = Number.isFinite(box?.width) ? box.width : 0;
  const height = Number.isFinite(box?.height) ? box.height : 0;
  const scrollWidth = Number.isFinite(box?.scrollWidth) ? box.scrollWidth : 0;
  const scrollHeight = Number.isFinite(box?.scrollHeight) ? box.scrollHeight : 0;
  return {
    width: Math.max(0, left + width, scrollWidth),
    height: Math.max(0, top + height, scrollHeight),
  };
};

/**
 * The smallest CSS step that is a whole number of device pixels and that layout holds exactly (1/64 px units): 1 at
 * DPR 1, 4 at 1.25, 2 at 1.5, 0.5 at 2.
 */
export function wholePixelStep(dpr) {
  for (let units = 1; units <= 64 * 64; units++) if (Number.isInteger(Math.round(units * dpr * 1e6) / 64e6)) return units / 64;
  throw new Error(`No whole-pixel step at DPR ${dpr}`);
}

/** The shift that puts a point at the nearest whole device pixel, in steps layout holds exactly. */
export function wholePixelShift({ x, y }, dpr) {
  const step = wholePixelStep(dpr);
  const align = value => Math.round(value / step) * step;
  return { dx: align(x) - x, dy: align(y) - y, step };
}

/**
 * The v1.38 specimen's placement after keyboard focus (A175). Focus may scroll the page and move a specimen off the
 * whole device pixel it was placed on, so it is placed again. One that was whole and cannot be made whole again fails:
 * its picture would differ from the kit's by sub-pixel position only. One that never was keeps its recorded reason.
 */
export function placementAfterFocus(placement, again) {
  if (placement.whole && !again.whole) {
    throw new Error(`v1.38 specimen left the whole device pixel after focus and could not be placed again: ${again.from.x}, ${again.from.y} (${again.reason})`);
  }
  if (!again.shifted) return placement.whole ? { ...placement, to: again.to } : placement;
  const { reason: _solved, ...placed } = placement;
  return { ...placed, to: again.to, whole: again.whole, afterFocus: { from: again.from, shifted: again.shifted } };
}

/**
 * Ruling B6's facts for one capture, asserted and recorded by the tool on every run: whether the computed values are
 * equal, whether every listed part's rect is equal, and the largest per-channel colour delta over the changed pixels.
 */
export const captureFacts = (differences, v138Rects, kitRects, pixels) => {
  const rects = rectDifferences(v138Rects, kitRects);
  return { valuesEqual: differences.length === 0, rectsEqual: rects.length === 0, rectDifferences: rects, maxChannelDelta: pixels.maxChannelDelta };
};

/** Exact per-axis rect deltas (kit - v138, unrounded) between the two sides for every listed part (A59a). */
export function rectDeltas(v138, kit) {
  const deltas = [];
  for (const part of [...new Set([...Object.keys(v138 ?? {}), ...Object.keys(kit ?? {})])]) {
    const a = v138?.[part];
    const b = kit?.[part];
    if (!a || !b) {
      deltas.push({ part, property: "present", v138: a ? "yes" : "no", kit: b ? "yes" : "no", delta: null });
      continue;
    }
    for (const property of RECT_PROPERTIES) {
      if (a[property] !== b[property]) {
        const delta = typeof a[property] === "number" && Number.isFinite(a[property]) &&
          typeof b[property] === "number" && Number.isFinite(b[property]) ? b[property] - a[property] : null;
        deltas.push({ part, property, v138: a[property], kit: b[property], delta });
      }
    }
  }
  return deltas;
}

/** The listed parts whose rects (x, y, width, height) differ between the two sides, by name. */
export function rectDifferences(v138, kit) {
  return [...new Set([...Object.keys(v138), ...Object.keys(kit)])].filter(part => !v138[part] || !kit[part] ||
    RECT_PROPERTIES.some(key => v138[part][key] !== kit[part][key]));
}

/** Every (width, touch, dpr, scale) profile the options ask for. */
export function profiles({ widths, dprs, scales, touch }) {
  const out = [];
  const shapes = widths.map(width => ({ width, touch: false }));
  if (touch) shapes.push({ width: TOUCH_WIDTH, touch: true });
  for (const shape of shapes) for (const dpr of dprs) for (const scale of scales) out.push({ ...shape, dpr, scale });
  return out;
}

/** The one profile of a state with its own size: a fine pointer at DPR 1 and text scale 1 (A267), or null. */
const ownProfile = state => state?.at ? { width: state.at.width, touch: false, dpr: 1, scale: 1 } : null;

/** Every [state, profile] a run takes: the run's matrix for most states, and one capture for a state with its own size. */
export function plannedCaptures(component, stateNames, options) {
  const own = stateNames.filter(name => component.states[name].at);
  const shared = stateNames.filter(name => !component.states[name].at);
  return [
    ...profiles(options).flatMap(profile => shared.map(name => [name, profile])),
    ...own.map(name => [name, ownProfile(component.states[name])]),
  ];
}

export const profileName = ({ width, touch, dpr, scale }) => `w${width}${touch ? "-touch" : ""}-dpr${dpr}-s${scale}`;

// Outline colour, offset and width draw nothing while both outlines are none.
const silentOutline = ["outline-color", "outline-offset", "outline-width"];

// Border colour draws nothing on a side whose computed width is 0 or whose style is none (A68(2)).
const BORDER_COLOR_SIDE = /^border-(top|right|bottom|left)-color$/;
const isZeroBorderWidth = value => value === 0 || (typeof value === "string" && /^0(?:\.0+)?(?:px)?$/.test(value.trim()));
const isSilentBorderSide = (styles, side) =>
  isZeroBorderWidth(styles[`border-${side}-width`]) || styles[`border-${side}-style`] === "none";

// A131(b) (#451): colour-bearing computed style properties compare colours numerically in sRGB
// (channels rounded to 1/255, alpha exact) so color-mix() `color(srgb ...)` matches equivalent `rgb()`/`rgba()`.
const COLOR_PROPERTIES = new Set([
  "color", "background-color", "outline-color",
  "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
]);
// CSS Syntax 3 whitespace is strictly U+0009, U+000A, U+000C, U+000D, U+0020 (never U+00A0 NBSP).
const CSS_WS_RE = /[ \t\n\r\f]+/;
const CSS_TRIM_RE = /^[ \t\n\r\f]+|[ \t\n\r\f]+$/g;
const cssTrim = text => text.replace(CSS_TRIM_RE, "");
// CSS Syntax 3 <number-token> requires at least one digit after any decimal point (rejects "1.").
const CSS_NUM_PARTS_RE = /^([+-]?)(?:(\d+)(?:\.(\d+))?|\.(\d+))(?:[eE]([+-]?\d+))?$/;
const CSS_LENGTH_RE = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?(?:px|em|rem|ex|ch|lh|rlh|vw|vh|vi|vb|vmin|vmax|cm|mm|q|in|pc|pt)$/i;
const CSS_ZERO_NUM_RE = /^[+-]?(?:0+(?:\.0+)?|\.0+)(?:e[+-]?\d+)?$/i;
const CSS_ZERO_LENGTH_RE = /^[+-]?(?:0+(?:\.0+)?|\.0+)(?:e[+-]?\d+)?(?:px|em|rem|ex|ch|lh|rlh|vw|vh|vi|vb|vmin|vmax|cm|mm|q|in|pc|pt)?$/i;
const MAX_DECIMAL_EXP = 500;

/** Parses a CSS number or percentage into an exact normalized decimal { digits: BigInt, exp: number, isPct: boolean }. */
function parseCssDecimal(token, { allowPct = true, allowNum = true } = {}) {
  const s = cssTrim(token);
  if (!s) return null;
  const isPct = s.endsWith("%");
  if (isPct && !allowPct) return null;
  if (!isPct && !allowNum) return null;
  const body = isPct ? s.slice(0, -1) : s;
  const match = CSS_NUM_PARTS_RE.exec(body);
  if (!match) return null;
  const sign = match[1] === "-" ? -1n : 1n;
  const intPart = match[2] ?? "0";
  const fracPart = match[3] ?? match[4] ?? "";
  const rawExp = match[5] ? Number(match[5]) : 0;
  if (!Number.isSafeInteger(rawExp) || Math.abs(rawExp) > MAX_DECIMAL_EXP) return null;
  let exp = rawExp - fracPart.length - (isPct ? 2 : 0);
  if (Math.abs(exp) > MAX_DECIMAL_EXP) return null;
  let digits = BigInt(intPart + fracPart);
  if (digits === 0n) return { digits: 0n, exp: 0, isPct };
  while (digits % 10n === 0n) {
    digits /= 10n;
    exp += 1;
  }
  return { digits: sign * digits, exp, isPct };
}

/** Exact range check 0 <= dec <= maxInt using BigInt (zero IEEE-754 rounding). */
function decimalInRange(dec, maxInt) {
  if (!dec || dec.digits < 0n) return false;
  if (dec.digits === 0n) return true;
  if (dec.exp >= 0) {
    if (dec.exp > 30) return false;
    return dec.digits * (10n ** BigInt(dec.exp)) <= BigInt(maxInt);
  }
  const scale = -dec.exp;
  if (scale > MAX_DECIMAL_EXP) return false;
  return dec.digits <= BigInt(maxInt) * (10n ** BigInt(scale));
}

/** Formats an exact decimal in [0, 1] into its unique canonical decimal string ("0", "1", or "0.xxx"). */
function canonicalUnitDecimal(dec) {
  if (dec.digits === 0n) return "0";
  if (dec.exp === 0 && dec.digits === 1n) return "1";
  const str = dec.digits.toString();
  const fracLen = -dec.exp;
  if (fracLen <= 0) return str + "0".repeat(dec.exp);
  if (str.length > fracLen) {
    return `${str.slice(0, str.length - fracLen)}.${str.slice(str.length - fracLen)}`;
  }
  return `0.${"0".repeat(fracLen - str.length)}${str}`;
}

/** Exact half-up rounding of (dec * multiplier) to a non-negative integer using BigInt. */
function roundScaledDecimal(dec, multiplier) {
  if (dec.digits === 0n) return 0;
  const scaled = dec.digits * BigInt(multiplier);
  if (dec.exp >= 0) return Number(scaled * (10n ** BigInt(dec.exp)));
  const den = 10n ** BigInt(-dec.exp);
  const q = scaled / den;
  const rem = scaled % den;
  return Number(rem * 2n >= den ? q + 1n : q);
}

function parseAlphaToken(token) {
  const dec = parseCssDecimal(token);
  if (!decimalInRange(dec, 1)) return null;
  return canonicalUnitDecimal(dec);
}

function parseRgbChannel(token, { allowPct = true, allowNum = true } = {}) {
  const dec = parseCssDecimal(token, { allowPct, allowNum });
  if (!dec) return null;
  if (dec.isPct) {
    if (!decimalInRange(dec, 1)) return null;
    return roundScaledDecimal(dec, 255);
  }
  if (!decimalInRange(dec, 255)) return null;
  return roundScaledDecimal(dec, 1);
}

function parseRgbArgs(body) {
  const trimmed = cssTrim(body);
  if (!trimmed) return null;
  if (trimmed.includes(",")) {
    if (trimmed.includes("/")) return null;
    const parts = trimmed.split(",").map(cssTrim);
    if ((parts.length !== 3 && parts.length !== 4) || parts.some(part => !part)) return null;
    const isPct = parts[0].endsWith("%");
    const r = parseRgbChannel(parts[0], { allowPct: isPct, allowNum: !isPct });
    const g = parseRgbChannel(parts[1], { allowPct: isPct, allowNum: !isPct });
    const b = parseRgbChannel(parts[2], { allowPct: isPct, allowNum: !isPct });
    const a = parts.length === 4 ? parseAlphaToken(parts[3]) : "1";
    return r === null || g === null || b === null || a === null ? null : { r, g, b, a };
  }
  const slashParts = trimmed.split("/");
  if (slashParts.length > 2) return null;
  const rgbParts = cssTrim(slashParts[0]).split(CSS_WS_RE).filter(Boolean);
  if (rgbParts.length !== 3) return null;
  const r = parseRgbChannel(rgbParts[0]);
  const g = parseRgbChannel(rgbParts[1]);
  const b = parseRgbChannel(rgbParts[2]);
  let a = "1";
  if (slashParts.length === 2) {
    const alphaParts = cssTrim(slashParts[1]).split(CSS_WS_RE).filter(Boolean);
    if (alphaParts.length !== 1) return null;
    a = parseAlphaToken(alphaParts[0]);
  }
  return r === null || g === null || b === null || a === null ? null : { r, g, b, a };
}

function parseColorFuncArgs(body) {
  const trimmed = cssTrim(body);
  if (!trimmed) return null;
  const slashParts = trimmed.split("/");
  if (slashParts.length > 2) return null;
  const head = cssTrim(slashParts[0]).split(CSS_WS_RE).filter(Boolean);
  if (head.length !== 4) return null;
  const space = head[0].toLowerCase();
  if (space !== "srgb") return null;
  const decs = [parseCssDecimal(head[1]), parseCssDecimal(head[2]), parseCssDecimal(head[3])];
  if (decs.some(d => !decimalInRange(d, 1))) return null;
  const [r, g, b] = decs.map(dec => roundScaledDecimal(dec, 255));
  let a = "1";
  if (slashParts.length === 2) {
    const alphaParts = cssTrim(slashParts[1]).split(CSS_WS_RE).filter(Boolean);
    if (alphaParts.length !== 1) return null;
    a = parseAlphaToken(alphaParts[0]);
  }
  return a === null ? null : { r, g, b, a };
}

/** Parses a CSS sRGB colour into rounded 8-bit channels and exact canonical alpha string, or null on invalid/unsupported/out-of-gamut (A131b). */
export function parseCssColorToSrgb(raw) {
  if (typeof raw !== "string") return null;
  const s = cssTrim(raw);
  if (!s) return null;
  if (/^transparent$/i.test(s)) return { r: 0, g: 0, b: 0, a: "0" };
  const rgbMatch = /^rgba?\(([^()]+)\)$/i.exec(s);
  if (rgbMatch) return parseRgbArgs(rgbMatch[1]);
  const colorMatch = /^color\(([^()]+)\)$/i.exec(s);
  if (colorMatch) return parseColorFuncArgs(colorMatch[1]);
  return null;
}

const srgbEqual = (a, b) => a.r === b.r && a.g === b.g && a.b === b.b && a.a === b.a;

/** Splits text at top-level commas, respecting quotes, escapes, and balanced parentheses; returns null if malformed. */
function splitTopLevelCommas(text) {
  const parts = [];
  let start = 0;
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\\" && i + 1 < text.length) { i++; continue; }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let closed = false;
      for (i++; i < text.length; i++) {
        if (text[i] === "\\" && i + 1 < text.length) { i++; continue; }
        if (text[i] === quote) { closed = true; break; }
      }
      if (!closed) return null;
      continue;
    }
    if (ch === "(") depth++;
    else if (ch === ")") {
      depth--;
      if (depth < 0) return null;
    } else if (ch === "," && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  if (depth !== 0) return null;
  parts.push(text.slice(start));
  return parts;
}

/** Splits a CSS component value list on CSS whitespace at depth 0, keeping balanced fn(...) intact; returns null on malformed/quoted input. */
function splitTopLevelCssTokens(text) {
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    while (i < text.length && CSS_WS_RE.test(text[i])) i++;
    if (i >= text.length) break;
    const start = i;
    let depth = 0;
    while (i < text.length) {
      const ch = text[i];
      if (ch === '"' || ch === "'" || ch === "\\") return null;
      if (ch === "(") depth++;
      else if (ch === ")") {
        depth--;
        if (depth < 0) return null;
      } else if (depth === 0 && CSS_WS_RE.test(ch)) {
        break;
      }
      i++;
    }
    if (depth !== 0) return null;
    tokens.push(text.slice(start, i));
  }
  return tokens;
}

/** Parses structured box-shadow values (none, or comma-separated shadows with lengths, optional inset, and at most one colour). */
function parseBoxShadow(text) {
  const trimmed = cssTrim(text);
  if (!trimmed) return null;
  if (/^none$/i.test(trimmed)) return [{ kind: "none" }];
  const layers = splitTopLevelCommas(trimmed);
  if (!layers || layers.some(layer => !cssTrim(layer))) return null;
  const parsed = [];
  for (const layer of layers) {
    const tokens = splitTopLevelCssTokens(layer);
    if (!tokens || tokens.length < 2 || tokens.length > 6) return null;
    let insetCount = 0;
    let colorCount = 0;
    let lengthCount = 0;
    let lengthPhase = 0; // 0 = before lengths, 1 = inside lengths, 2 = after lengths
    const items = [];
    for (const token of tokens) {
      if (/^inset$/i.test(token)) {
        if (++insetCount > 1) return null;
        if (lengthPhase === 1) lengthPhase = 2;
        items.push({ kind: "inset" });
      } else if (CSS_LENGTH_RE.test(token) || CSS_ZERO_NUM_RE.test(token)) {
        if (lengthPhase === 2) return null;
        lengthPhase = 1;
        if (++lengthCount > 4) return null;
        // CSS Backgrounds 3 #shadow-blur-radius: the 3rd length (blur radius) must be non-negative;
        // offsets (1st/2nd) and spread (4th) may be negative.
        if (lengthCount === 3 && token.startsWith("-") && !CSS_ZERO_LENGTH_RE.test(token)) return null;
        items.push({ kind: "length", value: token });
      } else {
        const color = parseCssColorToSrgb(token);
        if (!color || ++colorCount > 1) return null;
        if (lengthPhase === 1) lengthPhase = 2;
        items.push({ kind: "color", r: color.r, g: color.g, b: color.b, a: color.a });
      }
    }
    if (lengthCount < 2 || lengthCount > 4) return null;
    parsed.push({ kind: "shadow", items });
  }
  return parsed;
}

function boxShadowEqual(a, b) {
  const pa = parseBoxShadow(a);
  const pb = parseBoxShadow(b);
  if (!pa || !pb || pa.length !== pb.length) return false;
  for (let i = 0; i < pa.length; i++) {
    if (pa[i].kind !== pb[i].kind) return false;
    if (pa[i].kind === "none") continue;
    const ia = pa[i].items;
    const ib = pb[i].items;
    if (ia.length !== ib.length) return false;
    for (let j = 0; j < ia.length; j++) {
      if (ia[j].kind !== ib[j].kind) return false;
      if (ia[j].kind === "length" && ia[j].value !== ib[j].value) return false;
      if (ia[j].kind === "color" && !srgbEqual(ia[j], ib[j])) return false;
    }
  }
  return true;
}

/** Compares two measured computed-style values, using numeric sRGB equality on colour properties and box-shadow (A131b). */
export function valuesEqual(property, v138Value, kitValue) {
  if (v138Value === kitValue) return true;
  if (typeof v138Value !== "string" || typeof kitValue !== "string") return false;
  if (COLOR_PROPERTIES.has(property)) {
    const a = parseCssColorToSrgb(v138Value);
    const b = parseCssColorToSrgb(kitValue);
    return a !== null && b !== null && srgbEqual(a, b);
  }
  if (property === "box-shadow") return boxShadowEqual(v138Value, kitValue);
  return false;
}

/** Property differences between the two captures, part by part. */
export function compareValues(v138, kit, { skip = [] } = {}) {
  const differences = [];
  for (const part of Object.keys(v138)) {
    if (skip.includes(part)) continue;
    const a = v138[part];
    const b = kit[part];
    if (!b) { differences.push({ part, property: "present", v138: "yes", kit: "no" }); continue; }
    const quiet = a["outline-style"] === "none" && b["outline-style"] === "none";
    for (const property of Object.keys(a)) {
      if (quiet && silentOutline.includes(property)) continue;
      const borderSide = BORDER_COLOR_SIDE.exec(property)?.[1];
      if (borderSide && isSilentBorderSide(a, borderSide) && isSilentBorderSide(b, borderSide)) continue;
      // A part drawn in a host face proves nothing about fonts/fonts.css, so it differs even when both sides use one.
      const system = property === "font-face" && [a[property], b[property]].some(value => String(value).startsWith("system font"));
      if (system || !valuesEqual(property, a[property], b[property])) differences.push({ part, property, v138: a[property], kit: b[property] });
    }
  }
  for (const part of Object.keys(kit)) if (!v138[part] && !skip.includes(part)) differences.push({ part, property: "present", v138: "no", kit: "yes" });
  return differences;
}

const applies = (entry, capture) => {
  if (entry.state && entry.state !== "*" && entry.state !== capture.state) return false;
  if (!["width", "dpr", "scale", "touch"].every(key => entry[key] === undefined || entry[key] === capture.profile[key])) return false;
  const scope = entry.scope;
  if (scope) {
    if (scope.states && !scope.states.includes(capture.state)) return false;
    if (scope.widths && !scope.widths.includes(capture.profile.width)) return false;
    if (scope.dprs && !scope.dprs.includes(capture.profile.dpr)) return false;
    if (scope.scales && !scope.scales.includes(capture.profile.scale)) return false;
    if (scope.touch && !scope.touch.includes(capture.profile.touch)) return false;
  }
  return true;
};

/** Shared strict validator for kind "not-comparable" allow-list entries (A133, a1.4, a2.5, a2.6). */
function notComparableEntryProblem(entry, { spec = null } = {}) {
  if (
    Object.hasOwn(entry, "part") || Object.hasOwn(entry, "property") || Object.hasOwn(entry, "v138") ||
    Object.hasOwn(entry, "kit") || Object.hasOwn(entry, "pixels") || Object.hasOwn(entry, "rectDelta") ||
    Object.hasOwn(entry, "shift")
  ) {
    return 'mixes kind "not-comparable" with a value, pixels, rectDelta or shift';
  }
  if (typeof entry.ruling !== "string" || !extractRulings(entry.ruling).length) {
    return 'kind "not-comparable" ruling must cite an Analyst A-number (such as A133)';
  }
  if (
    typeof entry.reason !== "string" ||
    !entry.reason.startsWith(NOT_COMPARABLE_PREFIX) ||
    !entry.reason.slice(NOT_COMPARABLE_PREFIX.length).trim()
  ) {
    return `kind "not-comparable" must include a non-empty reason starting with "${NOT_COMPARABLE_PREFIX}"`;
  }
  if (typeof entry.cause !== "string" || !entry.cause.trim()) {
    return 'kind "not-comparable" must include a non-empty plain-word cause';
  }
  const trigger = entry.removalTrigger;
  const validTrigger = trigger === "permanent" || (typeof trigger === "number" && Number.isSafeInteger(trigger) && trigger > 0);
  if (!validTrigger) {
    return 'kind "not-comparable" must include removalTrigger ("permanent" or positive integer issue number)';
  }
  const hasScope = Object.hasOwn(entry, "scope");
  const hasScalarFilter =
    Object.hasOwn(entry, "state") || Object.hasOwn(entry, "width") || Object.hasOwn(entry, "dpr") ||
    Object.hasOwn(entry, "scale") || Object.hasOwn(entry, "touch");
  if (hasScope && hasScalarFilter) {
    return "mixes scope with scalar state/width/dpr/scale/touch";
  }
  if (hasScope) {
    if (!plain(entry.scope)) return "scope must be a plain object";
    const scopeKeys = Object.keys(entry.scope);
    if (!scopeKeys.length) return 'kind "not-comparable" scope must declare at least one state/profile filter';
    const badScope = scopeKeys.filter(k => !SCOPE_KEYS.includes(k));
    if (badScope.length) return `scope has unknown keys ${badScope.join(", ")}`;
    const { scope } = entry;
    if (spec) {
      const err = scopeProblem(scope, spec, entry);
      if (err) return `scope ${err}`;
    } else {
      if ("states" in scope) {
        if (!Array.isArray(scope.states) || !scope.states.length) return "scope states must be a non-empty array";
        const seen = new Set();
        for (const s of scope.states) {
          if (typeof s !== "string" || !s.trim() || s === "*") return `scope state ${String(s)} must be an explicit state name`;
          if (seen.has(s)) return `scope duplicates state ${s}`;
          seen.add(s);
        }
      }
      if ("widths" in scope) {
        if (!Array.isArray(scope.widths) || !scope.widths.length) return "scope widths must be a non-empty array";
        const seen = new Set();
        for (const w of scope.widths) {
          if (!WIDTHS.includes(w)) return `scope width ${String(w)} must be one of ${WIDTHS.join(", ")}`;
          if (seen.has(w)) return `scope duplicates width ${w}`;
          seen.add(w);
        }
      }
      if ("dprs" in scope) {
        if (!Array.isArray(scope.dprs) || !scope.dprs.length) return "scope dprs must be a non-empty array";
        const seen = new Set();
        for (const d of scope.dprs) {
          if (!DPRS.includes(d)) return `scope dpr ${String(d)} must be one of ${DPRS.join(", ")}`;
          if (seen.has(d)) return `scope duplicates dpr ${d}`;
          seen.add(d);
        }
      }
      if ("scales" in scope) {
        if (!Array.isArray(scope.scales) || !scope.scales.length) return "scope scales must be a non-empty array";
        const seen = new Set();
        for (const sc of scope.scales) {
          if (!TEXT_SCALES.includes(sc)) return `scope scale ${String(sc)} must be one of ${TEXT_SCALES.join(", ")}`;
          if (seen.has(sc)) return `scope duplicates scale ${sc}`;
          seen.add(sc);
        }
      }
      if ("touch" in scope) {
        if (!Array.isArray(scope.touch) || !scope.touch.length) return "scope touch must be a non-empty array";
        const seen = new Set();
        for (const t of scope.touch) {
          if (typeof t !== "boolean") return "scope touch values must be booleans";
          if (seen.has(t)) return `scope duplicates touch ${t}`;
          seen.add(t);
        }
        if (scope.touch.length === 1 && scope.touch[0] === true && scope.widths && scope.widths.some(w => w !== TOUCH_WIDTH)) {
          return "scope touch [true] contradicts non-412 widths";
        }
      }
    }
    // a2.5: at least one declared dimension must actually narrow the matrix (reject default- or full-matrix no-op scopes).
    const narrowsStates = "states" in scope && spec && scope.states.length < Object.keys(spec.states).length;
    const narrowsWidths = "widths" in scope && !DEFAULT_WIDTHS.every(w => scope.widths.includes(w));
    const narrowsDprs = "dprs" in scope && !DPRS.every(d => scope.dprs.includes(d));
    const narrowsScales = "scales" in scope && !SCALES.every(sc => scope.scales.includes(sc));
    const narrowsTouch = "touch" in scope && scope.touch.length < 2;
    if (!narrowsStates && !narrowsWidths && !narrowsDprs && !narrowsScales && !narrowsTouch) {
      return 'kind "not-comparable" scope does not restrict any state or profile dimension';
    }
    return null;
  }
  const hasEffectiveState = spec && Object.keys(spec.states).length > 1 && typeof entry.state === "string" && entry.state.trim() && entry.state !== "*";
  const hasEffectiveProfile = entry.width !== undefined || entry.dpr !== undefined || entry.scale !== undefined || entry.touch !== undefined;
  if (!hasEffectiveState && !hasEffectiveProfile) {
    return 'kind "not-comparable" must declare an explicit non-wildcard state or profile filter';
  }
  if (entry.state !== undefined && (typeof entry.state !== "string" || !entry.state.trim() || (spec && entry.state !== "*" && !Object.hasOwn(spec.states, entry.state)))) {
    return `names unknown state ${String(entry.state)}`;
  }
  if (entry.width !== undefined && !WIDTHS.includes(entry.width)) return `width must be one of ${WIDTHS.join(", ")}`;
  if (entry.dpr !== undefined && !DPRS.includes(entry.dpr)) return `dpr must be one of ${DPRS.join(", ")}`;
  if (entry.scale !== undefined && !TEXT_SCALES.includes(entry.scale)) return `scale must be one of ${TEXT_SCALES.join(", ")}`;
  if (entry.touch !== undefined && typeof entry.touch !== "boolean") return "touch must be a boolean";
  if (entry.touch === true && entry.width !== undefined && entry.width !== TOUCH_WIDTH) return `touch contradicts width ${entry.width}`;
  return null;
}

/** Returns the first validated, descriptor-snapshotted kind "not-comparable" entry matching capture, or null (A133, a1.3/a1.4). */
export function notComparableFor(allow, capture, spec = null) {
  if (!capture || typeof capture !== "object") return null;
  const problems = [];
  const classified = snapshotAllowEntries(allow, problems, spec);
  if (problems.length) return null;
  for (const { kind, entry } of classified) {
    if (kind !== "not-comparable" || !entry) continue;
    if (applies(entry, capture)) return entry;
  }
  return null;
}

const pointerOf = profile => profile?.touch ? "touch" : "fine";

/** Why a state's own pointer limit is not { only: "touch" | "fine", ruling }, or null. Never invokes a getter. */
function pointerProblem(state) {
  const limit = Object.getOwnPropertyDescriptor(state, "pointer")?.value;
  if (!hasPlainOwnData(limit)) return `must be a plain { only, ruling } object`;
  const unknown = Object.keys(limit).filter(key => !["only", "ruling"].includes(key));
  if (unknown.length) return `has unknown keys ${unknown.join(", ")}`;
  if (!POINTERS.includes(limit.only)) return `only must be one of ${POINTERS.join(", ")}`;
  if (typeof limit.ruling !== "string" || !extractRulings(limit.ruling).length) return "ruling must cite an Analyst A-number (such as A191)";
  return null;
}

/** Each state's pointer limit (null without one), read without invoking a getter or Proxy trap. own takes the ruling of each state with its own size. */
function pointerLimits(spec, problems, own) {
  const limits = new Map();
  let states;
  try {
    states = snapshotPlainData(plain(spec) ? Object.getOwnPropertyDescriptor(spec, "states")?.value : undefined, "states");
  } catch {
    return limits; // snapshotAllowEntries reports invalid states.
  }
  for (const [name, state] of Object.entries(plain(states) ? states : {})) {
    const limited = plain(state) && Object.hasOwn(state, "pointer");
    const problem = limited ? pointerProblem(state) : null;
    if (problem) problems.push(`State ${name} pointer ${problem}`);
    if (plain(state) && plain(state.at)) own.set(name, state.at.ruling);
    limits.set(name, limited && !problem ? { only: state.pointer.only, ruling: state.pointer.ruling } : null);
  }
  return limits;
}

/** Whether an allow entry's states and profiles hold only ones its states' pointer limits exclude (A191). */
function matchesOnlyExcluded(entry, limits, pointers) {
  const names = [...limits.keys()].filter(name => (!entry.state || entry.state === "*" || entry.state === name) &&
    (!entry.scope?.states || entry.scope.states.includes(name)));
  return names.length > 0 && pointers.length > 0 &&
    names.every(name => limits.get(name) && !pointers.includes(limits.get(name).only));
}

/** The pointer types an entry's own touch and width filters leave. */
function entryPointers(entry) {
  const { width, touch, scope } = entry;
  const reaches = value => (touch === undefined || touch === value) && (!scope?.touch || scope.touch.includes(value));
  const atTouchWidth = (width === undefined || width === TOUCH_WIDTH) && (!scope?.widths || scope.widths.includes(TOUCH_WIDTH));
  return [...(reaches(true) && atTouchWidth ? ["touch"] : []), ...(reaches(false) ? ["fine"] : [])];
}

/**
 * The capture the tool starts from for one state and profile. One with a status is never taken: the browser is not
 * opened for it and judge() reports it apart.
 */
export function planCapture(component, name, profile) {
  const state = component.states[name];
  const capture = {
    state: name, inventory: state.inventory, profile, differences: [], pixels: { changed: 0 },
    ...(state.scrollLayer === true ? { scrollLayer: true } : {}),
    ...(tallerHeight(profile, state) ? { viewportHeight: tallerHeight(profile, state) } : {}),
  };
  if (state.pointer && state.pointer.only !== pointerOf(profile)) {
    capture.status = NOT_APPLICABLE;
    capture.notApplicable = { only: state.pointer.only, ruling: state.pointer.ruling };
    return capture;
  }
  const excluded = notComparableFor(component.allow, capture, component);
  if (excluded) {
    capture.status = excluded.reason;
    capture.notComparable = { reason: excluded.reason, ...(excluded.id ? { id: excluded.id } : {}), ruling: excluded.ruling };
  }
  return capture;
}

const isRectDeltaEntry = entry => "rectDelta" in entry;
const isShiftEntry = entry => "shift" in entry;

/**
 * Compares v1.38's PNG shifted by { dx, dy } device pixels (at most one, A54) against kit's PNG on the overlapping
 * region with zero per-channel tolerance: v1.38(x - dx, y - dy) vs kit(x, y).
 */
export function diffShiftedImages(v138Png, kitPng, shift) {
  const parsed = parseShift(shift);
  if (parsed.error) throw new Refusal(`Invalid shift: ${parsed.error}`);
  const { dx, dy } = parsed;
  const a = decodePng(v138Png);
  const b = decodePng(kitPng);
  const v138Size = `${a.width}x${a.height}`;
  const kitSize = `${b.width}x${b.height}`;
  if (a.width !== b.width || a.height !== b.height) {
    return { dx, dy, v138Size, kitSize, comparedPixels: 0, changed: null, maxChannelDelta: null, sizeMismatch: true };
  }
  const x0 = Math.max(0, dx);
  const x1 = Math.min(a.width, a.width + dx);
  const y0 = Math.max(0, dy);
  const y1 = Math.min(a.height, a.height + dy);
  if (x1 <= x0 || y1 <= y0) {
    return { dx, dy, v138Size, kitSize, comparedPixels: 0, changed: null, maxChannelDelta: null, sizeMismatch: false };
  }
  let changed = 0;
  let maxChannelDelta = 0;
  for (let y = y0; y < y1; y++) {
    const ay = y - dy;
    for (let x = x0; x < x1; x++) {
      const ax = x - dx;
      const ai = (ay * a.width + ax) * 4;
      const bi = (y * b.width + x) * 4;
      const delta = Math.max(
        Math.abs(a.data[ai] - b.data[bi]),
        Math.abs(a.data[ai + 1] - b.data[bi + 1]),
        Math.abs(a.data[ai + 2] - b.data[bi + 2]),
        Math.abs(a.data[ai + 3] - b.data[bi + 3]),
      );
      if (delta > 0) {
        changed += 1;
        if (delta > maxChannelDelta) maxChannelDelta = delta;
      }
    }
  }
  return { dx, dy, v138Size, kitSize, comparedPixels: (x1 - x0) * (y1 - y0), changed, maxChannelDelta, sizeMismatch: false };
}

// A value entry matches its part and property; with pinned values (every description, validateComponent) only those.
const valueMatches = (entry, difference) => entry.part === difference.part && entry.property === difference.property &&
  ["v138", "kit"].every(side => !(side in entry) || entry[side] === difference[side]);

// An A59(a) rectDelta entry matches only an exact unrounded delta on the declared part and rect axis, using a plain non-mixed declaration.
const rectDeltaMatches = (entry, rd) => isPlainRectDeltaEntry(entry) && entry.part === rd.part && entry.property === rd.property &&
  typeof rd.delta === "number" && Number.isFinite(rd.delta) && rd.delta === entry.rectDelta;

function singlePixelPinMatches(pin, capture) {
  const { v138Size, kitSize, v138Sha256, kitSha256, changed, maxChannelDelta } = capture.pixels;
  const noise = pin.maxChannelDelta === undefined ||
    (pin.maxChannelDelta === maxChannelDelta && capture.facts?.valuesEqual === true && capture.facts?.rectsEqual === true);
  // A264, A386: with two counts, each checksum of the side that has two forms takes only its own.
  const form = Array.isArray(pin.kitSha256) ? pin.kitSha256.indexOf(kitSha256) : [pin.v138Sha256].flat().indexOf(v138Sha256);
  const expected = Array.isArray(pin.changed) ? pin.changed[form] ?? NaN : pin.changed;
  return pin.v138Size === v138Size && pin.kitSize === kitSize &&
    (pin.v138Sha256 === undefined || [pin.v138Sha256].flat().includes(v138Sha256)) &&
    (pin.kitSha256 === undefined || [pin.kitSha256].flat().includes(kitSha256)) && (expected === undefined || expected === changed) && noise;
}

// A pixel entry with profile pins matches only the exact crop sizes, SHA-256s and changed count of that profile. A pin
// on maxChannelDelta is ruling B6's raster noise: it matches only where the tool found the computed values and every
// part's rect equal on both sides, so it can never stand in for a real difference (#214 review a2.2).
// Under A126, a profile pin may hold `byRunnerClass` keyed by runner class (at most one exact pin or `{ passAtZero: true }`
// per class); matching is strict to the active runner class with zero tolerance.
function pixelMatches(entry, capture, runnerClass) {
  if (typeof entry.pixels !== "object") return true;
  const pin = entry.pixels[profileName(capture.profile)];
  if (!pin) return false;
  if (isRunnerClassPin(pin)) {
    if (!runnerClass || !Object.hasOwn(pin.byRunnerClass, runnerClass)) return false;
    const branch = pin.byRunnerClass[runnerClass];
    if (!plain(branch) || isPassAtZeroPin(branch)) return false;
    return singlePixelPinMatches(branch, capture);
  }
  return singlePixelPinMatches(pin, capture);
}

function hasRunnerClassPinForCapture(entry, capture) {
  if (typeof entry.pixels !== "object" || entry.pixels === null) return false;
  const pin = entry.pixels[profileName(capture.profile)];
  return isRunnerClassPin(pin);
}

function isZeroAllowedByRunnerClass(entry, capture, runnerClass) {
  if (!runnerClass || typeof entry.pixels !== "object" || entry.pixels === null) return false;
  const pin = entry.pixels[profileName(capture.profile)];
  if (!isRunnerClassPin(pin) || !Object.hasOwn(pin.byRunnerClass, runnerClass)) return false;
  return isPassAtZeroPin(pin.byRunnerClass[runnerClass]);
}

const POINTER_HEIGHT = 900;
const TOUCH_HEIGHT = 915;
const MAX_POINTER_HEIGHT = 4000;

function tallerHeight(profile, state) {
  const height = profile.touch ? undefined : state.viewportHeight?.[profile.scale];
  return typeof height === "object" ? height[profile.width] : height;
}

/**
 * The viewport both sides of a capture use. A state may declare viewportHeight, { [text scale]: px } or
 * { [text scale]: { [viewport width]: px } }, for specimens taller than the pointer viewport there; every other capture,
 * and every touch capture, keeps the default.
 */
export function viewportOf(profile, state = {}) {
  return { width: profile.width, height: tallerHeight(profile, state) ?? (profile.touch ? TOUCH_HEIGHT : POINTER_HEIGHT) };
}

/**
 * Moves the visual viewport back over the layout viewport, and returns the offset it had (#597). getBoundingClientRect
 * and so the crop use the layout viewport, while a touch page may have scrolled only the visual one: a specimen moved to
 * a whole pixel can make v1.38's page a few px taller than the screen, and scrollIntoView then scrolls that rest.
 * window.scrollTo to the current position does not clear it; scrolling the root into view does. The layout scroll
 * position is kept, and an offset that stays is an error, because the crop would show the wrong place. Runs in the page.
 */
export function resetVisualViewport(_, win = globalThis) {
  const view = win.visualViewport;
  const was = { top: view.offsetTop, left: view.offsetLeft };
  if (was.top === 0 && was.left === 0) return was;
  const { scrollX, scrollY } = win;
  win.document.documentElement.scrollIntoView({ block: "start", inline: "start", behavior: "instant" });
  if (win.scrollX !== scrollX || win.scrollY !== scrollY) win.scrollTo(scrollX, scrollY);
  if (view.offsetTop !== 0 || view.offsetLeft !== 0) {
    throw new Error(`The visual viewport stays ${view.offsetLeft}, ${view.offsetTop} CSS px off the layout viewport`);
  }
  return was;
}

/** Computes the capture clip box with margin, separating viewport overflow (A32.4) from positioning errors. */
export function cropBox(rect, viewport, margin = MARGIN, referenceSheet = null) {
  if (typeof margin !== "number" || !Number.isFinite(margin) || margin < 0) {
    throw new RangeError(`cropBox margin must be a non-negative finite number, got ${String(margin)}`);
  }
  const clip = { x: rect.x - margin, y: rect.y - margin, width: rect.width + 2 * margin, height: rect.height + 2 * margin };
  // A168: a live phone sheet is compared at exactly its border box. The page behind its scrim is page context (A15),
  // which evaluateSheetPaint and compareBackdrops check by value instead of by pixel.
  if (referenceSheet) {
    if (margin !== 0 || !finiteBox(rect) || rect.x < 0 || rect.y < 0 || rect.x + rect.width > viewport.width ||
        rect.y + rect.height !== viewport.height ||
        ["x", "y", "width", "height"].some(key => rect[key] !== referenceSheet[key])) {
      throw new Error("Live sheet must fit the viewport and match the reference edges exactly, without a margin");
    }
  }
  if (clip.width > viewport.width || clip.height > viewport.height) {
    return { overflow: true, clip, viewport, reason: NOT_COMPARABLE_OVERFLOW };
  }
  if (clip.x < 0 || clip.y < 0 || clip.x + clip.width > viewport.width || clip.y + clip.height > viewport.height) {
    return { outOfBounds: true, clip, viewport };
  }
  return { clip };
}

const ZERO_MARGIN_EPS = 0.01;
const SCREENSHOT_INT_EPS = 1e-6;
const CSS_OVERFLOW_VALUES = new Set(["visible", "hidden", "clip", "scroll", "auto"]);
const finiteRect = r =>
  r && typeof r === "object" &&
  [r.left, r.top, r.right, r.bottom].every(v => typeof v === "number" && Number.isFinite(v)) &&
  r.right >= r.left && r.bottom >= r.top;
const finiteBox = r =>
  r && typeof r === "object" &&
  [r.x, r.y, r.width, r.height].every(v => typeof v === "number" && Number.isFinite(v)) &&
  r.width > 0 && r.height > 0;
const isExactInteger = n => typeof n === "number" && Number.isFinite(n) && Math.abs(n - Math.round(n)) <= SCREENSHOT_INT_EPS;
const isNonNegativeFinite = n => typeof n === "number" && Number.isFinite(n) && n >= 0;
const isZeroClipMargin = value => value === "0px";

/** True when a measured rect's origin (x, y) sits on an exact whole device pixel at dpr (a2.4). */
export function isWholeDevicePixelOrigin(rect, dpr) {
  if (!finiteBox(rect) || typeof dpr !== "number" || !Number.isFinite(dpr) || dpr <= 0) return false;
  return isExactInteger(rect.x * dpr) && isExactInteger(rect.y * dpr);
}

/**
 * Self-contained DOM collector for Analyst A141's zero-margin paint containment snapshot (a1.1, a2.2, a2.3).
 * Runs directly in Playwright `page.evaluate(collectZeroMarginPaintSnapshot, selector)` and in Node unit tests
 * as `collectZeroMarginPaintSnapshot(rootElement, { getComputedStyle, isHtmlElement })`.
 */
export function collectZeroMarginPaintSnapshot(selectorOrRoot, testEnv) {
  const gcs = testEnv?.getComputedStyle ?? getComputedStyle;
  const isHtml = testEnv?.isHtmlElement ?? (el => typeof HTMLElement !== "undefined" && el instanceof HTMLElement);
  const root = typeof selectorOrRoot === "string" ? document.querySelector(selectorOrRoot) : selectorOrRoot;
  if (!root) throw new Error(`Zero-margin paint check: ${String(selectorOrRoot)} not found`);
  const rootStyle = gcs(root);
  const rootBefore = gcs(root, "::before").content;
  const rootAfter = gcs(root, "::after").content;
  const rr = root.getBoundingClientRect();
  const panelRect = { left: rr.left, top: rr.top, right: rr.right, bottom: rr.bottom };
  const PAINT_TAGS = new Set([
    "svg", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon", "text", "tspan", "use", "image",
    "img", "picture", "canvas", "video", "audio", "iframe", "embed", "object", "input", "textarea", "select",
    "button", "hr",
  ]);
  const isTransparent = c => !c || c === "transparent" || c === "rgba(0, 0, 0, 0)";
  // A transparent backdrop may still paint an image, border, shadow or filter over the page.
  const clearBackdrop = el => {
    const backdrop = gcs(el, "::backdrop");
    return backdrop.display === "none" || (
      ["transparent", "rgba(0, 0, 0, 0)"].includes(backdrop.backgroundColor) &&
      backdrop.backgroundImage === "none" && backdrop.backdropFilter === "none" &&
      backdrop.filter === "none" && backdrop.boxShadow === "none" && backdrop.outlineStyle === "none" &&
      backdrop.borderImageSource === "none" && ["Top", "Right", "Bottom", "Left"].every(
        edge => backdrop[`border${edge}Width`] === "0px") &&
      ["none", "normal", '""'].includes(backdrop.content)
    );
  };
  const isTopLayer = el => el.matches?.(":popover-open") || el.matches?.(":modal") || el.matches?.(":fullscreen");
  const rootBackdrop = gcs(root, "::backdrop");
  const backdrop = {
    display: rootBackdrop.display, "background-color": rootBackdrop.backgroundColor,
    "background-image": rootBackdrop.backgroundImage, opacity: rootBackdrop.opacity,
    filter: rootBackdrop.filter, "backdrop-filter": rootBackdrop.backdropFilter,
    "box-shadow": rootBackdrop.boxShadow, "outline-style": rootBackdrop.outlineStyle, content: rootBackdrop.content,
    "border-width": ["Top", "Right", "Bottom", "Left"].map(edge => rootBackdrop[`border${edge}Width`]).join(" "),
    "border-image-source": rootBackdrop.borderImageSource,
  };
  const rootBackdropClear = clearBackdrop(root);
  let nestedBackdropsClear = true;
  const clipsToPaddingBox = (ov, clipMargin) => {
    if (clipMargin !== "0px") return false;
    return ov === "hidden" || ov === "clip" || ov === "auto" || ov === "scroll";
  };
  const establishesAbsContainingBlock = (anc, as) => {
    if (anc === root) return true;
    if (typeof as.position === "string" && as.position !== "static" && as.position !== "") return true;
    if (typeof as.transform === "string" && as.transform !== "" && as.transform !== "none") return true;
    if (typeof as.filter === "string" && as.filter !== "" && as.filter !== "none") return true;
    if (typeof as.perspective === "string" && as.perspective !== "" && as.perspective !== "none") return true;
    if (typeof as.backdropFilter === "string" && as.backdropFilter !== "" && as.backdropFilter !== "none") return true;
    if (typeof as.contain === "string" && /\b(paint|layout|strict|content)\b/.test(as.contain)) return true;
    return false;
  };
  const paddingBoxOf = el => {
    const b = el.getBoundingClientRect();
    if (isHtml(el)) {
      return {
        left: b.left + el.clientLeft,
        top: b.top + el.clientTop,
        right: b.left + el.clientLeft + el.clientWidth,
        bottom: b.top + el.clientTop + el.clientHeight,
      };
    }
    return { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
  };
  const descendants = [];
  for (const el of root.querySelectorAll("*")) {
    if (isTopLayer(el)) {
      nestedBackdropsClear &&= clearBackdrop(el);
    }
    const style = gcs(el);
    const beforeContent = gcs(el, "::before").content;
    const afterContent = gcs(el, "::after").content;
    const tag = String(el.localName ?? el.tagName ?? "").toLowerCase();
    const classes = el.classList ? [...el.classList].slice(0, 2).map(c => `.${c}`).join("") : "";
    const label = `${tag}${el.id ? `#${el.id}` : ""}${classes}`;
    const checkVis = typeof el.checkVisibility === "function"
      ? el.checkVisibility({ checkVisibilityCSS: true, checkOpacity: false })
      : true;
    const visible = style.display !== "none" && style.visibility !== "hidden" && checkVis;
    if (!visible) {
      descendants.push({ label, paints: false });
      continue;
    }
    const hasDirectText = [...(el.childNodes ?? [])].some(n => n.nodeType === 3 && String(n.textContent ?? "").trim().length > 0);
    const hasBorder = ["borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth"]
      .some(prop => parseFloat(style[prop]) > 0);
    const filter = style.filter;
    const textShadow = style.textShadow;
    const paints = PAINT_TAGS.has(tag) || hasDirectText || !isTransparent(style.backgroundColor) ||
      style.backgroundImage !== "none" || hasBorder || style.boxShadow !== "none" ||
      style.outlineStyle !== "none" || filter !== "none" || textShadow !== "none" ||
      beforeContent !== "none" || afterContent !== "none";
    if (!paints) {
      descendants.push({ label, paints: false });
      continue;
    }
    const r = el.getBoundingClientRect();
    let left = r.left;
    let top = r.top;
    let right = r.right;
    let bottom = r.bottom;
    // Any fixed-positioned or top-layer element at el or an intermediate ancestor strictly inside root
    // escapes root's overflow clip (a1.1). Unknown position also fails closed.
    let escapesRoot = typeof style.position !== "string" || !style.position;
    if (!escapesRoot) {
      for (let node = el; node && node !== root; node = node.parentElement) {
        const ns = node === el ? style : gcs(node);
        if (ns.position === "fixed" || isTopLayer(node)) {
          escapesRoot = true;
          break;
        }
      }
    }
    let clippedX = false;
    let clippedY = false;
    if (!escapesRoot) {
      // a2.2: respect CSS containing blocks for position:absolute descendants (static wrappers between an absolute
      // element and its containing block do not clip it).
      let skipUntilContainingBlock = style.position === "absolute";
      for (let anc = el.parentElement; anc; anc = anc.parentElement) {
        const as = gcs(anc);
        if (skipUntilContainingBlock) {
          if (establishesAbsContainingBlock(anc, as)) {
            skipUntilContainingBlock = false;
          } else {
            if (anc === root) break;
            continue;
          }
        }
        if (as.position === "absolute") skipUntilContainingBlock = true;
        // An inline containing block can position a child without clipping it.
        if (!["block", "inline-block", "flow-root", "flex", "inline-flex", "grid", "inline-grid"].includes(as.display)) {
          if (anc === root) break;
          continue;
        }
        const box = paddingBoxOf(anc);
        if (clipsToPaddingBox(as.overflowX, as.overflowClipMargin)) {
          left = Math.max(left, box.left);
          right = Math.min(right, box.right);
          if (box.left >= panelRect.left - 0.01 && box.right <= panelRect.right + 0.01) clippedX = true;
        }
        if (clipsToPaddingBox(as.overflowY, as.overflowClipMargin)) {
          top = Math.max(top, box.top);
          bottom = Math.min(bottom, box.bottom);
          if (box.top >= panelRect.top - 0.01 && box.bottom <= panelRect.bottom + 0.01) clippedY = true;
        }
        if (anc === root) break;
      }
    }
    if (right < left) right = left;
    if (bottom < top) bottom = top;
    let scrollOverflowsOutsidePanel = false;
    if (isHtml(el)) {
      if (!clipsToPaddingBox(style.overflowX, style.overflowClipMargin) && !clippedX && r.left + el.clientLeft + el.scrollWidth > panelRect.right + 0.01) {
        scrollOverflowsOutsidePanel = true;
      }
      if (!clipsToPaddingBox(style.overflowY, style.overflowClipMargin) && !clippedY && r.top + el.clientTop + el.scrollHeight > panelRect.bottom + 0.01) {
        scrollOverflowsOutsidePanel = true;
      }
    }
    descendants.push({
      label,
      paints: true,
      clippedByPanel: clippedX && clippedY,
      paintedRect: { left, top, right, bottom },
      scrollOverflowsOutsidePanel,
      boxShadow: style.boxShadow,
      outlineStyle: style.outlineStyle,
      filter,
      textShadow,
      beforeContent,
      afterContent,
    });
  }
  return {
    popoverOpen: typeof root.matches === "function" ? root.matches(":popover-open") : false,
    backdropClear: rootBackdropClear && nestedBackdropsClear,
    nestedBackdropsClear,
    backdrop,
    boxShadow: rootStyle.boxShadow,
    outlineStyle: rootStyle.outlineStyle,
    filter: rootStyle.filter,
    textShadow: rootStyle.textShadow,
    beforeContent: rootBefore,
    afterContent: rootAfter,
    overflowX: rootStyle.overflowX,
    overflowY: rootStyle.overflowY,
    overflowClipMargin: rootStyle.overflowClipMargin,
    clientWidth: root.clientWidth,
    clientHeight: root.clientHeight,
    scrollWidth: root.scrollWidth,
    scrollHeight: root.scrollHeight,
    rect: panelRect,
    descendants,
  };
}

/**
 * Evaluates Analyst A141's zero-margin crop condition on one side of a live top-layer popover opened via v138Open:
 * requires complete finite evidence, explicit placementWhole === true, valid expectedRect matching snapshot.rect at
 * integer CSS screenshot precision, computed box-shadow/outline/filter/text-shadow/::before/::after all none,
 * valid CSS overflow + overflowClipMargin === "0px", no unclipped scroll overflow, and every painting descendant
 * carrying all 6 style strings and contained inside the panel border box (a1.1, a1.2, a1.5, a2.3).
 */
export function evaluateZeroMarginPaint(snapshot, { expectedRect, placementWhole } = {}) {
  const reasons = [];
  if (!snapshot || typeof snapshot !== "object") {
    return { eligible: false, reasons: ["missing paint snapshot"] };
  }
  if (placementWhole !== true) reasons.push("specimen origin is not explicitly proven whole-device-pixel aligned");
  if (snapshot.popoverOpen !== true) reasons.push("panel is not a live :popover-open top-layer popover");
  if (snapshot.backdropClear !== true) reasons.push("panel ::backdrop may paint outside the crop");
  if (snapshot.boxShadow !== "none") reasons.push(`panel box-shadow is ${String(snapshot.boxShadow)}`);
  if (snapshot.outlineStyle !== "none") reasons.push(`panel outline-style is ${String(snapshot.outlineStyle)}`);
  if (snapshot.filter !== "none") reasons.push(`panel filter is ${String(snapshot.filter)}`);
  if (snapshot.textShadow !== "none") reasons.push(`panel text-shadow is ${String(snapshot.textShadow)}`);
  if (snapshot.beforeContent !== "none") reasons.push(`panel ::before has content ${String(snapshot.beforeContent)}`);
  if (snapshot.afterContent !== "none") reasons.push(`panel ::after has content ${String(snapshot.afterContent)}`);
  if (typeof snapshot.overflowX !== "string" || !CSS_OVERFLOW_VALUES.has(snapshot.overflowX)) {
    reasons.push(`panel overflowX is invalid (${String(snapshot.overflowX)})`);
  }
  if (typeof snapshot.overflowY !== "string" || !CSS_OVERFLOW_VALUES.has(snapshot.overflowY)) {
    reasons.push(`panel overflowY is invalid (${String(snapshot.overflowY)})`);
  }
  if (!isZeroClipMargin(snapshot.overflowClipMargin)) {
    reasons.push(`panel overflow-clip-margin is ${String(snapshot.overflowClipMargin)}`);
  }
  if (!isNonNegativeFinite(snapshot.clientWidth) || !isNonNegativeFinite(snapshot.clientHeight) ||
      !isNonNegativeFinite(snapshot.scrollWidth) || !isNonNegativeFinite(snapshot.scrollHeight)) {
    reasons.push("panel client/scroll dimensions are missing or non-finite");
  }
  if (!finiteRect(snapshot.rect) || snapshot.rect.right <= snapshot.rect.left || snapshot.rect.bottom <= snapshot.rect.top) {
    reasons.push("panel border rect is invalid");
    return { eligible: false, reasons };
  }
  const pr = snapshot.rect;
  if (![pr.left, pr.top, pr.right, pr.bottom].every(isExactInteger)) {
    reasons.push(`panel border rect (${pr.left}, ${pr.top}, ${pr.right - pr.left}x${pr.bottom - pr.top}) is not integer CSS screenshot precision`);
  }
  if (!finiteBox(expectedRect)) {
    reasons.push("expectedRect is missing or non-finite");
  } else {
    const expRight = expectedRect.x + expectedRect.width;
    const expBottom = expectedRect.y + expectedRect.height;
    if (
      Math.abs(pr.left - expectedRect.x) > SCREENSHOT_INT_EPS ||
      Math.abs(pr.top - expectedRect.y) > SCREENSHOT_INT_EPS ||
      Math.abs(pr.right - expRight) > SCREENSHOT_INT_EPS ||
      Math.abs(pr.bottom - expBottom) > SCREENSHOT_INT_EPS
    ) {
      reasons.push("panel border rect drifted between measure and paint inspection");
    }
  }
  const panelClipsX = CSS_OVERFLOW_VALUES.has(snapshot.overflowX) && snapshot.overflowX !== "visible" && isZeroClipMargin(snapshot.overflowClipMargin);
  const panelClipsY = CSS_OVERFLOW_VALUES.has(snapshot.overflowY) && snapshot.overflowY !== "visible" && isZeroClipMargin(snapshot.overflowClipMargin);
  if (isNonNegativeFinite(snapshot.scrollWidth) && isNonNegativeFinite(snapshot.clientWidth) &&
      !panelClipsX && snapshot.scrollWidth > snapshot.clientWidth + ZERO_MARGIN_EPS) {
    reasons.push(`panel unclipped scrollWidth (${snapshot.scrollWidth}) exceeds clientWidth (${snapshot.clientWidth})`);
  }
  if (isNonNegativeFinite(snapshot.scrollHeight) && isNonNegativeFinite(snapshot.clientHeight) &&
      !panelClipsY && snapshot.scrollHeight > snapshot.clientHeight + ZERO_MARGIN_EPS) {
    reasons.push(`panel unclipped scrollHeight (${snapshot.scrollHeight}) exceeds clientHeight (${snapshot.clientHeight})`);
  }
  if (!Array.isArray(snapshot.descendants)) {
    reasons.push("descendants list missing");
    return { eligible: false, reasons };
  }
  for (const desc of snapshot.descendants) {
    if (!desc || typeof desc !== "object") {
      reasons.push("invalid descendant entry");
      continue;
    }
    const label = typeof desc.label === "string" && desc.label ? desc.label : "descendant";
    if (typeof desc.paints !== "boolean") {
      reasons.push(`${label} missing paints boolean`);
      continue;
    }
    if (desc.paints === false) continue;
    if (typeof desc.clippedByPanel !== "boolean") {
      reasons.push(`${label} missing clippedByPanel boolean`);
      continue;
    }
    if (typeof desc.scrollOverflowsOutsidePanel !== "boolean") {
      reasons.push(`${label} missing scrollOverflowsOutsidePanel boolean`);
      continue;
    }
    if (!finiteRect(desc.paintedRect)) {
      reasons.push(`${label} has invalid paintedRect`);
      continue;
    }
    // a2.3: require all 6 paint style strings to be present on every painting descendant before clipping exemption.
    for (const field of ["boxShadow", "outlineStyle", "filter", "textShadow", "beforeContent", "afterContent"]) {
      if (typeof desc[field] !== "string" || !desc[field]) {
        reasons.push(`${label} missing required paint style field ${field}`);
      }
    }
    const r = desc.paintedRect;
    if (
      r.left < pr.left - ZERO_MARGIN_EPS || r.top < pr.top - ZERO_MARGIN_EPS ||
      r.right > pr.right + ZERO_MARGIN_EPS || r.bottom > pr.bottom + ZERO_MARGIN_EPS
    ) {
      reasons.push(`${label} paints outside panel border box`);
    }
    if (desc.scrollOverflowsOutsidePanel === true) {
      reasons.push(`${label} unclipped scroll box extends outside panel border box`);
    }
    if (desc.clippedByPanel !== true) {
      if (desc.boxShadow !== "none") reasons.push(`${label} has unclipped box-shadow ${String(desc.boxShadow)}`);
      if (desc.outlineStyle !== "none") reasons.push(`${label} has unclipped outline-style ${String(desc.outlineStyle)}`);
      if (desc.filter !== "none") reasons.push(`${label} has unclipped filter ${String(desc.filter)}`);
      if (desc.textShadow !== "none") reasons.push(`${label} has unclipped text-shadow ${String(desc.textShadow)}`);
      if (desc.beforeContent !== "none") reasons.push(`${label} has unclipped ::before (${String(desc.beforeContent)})`);
      if (desc.afterContent !== "none") reasons.push(`${label} has unclipped ::after (${String(desc.afterContent)})`);
    }
  }
  return { eligible: reasons.length === 0, reasons };
}

/**
 * A168: A141's paint containment for a live phone sheet. The sheet dims the page by design and may sit at a fractional
 * x (min(100%, 30.875rem) centred), so only those three A141 conditions are replaced: the sheet's own ::backdrop is
 * compared by value (compareBackdrops), and cropBox requires both sheets' edges to be identical. Everything else holds.
 * A210: the top edge may be fractional too; cropSheetRows then proves the first cropped row.
 */
export function evaluateSheetPaint(snapshot, { expectedRect } = {}) {
  if (snapshot?.nestedBackdropsClear !== true) {
    return { eligible: false, reasons: ["a nested top-layer ::backdrop may paint outside the crop"] };
  }
  return paintInsideFractionalBox({ ...snapshot, backdropClear: true }, { expectedRect, placementWhole: true, name: "sheet", edges: ["left", "top", "right"] });
}

/**
 * A141's check for a box some of whose edges may be fractional: the measured edges are proved first, then the named
 * ones are rounded outwards for A141's whole-pixel test of the same box. Nothing may paint outside the real edges.
 */
function paintInsideFractionalBox(snapshot, { expectedRect, placementWhole, name, edges }) {
  const rect = snapshot?.rect;
  if (!finiteRect(rect) || !finiteBox(expectedRect) ||
      [[rect.left, expectedRect.x], [rect.top, expectedRect.y], [rect.right, expectedRect.x + expectedRect.width],
        [rect.bottom, expectedRect.y + expectedRect.height]].some(([a, b]) => Math.abs(a - b) > SCREENSHOT_INT_EPS)) {
    return { eligible: false, reasons: [`${name} border rect is invalid or drifted between measure and paint inspection`] };
  }
  const whole = { ...rect };
  for (const edge of edges) whole[edge] = ["left", "top"].includes(edge) ? Math.floor(rect[edge]) : Math.ceil(rect[edge]);
  const result = evaluateZeroMarginPaint({ ...snapshot, rect: whole }, {
    expectedRect: { x: whole.left, y: whole.top, width: whole.right - whole.left, height: whole.bottom - whole.top },
    placementWhole,
  });
  const outside = (snapshot.descendants ?? []).filter(d => d?.paints && finiteRect(d.paintedRect) &&
    (d.paintedRect.left < rect.left - ZERO_MARGIN_EPS || d.paintedRect.right > rect.right + ZERO_MARGIN_EPS ||
      d.paintedRect.top < rect.top - ZERO_MARGIN_EPS || d.paintedRect.bottom > rect.bottom + ZERO_MARGIN_EPS))
    .map(d => `${d.label} paints outside the ${name}'s border box`);
  const reasons = [...result.reasons, ...outside];
  return { eligible: reasons.length === 0, reasons };
}

/** Whether a box's right or bottom edge is between two CSS pixels, so A141's whole-pixel crop cannot take it. */
export const hasPartEdge = rect => !isExactInteger(rect.x + rect.width) || !isExactInteger(rect.y + rect.height);

/** A237: A141 for an open anchored card, whose right and bottom edges may be fractional. Every other condition stays. */
export const evaluateCardPaint = (snapshot, { expectedRect, placementWhole } = {}) => finiteBox(expectedRect) && hasPartEdge(expectedRect) ?
  paintInsideFractionalBox(snapshot, { expectedRect, placementWhole, name: "card", edges: ["right", "bottom"] }) :
  evaluateZeroMarginPaint(snapshot, { expectedRect, placementWhole });

/** A237: a fractional box is cropped at its edges only if both sides have it to the last decimal. Whole boxes are A141's. */
export const sameCardBox = (v138, kit) => (!hasPartEdge(v138) && !hasPartEdge(kit)) ||
  ["x", "y", "width", "height"].every(key => v138[key] === kit[key]);

/** Whether a sheet's top edge is on a whole CSS pixel, as A168's crop takes it. */
export const hasWholeTop = rect => isExactInteger(rect.y);

/**
 * The device row a sheet with a fractional top is cropped from (A210). Chromium draws the edge at the top rounded to a
 * whole CSS pixel, then scaled: 807.59375 is 808 at DPR 1 and 1616 at DPR 2. Where that is between two device rows
 * (only at DPR 1.25 and 1.5) it is the first row wholly inside the sheet, so the page behind is never mixed in.
 */
export const sheetTopRow = (top, dpr) => Math.ceil(Math.round(top) * dpr);

/** A215: what the crop of a live sheet leaves out above its first row, named per capture; null when nothing is. */
export const sheetCropNote = (top, dpr) => !isExactInteger(top) && !Number.isInteger(Math.round(top) * dpr) ?
  "1 mixed row above the crop left out" : null;

const opaqueRgb = color => /^rgb\((\d+), (\d+), (\d+)\)$/.exec(color ?? "")?.slice(1).map(Number) ?? null;

/**
 * Proves one edge of a crop in a screenshot: the outermost line kept (a row for top and bottom, a column for right) is
 * the element's border and the next line out is not, so the crop can neither take in the page behind nor lose the
 * border. `edge` is the device position the edge is drawn at; a line it only part covers is left out. Where the border
 * covers only part of the outermost line, that line must be exactly its mix with the element's fill. The corners are
 * not read: the other borders and their fractions are drawn there. Returns the outermost line.
 */
function proveBorderLine(png, { side, edge, dpr, border, name, line: lineName }) {
  const color = opaqueRgb(border?.color);
  const width = parseFloat(border?.width);
  if (!color || border.style !== "solid" || !(width > 0)) {
    throw new Error(`${name} has no solid opaque ${side} border to check its ${lineName} against`);
  }
  const inward = side === "top" ? 1 : -1;
  const line = side === "top" ? Math.ceil(edge) : Math.floor(edge) - 1;
  const thick = Math.max(1, width * dpr);
  const covered = Math.min(1, side === "top" ? edge + thick - line : line + 1 - (edge - thick));
  const fill = opaqueRgb(border.fill);
  if (covered < 1 && !fill) throw new Error(`${name}'s ${side} border is mixed with a fill that is not opaque`);
  const mixed = covered < 1 ? color.map((value, channel) => value * covered + fill[channel] * (1 - covered)) : color;
  const corner = Math.ceil(dpr) + 1;
  const column = side === "right";
  const [lines, length] = column ? [png.width, png.height] : [png.height, png.width];
  const lineIs = (at, expected, end) => {
    for (let i = corner; i < end - corner; i++) {
      const o = (column ? i * png.width + at : at * png.width + i) * 4;
      // The browser writes whole shades, so a mix is one of its two neighbours; a plain border is exact.
      if (expected.some((value, channel) => ![Math.floor(value), Math.ceil(value)].includes(png.data[o + channel]))) return false;
    }
    return end > 2 * corner;
  };
  return { line, lines, length, lineIs, color, mixed, outer: line - inward };
}

/**
 * A210: a sheet with a fractional top, cut from a screenshot that starts at the screen's top. The first row must be the
 * sheet's top border and the row above must not (proveBorderLine).
 */
export function cropSheetRows(bytes, { top, dpr, border }) {
  const png = decodePng(bytes);
  const proof = proveBorderLine(png, { side: "top", edge: Math.round(top) * dpr, dpr, border, name: "Live sheet", line: "first cropped row" });
  const start = proof.line;
  if (start >= proof.lines || !proof.lineIs(start, proof.mixed, png.width)) {
    throw new Error(`Live sheet's first cropped row (device pixel ${start}) is not its top border`);
  }
  if (start > 0 && [proof.color, proof.mixed].some(expected => proof.lineIs(proof.outer, expected, png.width))) {
    throw new Error(`Live sheet's top border starts above its first cropped row (device pixel ${start})`);
  }
  const out = new PNG({ width: png.width, height: png.height - start });
  png.data.copy(out.data, 0, start * png.width * 4);
  return PNG.sync.write(out);
}

/** The device positions, from the card's whole-pixel corner, its right and bottom edges are drawn at (as A210's top). */
const cardEdges = (rect, dpr) => ({
  right: (Math.round(rect.x + rect.width) - rect.x) * dpr, bottom: (Math.round(rect.y + rect.height) - rect.y) * dpr,
});

/** A237: what the crop of an anchored card with a fractional edge leaves out, named per capture; null when nothing is. */
export function cardCropNote(rect, dpr) {
  if (!hasPartEdge(rect)) return null;
  const { right, bottom } = cardEdges(rect, dpr);
  const notes = [
    ...(isExactInteger(bottom) ? [] : ["1 mixed row below the crop left out"]),
    ...(isExactInteger(right) ? [] : ["1 mixed column right of the crop left out"]),
  ];
  return notes.join("; ") || null;
}

/**
 * A237: an anchored card with a fractional right or bottom edge, cut from a screenshot that starts at the card's corner
 * and reaches past both edges. The last row and column must be the card's own border and the next ones must not.
 */
export function cropCardEdges(bytes, { rect, dpr, borders }) {
  const png = decodePng(bytes);
  const edges = cardEdges(rect, dpr);
  const prove = (side, line) => proveBorderLine(png, { side, edge: edges[side], dpr, border: borders?.[side], name: "Card", line });
  const bottom = prove("bottom", "last cropped row");
  const right = prove("right", "last cropped column");
  const size = { bottom: bottom.line + 1, right: right.line + 1 };
  for (const [side, proof, end, what] of [["bottom", bottom, size.right, "row"], ["right", right, size.bottom, "column"]]) {
    if (proof.line >= proof.lines || !proof.lineIs(proof.line, proof.mixed, Math.min(end, proof.length))) {
      throw new Error(`Card's last cropped ${what} (device pixel ${proof.line}) is not its ${side} border`);
    }
    if (proof.outer < proof.lines && [proof.color, proof.mixed].some(expected => proof.lineIs(proof.outer, expected, Math.min(end, proof.length)))) {
      throw new Error(`Card's ${side} border goes on past its last cropped ${what} (device pixel ${proof.line})`);
    }
  }
  const out = new PNG({ width: size.right, height: size.bottom });
  for (let y = 0; y < size.bottom; y++) png.data.copy(out.data, y * size.right * 4, y * png.width * 4, (y * png.width + size.right) * 4);
  return PNG.sync.write(out);
}

/**
 * A237: where both sides go when the viewport limits the kit's card short of the whole-pixel point the tool wants: per
 * limited axis the next whole position inside the limit the kit stopped at. Null when nothing was limited, or when
 * v1.38's card stood outside that limit before the tool moved it: then the kit's own limit differs, and that must fail.
 */
export function positionInsideLimit({ wish, got, natural, step }) {
  const moved = {};
  for (const axis of ["x", "y"]) {
    const limit = got[axis];
    if (Math.abs(limit - wish[axis]) <= 1e-3) continue;
    const upper = limit < wish[axis];
    if (upper ? natural[axis] > limit + 1e-3 : natural[axis] < limit - 1e-3) return null;
    moved[axis] = { wish: wish[axis], limit, position: (upper ? Math.floor(limit / step) : Math.ceil(limit / step)) * step };
  }
  return Object.keys(moved).length ? moved : null;
}

/** A168: the scrim behind both sheets, compared by computed value; a missing value is a difference. */
export function compareBackdrops(v138, kit) {
  return ["display", "background-color", "background-image", "opacity", "filter", "backdrop-filter", "box-shadow",
    "outline-style", "content", "border-width", "border-image-source"].flatMap(property => {
    const [a, b] = [v138?.[property], kit?.[property]];
    return typeof a === "string" && a && typeof b === "string" && b && valuesEqual(property, a, b) ? [] :
      [{ part: "::backdrop", property, v138: a ?? null, kit: b ?? null }];
  });
}

/** Picks crop margin 0 iff a capture opened a live v138Open popover, both sides pass A141 and a fractional box is the same (A237); otherwise MARGIN (4). */
export function chooseCropMargin({ openedViaTrigger, v138ZeroMargin, kitZeroMargin, sameBox = true }) {
  return sameBox && openedViaTrigger === true && v138ZeroMargin?.eligible === true && kitZeroMargin?.eligible === true ? 0 : MARGIN;
}

/** Parses a positive non-zero crop size string "WxH" with safe-integer dimensions, or null. */
function parseCropSize(size) {
  if (typeof size !== "string") return null;
  const m = /^([1-9]\d*)x([1-9]\d*)$/.exec(size);
  if (!m) return null;
  const w = Number(m[1]);
  const h = Number(m[2]);
  if (!Number.isSafeInteger(w) || !Number.isSafeInteger(h) || !Number.isSafeInteger(w * h)) return null;
  return [w, h];
}

/** Union total pixel count and minimum non-overlap changed pixel count for two crops, or null if invalid. */
function cropPixelBounds(pixels) {
  const a = parseCropSize(pixels?.v138Size);
  const b = parseCropSize(pixels?.kitSize);
  if (!a || !b) return null;
  const maxW = Math.max(a[0], b[0]);
  const maxH = Math.max(a[1], b[1]);
  const total = maxW * maxH;
  if (!Number.isSafeInteger(total) || total <= 0) return null;
  const overlap = Math.min(a[0], b[0]) * Math.min(a[1], b[1]);
  return { total, nonOverlap: total - overlap };
}

/** Total pixel count of a capture crop (the max union width x height used by diffImages), or 0 if unreadable. */
export function cropTotalPixels(pixels) {
  return cropPixelBounds(pixels)?.total ?? 0;
}

const isFractionalMatrixDpr = dpr => typeof dpr === "number" && Number.isFinite(dpr) && DPRS.includes(dpr) && !Number.isInteger(dpr);
const isIntegerMatrixDpr = dpr => typeof dpr === "number" && Number.isFinite(dpr) && DPRS.includes(dpr) && Number.isInteger(dpr);

const tupleKey = (part, property) => JSON.stringify([part, property]);
const DIFF_KEYS = new Set(["part", "property", "v138", "kit"]);
const RECT_DELTA_KEYS = new Set(["part", "property", "v138", "kit", "delta"]);
const VALUE_ALLOWED_KEYS = new Set(["part", "property", "v138", "kit", "ruling"]);
const RECT_ALLOWED_KEYS = new Set(["part", "property", "v138", "kit", "delta", "ruling"]);

/** True when every own key of obj is a string enumerable plain data property (no symbols, hidden keys, or getters). */
function hasPlainOwnData(obj) {
  if (!plain(obj)) return false;
  for (const key of Reflect.ownKeys(obj)) {
    if (typeof key !== "string") return false;
    const desc = Object.getOwnPropertyDescriptor(obj, key);
    if (!desc || !("value" in desc) || !desc.enumerable) return false;
  }
  return true;
}

const hasOnlyKeys = (obj, allowedKeys) => hasPlainOwnData(obj) && Object.keys(obj).every(key => allowedKeys.has(key));
const isScalarDiffValue = value => typeof value === "string" || (typeof value === "number" && Number.isFinite(value));
// Value-only allowances for A117 #4 are restricted to the exact measured style/font properties on non-reserved parts
// (never rect geometry x/y/width/height, reserved input facts, missing DOM parts, or synthetic markers; a8.1).
const isEligibleValuePart = part =>
  typeof part === "string" && Boolean(part.trim()) && !RESERVED_PARTS.includes(part.toLowerCase());
const isValueDifferenceProperty = prop => typeof prop === "string" && VALUE_ONLY_PROPERTIES.has(prop);

/** Plain non-mixed A59(a) rectDelta declaration (rejects accessors and mixed value/pixel/shift/named keys). */
function isPlainRectDeltaEntry(entry) {
  if (!hasPlainOwnData(entry) || !Object.keys(entry).every(k => ALLOW_KEYS.includes(k))) return false;
  if ("v138" in entry || "kit" in entry || "pixels" in entry || "shift" in entry || "kind" in entry || "scope" in entry) return false;
  if (typeof entry.ruling !== "string" || !entry.ruling.trim()) return false;
  if (!isEligibleValuePart(entry.part) || !RECT_PROPERTIES.includes(entry.property)) return false;
  return typeof entry.rectDelta === "number" && Number.isFinite(entry.rectDelta) && entry.rectDelta !== 0;
}

/** Plain non-mixed A54 shift declaration (rejects accessors, invalid shifts, and mixed value/pixel/rectDelta/named keys). */
function isPlainShiftEntry(entry) {
  if (!hasPlainOwnData(entry) || !Object.keys(entry).every(k => ALLOW_KEYS.includes(k))) return false;
  if ("part" in entry || "property" in entry || "v138" in entry || "kit" in entry || "pixels" in entry || "rectDelta" in entry || "kind" in entry || "scope" in entry) return false;
  if (typeof entry.ruling !== "string" || !entry.ruling.trim()) return false;
  return !parseShift(entry.shift).error;
}

/**
 * Classifies and snapshots an allow-list entry by own-key presence and recursive plain-data descriptors BEFORE any
 * scope lookup. Returns `{ kind, entry }` where `entry` is a frozen plain-data snapshot (or `null` when invalid).
 * Never invokes getters (top-level or nested) and never throws on revoked proxies or exotic objects (a4.1, a5.3).
 */
function classifyAllowEntry(rawEntry, spec) {
  let snap;
  try {
    if (!plain(rawEntry)) return { kind: "invalid", entry: null };
    snap = snapshotPlainData(rawEntry, "allow");
  } catch {
    return { kind: "invalid", entry: null };
  }
  if (!Object.keys(snap).every(k => ALLOW_KEYS.includes(k))) return { kind: "invalid", entry: null };
  if (typeof snap.ruling !== "string" || !snap.ruling.trim()) return { kind: "invalid", entry: null };
  const hasPixels = Object.hasOwn(snap, "pixels");
  const hasRectDelta = Object.hasOwn(snap, "rectDelta");
  const hasShift = Object.hasOwn(snap, "shift");
  const hasKind = Object.hasOwn(snap, "kind");
  const hasValueKeys = Object.hasOwn(snap, "part") || Object.hasOwn(snap, "property") || Object.hasOwn(snap, "v138") || Object.hasOwn(snap, "kit");
  const hasScope = Object.hasOwn(snap, "scope");
  if (hasKind) {
    if ((snap.kind !== "named" && snap.kind !== "not-comparable") || hasPixels || hasRectDelta || hasShift || hasValueKeys) {
      return { kind: "invalid", entry: null };
    }
    if (hasScope && (!plain(snap.scope) || !Object.keys(snap.scope).every(k => SCOPE_KEYS.includes(k) && Array.isArray(snap.scope[k])))) {
      return { kind: "invalid", entry: null };
    }
    if (snap.kind === "not-comparable") {
      if (notComparableEntryProblem(snap, { spec }) !== null) return { kind: "invalid", entry: null };
      return { kind: "not-comparable", entry: snap };
    }
    if (Object.hasOwn(snap, "reason")) return { kind: "invalid", entry: null };
    return { kind: "named", entry: snap };
  }
  if (Object.hasOwn(snap, "reason")) return { kind: "invalid", entry: null };
  if (hasScope) return { kind: "invalid", entry: null };
  if (hasPixels) {
    if (hasRectDelta || hasShift || hasValueKeys) return { kind: "invalid", entry: null };
    if (snap.pixels !== true && snap.pixels !== null) {
      if (!plain(snap.pixels) || !Object.values(snap.pixels).every(pin => plain(pin) && (
        !Object.hasOwn(pin, "byRunnerClass") || byRunnerClassPinProblem(pin) === null
      ) && (
        !Object.hasOwn(pin, "orZero") ||
        (snap.removalTrigger === "permanent" && singlePixelPinProblem(pin, { allowOrZero: true }) === null)
      ))) {
        return { kind: "invalid", entry: null };
      }
    }
    return { kind: "pixels", entry: snap };
  }
  if (hasShift) {
    if (hasRectDelta || hasValueKeys) return { kind: "invalid", entry: null };
    return isPlainShiftEntry(snap) ? { kind: "shift", entry: snap } : { kind: "invalid", entry: null };
  }
  if (hasRectDelta) {
    return isPlainRectDeltaEntry(snap) ? { kind: "rectDelta", entry: snap } : { kind: "invalid", entry: null };
  }
  return { kind: "value", entry: snap };
}

/**
 * Snapshots the allow-list array container once via guarded own-property descriptors before classifying any element,
 * rejecting Proxy containers (with zero traps invoked), sparse arrays, and non-plain arrays (a5.1, a6.1, a6.2).
 */
function snapshotAllowEntries(allow, problems, spec = null) {
  let len;
  let slotDescs;
  try {
    if (spec !== null) {
      if (!plain(spec)) throw new Refusal("Invalid component");
      const desc = Object.getOwnPropertyDescriptor(spec, "states");
      if (!desc?.enumerable || !plain(desc.value)) throw new Refusal("Invalid states");
      spec = { states: snapshotPlainData(desc.value, "states") };
    }
  } catch {
    problems.push("Invalid component states");
    return [];
  }
  try {
    if (types.isProxy(allow) || !Array.isArray(allow) || Object.getPrototypeOf(allow) !== Array.prototype) {
      problems.push("Invalid allow-list container");
      return [];
    }
    const lenDesc = Object.getOwnPropertyDescriptor(allow, "length");
    if (!lenDesc || !("value" in lenDesc) || typeof lenDesc.value !== "number" ||
      !Number.isInteger(lenDesc.value) || lenDesc.value < 0 || lenDesc.value > 0xffffffff) {
      problems.push("Invalid allow-list container");
      return [];
    }
    len = lenDesc.value;
    let indexCount = 0;
    for (const key of Reflect.ownKeys(allow)) {
      if (key === "length") continue;
      if (typeof key !== "string" || !isArrayIndex(key) || Number(key) >= len) {
        problems.push("Invalid allow-list container");
        return [];
      }
      indexCount += 1;
    }
    if (indexCount !== len) {
      problems.push("Invalid allow-list container");
      return [];
    }
    slotDescs = new Array(len);
    for (let i = 0; i < len; i++) {
      slotDescs[i] = Object.getOwnPropertyDescriptor(allow, String(i));
    }
  } catch {
    problems.push("Invalid allow-list container");
    return [];
  }
  const classified = [];
  for (let i = 0; i < len; i++) {
    const desc = slotDescs[i];
    const item = desc && "value" in desc && desc.enumerable ? classifyAllowEntry(desc.value, spec) : { kind: "invalid", entry: null };
    classified.push(item);
    if (item.kind === "invalid") problems.push(`Invalid allow-list entry at index ${i}`);
  }
  return classified;
}

/** Validates equal-rectangle evidence when rectsAllowed is not true (shared by isRasterOnly, A54 shift, and previousSummaryProblem, a5.4). */
function equalRectsEvidenceProblem(item) {
  if (!plain(item.facts)) return "facts is missing or invalid";
  if (item.facts.rectsEqual !== true) return "facts.rectsEqual must be true when rectsAllowed is not true";
  if (item.rectDeltas !== undefined && (!Array.isArray(item.rectDeltas) || item.rectDeltas.length > 0)) {
    return "rectDeltas must be empty when rectsAllowed is not true";
  }
  if (item.facts.rectDifferences !== undefined && (!Array.isArray(item.facts.rectDifferences) || item.facts.rectDifferences.length > 0)) {
    return "facts.rectDifferences must be empty when rectsEqual is true";
  }
  return null;
}

/**
 * Resolves exact A117 #4 ruled value-only entries for a list of value differences on one capture.
 * Returns { indices, allowed } when every difference has a matching exact A-number ruled value-only entry, else null.
 */
function resolveExactRuledValues(differences, allow, kinds, capture, ruledRects = []) {
  const indices = [];
  const allowed = [];
  for (const difference of differences) {
    if (!hasOnlyKeys(difference, DIFF_KEYS)) return null;
    const dimension = ["width", "height"].includes(difference.property) && ruledRects.some(r =>
      r.part === difference.part && r.property === difference.property &&
      r.v138 === difference.v138 && r.kit === difference.kit && r.delta === r.kit - r.v138);
    const index = allow.findIndex((entry, i) => kinds[i] === "value" && applies(entry, capture) &&
      (dimension ? /\bA124\b/.test(entry.ruling) && entry.v138 === difference.v138 &&
        entry.kit === difference.kit && valueMatches(entry, difference) : isExactRuledValueEntry(entry, difference)));
    if (index < 0) return null;
    indices.push(index);
    allowed.push({ ...difference, ruling: allow[index].ruling });
  }
  return { indices, allowed };
}

/**
 * Analyst A117 #4: true only when an allow-list entry is a plain-data, non-mixed ruled value-only allowance naming
 * exact part, non-rect property, both v138 and kit values, and an Analyst A-number (used for A48 / D-076 / A54 gates only).
 */
function isExactRuledValueEntry(entry, difference) {
  if (!hasPlainOwnData(entry) || !Object.keys(entry).every(k => ALLOW_KEYS.includes(k))) return false;
  if ("pixels" in entry || isRectDeltaEntry(entry) || isShiftEntry(entry) || isNamedEntry(entry) || "kind" in entry || "scope" in entry) return false;
  if (typeof entry.ruling !== "string" || !extractRulings(entry.ruling).length) return false;
  if (!isEligibleValuePart(entry.part) || !isValueDifferenceProperty(entry.property)) return false;
  if (!isScalarDiffValue(entry.v138) || !isScalarDiffValue(entry.kit) || entry.v138 === entry.kit) return false;
  if (entry.property === "font-face" && (String(entry.v138).startsWith("system font") || String(entry.kit).startsWith("system font"))) return false;
  if (difference === undefined) return true;
  if (!hasOnlyKeys(difference, DIFF_KEYS)) return false;
  return entry.part === difference.part && entry.property === difference.property && entry.v138 === difference.v138 && entry.kit === difference.kit;
}

/**
 * Validates A117 #4 ruled value-only differences on a capture (for A48 / D-076 / A54 gates only).
 * Returns null when either zero value differences exist (with facts.valuesEqual === true and empty allowed), or every
 * value difference is covered 1-to-1 by an exact A-number ruled value-only allowance naming part, non-rect property, v138, kit.
 */
function ruledValueDifferencesProblem(item) {
  if (!plain(item.facts)) return "facts is missing or invalid";
  const diffs = item.differences === undefined ? [] : item.differences;
  if (!Array.isArray(diffs)) return "differences must be an array";
  if (item.facts.valuesEqual !== (diffs.length === 0)) return "facts.valuesEqual contradicts differences";
  if (item.unexpected !== undefined && (!Array.isArray(item.unexpected) || item.unexpected.length > 0)) {
    return "unexpected must be empty";
  }
  const allowed = item.allowed === undefined ? [] : item.allowed;
  if (!Array.isArray(allowed)) return "allowed must be an array";
  if (diffs.length === 0) {
    if (allowed.length > 0) return "allowed must be empty when there are no value differences";
    return null;
  }
  const diffByKey = new Map();
  for (const d of diffs) {
    if (!hasOnlyKeys(d, DIFF_KEYS)) return "differences entries must be plain { part, property, v138, kit } objects";
    const { part, property, v138, kit } = d;
    if (!isEligibleValuePart(part) || !isValueDifferenceProperty(property)) {
      return "differences entries must name an eligible part and measured value-only property";
    }
    if (!isScalarDiffValue(v138) || !isScalarDiffValue(kit) || v138 === kit) {
      return `differences entry ${part}.${property} must have distinct scalar v138 and kit values`;
    }
    if (property === "font-face" && (String(v138).startsWith("system font") || String(kit).startsWith("system font"))) {
      return `differences entry ${part}.${property} cannot ignore a system font difference`;
    }
    const key = tupleKey(part, property);
    if (diffByKey.has(key)) return `differences duplicates ${part}.${property}`;
    diffByKey.set(key, { part, property, v138, kit });
  }
  if (!allowed.length) return "allowed must list the ruled value-only allowances covering differences";
  const seenAllowed = new Set();
  for (const a of allowed) {
    if (!hasOnlyKeys(a, VALUE_ALLOWED_KEYS)) return "allowed entries must be plain value-only { part, property, v138, kit, ruling } objects";
    const { ruling, part, property, v138, kit } = a;
    if (typeof part !== "string" || !part || typeof property !== "string" || !property) {
      return "allowed entries must name part and property";
    }
    if (part === "crop" && property === "pixels") return "raster-only capture cannot carry a pixel pin";
    if (part === "crop" && property === "shift") return "allowed cannot carry a shift entry here";
    if (!isEligibleValuePart(part) || !isValueDifferenceProperty(property)) return `allowed entry ${part}.${property} is not a value-only allowance`;
    if (typeof ruling !== "string" || !extractRulings(ruling).length) {
      return `allowed entry ${part}.${property} ruling must cite an Analyst A-number`;
    }
    const key = tupleKey(part, property);
    if (seenAllowed.has(key)) return `allowed duplicates ${part}.${property}`;
    const d = diffByKey.get(key);
    if (!d || v138 !== d.v138 || kit !== d.kit) {
      return `allowed entry ${part}.${property} does not match differences`;
    }
    seenAllowed.add(key);
  }
  if (seenAllowed.size !== diffByKey.size) return "allowed does not cover every value difference";
  return null;
}

/** Validates A59(a) declared rect-delta evidence (exact endpoints, bidirectional diffs/rectDeltas/allowed parity, plus A117 #4 ruled value-only allowances). */
function rectDeltaEvidenceProblem(item) {
  if (!plain(item.facts)) return "facts is missing or invalid";
  if (item.facts.rectsEqual !== false) return "facts.rectsEqual must be false when rectsAllowed is true";
  if (!Array.isArray(item.facts.rectDifferences) || !item.facts.rectDifferences.length) {
    return "facts.rectDifferences must be non-empty when rectsAllowed is true";
  }
  const factParts = new Set();
  for (const part of item.facts.rectDifferences) {
    if (!isEligibleValuePart(part)) return "facts.rectDifferences must contain eligible non-reserved part names";
    if (factParts.has(part)) return `facts.rectDifferences duplicates part ${part}`;
    factParts.add(part);
  }
  if (!Array.isArray(item.rectDeltas) || !item.rectDeltas.length) {
    return "rectDeltas must be non-empty when rectsAllowed is true";
  }
  const deltaByKey = new Map();
  const whByKey = new Map();
  const deltaParts = new Set();
  for (const rd of item.rectDeltas) {
    if (!hasOnlyKeys(rd, RECT_DELTA_KEYS)) return "rectDeltas entries must be plain { part, property, v138, kit, delta } objects";
    if (!isEligibleValuePart(rd.part)) return "rectDeltas entry has missing or reserved part";
    if (!RECT_PROPERTIES.includes(rd.property)) return `rectDeltas entry has invalid property ${rd.property}`;
    if (typeof rd.v138 !== "number" || !Number.isFinite(rd.v138) || typeof rd.kit !== "number" || !Number.isFinite(rd.kit)) {
      return "rectDeltas entries must include finite v138 and kit endpoints";
    }
    if (typeof rd.delta !== "number" || !Number.isFinite(rd.delta) || rd.delta === 0) {
      return "rectDeltas entries must include a non-zero finite delta";
    }
    if (rd.kit - rd.v138 !== rd.delta) {
      return `rectDeltas entry ${rd.part}.${rd.property} delta contradicts v138/kit endpoints`;
    }
    const key = tupleKey(rd.part, rd.property);
    if (deltaByKey.has(key)) return `rectDeltas duplicates ${rd.part}.${rd.property}`;
    deltaByKey.set(key, rd);
    deltaParts.add(rd.part);
    if (rd.property === "width" || rd.property === "height") whByKey.set(key, rd);
  }
  if (deltaParts.size !== factParts.size || [...deltaParts].some(part => !factParts.has(part))) {
    return "facts.rectDifferences does not match rectDeltas parts";
  }
  const diffs = item.differences === undefined ? [] : item.differences;
  if (!Array.isArray(diffs)) return "differences must be an array";
  if (item.facts.valuesEqual !== (diffs.length === 0)) return "facts.valuesEqual contradicts differences";
  const seenWhDiffKeys = new Set();
  const extraValueDiffs = new Map();
  for (const d of diffs) {
    if (!hasOnlyKeys(d, DIFF_KEYS)) return "differences entries must be plain { part, property, v138, kit } objects";
    const { part, property, v138, kit } = d;
    if (typeof part !== "string" || !part || typeof property !== "string" || !property) {
      return "differences entries must name valid part and property";
    }
    const key = tupleKey(part, property);
    if (whByKey.has(key)) {
      if (seenWhDiffKeys.has(key)) return `differences duplicates ${part}.${property}`;
      seenWhDiffKeys.add(key);
      const rd = whByKey.get(key);
      if (v138 !== rd.v138 || kit !== rd.kit) {
        return `differences entry ${part}.${property} does not match rectDeltas`;
      }
    } else {
      if (!isEligibleValuePart(part) || !isValueDifferenceProperty(property)) {
        return `differences entry ${part}.${property} is not a declared width/height rectDelta or measured value-only property on an eligible part`;
      }
      if (!isScalarDiffValue(v138) || !isScalarDiffValue(kit) || v138 === kit) {
        return `differences entry ${part}.${property} must have distinct scalar v138 and kit values`;
      }
      if (property === "font-face" && (String(v138).startsWith("system font") || String(kit).startsWith("system font"))) {
        return `differences entry ${part}.${property} cannot ignore a system font difference`;
      }
      if (extraValueDiffs.has(key)) return `differences duplicates ${part}.${property}`;
      extraValueDiffs.set(key, { part, property, v138, kit });
    }
  }
  if (seenWhDiffKeys.size !== whByKey.size) return "differences must match width/height rectDeltas 1-to-1";
  if (!Array.isArray(item.allowed) || !item.allowed.length) {
    return "allowed must list the declared rect deltas";
  }
  const rectAllowedKeys = new Set();
  const valueAllowedKeys = new Set();
  const extraValueAllowedKeys = new Set();
  for (const a of item.allowed) {
    if (!hasPlainOwnData(a)) return "allowed entries must be plain data objects";
    const { ruling, part, property, v138, kit } = a;
    if (typeof ruling !== "string" || !ruling.trim()) return "allowed entries must name a ruling";
    if (typeof part !== "string" || !part || typeof property !== "string" || !property) {
      return "allowed entries must name part and property";
    }
    if (part === "crop" && property === "pixels") {
      return "raster-only capture cannot carry a pixel pin";
    }
    if (part === "crop" && property === "shift") {
      return "raster-only capture cannot carry a shift entry";
    }
    if (property.startsWith("rect.")) {
      if (!hasOnlyKeys(a, RECT_ALLOWED_KEYS)) return `allowed entry ${part}.${property} has unexpected or mixed keys`;
      const prop = property.slice("rect.".length);
      if (!RECT_PROPERTIES.includes(prop)) return `allowed entry has invalid rect property ${property}`;
      const key = tupleKey(part, prop);
      if (rectAllowedKeys.has(key)) return `allowed duplicates ${part}.${property}`;
      const rd = deltaByKey.get(key);
      if (!rd || v138 !== rd.v138 || kit !== rd.kit || a.delta !== rd.delta) {
        return `allowed entry ${part}.${property} does not match rectDeltas`;
      }
      rectAllowedKeys.add(key);
    } else if (whByKey.has(tupleKey(part, property))) {
      if (!hasOnlyKeys(a, VALUE_ALLOWED_KEYS)) return `allowed entry ${part}.${property} has unexpected or mixed keys`;
      const key = tupleKey(part, property);
      if (valueAllowedKeys.has(key)) return `allowed duplicates ${part}.${property}`;
      const rd = whByKey.get(key);
      if (v138 !== rd.v138 || kit !== rd.kit) {
        return `allowed entry ${part}.${property} does not match differences`;
      }
      valueAllowedKeys.add(key);
    } else if (extraValueDiffs.has(tupleKey(part, property))) {
      if (!hasOnlyKeys(a, VALUE_ALLOWED_KEYS)) return `allowed entry ${part}.${property} has unexpected or mixed keys`;
      const key = tupleKey(part, property);
      if (!extractRulings(ruling).length) {
        return `allowed entry ${part}.${property} ruling must cite an Analyst A-number`;
      }
      if (extraValueAllowedKeys.has(key)) return `allowed duplicates ${part}.${property}`;
      const d = extraValueDiffs.get(key);
      if (v138 !== d.v138 || kit !== d.kit) {
        return `allowed entry ${part}.${property} does not match differences`;
      }
      extraValueAllowedKeys.add(key);
    } else {
      return `allowed entry ${part}.${property} is not a declared rect delta or ruled value difference`;
    }
  }
  if (rectAllowedKeys.size !== deltaByKey.size) return "allowed does not cover every rectDelta";
  if (valueAllowedKeys.size !== whByKey.size) return "allowed does not cover every width/height difference";
  if (extraValueAllowedKeys.size !== extraValueDiffs.size) return "allowed does not cover every ruled value difference";
  return null;
}

/**
 * Analyst A48 + A55.1 + A59(a) + A74 (D-076) + A117 #4: raster-only status. Passes only when ALL hold:
 * - Fractional matrix DPR (1.25, 1.5; A48 / A55.1 / A59a / A117 #4):
 *   (1) rectsEqual for every measured part and every value difference (if any) is covered by an exact A-number ruled
 *       value-only allowance (A117 #4), OR (A59a) rectsAllowed === true with exact declared rectDelta allowances
 *       covering every rectDelta and matching width/height difference (plus any A117 #4 ruled value-only allowances);
 *   (2) changed pixels > 0, >= non-overlap area, valid maxChannelDelta in 1..255 (255 when non-overlap > 0),
 *       <= 1 % of capture, AND (unless declared scrollLayer: true per A55.1) <= 2,000 px.
 * - Integer matrix DPR (1, 2; A74 / D-076 / A117 #4):
 *   (1) rectsEqual for every measured part (rectsAllowed never applies) and every value difference (if any) is covered
 *       by an exact A-number ruled value-only allowance (A117 #4);
 *   (2) same crop size (nonOverlap === 0), changed pixels > 0, and every changed pixel differs by at most 1 on every
 *       channel (maxChannelDelta === 1; delta 2-3 stays an exact A26.2 pin);
 *   (3) changed pixels <= 1 % of capture AND <= 2,000 px (scrollLayer does not lift the 2,000 px cap at integer DPR).
 */
export function isRasterOnly(capture) {
  if (captureFailed(capture) || capture.notComparable) return false;
  const dpr = capture.profile?.dpr;
  const fractional = isFractionalMatrixDpr(dpr);
  const integer = isIntegerMatrixDpr(dpr);
  if (!fractional && !integer) return false;
  const diffs = capture.differences === undefined ? [] : capture.differences;
  if (!Array.isArray(diffs)) return false;
  if (integer) {
    if (capture.rectsAllowed === true) return false;
    if (equalRectsEvidenceProblem(capture)) return false;
    if (ruledValueDifferencesProblem(capture)) return false;
    const changed = capture.pixels?.changed ?? 0;
    const bounds = cropPixelBounds(capture.pixels);
    if (!bounds || bounds.nonOverlap !== 0 || !Number.isSafeInteger(changed) || changed <= 0) return false;
    const delta = capture.pixels?.maxChannelDelta;
    if (!Number.isInteger(delta) || delta !== 1) return false;
    if (BigInt(changed) * 100n > BigInt(bounds.total) * BigInt(RASTER_ONLY_MAX_PERCENT)) return false;
    return changed <= RASTER_ONLY_MAX_PIXELS;
  }
  if (capture.rectsAllowed === true) {
    if (capture.unexpected !== undefined && (!Array.isArray(capture.unexpected) || capture.unexpected.length > 0)) return false;
    if (rectDeltaEvidenceProblem(capture)) return false;
  } else {
    if (equalRectsEvidenceProblem(capture)) return false;
    if (ruledValueDifferencesProblem(capture)) return false;
  }
  const changed = capture.pixels?.changed ?? 0;
  const bounds = cropPixelBounds(capture.pixels);
  if (!bounds || !Number.isSafeInteger(changed) || changed <= 0 || changed < bounds.nonOverlap) return false;
  const delta = capture.pixels?.maxChannelDelta;
  if (!Number.isInteger(delta) || delta < 1 || delta > 255) return false;
  if (bounds.nonOverlap > 0 && delta !== 255) return false;
  if (BigInt(changed) * 100n > BigInt(bounds.total) * BigInt(RASTER_ONLY_MAX_PERCENT)) return false;
  return capture.scrollLayer === true ? true : changed <= RASTER_ONLY_MAX_PIXELS;
}

const captureFailed = c => c.error !== undefined;

// Keep the exception provenance in memory only. Serialized report metadata cannot exempt another run.
export class CropOverflow extends Error {
  #reference;
  constructor(side, info) {
    super(info.reason);
    if (side !== "v138" || info.overflow !== true || info.reason !== NOT_COMPARABLE_OVERFLOW) {
      throw new Error("Expected a v1.38 reference crop overflow");
    }
    this.#reference = true;
    this.reason = info.reason;
    this.side = side;
    this.clip = Object.freeze({ ...info.clip });
    this.viewport = Object.freeze({ ...info.viewport });
    Object.freeze(this);
  }
  static isReference(value) {
    return value !== null && typeof value === "object" && #reference in value;
  }
}

// A32.4 aborts before comparison. Only the initial capture and reference crop geometry can exist.
function referenceOverflow(c, images) {
  if (!CropOverflow.isReference(c.notComparable)) return false;
  const { reason, side, clip, viewport } = c.notComparable;
  return reason === NOT_COMPARABLE_OVERFLOW && side === "v138" && finiteBox(clip) &&
    [viewport?.width, viewport?.height].every(n => Number.isFinite(n) && n > 0) &&
    viewport.width === c.profile.width && cropBox(clip, viewport, 0).overflow &&
    Array.isArray(c.differences) && !c.differences.length && c.pixels?.changed === 0 &&
    Object.keys(c.pixels).length === 1 && !c.facts && !c.rectDeltas && !images?.has(c) &&
    !c.record?.kit && !c.record?.v138 && !c.pass &&
    (!c.status || c.status === NOT_COMPARABLE_OVERFLOW);
}

// A32.4 stops before any A54 comparison. Inspect the previous results before judge resets them.
function captureError(c) {
  if (c.error !== undefined) return String(c.error ?? "").trim() || "Capture failed without a diagnostic";
  if (c.notComparable && (c.shifted != null || Object.keys(c.shiftResults ?? {}).length ||
      c.shiftAttempts?.length || c.allowed?.some(d => d.property === "shift"))) {
    return "Reference crop overflow conflicts with earlier shift results";
  }
  if (c.notApplicable && hasComparison(c)) return "Not applicable capture carries comparison results";
  return null;
}

/**
 * Applies the allow-list to the captures. A capture passes when every value difference and any pixel difference
 * is allowed by an entry naming its ruling, or (A48/A55.1/A59a) qualifies as fractional-DPR raster-only. Crops
 * exceeding the viewport (A32.4) are reported apart as not comparable, never pass, and cannot be pinned. An entry
 * that matches nothing fails, as do zero comparable captures. Captures on profiles a state's pointer limit excludes
 * (A191) are not applicable: never a pass, and only options.spec can make them so.
 */
export function judge(captures, allow, statesRun, options = {}) {
  const images = options?.images;
  const runnerClass = options?.runnerClass ? runnerClassOf(options.runnerClass) : null;
  const used = new Set();
  const usedPins = new Set();
  const problems = [];
  const spec = options?.spec;
  const classified = snapshotAllowEntries(allow, problems, spec);
  // Never read a live component getter or Proxy while resolving a capture.
  const id = plain(spec) ? Object.getOwnPropertyDescriptor(spec, "id")?.value : undefined;
  const kinds = classified.map(item => item.kind);
  const safeAllow = classified.map(item => item.entry);
  const ownSize = new Map();
  const limits = pointerLimits(spec, problems, ownSize);
  for (const capture of captures) {
    delete capture.svgAA;
    const limit = limits.get(capture.state);
    const excluded = Boolean(limit) && limit.only !== pointerOf(capture.profile);
    if (excluded) capture.notApplicable = { ...limit };
    const error = captureError(capture) ?? (capture.notApplicable && !excluded ? "Unverified not applicable capture" : null);
    const overflow = capture.notComparable?.reason === NOT_COMPARABLE_OVERFLOW &&
      !error && referenceOverflow(capture, images);
    capture.unexpected = [];
    capture.allowed = [];
    capture.rasterOnly = false;
    capture.rectsAllowed = false;
    capture.shifted = null;
    capture.shiftAttempts = [];
    capture.shiftResults = {};
    if (error) {
      capture.error = error;
      delete capture.notComparable;
      delete capture.notApplicable;
      capture.status = "FAIL";
      capture.pass = false;
      continue;
    }
    if (excluded) {
      capture.status = NOT_APPLICABLE;
      capture.pass = false;
      continue;
    }
    const ncIndex = safeAllow.findIndex((entry, i) => kinds[i] === "not-comparable" && applies(entry, capture));
    if (ncIndex >= 0) {
      used.add(ncIndex);
      const ncEntry = safeAllow[ncIndex];
      capture.notComparable = {
        reason: ncEntry.reason,
        ...(ncEntry.id ? { id: ncEntry.id } : {}),
        ruling: ncEntry.ruling,
      };
      capture.status = ncEntry.reason;
      capture.pass = false;
      continue;
    }
    if (capture.notComparable) {
      // Only A32.4 reference overflow has independent evidence outside the current allow-list.
      if (!overflow) {
        delete capture.notComparable;
        capture.error = "Unverified not-comparable capture";
      }
      capture.status = overflow ? NOT_COMPARABLE_OVERFLOW : "FAIL";
      capture.pass = false;
      continue;
    }
    const matchedValues = [];
    for (const difference of capture.differences) {
      const index = safeAllow.findIndex((entry, i) => kinds[i] === "value" && applies(entry, capture) && valueMatches(entry, difference));
      if (index < 0) capture.unexpected.push(difference);
      else {
        matchedValues.push({ difference, index, key: tupleKey(difference.part, difference.property) });
        capture.allowed.push({ ...difference, ruling: safeAllow[index].ruling });
      }
    }
    let committedValueIndices = matchedValues.map(m => m.index);
    const svgKey = typeof id === "string" ? `${id}/${capture.state}/${profileName(capture.profile)}` : null;
    const list = options.svgAA ?? svgCaptures;
    if (svgKey && Object.hasOwn(list, svgKey)) {
      // D-082 replaces only the pixel pin. All underlying value rulings must still match exactly.
      try {
        const row = list[svgKey];
        const values = resolveExactRuledValues(capture.differences, safeAllow, kinds, capture, row.rectDeltas);
        if (!values || capture.unexpected.length) throw new Error("D-082 unruled value difference");
        const stats = checkSvgAA(svgKey, row, capture, images?.get(capture), runnerClass, options.readFixture);
        if (row.replaces !== undefined) {
          const name = profileName(capture.profile);
          const index = safeAllow.findIndex((entry, i) => kinds[i] === "pixels" && entry.id === row.replaces &&
            entry.state === capture.state && applies(entry, capture) && Object.hasOwn(entry.pixels ?? {}, name));
          if (index < 0 || typeof row.replaces !== "string" || !row.replaces) throw new Error("D-082 missing superseded pin");
          used.add(index);
          usedPins.add(`${index} ${name}`);
        }
        capture.allowed = values.allowed;
        for (const index of values.indices) used.add(index);
        capture.svgAA = stats;
        capture.pass = true;
        capture.status = "svg-aa-bounded";
      } catch (error) {
        capture.error = error.message;
        capture.pass = false;
        capture.status = "FAIL";
      }
      continue;
    }
    if (capture.pixels.changed === 0) {
      const zeroIndex = safeAllow.findIndex((entry, i) =>
        kinds[i] === "pixels" && entry.pixels && applies(entry, capture) && isZeroAllowedByRunnerClass(entry, capture, runnerClass));
      if (zeroIndex >= 0) {
        used.add(zeroIndex);
        usedPins.add(`${zeroIndex} ${profileName(capture.profile)}`);
        capture.allowed.push({
          part: "crop", property: "pixels", changed: 0, runnerClass, passAtZero: true, ruling: safeAllow[zeroIndex].ruling,
        });
      }
    } else if (capture.pixels.changed) {
      const index = safeAllow.findIndex((entry, i) => kinds[i] === "pixels" && entry.pixels && applies(entry, capture) && pixelMatches(entry, capture, runnerClass));
      const governedByRunnerClass = index < 0 && safeAllow.some((entry, i) =>
        kinds[i] === "pixels" && entry.pixels && applies(entry, capture) && hasRunnerClassPinForCapture(entry, capture));
      const difference = {
        part: "crop", property: "pixels", v138: capture.pixels.v138Size, kit: capture.pixels.kitSize, changed: capture.pixels.changed,
        ...(capture.pixels.v138Sha256 ? { v138Sha256: capture.pixels.v138Sha256 } : {}),
        ...(capture.pixels.kitSha256 ? { kitSha256: capture.pixels.kitSha256 } : {}),
        ...(capture.pixels.maxChannelDelta !== undefined ? { maxChannelDelta: capture.pixels.maxChannelDelta } : {}),
      };
      const shiftIndices = [];
      for (let i = 0; i < safeAllow.length; i++) {
        if (kinds[i] === "shift" && applies(safeAllow[i], capture)) shiftIndices.push(i);
      }
      if (shiftIndices.length > 0) {
        // A54: declared 1-device-pixel shift compare runs before pixel pins (a pin cannot bypass a shift declaration),
        // evaluates EVERY matching shift entry for this capture (never breaks early on the first pass), and never
        // falls through to A48. Always computes fresh from this call's PNG pair.
        const pair = images?.get(capture);
        const callShiftCache = new Map();
        const passedShifts = [];
        let allShiftsPassed = true;
        const resolvedValues = capture.unexpected.length === 0 ? resolveExactRuledValues(capture.differences, safeAllow, kinds, capture) : null;
        const cleanGeometry = capture.unexpected.length === 0 && Boolean(resolvedValues) &&
          equalRectsEvidenceProblem(capture) === null &&
          ruledValueDifferencesProblem({ ...capture, allowed: resolvedValues.allowed }) === null;
        for (const sIdx of shiftIndices) {
          const entry = safeAllow[sIdx];
          const parsedShift = parseShift(entry.shift);
          if (parsedShift.error) {
            allShiftsPassed = false;
            continue;
          }
          const { dx, dy } = parsedShift;
          const key = `${dx},${dy}`;
          let res = callShiftCache.get(key) ?? null;
          if (!res && pair?.v138 && pair?.kit) {
            res = diffShiftedImages(pair.v138, pair.kit, { dx, dy });
            callShiftCache.set(key, res);
            capture.shiftResults[key] = res;
          }
          const parsedSize = parseCropSize(capture.pixels.v138Size);
          const expectedOverlap = parsedSize ? Math.max(0, parsedSize[0] - Math.abs(dx)) * Math.max(0, parsedSize[1] - Math.abs(dy)) : 0;
          const attempt = {
            dx, dy, ruling: entry.ruling,
            unshiftedChanged: capture.pixels.changed,
            shiftedChanged: res ? res.changed : null,
            maxChannelDelta: res ? res.maxChannelDelta : null,
            comparedPixels: res ? res.comparedPixels : 0,
            sizeMismatch: res ? Boolean(res.sizeMismatch) : false,
            missingImages: !res,
            pass: false,
          };
          const exactZero = Number.isSafeInteger(capture.pixels.changed) && capture.pixels.changed > 0 &&
            Boolean(res) && !res.sizeMismatch && expectedOverlap > 0 && res.comparedPixels === expectedOverlap &&
            res.changed === 0 && res.maxChannelDelta === 0 &&
            res.v138Size === capture.pixels.v138Size && res.kitSize === capture.pixels.kitSize;
          if (cleanGeometry && exactZero) {
            attempt.pass = true;
            passedShifts.push({ sIdx, entry, dx, dy, comparedPixels: res.comparedPixels });
          } else {
            allShiftsPassed = false;
          }
          capture.shiftAttempts.push(attempt);
        }
        if (allShiftsPassed && passedShifts.length === shiftIndices.length) {
          capture.allowed = [...resolvedValues.allowed];
          committedValueIndices = resolvedValues.indices;
          for (const { sIdx, entry, dx, dy, comparedPixels } of passedShifts) {
            used.add(sIdx);
            capture.allowed.push({
              part: "crop", property: "shift", dx, dy,
              unshiftedChanged: capture.pixels.changed, changed: 0,
              v138: capture.pixels.v138Size, kit: capture.pixels.kitSize,
              ...(capture.pixels.v138Sha256 ? { v138Sha256: capture.pixels.v138Sha256 } : {}),
              ...(capture.pixels.kitSha256 ? { kitSha256: capture.pixels.kitSha256 } : {}),
              ruling: entry.ruling,
            });
            if (!capture.shifted) {
              capture.shifted = {
                dx, dy, ruling: entry.ruling,
                unshiftedChanged: capture.pixels.changed,
                shiftedChanged: 0,
                comparedPixels,
              };
            }
          }
        } else {
          capture.unexpected.push({ ...difference, shiftAttempts: capture.shiftAttempts });
        }
      } else if (index >= 0) {
        used.add(index);
        usedPins.add(`${index} ${profileName(capture.profile)}`);
        capture.allowed.push({
          ...difference,
          ...(hasRunnerClassPinForCapture(safeAllow[index], capture) && runnerClass ? { runnerClass } : {}),
          ruling: safeAllow[index].ruling,
        });
      } else if (governedByRunnerClass) {
        // A126: exact runner-class pin governs this profile — never fall through to D-076 / A48 raster-only.
        capture.unexpected.push(difference);
      } else {
        const resolvedRasterValues = capture.unexpected.length === 0 ? resolveExactRuledValues(capture.differences, safeAllow, kinds, capture) : null;
        if (resolvedRasterValues && isRasterOnly({ ...capture, allowed: resolvedRasterValues.allowed })) {
          capture.allowed = resolvedRasterValues.allowed;
          committedValueIndices = resolvedRasterValues.indices;
          capture.rasterOnly = true;
          const total = cropTotalPixels(capture.pixels);
          capture.pixels.totalPixels = total;
          capture.pixels.changedPercent = Number(((capture.pixels.changed / total) * 100).toFixed(4));
        } else {
          // A59(a): fractional-DPR raster-only with declared exact rectDelta allowances (never on integer DPR or pixel-pinned captures).
          let promoted = false;
          if (isFractionalMatrixDpr(capture.profile?.dpr) && capture.facts?.rectsEqual === false &&
            Array.isArray(capture.rectDeltas) && capture.rectDeltas.length > 0) {
            const matchedEntries = new Map();
            const matchedIndices = [];
            let allDeltasAllowed = true;
            for (const rd of capture.rectDeltas) {
              const rIdx = safeAllow.findIndex((entry, i) => kinds[i] === "rectDelta" && rectDeltaMatches(entry, rd) && applies(entry, capture));
              if (rIdx < 0) { allDeltasAllowed = false; break; }
              matchedIndices.push(rIdx);
              matchedEntries.set(tupleKey(rd.part, rd.property), safeAllow[rIdx]);
            }
            if (allDeltasAllowed) {
              const candidateAllowed = [];
              const candidateValueIndices = [];
              let extraAllowedValid = true;
              for (const m of matchedValues) {
                const isDeclaredWh = (m.difference.property === "width" || m.difference.property === "height") && matchedEntries.has(m.key);
                if (isDeclaredWh) {
                  candidateAllowed.push({ ...m.difference, ruling: safeAllow[m.index].ruling });
                  candidateValueIndices.push(m.index);
                } else {
                  const exactResolved = resolveExactRuledValues([m.difference], safeAllow, kinds, capture);
                  if (!exactResolved) { extraAllowedValid = false; break; }
                  candidateAllowed.push(exactResolved.allowed[0]);
                  candidateValueIndices.push(exactResolved.indices[0]);
                }
              }
              if (extraAllowedValid) {
                let allDiffsCovered = true;
                for (const diff of capture.unexpected) {
                  const entry = (diff.property === "width" || diff.property === "height") ?
                    matchedEntries.get(tupleKey(diff.part, diff.property)) : null;
                  if (!entry) { allDiffsCovered = false; break; }
                  candidateAllowed.push({ ...diff, ruling: entry.ruling });
                }
                if (allDiffsCovered) {
                  for (const rd of capture.rectDeltas) {
                    const entry = matchedEntries.get(tupleKey(rd.part, rd.property));
                    candidateAllowed.push({
                      part: rd.part, property: `rect.${rd.property}`,
                      v138: rd.v138, kit: rd.kit, delta: rd.delta, ruling: entry.ruling,
                    });
                  }
                  if (isRasterOnly({ ...capture, rectsAllowed: true, allowed: candidateAllowed, unexpected: [] })) {
                    for (const rIdx of matchedIndices) used.add(rIdx);
                    capture.unexpected = [];
                    capture.allowed = candidateAllowed;
                    committedValueIndices = candidateValueIndices;
                    capture.rectsAllowed = true;
                    capture.rasterOnly = true;
                    const total = cropTotalPixels(capture.pixels);
                    capture.pixels.totalPixels = total;
                    capture.pixels.changedPercent = Number(((capture.pixels.changed / total) * 100).toFixed(4));
                    promoted = true;
                  }
                }
              }
            }
          }
          if (!promoted) capture.unexpected.push(difference);
        }
      }
    }
    for (const vIdx of committedValueIndices) used.add(vIdx);
    capture.pass = capture.unexpected.length === 0;
    capture.status = !capture.pass ? "FAIL" : capture.rasterOnly ? "raster-only" : "pass";
  }
  const pinned = (entry, kind) => kind === "pixels" && typeof entry.pixels === "object" && entry.pixels !== null;
  const hasProfileScope = entry =>
    entry.width !== undefined || entry.dpr !== undefined || entry.scale !== undefined || entry.touch !== undefined;
  const exercised = (entry, kind) => {
    if (kind === "invalid") return false;
    if (entry.state && entry.state !== "*" && !statesRun.includes(entry.state)) return false;
    if (entry.scope?.states && !entry.scope.states.some(s => statesRun.includes(s))) return false;
    const matched = captures.filter(capture => applies(entry, capture));
    if (matched.length && matched.every(capture => capture.notApplicable)) return false;
    if (kind === "rectDelta") {
      return captures.some(capture => !captureFailed(capture) && !capture.notComparable &&
        isFractionalMatrixDpr(capture.profile?.dpr) && applies(entry, capture));
    }
    if (kind === "shift") {
      return captures.some(capture => !captureFailed(capture) && !capture.notComparable && applies(entry, capture));
    }
    if (kind === "not-comparable") {
      return captures.some(capture => applies(entry, capture));
    }
    if (entry.scope || (!pinned(entry, kind) && hasProfileScope(entry))) {
      return captures.some(capture => !captureFailed(capture) && !capture.notComparable && applies(entry, capture));
    }
    return true;
  };
  const stale = safeAllow.filter((entry, index) => kinds[index] !== "invalid" && !used.has(index) && exercised(entry, kinds[index]) && !pinned(entry, kinds[index]) && kinds[index] !== "shift" && kinds[index] !== "named");
  if (!captures.length) problems.push("Zero specimens were captured");
  else if (captures.some(capture => capture.notComparable) &&
    captures.every(capture => Boolean(capture.notComparable || capture.notApplicable))) problems.push("Zero comparable specimens were captured");
  for (const entry of stale) problems.push(`Stale allow-list entry: "${entry.ruling}" matched no difference`);
  // A191: a limited state compares something, unless the caller selected only the other pointer type.
  const selected = options?.profiles ?? captures.map(capture => capture.profile);
  // A267: a state with its own size has one capture, so it compares that one.
  for (const [name, ruling] of ownSize) {
    if (statesRun.includes(name) && !captures.some(c => c.state === name && !captureFailed(c) && !c.notComparable)) {
      problems.push(`State ${name} (its own size, ${ruling}) compared nothing`);
    }
  }
  for (const [name, limit] of limits) {
    if (!limit || !statesRun.includes(name) || !selected.some(profile => pointerOf(profile) === limit.only)) continue;
    if (!captures.some(c => c.state === name && !captureFailed(c) && !c.notComparable && !c.notApplicable)) {
      problems.push(`State ${name} (${limit.only} only, ${limit.ruling}) compared nothing`);
    }
  }
  safeAllow.forEach((entry, index) => {
    const kind = kinds[index];
    if (kind === "invalid") return;
    // A191: an entry or pin that can only match profiles its states do not apply to is stale whatever profiles ran.
    const stateRan = statesRun.some(name => limits.has(name) && (!entry.state || entry.state === "*" || entry.state === name) &&
      (!entry.scope?.states || entry.scope.states.includes(name)));
    const dead = !stateRan ? [] : pinned(entry, kind) ?
      Object.keys(entry.pixels).filter(name => matchesOnlyExcluded(entry, limits, [pointerOf(parseProfileName(name))])).map(name => ` at ${name}`) :
      matchesOnlyExcluded(entry, limits, entryPointers(entry)) ? [""] : [];
    for (const at of dead) {
      stale.push(entry);
      problems.push(`Stale allow-list entry: "${entry.ruling}" can only match profiles its state does not apply to${at}`);
    }
    if (kind === "shift") {
      let reportedStale = false;
      for (const capture of captures) {
        if (!applies(entry, capture) || capture.notApplicable) continue;
        if (capture.notComparable) {
          problems.push(`Cannot shift-compare a not-comparable capture: "${entry.ruling}" at ${capture.state} ${profileName(capture.profile)}`);
          continue;
        }
        if (!captureFailed(capture) && capture.pixels.changed === 0) {
          stale.push(entry);
          reportedStale = true;
          problems.push(`Stale allow-list entry: "${entry.ruling}" matched no difference at ${capture.state} ${profileName(capture.profile)}`);
        }
      }
      if (!used.has(index) && exercised(entry, kind) && !reportedStale) {
        stale.push(entry);
        problems.push(`Stale allow-list entry: "${entry.ruling}" matched no difference`);
      }
      return;
    }
    if (!pinned(entry, kind) || !exercised(entry, kind)) return;
    for (const name of Object.keys(entry.pixels)) {
      const notComp = captures.some(capture => Boolean(capture.notComparable) && profileName(capture.profile) === name && applies(entry, capture));
      if (notComp) {
        problems.push(`Cannot pin a not-comparable capture: "${entry.ruling}" at ${name}`);
        continue;
      }
      const ran = captures.filter(capture => !captureFailed(capture) && !capture.notComparable && !capture.notApplicable && profileName(capture.profile) === name && applies(entry, capture));
      // A291: 0 changed pixels is the other form of an orZero pin. A third form still leaves the pin stale.
      if (isOrZeroPin(entry.pixels[name]) && ran.every(capture => capture.pixels.changed === 0)) continue;
      if (ran.length && !usedPins.has(`${index} ${name}`)) {
        stale.push(entry);
        problems.push(`Stale allow-list entry: "${entry.ruling}" matched no difference at ${name}`);
      }
    }
  });
  const pass = problems.length === 0 && captures.every(capture => !captureFailed(capture) && (capture.pass || Boolean(capture.notComparable || capture.notApplicable)));
  return { pass, problems, stale };
}

const signed = n => (n > 0 ? `+${n}` : String(n));
const plural = (n, word) => `${n} ${word}${Math.abs(n) === 1 ? "" : "s"}`;

/** Parses and validates a capture profile from a saved summary.json (profile name string or plain profile object). */
function parseSavedProfile(profile) {
  let name;
  if (typeof profile === "string") {
    name = profile;
  } else if (plain(profile)) {
    if (typeof profile.width !== "number" || !Number.isFinite(profile.width)) return null;
    if (typeof profile.dpr !== "number" || !Number.isFinite(profile.dpr)) return null;
    if (typeof profile.scale !== "number" || !Number.isFinite(profile.scale)) return null;
    if (typeof profile.touch !== "boolean") return null;
    name = profileName(profile);
  } else {
    return null;
  }
  const parsed = parseProfileName(name);
  if (!parsed) return null;
  if (![...WIDTHS, ...OWN_WIDTHS].includes(parsed.width) || !DPRS.includes(parsed.dpr) || !TEXT_SCALES.includes(parsed.scale) || (parsed.touch && parsed.width !== TOUCH_WIDTH)) {
    return null;
  }
  return { ...parsed, name };
}

/** Validates that a loaded JSON value has the structure of a parity summary.json and A48-eligible raster-only rows. */
function previousSummaryProblem(parsed) {
  if (!plain(parsed)) return "expected a JSON object";
  if (typeof parsed.component !== "string" || !parsed.component) return "missing string component";
  if (!plain(parsed.environment) || typeof parsed.environment.browser !== "string" || !parsed.environment.browser) {
    return "missing environment.browser";
  }
  if (!Array.isArray(parsed.captures)) return "missing captures array";
  let runningChanged = 0;
  const seenKeys = new Set();
  for (let i = 0; i < parsed.captures.length; i++) {
    const item = parsed.captures[i];
    if (!plain(item) || typeof item.state !== "string" || !item.state) return `captures[${i}] is not a capture summary`;
    const parsedProfile = item.profile === undefined ? null : parseSavedProfile(item.profile);
    if (item.profile !== undefined && !parsedProfile) return `captures[${i}].profile is invalid`;
    if (parsedProfile) {
      const rowKey = `${item.state}::${parsedProfile.name}`;
      if (seenKeys.has(rowKey)) return `captures[${i}] duplicates ${item.state} at ${parsedProfile.name}`;
      seenKeys.add(rowKey);
    }
    if (item.status === NOT_APPLICABLE || item.notApplicable !== undefined) {
      if (item.status !== NOT_APPLICABLE) return `captures[${i}].status contradicts notApplicable`;
      const why = pointerProblem({ pointer: item.notApplicable });
      if (why) return `captures[${i}].notApplicable ${why}`;
      if (!parsedProfile || pointerOf(parsedProfile) === item.notApplicable.only) return `captures[${i}].profile is one its state applies to`;
      if (hasComparison(item)) return `captures[${i}] is not applicable and cannot carry comparison results`;
    }
    if (item.status === "raster-only") {
      if (!parsedProfile) return `captures[${i}].profile is missing or invalid`;
      if (item.scrollLayer !== undefined && typeof item.scrollLayer !== "boolean") {
        return `captures[${i}].scrollLayer must be a boolean`;
      }
      if (item.rasterOnly !== undefined && item.rasterOnly !== true) {
        return `captures[${i}].rasterOnly contradicts status raster-only`;
      }
      if (item.rectsAllowed !== undefined && typeof item.rectsAllowed !== "boolean") {
        return `captures[${i}].rectsAllowed must be a boolean`;
      }
      if (!plain(item.pixels) || !Number.isSafeInteger(item.pixels.changed) || item.pixels.changed <= 0) {
        return `captures[${i}].pixels.changed must be a positive safe integer`;
      }
      const bounds = cropPixelBounds(item.pixels);
      if (!bounds) {
        return `captures[${i}].pixels must include valid positive v138Size and kitSize`;
      }
      if (item.pixels.changed < bounds.nonOverlap) {
        return `captures[${i}].pixels.changed (${item.pixels.changed}) is below non-overlap area (${bounds.nonOverlap})`;
      }
      if (!Number.isInteger(item.pixels.maxChannelDelta) || item.pixels.maxChannelDelta < 1 || item.pixels.maxChannelDelta > 255) {
        return `captures[${i}].pixels.maxChannelDelta must be a whole number from 1 to 255`;
      }
      if (bounds.nonOverlap > 0 && item.pixels.maxChannelDelta !== 255) {
        return `captures[${i}].pixels.maxChannelDelta must be 255 when crop sizes differ`;
      }
      if (!plain(item.facts)) return `captures[${i}].facts is missing or invalid`;
      if (!Number.isInteger(item.facts.maxChannelDelta) || item.facts.maxChannelDelta !== item.pixels.maxChannelDelta) {
        return `captures[${i}].facts.maxChannelDelta must match pixels.maxChannelDelta`;
      }
      const diffs = item.differences === undefined ? [] : item.differences;
      if (item.rectsAllowed === true) {
        const rectErr = rectDeltaEvidenceProblem(item);
        if (rectErr) return `captures[${i}]: ${rectErr}`;
      } else {
        const eqRectErr = equalRectsEvidenceProblem(item);
        if (eqRectErr) return `captures[${i}]: ${eqRectErr}`;
        const valErr = ruledValueDifferencesProblem(item);
        if (valErr) return `captures[${i}]: ${valErr}`;
      }
      if (item.pass !== undefined && item.pass !== true) return `captures[${i}].pass must be true`;
      if (item.unexpected !== undefined && (!Array.isArray(item.unexpected) || item.unexpected.length > 0)) {
        return `captures[${i}].unexpected must be empty`;
      }
      const eligible = isRasterOnly({
        error: item.error,
        notComparable: item.notComparable,
        scrollLayer: item.scrollLayer === true,
        rectsAllowed: item.rectsAllowed === true,
        profile: parsedProfile,
        facts: item.facts,
        differences: diffs,
        rectDeltas: item.rectDeltas,
        allowed: item.allowed,
        unexpected: item.unexpected,
        pixels: item.pixels,
      });
      if (!eligible) return `captures[${i}] is not A48 raster-only eligible`;
      if (!Number.isSafeInteger(runningChanged + item.pixels.changed)) {
        return `captures[${i}].pixels.changed overflows safe integer total`;
      }
      runningChanged += item.pixels.changed;
    }
  }
  return null;
}

/** Summarises A48 raster-only captures per component and state, with same-Chromium delta against a previous run. */
export function summarizeRasterOnly(captures, { componentId, browser, previous, states, matrix } = {}) {
  // A profile a state does not apply to was not covered (A191).
  captures = captures.filter(c => !c.notApplicable);
  const list = captures.filter(c => !captureFailed(c) && !c.notComparable && c.status === "raster-only");
  const totalChanged = list.reduce((sum, c) => sum + (c.pixels?.changed ?? 0), 0);
  let compared = false;
  let coverageChanged = null;
  let comparisonNote = browser ? `no previous run on Chromium ${browser}` : "no previous run";
  const prevByKey = new Map();
  const prevByState = new Map();
  let previousCount = 0;
  let previousTotalChanged = 0;
  if (previous) {
    let prevSnap = null;
    let prevProblem = null;
    try {
      prevSnap = snapshotPlainData(previous, "previous");
      prevProblem = previousSummaryProblem(prevSnap);
    } catch (error) {
      prevProblem = error.message;
    }
    const prevBrowser = prevSnap?.environment?.browser;
    if (prevSnap?.component && componentId && prevSnap.component !== componentId) {
      comparisonNote = `previous run was for ${prevSnap.component}, not ${componentId}`;
    } else if (!prevSnap) {
      comparisonNote = `previous run summary is invalid (${prevProblem})`;
    } else if (!browser || !prevBrowser) {
      comparisonNote = "previous or current run has no recorded Chromium version";
    } else if (prevBrowser !== browser) {
      comparisonNote = `previous run used Chromium ${prevBrowser}, not ${browser}`;
    } else if (prevProblem) {
      comparisonNote = `previous run summary is invalid (${prevProblem})`;
    } else {
      compared = true;
      const currentStates = new Set([...(states ?? []), ...captures.map(c => c.state)]);
      const currentCoverage = new Set(captures.map(c => `${c.state}::${profileName(c.profile)}`));
      const prevCoverage = new Set();
      const prevUnprofiledStates = new Set();
      let prevAllProfiled = prevSnap.captures.length > 0;
      for (const prev of prevSnap.captures) {
        if (prev.notApplicable) continue;
        const parsedProfile = prev.profile === undefined ? null : parseSavedProfile(prev.profile);
        if (parsedProfile) prevCoverage.add(`${prev.state}::${parsedProfile.name}`);
        else { prevAllProfiled = false; prevUnprofiledStates.add(prev.state); }
        if (prev.status !== "raster-only") continue;
        const pName = parsedProfile.name;
        const changed = prev.pixels.changed;
        previousCount += 1;
        previousTotalChanged += changed;
        prevByKey.set(`${prev.state}::${pName}`, changed);
        const s = prevByState.get(prev.state) ?? { count: 0, totalChanged: 0 };
        s.count += 1;
        s.totalChanged += changed;
        prevByState.set(prev.state, s);
      }
      if (prevAllProfiled) {
        coverageChanged = prevCoverage.size !== currentCoverage.size || [...currentCoverage].some(key => !prevCoverage.has(key));
      } else if ([...prevCoverage].some(key => !currentCoverage.has(key)) || [...prevUnprofiledStates].some(state => !currentStates.has(state))) {
        coverageChanged = true;
      } else if (matrix && typeof prevSnap.matrix === "string") {
        coverageChanged = prevSnap.matrix !== matrix;
      } else if (prevSnap.captures.length === 0) {
        coverageChanged = false;
      } else {
        coverageChanged = null;
      }
      comparisonNote = coverageChanged === true ? `vs previous Chromium ${browser} (different capture coverage)` :
        coverageChanged === null ? `vs previous Chromium ${browser} (capture coverage unknown)` :
          `vs previous Chromium ${browser}`;
    }
  }
  const stateNames = [...new Set([
    ...(states ?? []),
    ...captures.map(c => c.state),
    ...(compared ? [...prevByState.keys()] : []),
  ])];
  const byState = {};
  for (const state of stateNames) {
    const items = list.filter(c => c.state === state);
    const count = items.length;
    const changed = items.reduce((sum, c) => sum + (c.pixels?.changed ?? 0), 0);
    const prev = prevByState.get(state) ?? { count: 0, totalChanged: 0 };
    Object.defineProperty(byState, state, {
      value: {
        count,
        totalChanged: changed,
        ...(compared ? { deltaCount: count - prev.count, deltaChanged: changed - prev.totalChanged } : {}),
      },
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  const rows = list.map(c => {
    const pName = profileName(c.profile);
    const key = `${c.state}::${pName}`;
    const prevChanged = prevByKey.get(key);
    const totalPixels = c.pixels.totalPixels ?? cropTotalPixels(c.pixels);
    const changedPercent = c.pixels.changedPercent ?? (totalPixels ? Number(((c.pixels.changed / totalPixels) * 100).toFixed(4)) : 0);
    return {
      state: c.state,
      profile: pName,
      changed: c.pixels.changed,
      totalPixels,
      changedPercent,
      maxChannelDelta: c.pixels.maxChannelDelta,
      v138Sha256: c.pixels.v138Sha256 ?? null,
      kitSha256: c.pixels.kitSha256 ?? null,
      ...(compared ? { deltaChanged: prevChanged === undefined ? null : c.pixels.changed - prevChanged } : {}),
    };
  });
  const rectDeltaCounts = new Map();
  for (const c of list) {
    if (c.rectsAllowed !== true) continue;
    for (const a of c.allowed ?? []) {
      if (typeof a.property !== "string" || !a.property.startsWith("rect.") || typeof a.delta !== "number") continue;
      const property = a.property.slice("rect.".length);
      const key = `${a.part}\0${property}\0${a.delta}\0${a.ruling}`;
      const item = rectDeltaCounts.get(key) ?? { part: a.part, property, delta: a.delta, ruling: a.ruling, count: 0 };
      item.count += 1;
      rectDeltaCounts.set(key, item);
    }
  }
  const declaredRectDeltas = [...rectDeltaCounts.values()];
  return {
    component: componentId ?? null,
    browser: browser ?? null,
    count: list.length,
    totalChanged,
    compared,
    coverageChanged,
    comparisonNote,
    previousCount: compared ? previousCount : null,
    previousTotalChanged: compared ? previousTotalChanged : null,
    deltaCount: compared ? list.length - previousCount : null,
    deltaChanged: compared ? totalChanged - previousTotalChanged : null,
    byState,
    declaredRectDeltas,
    captures: rows,
  };
}

/** Loads an explicit --previous summary.json (or directory containing summary.json) for A48 comparison. */
export function loadPreviousSummary(previousArg) {
  if (!previousArg) return null;
  const resolved = path.resolve(previousArg);
  let file = resolved;
  try {
    if (statSync(resolved).isDirectory()) file = path.join(resolved, "summary.json");
  } catch {
    throw new Refusal(`Cannot read --previous ${previousArg}`);
  }
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    const problem = previousSummaryProblem(parsed);
    if (problem) throw new Error(problem);
    return parsed;
  } catch (error) {
    throw new Refusal(`Cannot read --previous ${file}: ${error.message}`);
  }
}

const cell = value => String(value ?? "").replaceAll("|", "\\|").replaceAll("\n", " ");

/**
 * The matrix a run covered, named so a narrow run is never read as the full Job C matrix (#193 a2.8). With the
 * description's states, those with their own size (A267) are named apart: the matrix does not cover them.
 */
export function matrixName(options, states, allStates = states, described = {}) {
  const own = states.filter(name => described[name]?.at);
  if (own.length) {
    const sizes = `own size: ${own.map(name => `${name} ${profileName(ownProfile(described[name]))}`).join(", ")}`;
    const rest = states.filter(name => !own.includes(name));
    if (!rest.length) return `${sizes}; narrow run, not the full Job C matrix`;
    return `${matrixName(options, rest, allStates.filter(name => !described[name]?.at))}; ${sizes}`;
  }
  const same = (a, b) => a.length === b.length && b.every(item => a.includes(item));
  // A16's 1.15 and 1.3 add to the Job C scales; they do not narrow the run.
  const full = same(options.widths, WIDTHS) && same(options.dprs, DPRS) && SCALES.every(scale => options.scales.includes(scale)) && options.touch &&
    allStates.length > 0 && same(states, allStates);
  return `widths ${options.widths.join(", ")}; DPR ${options.dprs.join(", ")}; touch ${options.touch ? `yes at ${TOUCH_WIDTH}` : "no"}; ` +
    `scales ${options.scales.join(", ")}; states ${states.join(", ")}; ${full ? "full Job C matrix" : "narrow run, not the full Job C matrix"}`;
}

/** Summarises every declared one-device-pixel shift compare (A54) attempted in a run. */
export function summarizeShiftCompares(captures) {
  const rows = [];
  for (const c of captures) {
    if (captureFailed(c) || c.notComparable) continue;
    for (const attempt of c.shiftAttempts ?? []) {
      rows.push({
        state: c.state,
        profile: profileName(c.profile),
        dx: attempt.dx,
        dy: attempt.dy,
        unshiftedChanged: attempt.unshiftedChanged,
        shiftedChanged: attempt.shiftedChanged,
        maxChannelDelta: attempt.maxChannelDelta,
        comparedPixels: attempt.comparedPixels,
        sizeMismatch: attempt.sizeMismatch,
        missingImages: attempt.missingImages,
        ruling: attempt.ruling,
        pass: attempt.pass,
      });
    }
  }
  const passed = rows.filter(r => r.pass).length;
  return { count: rows.length, passed, failed: rows.length - passed, captures: rows };
}

/** The captures a state's pointer limit excluded, by name, and how many were compared (A191). */
export function summarizeNotApplicable(captures) {
  const skipped = captures.filter(c => !captureFailed(c) && c.notApplicable);
  return {
    compared: captures.filter(c => !captureFailed(c) && !c.notComparable && !c.notApplicable).length,
    count: skipped.length,
    captures: skipped.map(c => ({ state: c.state, profile: profileName(c.profile), only: c.notApplicable.only, ruling: c.notApplicable.ruling })),
  };
}

/** One Markdown table for the run; its first line names the matrix run. */
export function summaryMarkdown({ component, options, states, allStates = Object.keys(component.states ?? {}), captures, verdict, fonts, browser, previous, runnerClass, kernel }) {
  // The renderer also accepts captures directly, without a preceding judge call.
  captures = captures.map(c => {
    const error = captureError(c);
    return error ? { ...c, error, allowed: [], notComparable: null, notApplicable: null, pass: false, status: "FAIL" } : c;
  });
  const skipped = summarizeNotApplicable(captures);
  captures = captures.filter(c => !c.notApplicable);
  const passCount = captures.filter(c => !captureFailed(c) && !c.notComparable && c.pass).length;
  const matrix = matrixName(options, states, allStates, component.states);
  const rasterSummary = summarizeRasterOnly(captures, { componentId: component.id, browser, previous, states, matrix });
  const shiftSummary = summarizeShiftCompares(captures);
  const notComparable = captures.filter(c => !captureFailed(c) && Boolean(c.notComparable));
  const failCount = captures.filter(c => captureFailed(c) || (!c.pass && !c.notComparable)).length;
  const resultParts = [`${passCount} of ${captures.length} captures pass`];
  if (rasterSummary.count) resultParts[0] += ` (${rasterSummary.count} raster-only)`;
  if (notComparable.length) {
    const byReason = new Map();
    for (const c of notComparable) {
      const reason = c.notComparable.reason ?? NOT_COMPARABLE_OVERFLOW;
      byReason.set(reason, (byReason.get(reason) ?? 0) + 1);
    }
    for (const [reason, count] of byReason) resultParts.push(`${count} ${reason}`);
  }
  if (failCount) resultParts.push(`${failCount} fail`);
  if (skipped.count) resultParts.unshift(`${skipped.compared} compared`, `${skipped.count} ${NOT_APPLICABLE}`);
  const resolvedRunnerClass = runnerClass ?? (kernel ? runnerClassOf(kernel) : null);
  const runnerLine = resolvedRunnerClass || kernel
    ? `Runner class: ${resolvedRunnerClass ?? "unknown"}${kernel ? ` (kernel ${kernel})` : ""}.`
    : null;
  const lines = [
    `# v1.38 parity: ${component.kit.component}: ${matrix}`,
    "",
    `Route ${component.route} (v1.38 #${component.v138.hash}); kit ${component.kit.fixture}.` +
      (options.breakKitBorder ? " The kit border was deliberately widened by 1 px (--break-kit-border)." : ""),
    `Result: **${verdict.pass && !failCount ? "PASS" : "FAIL"}**, ${resultParts.join(", ")}.`,
    ...(runnerLine ? [runnerLine] : []),
    ...(fonts ? [`Fonts: ${fonts}`] : []),
    "",
    "| State | Profile | Values | Pixels | Allowed (ruling) | Unexpected | Result |",
    "|---|---|---|---|---|---|---|",
  ];
  for (const c of captures) {
    if (!captureFailed(c) && c.notComparable) {
      lines.push(`| ${cell(c.state)} | ${cell(profileName(c.profile))} | – | – | – | – | ${cell(c.notComparable.reason ?? NOT_COMPARABLE_OVERFLOW)} |`);
      continue;
    }
    const unexpected = captureFailed(c) ? `error: ${c.error}` :
      c.unexpected.map(d => d.property === "pixels" ?
        `pixels: ${d.changed} changed (${d.v138} vs ${d.kit}${d.v138Sha256 ? `, v1.38 sha256 ${d.v138Sha256}` : ""}` +
          `${d.kitSha256 ? `, kit sha256 ${d.kitSha256}` : ""}` +
          `${d.maxChannelDelta !== undefined ? `, max channel delta ${d.maxChannelDelta}` : ""})` +
          (d.shiftAttempts?.length ? `; ${d.shiftAttempts.map(a =>
            `after shift (dx=${signed(a.dx)}, dy=${signed(a.dy)}): ` +
              (a.missingImages ? "missing image data" : a.sizeMismatch ? "size mismatch" : a.shiftedChanged === null ? "no overlap" : `${a.shiftedChanged} changed`)).join("; ")}` : "") :
        `${d.part} ${d.property}: ${d.v138} vs ${d.kit}`).join("; ");
    const allowed = (c.allowed ?? []).map(d => d.property === "shift" ?
      `crop shift (dx=${signed(d.dx)}, dy=${signed(d.dy)}) (${d.ruling})` :
      d.passAtZero ?
        `crop pixels (pass at 0 px on ${d.runnerClass}) (${d.ruling})` :
      (typeof d.delta === "number" && typeof d.property === "string" && d.property.startsWith("rect.")) ?
        `${d.part} ${d.property} ${signed(d.delta)} (${d.ruling})` :
        `${d.part} ${d.property}${d.runnerClass ? ` [${d.runnerClass}]` : ""} (${d.ruling})`).join("; ");
    const values = captureFailed(c) ? "–" : c.differences.length ? `${c.differences.length} differ` : "equal";
    const pixels = captureFailed(c) ? "–" :
      c.status === "raster-only" ?
        `${c.pixels.changed} changed (max channel delta ${c.pixels.maxChannelDelta}` +
          `${c.pixels.v138Sha256 ? `, v1.38 sha256 ${c.pixels.v138Sha256}` : ""}` +
          `${c.pixels.kitSha256 ? `, kit sha256 ${c.pixels.kitSha256}` : ""})` :
        c.pixels.changed ? `${c.pixels.changed} changed` : "0 changed";
    const statusLabel = captureFailed(c) ? "FAIL" : c.status === "svg-aa-bounded" && c.svgAA ?
      `svg-aa-bounded (kit ${c.svgAA.kit.count} px Δ${c.svgAA.kit.delta}, v1.38 ${c.svgAA.v138.count} px Δ${c.svgAA.v138.delta}, ${cell(c.svgAA.runnerClass)})` :
      c.status ?? (c.pass ? "pass" : "FAIL");
    lines.push(`| ${cell(c.state)} | ${cell(profileName(c.profile))} | ${values} | ${cell(pixels)} | ${cell(allowed) || "–"} | ${cell(unexpected) || "–"} | ${statusLabel} |`);
  }
  const sheets = captures.filter(c => c.backdrop);
  if (sheets.length) {
    lines.push("", "## Live sheet scrims (A168)", "",
      "The crop is the sheet's exact border box; its ::backdrop is compared by computed value.", "",
      "| State | Profile | v1.38 background | Kit background | Result |", "|---|---|---|---|---|");
    for (const c of sheets) {
      lines.push(`| ${cell(c.state)} | ${cell(profileName(c.profile))} | ${cell(c.backdrop.v138["background-color"])} | ` +
        `${cell(c.backdrop.kit["background-color"])} | ${c.backdrop.equal ? "equal" : "differs (ruled only if listed under Allowed above)"} |`);
    }
    const cut = sheets.filter(c => c.cropNote);
    if (cut.length) lines.push("", ...cut.map(c => `- ${cell(c.state)} ${profileName(c.profile)}: ${cell(c.cropNote)}`));
  }
  const cards = captures.filter(c => !c.backdrop && c.cropNote);
  if (cards.length) {
    lines.push("", "## Card edges between two device pixels (A237)", "",
      "The crop ends at the card's last whole device row and column on both sides.", "",
      ...cards.map(c => `- ${cell(c.state)} ${profileName(c.profile)}: ${cell(c.cropNote)}`));
  }
  const clamped = captures.filter(c => c.clamped);
  if (clamped.length) {
    lines.push("", "## Cards the viewport limits (A237)", "",
      "The nearest whole device pixel is outside the card's allowed range, so both sides use the next one inside it.", "",
      ...clamped.map(c => `- ${cell(c.state)} ${profileName(c.profile)}: ${Object.entries(c.clamped)
        .map(([axis, { wish, limit, position }]) => `${axis} ${wish} wanted, limit ${limit}, both sides at ${position}`).join("; ")}`));
  }
  if (captures.length > 0 || (rasterSummary.compared && rasterSummary.previousCount > 0)) {
    const idLabel = component.id ?? component.kit.component;
    const compDelta = rasterSummary.compared ?
      `${rasterSummary.comparisonNote}: ${signed(rasterSummary.deltaCount)} ${Math.abs(rasterSummary.deltaCount) === 1 ? "capture" : "captures"}, ${signed(rasterSummary.deltaChanged)} changed px` :
      rasterSummary.comparisonNote;
    lines.push(
      "",
      "## Raster-only captures (A48)",
      "",
      `Component ${idLabel}: ${plural(rasterSummary.count, "raster-only capture")} (${rasterSummary.totalChanged} changed px); ${compDelta}.`,
    );
    for (const [state, info] of Object.entries(rasterSummary.byState)) {
      const stateDelta = rasterSummary.compared ?
        ` (vs previous: ${signed(info.deltaCount)} ${Math.abs(info.deltaCount) === 1 ? "capture" : "captures"}, ${signed(info.deltaChanged)} changed px)` :
        "";
      lines.push(`- state ${state}: ${plural(info.count, "capture")}, ${info.totalChanged} changed px${stateDelta}`);
    }
    if (rasterSummary.declaredRectDeltas.length) {
      lines.push("", "Declared rect deltas used:", "");
      for (const d of rasterSummary.declaredRectDeltas) {
        lines.push(`- ${d.part}.${d.property} ${signed(d.delta)} (${d.ruling}): ${plural(d.count, "capture")}`);
      }
    }
    if (rasterSummary.captures.length) {
      lines.push(
        "",
        "| State | Profile | Changed | Share | Max delta | v1.38 sha256 | kit sha256 | Delta vs previous |",
        "|---|---|---|---|---|---|---|---|",
      );
      for (const row of rasterSummary.captures) {
        const delta = !rasterSummary.compared ? "–" : row.deltaChanged === null ? "new" : `${signed(row.deltaChanged)} px`;
        lines.push(`| ${cell(row.state)} | ${cell(row.profile)} | ${row.changed} | ${row.changedPercent}% | ${row.maxChannelDelta} | ${cell(row.v138Sha256 ?? "–")} | ${cell(row.kitSha256 ?? "–")} | ${delta} |`);
      }
    }
  }
  if (shiftSummary.count) {
    lines.push(
      "",
      "## Shifted compares (A54)",
      "",
      "| State | Profile | Shift (dx, dy) | Unshifted changed | Shifted changed | Ruling | Result |",
      "|---|---|---|---|---|---|---|",
    );
    for (const row of shiftSummary.captures) {
      const shiftedLabel = row.missingImages ? "missing" : row.sizeMismatch ? "size mismatch" : row.shiftedChanged === null ? "no overlap" : String(row.shiftedChanged);
      lines.push(`| ${cell(row.state)} | ${cell(row.profile)} | (${signed(row.dx)}, ${signed(row.dy)}) | ${row.unshiftedChanged} | ${shiftedLabel} | ${cell(row.ruling)} | ${row.pass ? "pass" : "FAIL"} |`);
    }
  }
  const taller = captures.filter(c => c.viewportHeight !== undefined);
  if (taller.length) {
    lines.push("", "## Taller viewport", "", "Both sides of these captures used the declared pointer viewport height.", "",
      ...taller.map(c => `- ${c.state} ${profileName(c.profile)}: ${c.viewportHeight} px`));
  }
  if (notComparable.length) {
    const overflowNc = notComparable.filter(c =>
      c.notComparable.reason === NOT_COMPARABLE_OVERFLOW || (!c.notComparable.ruling && Boolean(c.notComparable.clip)),
    );
    const declaredNc = notComparable.filter(c => !overflowNc.includes(c));
    if (overflowNc.length) {
      lines.push(
        "",
        `## Not comparable (crop exceeds viewport)`,
        "",
        "These captures were not compared, never count as passes, and cannot be pinned (A32.4).",
        "",
        "| State | Profile | Side | Crop | Viewport |",
        "|---|---|---|---|---|",
      );
      for (const c of overflowNc) {
        const { side, clip, viewport } = c.notComparable;
        lines.push(`| ${cell(c.state)} | ${cell(profileName(c.profile))} | ${cell(side ?? "–")} | ${clip ? `${clip.width}x${clip.height}` : "–"} | ${viewport ? `${viewport.width}x${viewport.height}` : "–"} |`);
      }
    }
    if (declaredNc.length) {
      lines.push(
        "",
        `## Not comparable (declared exclusions)`,
        "",
        "These captures were not compared, never count as passes, and cannot be pinned (A133).",
        "",
        "| State | Profile | Reason | Ruling |",
        "|---|---|---|---|",
      );
      for (const c of declaredNc) {
        lines.push(`| ${cell(c.state)} | ${cell(profileName(c.profile))} | ${cell(c.notComparable.reason ?? c.status)} | ${cell(c.notComparable.ruling ?? "–")} |`);
      }
    }
  }
  if (skipped.count) {
    lines.push("", "## Not applicable (A191)", "",
      "The state does not exist for these profiles' pointer type, so they were not captured and never count as passes.", "",
      "| State | Profile | Applies to | Ruling |", "|---|---|---|---|",
      ...skipped.captures.map(c => `| ${cell(c.state)} | ${c.profile} | ${c.only} | ${cell(c.ruling)} |`));
  }
  if (verdict.problems.length) lines.push("", ...verdict.problems.map(problem => `- ${problem}`));
  return lines.join("\n") + "\n";
}
