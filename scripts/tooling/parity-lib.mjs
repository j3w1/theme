// Pure parts of the v1.38 parity tool (scripts/tooling/parity.mjs): arguments, the reference and output
// refusals, value comparison, the allow-list and the summary. No browser here, so the root tests can run it.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseAst } from "vite";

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
export const DRIVES = ["rest", "hover", "focus", "pressed"];
export const MARGIN = 4;
// What a description's kit.width gives the kit holder: the v1.38 specimen's parent content box (A15: the container width
// is page layout, so the kit takes the same width). The specimen's own width is never given to the kit: the kit would
// then be compared with v1.38's width instead of its own (#214 review a2.1).
export const WIDTH_MODES = ["container"];
// The tool records each side's input facts under this part name, so a description may not list a part by it.
export const RESERVED_PARTS = ["input"];
// The kit holder honours the tool's reduced motion (visualOptions.reducedMotion): every transition under the fixture is
// near zero, so a capture never catches a mid-transition frame, and transitionend still fires.
export const KIT_MOTION_CSS = "@media (prefers-reduced-motion: reduce) { #parity *, #parity *::before, #parity *::after { " +
  "transition-duration: 0.01ms !important; transition-delay: 0s !important; } }";

/** A refusal: the tool exits 2 and writes nothing. */
export class Refusal extends Error {}

const USAGE = `Usage: node scripts/tooling/parity.mjs --v138 <docs-site-v1.38.html> --out <directory> --component <id>
  [--states rest,hover,...] [--widths ${DEFAULT_WIDTHS.join(",")}] [--dpr 1] [--scale ${TEXT_SCALES.join(",")}] [--touch]
  [--port 4183] [--break-kit-border]`;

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
const RESERVED_INPUTS = ["style", "class", "className", "key", "ref", "id", "slot", "is", "innerHTML", "outerHTML", "innerText", "textContent"];
const inputName = name => /^[a-z][A-Za-z0-9]*$/.test(name) && !RESERVED_INPUTS.includes(name) && !/^on/i.test(name);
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
    if (node.type !== "ExportNamedDeclaration") continue;
    if ((node.specifiers ?? []).some(spec => (spec.exported?.name ?? spec.exported?.value) === "parityInputs")) {
      refuse("must declare parityInputs as export const parityInputs = [...]");
    }
    for (const declaration of node.declaration?.declarations ?? []) {
      if (declaration.id?.name === "parityInputs") declarations.push({ kind: node.declaration.kind, init: declaration.init });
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
/** The path of the first value in a description's input that is not plain data, and why, or null. */
export const notData = (value, where, seen = new Set()) => {
  if (value === null || ["string", "number", "boolean"].includes(typeof value)) return null;
  if (typeof value !== "object") return `${where} is not plain data`;
  if (seen.has(value)) return `${where} is cyclic`;
  const array = Array.isArray(value);
  if (array ? Object.getPrototypeOf(value) !== Array.prototype : !plain(value)) return `${where} is not plain data`;
  seen.add(value);
  try {
    for (const key of Reflect.ownKeys(value)) {
      if (array && key === "length") continue;
      const at = array ? `${where}[${String(key)}]` : `${where}.${String(key)}`;
      if (typeof key !== "string" || (array && !/^(0|[1-9][0-9]*)$/.test(key)) || key.startsWith("__v")) return `${at} is not plain data`;
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!("value" in descriptor)) return `${at} is an accessor, not plain data`;
      const found = notData(descriptor.value, at, seen);
      if (found) return found;
    }
  } finally { seen.delete(value); }
  return null;
};
export const undeclaredKeys = (props, declared, extra = ["id"]) => Object.keys(props).filter(key => !extra.includes(key) && !declared.has(key));

/** One component's description from packages/ui/tests/parity/<id>.mjs, checked. */
export async function loadComponent(id, dir = path.join(repoRoot, "packages/ui/tests/parity")) {
  const file = path.join(dir, `${id}.mjs`);
  if (!existsSync(file)) throw new Refusal(`No parity description ${path.relative(repoRoot, file)}`);
  const spec = (await import(pathToFileURL(file).href)).default;
  validateComponent(spec, id);
  return spec;
}

const plain = value => value !== null && typeof value === "object" && [Object.prototype, null].includes(Object.getPrototypeOf(value));

