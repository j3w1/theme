#!/usr/bin/env node
/**
 * A112 / A117 region-mask attribution tool for J3Table (A117 #2) and J3DataTable (A117 #3)
 * fractional-DPR composite parity allowances.
 *
 * Derives disjoint crop-space device-pixel region masks purely from each capture's measured
 * part rects (`values.json` -> `v138.rects`, `v138.rect`, `profile.dpr`, 4 CSS px parity
 * crop margin) and counts every changed magenta pixel `[255, 0, 255, 255]` in `diff.png`.
 *
 * Rules enforced (A112 / A117):
 * - Both `v138Sha256` and `kitSha256` must be present (64 lowercase hex digits).
 * - `diff.png` dimensions and magenta pixel count must match `values.json`.
 * - Every changed pixel must fall into exactly one ruled region mask: zero unassigned
 *   pixels, zero mask overlaps, and NO residual/"other" bucket.
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PNG } from "pngjs";

const MARGIN_CSS = 4;
const SHA256_RE = /^[0-9a-f]{64}$/;
const SIZE_RE = /^([1-9]\d*)x([1-9]\d*)$/;

export const TABLE_CAUSE_CATALOG = Object.freeze({
  "a116-1-touch-scrollbar": Object.freeze({
    id: "a116-1-touch-scrollbar",
    ruling: "A116 #1 / decision 134",
    temporary: false,
    label: "decision 134 bottom horizontal touch scrollbar strip",
  }),
  "a48-sticky-zebra-edge": Object.freeze({
    id: "a48-sticky-zebra-edge",
    ruling: "A48 / A117 #2",
    temporary: false,
    label: "A48 fractional-DPR sticky first-column zebra row-edge seams",
  }),
  "a116-3-sticky-order-header": Object.freeze({
    id: "a116-3-sticky-order-header",
    ruling: "A116 #3 / A117 #3",
    temporary: false,
    label: "A116 #3 sticky Order th:first-child 1 CSS px snap",
  }),
  "a48-toolbar-switch": Object.freeze({
    id: "a48-toolbar-switch",
    ruling: "A48 / A117 #3",
    temporary: false,
    label: "A48 fractional-DPR toolbar switch anti-aliasing",
  }),
});

function toDeviceBox(rect, clipX, clipY, dpr) {
  return {
    x0: (rect.x - clipX) * dpr,
    y0: (rect.y - clipY) * dpr,
    x1: (rect.x + rect.width - clipX) * dpr,
    y1: (rect.y + rect.height - clipY) * dpr,
  };
}

/**
 * Builds disjoint crop-space device-pixel region masks from measured v1.38 part rects
 * (verified equal to kit rects when `facts.rectsEqual === true`).
 */
