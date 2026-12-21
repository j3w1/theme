// D-082. The kit reference is lossless RGBA. One bit marks each pre-existing difference.
// The binary mask contains no reference-page colour values.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { isDeepStrictEqual } from "node:util";
import { PNG } from "pngjs";
import captures from "../../packages/ui/tests/parity/d082/captures.json" with { type: "json" };

export const svgCaptures = Object.freeze(captures);
const readFixture = name => readFileSync(new URL("../../packages/ui/tests/parity/d082/" + name, import.meta.url));
const validInt = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
const requireFact = (condition, fact) => {
  if (!condition) throw new Error("D-082 " + fact);
};

// Evaluated in the page after placement. SVG bounds exclude stroke. Expand before rounding.
export function svgBoxes({ root, selectors, margin, dpr }, env) {
  const host = (env?.document ?? document).querySelector(root);
  const isSvg = env?.isSvg ?? (node => node instanceof SVGGraphicsElement);
  const styleOf = env?.getComputedStyle ?? getComputedStyle;
  const origin = host.getBoundingClientRect();
  return selectors.flatMap(selector => {
    const nodes = [...host.querySelectorAll(selector)];
    if (!nodes.length) throw new Error("D-082 SVG child missing: " + selector);
    return nodes.map(node => {
      if (!isSvg(node)) throw new Error("D-082 expected an SVG child");
      const r = node.getBoundingClientRect();
      const style = styleOf(node);
      const half = style.stroke === "none" ? 0 : parseFloat(style.strokeWidth) / 2;
      return {
        left: Math.floor((r.left - origin.left + margin - half) * dpr),
        top: Math.floor((r.top - origin.top + margin - half) * dpr),
        right: Math.ceil((r.right - origin.left + margin + half) * dpr),
        bottom: Math.ceil((r.bottom - origin.top + margin + half) * dpr),
      };
    });
  });
}

function delta(a, b, i) {
  let max = 0;
  for (let j = i * 4; j < i * 4 + 4; j++) max = Math.max(max, Math.abs(a[j] - b[j]));
  return max;
}

export function checkSvgAA(key, entry, c, pair, runnerClass, read = readFixture) {
  requireFact(typeof runnerClass === "string" && runnerClass.length > 0, "runner class missing");
  const { width, height, runs, reference, selectors, base, rectDeltas } = entry;
  const n = width * height;
  requireFact(/^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9.-]+$/.test(key) && !key.includes("..") &&
    validInt(width, 16384) && validInt(height, 16384) && n > 0 && validInt(base, n), "invalid capture");
  requireFact(Array.isArray(runs) && runs.every(r => typeof r === "string" && r.trim()) &&
    new Set(runs).size >= 3 && runs.includes(reference), "invalid reference runs");
  requireFact(Array.isArray(selectors) && selectors.length && selectors.every(s => typeof s === "string" && s.trim()),
    "missing child selectors");
  requireFact(Array.isArray(rectDeltas) && isDeepStrictEqual(c.rectDeltas, rectDeltas) &&
    isDeepStrictEqual(c.facts?.rectDifferences, [...new Set(rectDeltas.map(r => r.part))]) &&
    c.facts?.rectsEqual === !rectDeltas.length && c.facts.valuesEqual === !c.differences.length,
    "values or geometry differ from ruled base");
  const boxes = [];
  for (const side of ["kit", "v138"]) {
    const limit = entry[side];
    requireFact(validInt(limit?.count, n) && validInt(limit?.delta, 255), "invalid " + side + " limits");
    const bounds = c.record?.[side]?.svgBoxes;
    requireFact(Array.isArray(bounds) && bounds.length >= selectors.length && bounds.every(b =>
      [b.left, b.top, b.right, b.bottom].every(Number.isSafeInteger) && b.left < b.right && b.top < b.bottom),
      "invalid " + side + " bounds");
    boxes.push(...bounds);
  }

  let rgba, mask;
  try {
    const stem = key.replaceAll("/", "_");
    rgba = gunzipSync(read(stem + ".rgba.gz"), { maxOutputLength: 4 * n });
    mask = read(stem + ".bin");
    if (!Buffer.isBuffer(mask) || rgba.length !== n * 4 || mask.length !== Math.ceil(n / 8) ||
        (n % 8 && mask.at(-1) >> (n % 8))) throw new Error();
  } catch {
    throw new Error("D-082 reference missing or invalid");
  }
  const kit = PNG.sync.read(pair.kit);
  const v138 = PNG.sync.read(pair.v138);
  const size = `${width}x${height}`;
  requireFact(c.pixels.kitSize === size && c.pixels.v138Size === size &&
    [kit, v138].every(img => img.width === width && img.height === height), "crop size mismatch");
  const result = { kit: { count: 0, delta: 0 }, v138: { count: 0, delta: 0 }, runnerClass };
  const change = (side, i, d) => {
    if (!d) return;
    const x = i % width, y = Math.floor(i / width);
    requireFact(boxes.some(b => x >= b.left && x < b.right && y >= b.top && y < b.bottom),
      side + " outside named SVG children");
    result[side].count++;
    result[side].delta = Math.max(result[side].delta, d);
    requireFact(result[side].count <= entry[side].count && d <= entry[side].delta, side + " exceeds limits");
  };
  let marked = 0, changed = 0;
  for (let i = 0; i < n; i++) {
    if (delta(kit.data, v138.data, i)) changed++;
    change("kit", i, delta(kit.data, rgba, i));
    // Outside the base mask the original sides were identical. Compare to the original
    // kit, so a kit-only change is never charged to the live reference page.
    const d = delta(v138.data, rgba, i);
    if (mask[i >> 3] & (1 << (i % 8))) {
      marked++;
      requireFact(d > 0, "base difference disappeared");
    } else change("v138", i, d);
  }
  requireFact(marked === base && changed === c.pixels.changed &&
    Math.abs(changed - base) <= entry.kit.count + entry.v138.count, "difference count mismatch");
  return result;
}