export function validateComponent(spec, id) {
  const fail = message => { throw new Refusal(`Parity description ${id}: ${message}`); };
  if (spec?.id !== id) fail("id differs from the file name");
  if (typeof spec.route !== "string" || !spec.route.startsWith("/components/")) fail("route must be a /components/ path");
  if (typeof spec.v138?.hash !== "string" || !spec.v138.hash) fail("v138.hash is required");
  if (typeof spec.kit?.fixture !== "string" || !spec.kit.fixture.startsWith("/tests/browser/")) fail("kit.fixture must be in /tests/browser/");
  if (!/^J3[A-Za-z0-9]+$/.test(spec.kit.component ?? "")) fail("kit.component must be a J3 component");
  if (!spec.parts?.root) fail("parts.root is required");
  const reserved = Object.keys(spec.parts).filter(name => RESERVED_PARTS.includes(name));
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
    // A drive target is a listed part, the same on both sides or { v138, kit }.
    if ("target" in state) {
      const target = state.target;
      const named = typeof target === "string" ? [target] : plain(target) && Object.keys(target).length &&
        Object.keys(target).every(side => ["v138", "kit"].includes(side)) ? Object.values(target) : null;
      if (!named || !named.every(part => typeof part === "string" && Object.hasOwn(spec.parts, part))) {
        fail(`state ${name} target must name a listed part, or { v138, kit } parts`);
      }
    }
  }
  if (!Array.isArray(spec.allow)) fail("allow must be a list");
  for (const entry of spec.allow) {
    if (typeof entry.ruling !== "string" || !entry.ruling.trim()) fail("every allow-list entry names its ruling");
    const unknown = Object.keys(entry).filter(key => !ALLOW_KEYS.includes(key));
    if (unknown.length) fail(`allow entry "${entry.ruling}" has unknown keys ${unknown.join(", ")}`);
    if (!("pixels" in entry) && !(entry.part && entry.property)) fail(`allow entry "${entry.ruling}" needs part and property, or pixels`);
    if (entry.state && entry.state !== "*" && !spec.states[entry.state]) fail(`allow entry "${entry.ruling}" names unknown state ${entry.state}`);
    if (entry.part && !spec.parts[entry.part]) fail(`allow entry "${entry.ruling}" names unknown part ${entry.part}`);
    // An allowance pins exactly what it rules on, so a later kit change it did not rule on still fails (#193 a2.2).
    // A present pixels key, null included, is a pixel entry and must be a non-empty plain object (#193 a4.1).
    if ("pixels" in entry) {
      if (entry.part || entry.property || "v138" in entry || "kit" in entry) fail(`allow entry "${entry.ruling}" mixes pixels with a value`);
      const pins = entry.pixels;
      if (!plain(pins) || !Object.keys(pins).length) {
        fail(`allow entry "${entry.ruling}" pixels must map each profile name to its exact crop sizes and kit SHA-256`);
      }
      for (const [name, pin] of Object.entries(pins)) {
        const why = pixelPinProblem(name, pin);
        if (why) fail(`allow entry "${entry.ruling}" pixels ${name}: ${why}`);
        // A pin its own scope excludes would never apply and never go stale (#193 a4.4).
        const pinned = parseProfileName(name);
        for (const key of ["width", "dpr", "scale", "touch"]) {
          if (entry[key] !== undefined && entry[key] !== pinned[key]) fail(`allow entry "${entry.ruling}" pixels ${name} contradicts its ${key} ${entry[key]}`);
        }
      }
    } else {
      for (const side of ["v138", "kit"]) {
        if (!["string", "number"].includes(typeof entry[side])) fail(`allow entry "${entry.ruling}" must pin the exact ${side} value`);
      }
    }
  }
}

const ALLOW_KEYS = ["ruling", "state", "width", "dpr", "scale", "touch", "part", "property", "v138", "kit", "pixels"];
const PIN_KEYS = ["v138Size", "kitSize", "v138Sha256", "kitSha256", "changed", "maxChannelDelta"];

/** A profile name's width, touch, DPR and scale, or null when it is not one. */
function parseProfileName(name) {
  const match = /^w(\d+)(-touch)?-dpr([\d.]+)-s([\d.]+)$/.exec(name);
  return match && { width: Number(match[1]), touch: Boolean(match[2]), dpr: Number(match[3]), scale: Number(match[4]) };
}