export function buildTableCompositeMasks(values) {
  const component = values?.component;
  const dpr = values?.profile?.dpr;
  const rootRect = values?.v138?.rect ?? values?.v138?.rects?.root;
  const rects = values?.v138?.rects;
  if (!Number.isFinite(dpr) || dpr <= 0 || !rootRect || !rects) {
    throw new Error("Capture values.json is missing profile.dpr, v138.rect, or v138.rects");
  }
  const clipX = rootRect.x - MARGIN_CSS;
  const clipY = rootRect.y - MARGIN_CSS;
  const boxes = {};
  for (const [part, rect] of Object.entries(rects)) {
    boxes[part] = toDeviceBox(rect, clipX, clipY, dpr);
  }

  if (component === "j3table") {
    if (!boxes.root || !boxes.table || !boxes.firstRow || !boxes.firstCell) {
      throw new Error("j3table v138.rects must include root, table, firstRow, and firstCell");
    }
    const tableBottom = Math.ceil(boxes.table.y1);
    const rootLeft = Math.floor(boxes.root.x0);
    const rootRight = Math.ceil(boxes.root.x1);
    const rootBottom = Math.ceil(boxes.root.y1);
    const colLeft = Math.floor(boxes.firstCell.x0);
    const colRight = Math.ceil(boxes.firstCell.x1);
    const bodyTop = boxes.firstRow.y0;
    const rowHeight = boxes.firstRow.y1 - boxes.firstRow.y0;
    if (!(rowHeight > 0)) {
      throw new Error("j3table firstRow rect must have positive height");
    }
    const seamYValues = [];
    for (let k = 1; ; k += 1) {
      const seamY = bodyTop + k * rowHeight;
      if (seamY > boxes.table.y1 + 1.5) break;
      seamYValues.push(seamY);
    }
    const seamHalfBand = 1.5;

    return [
      {
        ...TABLE_CAUSE_CATALOG["a116-1-touch-scrollbar"],
        test: (x, y) => x >= rootLeft && x < rootRight && y > tableBottom && y < rootBottom,
      },
      {
        ...TABLE_CAUSE_CATALOG["a48-sticky-zebra-edge"],
        test: (x, y) =>
          x >= colLeft &&
          x <= colRight &&
          y >= Math.floor(bodyTop) &&
          y <= tableBottom &&
          seamYValues.some((seamY) => Math.abs(y - seamY) <= seamHalfBand),
      },
    ];
  }

  if (component === "j3datatable") {
    if (!boxes.root || !boxes.switchTrack || !boxes.table || !boxes.orderHeader) {
      throw new Error("j3datatable v138.rects must include root, switchTrack, table, and orderHeader");
    }
    const swLeft = Math.floor(boxes.switchTrack.x0) - 1;
    const swRight = Math.ceil(boxes.switchTrack.x1) + 1;
    const swTop = Math.floor(boxes.switchTrack.y0) - 1;
    const swBottom = Math.ceil(boxes.switchTrack.y1) + 1;
    const tableTop = Math.floor(boxes.table.y0);
    const hLeft = Math.floor(boxes.orderHeader.x0);
    const hRight = Math.ceil(boxes.orderHeader.x1);
    const hTop = Math.floor(boxes.orderHeader.y0);
    const hBottom = Math.ceil(boxes.orderHeader.y1);

    return [
      {
        ...TABLE_CAUSE_CATALOG["a48-toolbar-switch"],
        test: (x, y) => x >= swLeft && x <= swRight && y >= swTop && y <= Math.min(swBottom, tableTop - 1),
      },
      {
        ...TABLE_CAUSE_CATALOG["a116-3-sticky-order-header"],
        test: (x, y) => x >= hLeft && x <= hRight && y >= Math.max(tableTop, hTop) && y <= hBottom,
      },
    ];
  }

  throw new Error(`Unsupported component for table-mask-attribution: ${String(component)}`);
}

export function attributeTableCapture({ values, diffPng }) {
  const png = Buffer.isBuffer(diffPng) ? PNG.sync.read(diffPng) : diffPng;
  const pixels = values?.pixels ?? {};
  const v138Sha256 = pixels.v138Sha256 ?? "";
  const kitSha256 = pixels.kitSha256 ?? "";
  const sizeMatch = SIZE_RE.exec(pixels.v138Size ?? "");
  const errors = [];

  if (!SHA256_RE.test(v138Sha256)) errors.push("missing or invalid v138Sha256");
  if (!SHA256_RE.test(kitSha256)) errors.push("missing or invalid kitSha256");
  if (!sizeMatch || Number(sizeMatch[1]) !== png.width || Number(sizeMatch[2]) !== png.height) {
    errors.push(`diff.png size ${png.width}x${png.height} does not match values.json ${pixels.v138Size}`);
  }
  if (values?.facts?.rectsEqual !== true) {
    errors.push("facts.rectsEqual must be true");
  }

  const masks = buildTableCompositeMasks(values);
  const counts = Object.fromEntries(masks.map((m) => [m.id, 0]));
  const boxes = Object.fromEntries(masks.map((m) => [m.id, null]));
  let diffChanged = 0;
  let unassignedCount = 0;
  let overlapCount = 0;
  const unassignedSamples = [];
  const overlapSamples = [];

  for (let y = 0; y < png.height; y += 1) {
    for (let x = 0; x < png.width; x += 1) {
      const i = (y * png.width + x) * 4;
      if (png.data[i] !== 255 || png.data[i + 1] !== 0 || png.data[i + 2] !== 255 || png.data[i + 3] !== 255) {
        continue;
      }
      diffChanged += 1;
      const matched = masks.filter((m) => m.test(x, y));
      if (matched.length === 0) {
        unassignedCount += 1;
        if (unassignedSamples.length < 10) unassignedSamples.push({ x, y });
      } else if (matched.length > 1) {
        overlapCount += 1;
        if (overlapSamples.length < 10) overlapSamples.push({ x, y, masks: matched.map((m) => m.id) });
      } else {
        const id = matched[0].id;
        counts[id] += 1;
        const b = boxes[id];
        boxes[id] = b
          ? { minX: Math.min(b.minX, x), maxX: Math.max(b.maxX, x), minY: Math.min(b.minY, y), maxY: Math.max(b.maxY, y) }
          : { minX: x, maxX: x, minY: y, maxY: y };
      }
    }
  }

  const attributedSum = Object.values(counts).reduce((a, b) => a + b, 0);
  if (diffChanged !== pixels.changed) {
    errors.push(`diff.png magenta count ${diffChanged} does not match values.json pixels.changed ${pixels.changed}`);
  }
  if (unassignedCount > 0) errors.push(`${unassignedCount} unassigned changed pixels`);
  if (overlapCount > 0) errors.push(`${overlapCount} overlapping mask pixels`);
  if (attributedSum !== pixels.changed) errors.push(`attributedSum ${attributedSum} !== changed ${pixels.changed}`);

  return {
    ok: errors.length === 0,
    errors,
    component: values.component,
    state: values.state,
    profile: `w${values.profile.width}${values.profile.touch ? "-touch" : ""}-dpr${values.profile.dpr}-s${values.profile.scale}`,
    dpr: values.profile.dpr,
    changed: pixels.changed,
    diffChanged,
    attributedSum,
    unassignedCount,
    unassignedSamples,
    overlapCount,
    overlapSamples,
    v138Size: pixels.v138Size,
    kitSize: pixels.kitSize,
    v138Sha256,
    kitSha256,
    maxChannelDelta: pixels.maxChannelDelta,
    counts,
    boxes,
  };
}

