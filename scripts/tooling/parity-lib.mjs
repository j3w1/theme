// Pure parts of the v1.38 parity tool (scripts/tooling/parity.mjs): arguments, the reference and output
// refusals, value comparison, the allow-list and the summary. No browser here, so the root tests can run it.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const repoRoot = fileURLToPath(new URL("../../", import.meta.url));
export const REFERENCE_SHA256 = "84219155f71cec216df92aa094a9cbcc12388e34c9db8add71e6c23786dbdb10";

// The matrix Job C's done-when names; nothing else is accepted.
export const WIDTHS = [1440, 1280, 1024, 412, 1600];
export const DEFAULT_WIDTHS = [1440, 1280, 1024, 412];
export const DPRS = [1, 1.25, 1.5, 2];
export const SCALES = [0.8, 1, 2];
export const TOUCH_WIDTH = 412;
export const DRIVES = ["rest", "hover", "focus", "pressed"];
export const MARGIN = 4;

/** A refusal: the tool exits 2 and writes nothing. */
export class Refusal extends Error {}

const USAGE = `Usage: node scripts/tooling/parity.mjs --v138 <docs-site-v1.38.html> --out <directory> --component <id>
  [--states rest,hover,...] [--widths ${DEFAULT_WIDTHS.join(",")}] [--dpr 1] [--scale 1] [--touch]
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
    else if (flag === "--scale") options.scales = list(value(), SCALES, "scale");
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

const inside = (child, parent) => {
  const relative = path.relative(parent, child);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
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

/** One component's description from packages/ui/tests/parity/<id>.mjs, checked. */
export async function loadComponent(id, dir = path.join(repoRoot, "packages/ui/tests/parity")) {
  const file = path.join(dir, `${id}.mjs`);
  if (!existsSync(file)) throw new Refusal(`No parity description ${path.relative(repoRoot, file)}`);
  const spec = (await import(pathToFileURL(file).href)).default;
  validateComponent(spec, id);
  return spec;
}

export function validateComponent(spec, id) {
  const fail = message => { throw new Refusal(`Parity description ${id}: ${message}`); };
  if (spec?.id !== id) fail("id differs from the file name");
  if (typeof spec.route !== "string" || !spec.route.startsWith("/components/")) fail("route must be a /components/ path");
  if (typeof spec.v138?.hash !== "string" || !spec.v138.hash) fail("v138.hash is required");
  if (typeof spec.kit?.fixture !== "string" || !spec.kit.fixture.startsWith("/tests/browser/")) fail("kit.fixture must be in /tests/browser/");
  if (!/^J3[A-Za-z0-9]+$/.test(spec.kit.component ?? "")) fail("kit.component must be a J3 component");
  if (!spec.parts?.root) fail("parts.root is required");
  for (const [name, copy] of Object.entries(spec.kit.copy ?? {})) {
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
  }
  if (!Array.isArray(spec.allow)) fail("allow must be a list");
  for (const entry of spec.allow) {
    if (typeof entry.ruling !== "string" || !entry.ruling.trim()) fail("every allow-list entry names its ruling");
    if (!entry.pixels && !(entry.part && entry.property)) fail(`allow entry "${entry.ruling}" needs part and property, or pixels`);
    if (entry.state && entry.state !== "*" && !spec.states[entry.state]) fail(`allow entry "${entry.ruling}" names unknown state ${entry.state}`);
    if (entry.part && !spec.parts[entry.part]) fail(`allow entry "${entry.ruling}" names unknown part ${entry.part}`);
  }
}

/** A state's driver on one side: one driver for both, or { v138, kit } when the v1.38 page draws it held. */
export const driveOf = (state, side) => typeof state.drive === "string" ? state.drive : state.drive?.[side];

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
      if (a[property] !== b[property]) differences.push({ part, property, v138: a[property], kit: b[property] });
    }
  }
  for (const part of Object.keys(kit)) if (!v138[part] && !skip.includes(part)) differences.push({ part, property: "present", v138: "no", kit: "yes" });
  return differences;
}

const applies = (entry, capture) =>
  (!entry.state || entry.state === "*" || entry.state === capture.state) &&
  ["width", "dpr", "scale", "touch"].every(key => entry[key] === undefined || entry[key] === capture.profile[key]);

/**
 * Applies the allow-list to the captures. A capture passes when every value difference and any pixel difference
 * is allowed by an entry naming its ruling. An entry that matches nothing fails, as do zero captures.
 */
export function judge(captures, allow, statesRun) {
  const used = new Set();
  for (const capture of captures) {
    capture.unexpected = [];
    capture.allowed = [];
    if (capture.error) continue;
    for (const difference of capture.differences) {
      const index = allow.findIndex(entry => !entry.pixels && applies(entry, capture) &&
        entry.part === difference.part && entry.property === difference.property);
      if (index < 0) capture.unexpected.push(difference);
      else { used.add(index); capture.allowed.push({ ...difference, ruling: allow[index].ruling }); }
    }
    if (capture.pixels.changed) {
      const index = allow.findIndex(entry => entry.pixels && applies(entry, capture));
      const difference = { part: "crop", property: "pixels", v138: capture.pixels.v138Size, kit: capture.pixels.kitSize, changed: capture.pixels.changed };
      if (index < 0) capture.unexpected.push(difference);
      else { used.add(index); capture.allowed.push({ ...difference, ruling: allow[index].ruling }); }
    }
  }
  for (const capture of captures) capture.pass = !capture.error && capture.unexpected.length === 0;
  // Entries for states this run did not capture are not exercised; every other entry must match something.
  const stale = allow.filter((entry, index) => !used.has(index) &&
    (!entry.state || entry.state === "*" || statesRun.includes(entry.state)));
  const problems = [];
  if (!captures.length) problems.push("Zero specimens were captured");
  for (const entry of stale) problems.push(`Stale allow-list entry: "${entry.ruling}" matched no difference`);
  const pass = problems.length === 0 && captures.every(capture => capture.pass);
  return { pass, problems, stale };
}

const cell = value => String(value ?? "").replaceAll("|", "\\|").replaceAll("\n", " ");

/** One Markdown table for the run. */
export function summaryMarkdown({ component, options, captures, verdict, fonts }) {
  const lines = [
    `# v1.38 parity: ${component.kit.component}`,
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
      c.unexpected.map(d => d.property === "pixels" ? `pixels: ${d.changed} changed (${d.v138} vs ${d.kit})` : `${d.part} ${d.property}: ${d.v138} vs ${d.kit}`).join("; ");
    const allowed = (c.allowed ?? []).map(d => `${d.part} ${d.property} (${d.ruling})`).join("; ");
    const values = c.error ? "–" : c.differences.length ? `${c.differences.length} differ` : "equal";
    const pixels = c.error ? "–" : c.pixels.changed ? `${c.pixels.changed} changed` : "0 changed";
    lines.push(`| ${cell(c.state)} | ${cell(profileName(c.profile))} | ${values} | ${pixels} | ${cell(allowed) || "–"} | ${cell(unexpected) || "–"} | ${c.pass ? "pass" : "FAIL"} |`);
  }
  if (verdict.problems.length) lines.push("", ...verdict.problems.map(problem => `- ${problem}`));
  return lines.join("\n") + "\n";
}