/** Why a pixel pin is not exact, or null: a profile of the Job C matrix, both crop sizes, and the kit SHA-256. */
function pixelPinProblem(name, pin) {
  const parsed = parseProfileName(name);
  if (!parsed) return "is not a profile name such as w1440-dpr1-s1";
  const { width, touch, dpr, scale } = parsed;
  if (!WIDTHS.includes(width) || !DPRS.includes(dpr) || !TEXT_SCALES.includes(scale) || (touch && width !== TOUCH_WIDTH)) {
    return "is not a profile of the Job C matrix";
  }
  if (profileName({ width, touch, dpr, scale }) !== name) return "is not a profile name such as w1440-dpr1-s1";
  if (typeof pin !== "object" || pin === null) return "must be an object";
  const unknown = Object.keys(pin).filter(key => !PIN_KEYS.includes(key));
  if (unknown.length) return `has unknown keys ${unknown.join(", ")}`;
  if (![pin.v138Size, pin.kitSize].every(size => typeof size === "string" && /^\d+x\d+$/.test(size))) return "needs v138Size and kitSize such as 168x128";
  // The count alone does not pin the kit image (#193 a4.3): kitSha256 is required, changed is an extra pin.
  if (pin.kitSha256 === undefined) return "needs kitSha256";
  if (!/^[0-9a-f]{64}$/.test(pin.kitSha256)) return "kitSha256 must be 64 hex digits";
  if (pin.changed !== undefined && !(Number.isInteger(pin.changed) && pin.changed > 0)) return "changed must be a positive whole number";
  if (pin.v138Sha256 !== undefined && !/^[0-9a-f]{64}$/.test(pin.v138Sha256)) return "v138Sha256 must be 64 hex digits";
  if (pin.maxChannelDelta !== undefined && !(Number.isInteger(pin.maxChannelDelta) && pin.maxChannelDelta > 0 && pin.maxChannelDelta <= 255)) {
    return "maxChannelDelta must be a whole number from 1 to 255";
  }
  return null;
}

/** A state's driver on one side: one driver for both, or { v138, kit } when the v1.38 page draws it held. */
export const driveOf = (state, side) => typeof state.drive === "string" ? state.drive : state.drive?.[side];

/** The part a state drives on one side: its target, the same for both or { v138, kit }, else the root. */
export const targetOf = (state, side) => (typeof state.target === "string" ? state.target : state.target?.[side]) ?? "root";

/** The kit props for one state: kit.props, then the state's own props, then the values copied from v1.38. */
export const kitProps = (component, state, copied = {}) => ({ ...component.kit.props, ...state.props, ...copied });

/** The kit holder's width for a capture, from the v1.38 widths measured in it, or null without kit.width. */
export const holderWidth = (component, widths) => component.kit.width ? widths[component.kit.width] : null;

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
 * Ruling B6's facts for one capture, asserted and recorded by the tool on every run: whether the computed values are
 * equal, whether every listed part's rect is equal, and the largest per-channel colour delta over the changed pixels.
 */
export const captureFacts = (differences, v138Rects, kitRects, pixels) => {
  const rects = rectDifferences(v138Rects, kitRects);
  return { valuesEqual: differences.length === 0, rectsEqual: rects.length === 0, rectDifferences: rects, maxChannelDelta: pixels.maxChannelDelta };
};

/** The listed parts whose rects (x, y, width, height) differ between the two sides, by name. */
export function rectDifferences(v138, kit) {
  const keys = ["x", "y", "width", "height"];
  return [...new Set([...Object.keys(v138), ...Object.keys(kit)])].filter(part => !v138[part] || !kit[part] ||
    keys.some(key => v138[part][key] !== kit[part][key]));
}

/** Every (width, touch, dpr, scale) profile the options ask for. */
export function profiles({ widths, dprs, scales, touch }) {
  const out = [];
  const shapes = widths.map(width => ({ width, touch: false }));
  if (touch) shapes.push({ width: TOUCH_WIDTH, touch: true });
  for (const shape of shapes) for (const dpr of dprs) for (const scale of scales) out.push({ ...shape, dpr, scale });
  return out;
}

export const profileName = ({ width, touch, dpr, scale }) => `w${width}${touch ? "-touch" : ""}-dpr${dpr}-s${scale}`;