function findCaptureDirs(rootDir) {
  const found = [];
  const walk = (dir) => {
    if (!existsSync(dir)) return;
    if (existsSync(path.join(dir, "values.json")) && existsSync(path.join(dir, "diff.png"))) {
      found.push(dir);
      return;
    }
    for (const entry of readdirSync(dir)) {
      const next = path.join(dir, entry);
      if (statSync(next).isDirectory()) walk(next);
    }
  };
  walk(rootDir);
  return found.sort();
}

const TARGET_CAPTURES = new Set([
  "j3table/zebra-8/w412-touch-dpr1.25-s2",
  "j3table/zebra-8/w412-touch-dpr1.5-s2",
  "j3datatable/rest/w412-dpr1.25-s2",
]);

function main() {
  const args = process.argv.slice(2);
  const captureDirs = [];
  let componentFilter = null;
  let profileFilter = null;
  let allFound = false;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--capture") {
      captureDirs.push(args[++i]);
      allFound = true;
    } else if (arg === "--report") {
      captureDirs.push(...findCaptureDirs(args[++i]));
    } else if (arg === "--component") {
      componentFilter = args[++i];
    } else if (arg === "--profile") {
      profileFilter = args[++i];
    }
  }

  if (!captureDirs.length) {
    console.error("Usage: node packages/ui/tests/parity/tools/table-mask-attribution.mjs (--capture <dir> | --report <dir>) [--component <id>] [--profile <name>]");
    process.exit(2);
  }

  const results = [];
  for (const dir of captureDirs) {
    const values = JSON.parse(readFileSync(path.join(dir, "values.json"), "utf8"));
    const profile = `w${values.profile.width}${values.profile.touch ? "-touch" : ""}-dpr${values.profile.dpr}-s${values.profile.scale}`;
    const key = `${values.component}/${values.state}/${profile}`;
    if (componentFilter && values.component !== componentFilter) continue;
    if (profileFilter && profile !== profileFilter) continue;
    if (!allFound && !profileFilter && !TARGET_CAPTURES.has(key)) continue;
    const diffPng = readFileSync(path.join(dir, "diff.png"));
    results.push(attributeTableCapture({ values, diffPng }));
  }

  const passed = results.filter((r) => r.ok).length;
  const failed = results.length - passed;
  const summary = { ok: results.length > 0 && failed === 0, total: results.length, passed, failed, captures: results };
  console.log(JSON.stringify(summary, null, 2));
  process.exit(summary.ok ? 0 : 1);
}

const isEntry = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isEntry) main();
