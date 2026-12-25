// D-082 compares each rendered side with its own approved crop (D-004, A159).
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { isDeepStrictEqual } from "node:util";
import { PNG } from "pngjs";
import captures from "../../packages/ui/tests/parity/d082/captures.json" with { type: "json" };

// A162 is a closed list. Reject a typo before it can silently route to ordinary parity.
export function validateSvgKeys(list) {
  const scopes = {
    "j3graph/default": /^w412(?:-touch)?-dpr1-s(?:1\.15|1\.3|2)$/,
    "j3graph/edge-hot": /^(?:w(?:1280|1024|412|412-touch)-dpr1-s1|w412-dpr1-s2)$/,
    "j3documentgallery/list-view": /^(?:w1440-dpr1-s1(?:\.3)?|w1280-dpr1-s1)$/,
    "j3splitbutton/primary-focus-main": /^w412-dpr1-s2$/,
  };
  for (const key of Object.keys(list)) {
    const slash = key.lastIndexOf("/");
    if (!scopes[key.slice(0, slash)]?.test(key.slice(slash + 1))) throw new Error("D-082 invalid key " + key);
  }
}
validateSvgKeys(captures);
export const svgCaptures = Object.freeze(captures);
const readFixture = name => readFileSync(new URL(name.endsWith(".png") ?
  "../../references/d082/" + name : "../../packages/ui/tests/parity/d082/" + name, import.meta.url));
const validInt = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
const requireFact = (condition, fact) => {
  if (!condition) throw new Error("D-082 " + fact);
};

// Evaluated in the page after placement. SVG bounds exclude stroke. Expand before rounding.
export function svgBoxes({ root, selectors, margin, dpr, badge }, env) {
  const host = (env?.document ?? document).querySelector(root);
  const isSvg = env?.isSvg ?? (node => node instanceof SVGGraphicsElement);
  const styleOf = env?.getComputedStyle ?? getComputedStyle;
  const origin = host.getBoundingClientRect();
  const boxes = selectors.flatMap(selector => {
    const nodes = [...host.querySelectorAll(selector)];
    if (!nodes.length) throw new Error("D-082 SVG child missing: " + selector);
    return nodes.map(node => {
      if (!isSvg(node)) throw new Error("D-082 expected an SVG child");
      const r = node.getBoundingClientRect();
      const style = styleOf(node);
      const half = style.stroke === "none" ? 0 : parseFloat(style.strokeWidth) / 2;
      const matrix = half && style.vectorEffect !== "non-scaling-stroke" ? node.getScreenCTM?.() : null;
      if (half && style.vectorEffect !== "non-scaling-stroke" && !matrix && !env) {
        throw new Error("D-082 SVG transform missing");
      }
      const dx = matrix ? half * Math.hypot(matrix.a, matrix.c) : half;
      const dy = matrix ? half * Math.hypot(matrix.b, matrix.d) : half;
      return {
        left: Math.floor((r.left - origin.left + margin - dx) * dpr),
        top: Math.floor((r.top - origin.top + margin - dy) * dpr),
        right: Math.ceil((r.right - origin.left + margin + dx) * dpr),
        bottom: Math.ceil((r.bottom - origin.top + margin + dy) * dpr),
      };
    });
  });
  if (badge) {
    const matches = [...host.querySelectorAll(".j3-graph-plane .j3-status")].filter(el => el.textContent.trim() === badge);
    if (matches.length !== 1) throw new Error("D-082 expected one named badge");
    const el = badge === "Working" ? matches[0].closest(".j3-node-chip-body, .j3-node-body") : matches[0];
    const r = el.getBoundingClientRect();
    boxes.push({ badge: true, left: Math.floor((r.left - origin.left + margin) * dpr),
      top: Math.floor((r.top - origin.top + margin) * dpr), right: Math.ceil((r.right - origin.left + margin) * dpr),
      bottom: Math.ceil((r.bottom - origin.top + margin) * dpr) });
  }
  return boxes;
}

function delta(a, b, i) {
  let max = 0;
  for (let j = i * 4; j < i * 4 + 4; j++) max = Math.max(max, Math.abs(a[j] - b[j]));
  return max;
}

// A156 fixes the complete geometry for these four captures. A list row cannot
// introduce new geometry or transfer an exception to another profile.
const axis = (part, property, v138, kit) => ({ part, property, v138, kit, delta: kit - v138 });
const s2 = [
  axis("edge", "x", 96.24791717529297, 295.70416259765625),
  axis("edge", "width", 52.541664123535156, 52.54168701171875),
  axis("edge", "height", 168.13336181640625, 148.73333740234375),
  axis("endpointBody", "x", 133.83541870117188, 119.89167022705078),
];
const geometry = new Map([
  ["j3graph/default/w412-dpr1-s2", s2],
  ["j3graph/edge-hot/w412-dpr1-s2", s2],
  ["j3graph/edge-hot/w412-dpr1-s1", [
    axis("edge", "x", 189.9140625, 192.25), axis("endpointBody", "x", 106.4140625, 108.75),
  ]],
  ["j3graph/edge-hot/w412-touch-dpr1-s1", [
    axis("edge", "x", 187.9140625, 190.25), axis("endpointBody", "x", 104.4140625, 106.75),
  ]],
]);