// Outline colour and offset draw nothing while both outlines are none.
const silentOutline = ["outline-color", "outline-offset", "outline-width"];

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
      // A part drawn in a host face proves nothing about fonts/fonts.css, so it differs even when both sides use one.
      const system = property === "font-face" && [a[property], b[property]].some(value => String(value).startsWith("system font"));
      if (system || a[property] !== b[property]) differences.push({ part, property, v138: a[property], kit: b[property] });
    }
  }
  for (const part of Object.keys(kit)) if (!v138[part] && !skip.includes(part)) differences.push({ part, property: "present", v138: "no", kit: "yes" });
  return differences;
}

const applies = (entry, capture) =>
  (!entry.state || entry.state === "*" || entry.state === capture.state) &&
  ["width", "dpr", "scale", "touch"].every(key => entry[key] === undefined || entry[key] === capture.profile[key]);

// A value entry matches its part and property; with pinned values (every description, validateComponent) only those.
const valueMatches = (entry, difference) => entry.part === difference.part && entry.property === difference.property &&
  ["v138", "kit"].every(side => !(side in entry) || entry[side] === difference[side]);

// A pixel entry with profile pins matches only the exact crop sizes, SHA-256s and changed count of that profile. A pin
// on maxChannelDelta is ruling B6's raster noise: it matches only where the tool found the computed values and every
// part's rect equal on both sides, so it can never stand in for a real difference (#214 review a2.2).
function pixelMatches(entry, capture) {
  if (typeof entry.pixels !== "object") return true;
  const pin = entry.pixels[profileName(capture.profile)];
  if (!pin) return false;
  const { v138Size, kitSize, v138Sha256, kitSha256, changed, maxChannelDelta } = capture.pixels;
  const noise = pin.maxChannelDelta === undefined ||
    (pin.maxChannelDelta === maxChannelDelta && capture.facts?.valuesEqual === true && capture.facts?.rectsEqual === true);
  return pin.v138Size === v138Size && pin.kitSize === kitSize &&
    (pin.v138Sha256 === undefined || pin.v138Sha256 === v138Sha256) &&
    (pin.kitSha256 === undefined || pin.kitSha256 === kitSha256) && (pin.changed === undefined || pin.changed === changed) && noise;
}

/**
 * Applies the allow-list to the captures. A capture passes when every value difference and any pixel difference
 * is allowed by an entry naming its ruling. An entry that matches nothing fails, as do zero captures.
 */
export function judge(captures, allow, statesRun) {
  const used = new Set();
  const usedPins = new Set();
  for (const capture of captures) {
    capture.unexpected = [];
    capture.allowed = [];
    if (capture.error) continue;
    for (const difference of capture.differences) {
      const index = allow.findIndex(entry => !entry.pixels && applies(entry, capture) && valueMatches(entry, difference));
      if (index < 0) capture.unexpected.push(difference);
      else { used.add(index); capture.allowed.push({ ...difference, ruling: allow[index].ruling }); }
    }
    if (capture.pixels.changed) {
      const index = allow.findIndex(entry => entry.pixels && applies(entry, capture) && pixelMatches(entry, capture));
      const difference = {
        part: "crop", property: "pixels", v138: capture.pixels.v138Size, kit: capture.pixels.kitSize, changed: capture.pixels.changed,
        ...(capture.pixels.v138Sha256 ? { v138Sha256: capture.pixels.v138Sha256 } : {}),
        ...(capture.pixels.kitSha256 ? { kitSha256: capture.pixels.kitSha256 } : {}),
        ...(capture.pixels.maxChannelDelta !== undefined ? { maxChannelDelta: capture.pixels.maxChannelDelta } : {}),
      };
      if (index < 0) capture.unexpected.push(difference);
      else {
        used.add(index);
        usedPins.add(`${index} ${profileName(capture.profile)}`);
        capture.allowed.push({ ...difference, ruling: allow[index].ruling });
      }
    }
  }
  for (const capture of captures) capture.pass = !capture.error && capture.unexpected.length === 0;
  // Entries for states this run did not capture are not exercised; every other entry must match something. A pixel
  // pin for a profile this run captured in a state it applies to must match too; one for a profile not run is not
  // exercised.
  const exercised = entry => !entry.state || entry.state === "*" || statesRun.includes(entry.state);
  const pinned = entry => typeof entry.pixels === "object" && entry.pixels !== null;
  const stale = allow.filter((entry, index) => !used.has(index) && exercised(entry) && !pinned(entry));
  const problems = [];
  if (!captures.length) problems.push("Zero specimens were captured");
  for (const entry of stale) problems.push(`Stale allow-list entry: "${entry.ruling}" matched no difference`);
  allow.forEach((entry, index) => {
    if (!pinned(entry) || !exercised(entry)) return;
    for (const name of Object.keys(entry.pixels)) {
      const ran = captures.some(capture => !capture.error && profileName(capture.profile) === name && applies(entry, capture));
      if (ran && !usedPins.has(`${index} ${name}`)) {
        stale.push(entry);
        problems.push(`Stale allow-list entry: "${entry.ruling}" matched no difference at ${name}`);
      }
    }
  });
  const pass = problems.length === 0 && captures.every(capture => capture.pass);
  return { pass, problems, stale };
}