// j3w1 raised the limit to two steps for these two chip pixels of the touch Working badge only (oq-bfa7f217a5dec98430641fe2).
const workingPixels = new Set(["207,143", "206,144"]);

export function checkSvgAA(key, entry, c, pair, runnerClass, read = readFixture) {
  requireFact(typeof runnerClass === "string" && runnerClass.length > 0, "runner class missing");
  const { width, height, runs, reference, selectors, base, rectDeltas } = entry;
  const n = width * height;
  requireFact(/^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9.-]+$/.test(key) && !key.includes("..") &&
    validInt(width, 16384) && validInt(height, 16384) && n > 0 && validInt(base, n), "invalid capture");
  requireFact(Array.isArray(runs) && runs.every(r => typeof r === "string" && r.trim()) &&
    new Set(runs).size >= 3 && runs.includes(reference), "invalid reference runs");
  const badge = key === "j3graph/default/w412-dpr1-s2" ? "Review" :
    key === "j3graph/default/w412-touch-dpr1-s2" ? "Working" : undefined;
  requireFact(entry.badge === badge, "unapproved badge region");
  requireFact(Array.isArray(selectors) && (badge === "Review" ? !selectors.length : selectors.length) && selectors.every(s => typeof s === "string" && s.trim()),
    "missing child selectors");
  requireFact(isDeepStrictEqual(rectDeltas, geometry.get(key) ?? []) && isDeepStrictEqual(c.rectDeltas, rectDeltas) &&
    isDeepStrictEqual(c.facts?.rectDifferences, [...new Set(rectDeltas.map(r => r.part))]) &&
    c.facts?.rectsEqual === !rectDeltas.length && c.facts.valuesEqual === !c.differences.length,
    "values or geometry differ from ruled base");
  const boxes = [];
  for (const side of ["kit", "v138"]) {
    const limit = entry[side];
    requireFact(validInt(limit?.count, n) && validInt(limit?.delta, 255), "invalid " + side + " limits");
    const bounds = c.record?.[side]?.svgBoxes;
    requireFact(Array.isArray(bounds) && bounds.filter(b => b.badge).length === Number(Boolean(badge)) &&
      bounds.filter(b => !b.badge).length >= selectors.length && bounds.every(b =>
      [b.left, b.top, b.right, b.bottom].every(Number.isSafeInteger) && b.left < b.right && b.top < b.bottom),
      "invalid " + side + " bounds");
    boxes.push(...bounds);
  }

  let rgba, referencePage;
  try {
    const stem = key.replaceAll("/", "_");
    rgba = gunzipSync(read(stem + ".rgba.gz"), { maxOutputLength: 4 * n });
    referencePage = PNG.sync.read(read(stem + ".png"));
    if (rgba.length !== n * 4 || referencePage.width !== width || referencePage.height !== height) throw new Error();
  } catch {
    throw new Error("D-082 reference missing or invalid");
  }
  const kit = PNG.sync.read(pair.kit);
  const v138 = PNG.sync.read(pair.v138);
  const size = `${width}x${height}`;
  requireFact(c.pixels.kitSize === size && c.pixels.v138Size === size &&
    [kit, v138].every(img => img.width === width && img.height === height), "crop size mismatch");
  const result = { kit: { count: 0, delta: 0 }, v138: { count: 0, delta: 0 }, runnerClass };
  const svgCount = { kit: 0, v138: 0 };
  const badgeCap = badge === "Working" ? 2 : badge === "Review" ? 1 : 0;
  let badgeCount = 0, badgeDelta = 0;
  const change = (side, i, d) => {
    if (!d) return;
    const x = i % width, y = Math.floor(i / width);
    const contains = b => x >= b.left && x < b.right && y >= b.top && y < b.bottom;
    if (selectors.length && boxes.some(b => !b.badge && contains(b))) {
      requireFact(++svgCount[side] <= entry[side].count && d <= entry[side].delta, side + " exceeds SVG limits");
    } else {
      const step = badge === "Working" && workingPixels.has(`${x},${y}`) ? 2 : 1;
      requireFact(side === "kit" && d <= step && boxes.some(b => b.badge && contains(b)) &&
        ++badgeCount <= badgeCap, side + " outside named SVG or badge limits");
      badgeDelta = Math.max(badgeDelta, d);
    }
    result[side].count++;
    result[side].delta = Math.max(result[side].delta, d);
  };
  let original = 0, changed = 0;
  for (let i = 0; i < n; i++) {
    if (delta(rgba, referencePage.data, i)) original++;
    if (delta(kit.data, v138.data, i)) changed++;
    change("kit", i, delta(kit.data, rgba, i));
    change("v138", i, delta(v138.data, referencePage.data, i));
  }
  if (badge) result.badge = { count: badgeCount, delta: badgeDelta };
  requireFact(original === base && changed === c.pixels.changed &&
    Math.abs(changed - base) <= entry.kit.count + entry.v138.count + badgeCap, "difference count mismatch");
  return result;
}