const cell = value => String(value ?? "").replaceAll("|", "\\|").replaceAll("\n", " ");

/** The matrix a run covered, named so a narrow run is never read as the full Job C matrix (#193 a2.8). */
export function matrixName(options, states, allStates = states) {
  const same = (a, b) => a.length === b.length && b.every(item => a.includes(item));
  // A16's 1.15 and 1.3 add to the Job C scales; they do not narrow the run.
  const full = same(options.widths, WIDTHS) && same(options.dprs, DPRS) && SCALES.every(scale => options.scales.includes(scale)) && options.touch &&
    allStates.length > 0 && same(states, allStates);
  return `widths ${options.widths.join(", ")}; DPR ${options.dprs.join(", ")}; touch ${options.touch ? `yes at ${TOUCH_WIDTH}` : "no"}; ` +
    `scales ${options.scales.join(", ")}; states ${states.join(", ")}; ${full ? "full Job C matrix" : "narrow run, not the full Job C matrix"}`;
}

/** One Markdown table for the run; its first line names the matrix run. */
export function summaryMarkdown({ component, options, states, allStates = Object.keys(component.states ?? {}), captures, verdict, fonts }) {
  const lines = [
    `# v1.38 parity: ${component.kit.component}: ${matrixName(options, states, allStates)}`,
    "",
    `Route ${component.route} (v1.38 #${component.v138.hash}); kit ${component.kit.fixture}.` +
      (options.breakKitBorder ? " The kit border was deliberately widened by 1 px (--break-kit-border)." : ""),
    `Result: **${verdict.pass ? "PASS" : "FAIL"}**, ${captures.filter(c => c.pass).length} of ${captures.length} captures pass.`,
    ...(fonts ? [`Fonts: ${fonts}`] : []),
    "",
    "| State | Profile | Values | Pixels | Allowed (ruling) | Unexpected | Result |",
    "|---|---|---|---|---|---|---|",
  ];
  for (const c of captures) {
    const unexpected = c.error ? `error: ${c.error}` :
      c.unexpected.map(d => d.property === "pixels" ?
        `pixels: ${d.changed} changed (${d.v138} vs ${d.kit}${d.v138Sha256 ? `, v1.38 sha256 ${d.v138Sha256}` : ""}` +
          `${d.kitSha256 ? `, kit sha256 ${d.kitSha256}` : ""}` +
          `${d.maxChannelDelta !== undefined ? `, max channel delta ${d.maxChannelDelta}` : ""})` :
        `${d.part} ${d.property}: ${d.v138} vs ${d.kit}`).join("; ");
    const allowed = (c.allowed ?? []).map(d => `${d.part} ${d.property} (${d.ruling})`).join("; ");
    const values = c.error ? "–" : c.differences.length ? `${c.differences.length} differ` : "equal";
    const pixels = c.error ? "–" : c.pixels.changed ? `${c.pixels.changed} changed` : "0 changed";
    lines.push(`| ${cell(c.state)} | ${cell(profileName(c.profile))} | ${values} | ${pixels} | ${cell(allowed) || "–"} | ${cell(unexpected) || "–"} | ${c.pass ? "pass" : "FAIL"} |`);
  }
  if (verdict.problems.length) lines.push("", ...verdict.problems.map(problem => `- ${problem}`));
  return lines.join("\n") + "\n";
}
