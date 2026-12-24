#!/usr/bin/env node
/**
 * A112 region-mask attribution tool for J3Dialog, J3Drawer, J3Prose and live phone sheet (A168) fractional-DPR
 * composite parity allowances (following the A90 precedent).
 *
 * Derives disjoint crop-space device-pixel region masks purely from each
 * capture's measured part rects (`values.json` -> `v138.rects`, `v138.rect`,
 * `profile.dpr`, 4 CSS px parity crop margin) and counts every changed
 * magenta pixel `[255, 0, 255, 255]` in `diff.png`.
 *
 * Rules enforced (A112):
 * - Both `v138Sha256` and `kitSha256` must be present (64 lowercase hex digits).
 * - `diff.png` dimensions and magenta pixel count must match `values.json`.
 * - Every changed pixel must fall into exactly one ruled region mask:
 *   zero unassigned pixels, zero mask overlaps, and NO "other"/residual bucket.
 * - Any entry that includes a temporary cause (`a87-1-cancel-text`, #450) is
 *   marked temporary as a whole (`removalTrigger: 450`); permanent-only
 *   composites name `#451` (`removalTrigger: 451`).
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { PNG } from "pngjs";

const MARGIN_CSS = 4;
const SHA256_RE = /^[0-9a-f]{64}$/;
const SIZE_RE = /^([1-9]\d*)x([1-9]\d*)$/;

export const CAUSE_CATALOG = Object.freeze({
  "a29-title-line": Object.freeze({
    id: "a29-title-line",
    ruling: "A29",
    temporary: false,
    label: "A29 title line",
  }),
  "a89-frame-seam": Object.freeze({
    id: "a89-frame-seam",
    ruling: "A89",
    temporary: false,
    label: "A89-class frame border seam phase",
  }),
  "a89-cancel-border-phase": Object.freeze({
    id: "a89-cancel-border-phase",
    ruling: "A89",
    temporary: false,
    label: "A89-class Cancel border phase",
  }),
  "a89-confirm-border-phase": Object.freeze({
    id: "a89-confirm-border-phase",
    ruling: "A89",
    temporary: false,
    label: "A89-class Confirm border phase",
  }),
  "a32-5-spinner-arc": Object.freeze({
    id: "a32-5-spinner-arc",
    ruling: "A32.5",
    temporary: false,
    label: "A32.5 spinner arc",
  }),
  "a112-close-glyph-phase": Object.freeze({
    id: "a112-close-glyph-phase",
    ruling: "A112",
    temporary: false,
    label: "A112: close-glyph raster phase at fractional DPR (A89 class)",
  }),
  "a87-1-cancel-text": Object.freeze({
    id: "a87-1-cancel-text",
    ruling: "A87.1/#450",
    temporary: true,
    label: "#450 Cancel text color",
  }),
  "a87-2-title-left-bearing": Object.freeze({
    id: "a87-2-title-left-bearing",
    ruling: "A87.2",
    temporary: false,
    label: "A87.2 title left-bearing overhang (overflow: visible vs v1.38 overflow: hidden)",
  }),
});

const USAGE = `Usage: node packages/ui/tests/parity/tools/region-mask-attribution.mjs \\
  (--capture <capture-dir> | --report <report-dir> [--report <report-dir> ...]) \\
  [--component <id>] [--state <name>] [--profile <name>] \\
  [--fractional-only] [--json | --markdown]`;

function toDeviceBox(rect, clipX, clipY, dpr) {
  return {
    x0: (rect.x - clipX) * dpr,
    y0: (rect.y - clipY) * dpr,
    x1: (rect.x + rect.width - clipX) * dpr,
    y1: (rect.y + rect.height - clipY) * dpr,
  };
}

/**
 * Builds disjoint crop-space device-pixel region masks from a capture's
 * measured v1.38 part rects (verified equal to kit rects when `rectsEqual`).
 */
export function buildDialogDrawerMasks(values) {
  const dpr = values?.profile?.dpr;
  const width = values?.profile?.width;
  const rootRect = values?.v138?.rect;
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
  if (!boxes.root || !boxes.content || !boxes.header) {
    throw new Error("Capture v138.rects must include root, content, and header");
  }

  const padCss = width <= 600 ? 12 : 16;
  const hasCancelColorDiff = (values.differences ?? []).some(
    diff => diff.part === "cancel" && diff.property === "color",
  );

  const masks = [];

  // 1. A29 header::after title line: bottom 1 CSS px of header, inset left/right by modal padding.
  masks.push({
    ...CAUSE_CATALOG["a29-title-line"],
    test: (x, y) =>
      x >= Math.floor(boxes.header.x0 + padCss * dpr) &&
      x <= Math.floor(boxes.header.x1 - padCss * dpr) &&
      y >= Math.floor(boxes.header.y1 - dpr - 1) &&
      y <= Math.floor(boxes.header.y1),
  });

  // 2. A89-class 1 CSS px root frame border seam ring between root outer edge and content inner edge.
  masks.push({
    ...CAUSE_CATALOG["a89-frame-seam"],
    test: (x, y) => {
      const inRoot =
        x >= Math.floor(boxes.root.x0) &&
        x < Math.ceil(boxes.root.x1) &&
        y >= Math.floor(boxes.root.y0) &&
        y < Math.ceil(boxes.root.y1);
      if (!inRoot) return false;
      return (
        x <= Math.floor(boxes.content.x0) ||
        x >= Math.floor(boxes.content.x1) - 1 ||
        y <= Math.floor(boxes.content.y0) ||
        y >= Math.floor(boxes.content.y1) - 1
      );
    },
  });

  // 3. A112 close-glyph raster phase (header close SVG rect).
  if (boxes.closeGlyph) {
    masks.push({
      ...CAUSE_CATALOG["a112-close-glyph-phase"],
      test: (x, y) =>
        x >= Math.floor(boxes.closeGlyph.x0) &&
        x < Math.ceil(boxes.closeGlyph.x1) &&
        y >= Math.floor(boxes.closeGlyph.y0) &&
        y < Math.ceil(boxes.closeGlyph.y1),
    });
  }

  // 4. A32.5 busy spinner arc (busyArc SVG rect): J3Dialog's submitting and J3ConfirmDialog's busy (A263). No other state:
  //    without an arc, J3ConfirmDialog's busyArc part is the whole Confirm button.
  const drawsArc = values.state === "submitting" || (values.component === "j3confirmdialog" && values.state === "busy");
  if (drawsArc && boxes.busyArc) {
    masks.push({
      ...CAUSE_CATALOG["a32-5-spinner-arc"],
      test: (x, y) =>
        x >= Math.floor(boxes.busyArc.x0) &&
        x < Math.ceil(boxes.busyArc.x1) &&
        y >= Math.floor(boxes.busyArc.y0) &&
        y < Math.ceil(boxes.busyArc.y1),
    });
  }

  // 5. Cancel button outer 1 CSS px border ring (A89 phase) vs interior label text (#450).
  if (boxes.cancel) {
    const cx0 = Math.floor(boxes.cancel.x0);
    const cx1 = Math.ceil(boxes.cancel.x1);
    const cy0 = Math.floor(boxes.cancel.y0);
    const cy1 = Math.ceil(boxes.cancel.y1);
    const onCancelBorder = (x, y) =>
      x >= cx0 &&
      x <= cx1 &&
      y >= cy0 &&
      y <= cy1 &&
      (x <= Math.floor(boxes.cancel.x0 + dpr) ||
        x >= Math.floor(boxes.cancel.x1 - dpr) ||
        y <= Math.floor(boxes.cancel.y0 + dpr) ||
        y >= Math.floor(boxes.cancel.y1 - dpr));
    masks.push({
      ...CAUSE_CATALOG["a89-cancel-border-phase"],
      test: onCancelBorder,
    });
    if (hasCancelColorDiff) {
      masks.push({
        ...CAUSE_CATALOG["a87-1-cancel-text"],
        test: (x, y) =>
          x >= cx0 && x <= cx1 && y >= cy0 && y <= cy1 && !onCancelBorder(x, y),
      });
    }
  }

  // 6. Confirm button outer 1 CSS px border ring (A89 phase).
  if (boxes.confirm) {
    const bx0 = Math.floor(boxes.confirm.x0);
    const bx1 = Math.ceil(boxes.confirm.x1);
    const by0 = Math.floor(boxes.confirm.y0);
    const by1 = Math.ceil(boxes.confirm.y1);
    masks.push({
      ...CAUSE_CATALOG["a89-confirm-border-phase"],
      test: (x, y) =>
        x >= bx0 &&
        x <= bx1 &&
        y >= by0 &&
        y <= by1 &&
        (x <= Math.floor(boxes.confirm.x0 + dpr) ||
          x >= Math.floor(boxes.confirm.x1 - dpr) ||
          y <= Math.floor(boxes.confirm.y0 + dpr) ||
          y >= Math.floor(boxes.confirm.y1 - dpr)),
    });
  }

  // 7. A87.2 title left-bearing overhang at fractional DPR (1 device px column at floor(title.x0)).
  if (boxes.title && !Number.isInteger(dpr) && boxes.title.x0 > Math.floor(boxes.title.x0)) {
    masks.push({
      ...CAUSE_CATALOG["a87-2-title-left-bearing"],
      test: (x, y) =>
        x === Math.floor(boxes.title.x0) &&
        y >= Math.floor(boxes.title.y0) &&
        y < Math.ceil(boxes.title.y1),
    });
  }

  return masks;
}

// A152/A155: all four layout samples must agree. Coordinates are relative
// to the prose root, so only the crop margin and DPR enter this conversion.
function proseMasks(values) {
  const { v138, kit } = values.pixels.proseLayout;
  const layout = v138.after;
  const dpr = values.profile.dpr;
  if (!values.facts.valuesEqual || ![v138.before, kit.before, kit.after].every(r => isDeepStrictEqual(r, layout))) {
    throw new Error("A155 requires matching Prose values and A152 layout rectangles");
  }
  const device = rect => toDeviceBox(rect, -MARGIN_CSS, -MARGIN_CSS, dpr);
  const bars = layout.fences.flatMap(f => f.bars);
  const lines = layout.fences.flatMap(f => f.lines).map(device);
  // As with dialog headers, the last CSS pixel snaps to the device grid.
  // Check the actual changed row and exact count separately in the composite.
  const rule = (id, label, rects, inset) => {
    const boxes = rects.map(device);
    return { id, label, ruling: "A29", test: (x, y) => boxes.some(b =>
      x >= Math.floor(b.x0 + inset * dpr) && x < Math.ceil(b.x1 - inset * dpr) &&
      y >= Math.floor(b.y1 - dpr - 1) && y < Math.ceil(b.y1)) };
  };
  return [
    rule("a29-heading", "A29 heading rule", layout.rules, 0),
    rule("a29-fence", "A29 fence header", bars, 12),
    { id: "a98-shell", label: "A98 shell glyphs", ruling: "A98", test: (x, y) =>
      lines.some(b => x + 0.5 >= b.x0 && x + 0.5 < b.x1 && y + 0.5 >= b.y0 && y + 0.5 < b.y1) },
  ];
}

/**
 * A168: per-element masks for a live phone sheet, whose crop is exactly its border box. Both sides must record the
 * same element rectangles, and only the ruled scrim value may differ. A line mask covers only the line's own edge,
 * one device pixel either side; text and icon masks cover their drawn box. Nothing covers the sheet's open surface.
 */
function sheetMasks(values) {
  const { v138, kit } = values.pixels.sheetLayout;
  const dpr = values.profile.dpr;
  if (!isDeepStrictEqual(v138, kit) || !v138.length || !isDeepStrictEqual(values.v138.rect, values.kit.rect) ||
      values.differences.some(d => d.part !== "::backdrop")) {
    throw new Error("A168 requires equal sheet layouts, edges and values apart from the scrim");
  }
  // The screenshot starts at the sheet's rounded device pixel, but Chromium may paint an element at a fractional x
  // (scale 0.8) from its measured or its rounded CSS edge, so each edge spans both, plus one antialiased pixel.
  const { x: left, y: top } = values.v138.rect;
  // A fractional top is cropped from the row its rounded CSS edge is drawn on (A210, sheetTopRow in parity-lib.mjs).
  const firstRow = Number.isInteger(top) ? Math.round(top * dpr) : Math.ceil(Math.round(top) * dpr);
  const span = (start, size, offset, origin = Math.round(offset * dpr)) => {
    const at = css => [css, Math.round(css)].map(v => v * dpr - origin);
    const [near, far] = [at(offset + start), at(offset + start + size)];
    return {
      from: Math.floor(Math.min(...near)) - 1, fromEnd: Math.ceil(Math.max(...near) + dpr) + 1,
      toStart: Math.floor(Math.min(...far) - dpr) - 1, to: Math.ceil(Math.max(...far)) + 1,
    };
  };
  const box = m => ({ x: span(m.x, m.width, left), y: span(m.y, m.height, top, firstRow) });
  const inside = (b, x, y) => x >= b.x.from && x < b.x.to && y >= b.y.from && y < b.y.to;
  const near = (s, v, extra = 0) => v < s.fromEnd + extra || v >= s.toStart - extra;
  const onRing = (b, x, y) => inside(b, x, y) && (near(b.x, x) || near(b.y, y));
  // A key cap's rounded corner turns inside the ring by at most its 3 px radius.
  const radius = Math.ceil(3 * dpr);
  const onKey = (b, x, y) => onRing(b, x, y) || (inside(b, x, y) && near(b.x, x, radius) && near(b.y, y, radius));
  const kinds = [
    ["text", "text glyphs", inside], ["icon", "icon strokes", inside], ["key", "key cap borders", onKey],
    ["divider", "divider line", inside], ["field", "filter field border", onRing], ["row", "selected row edge", onRing], ["frame", "sheet border", onRing],
  ].map(([kind, label, test]) => ({ kind, label, test, boxes: v138.filter(m => m.kind === kind).map(box) }));
  const kindAt = (x, y) => kinds.find(k => k.boxes.some(b => k.test(b, x, y)))?.kind;
  return kinds.map(({ kind, label }) => ({
    id: `a168-${kind}`, label: `A168 ${label}`, ruling: "A168", test: (x, y) => kindAt(x, y) === kind,
  }));
}

function profileString(profile) {
  if (!profile) return "unknown";
  return `w${profile.width}${profile.touch ? "-touch" : ""}-dpr${profile.dpr}-s${profile.scale}`;
}

/**
 * Attributes every changed pixel in a capture's `diff.png` using region masks
 * built from `values.json`. Fails on any unassigned pixel, mask overlap,
 * missing SHA-256, or count/size mismatch.
 */
export function attributeCapture({ values, diffPng, masks: customMasks } = {}) {
  const errors = [];
  const pixels = values?.pixels ?? {};
  const v138Sha256 = pixels.v138Sha256 ?? null;
  const kitSha256 = pixels.kitSha256 ?? null;
  const v138Size = pixels.v138Size ?? null;
  const kitSize = pixels.kitSize ?? null;
  const changed = pixels.changed;

  if (typeof v138Sha256 !== "string" || !SHA256_RE.test(v138Sha256)) {
    errors.push("Missing or invalid v138Sha256 pin");
  }
  if (typeof kitSha256 !== "string" || !SHA256_RE.test(kitSha256)) {
    errors.push("Missing or invalid kitSha256 pin");
  }
  if (!Number.isSafeInteger(changed) || changed < 0) {
    errors.push("Missing or invalid pixels.changed count");
  }
  if (values?.facts?.rectsEqual !== true) {
    errors.push("Capture rectsEqual is not true; region-mask attribution requires equal part rects");
  }
  const v138Dims = typeof v138Size === "string" ? SIZE_RE.exec(v138Size) : null;
  const kitDims = typeof kitSize === "string" ? SIZE_RE.exec(kitSize) : null;
  if (!v138Dims || !kitDims || v138Size !== kitSize) {
    errors.push(`Crop sizes must be equal and valid (got v138=${v138Size}, kit=${kitSize})`);
  }

  let png;
  try {
    png = PNG.sync.read(diffPng);
  } catch (error) {
    errors.push(`Cannot decode diff.png: ${error.message}`);
  }
  if (png && v138Dims) {
    const expectedW = Number(v138Dims[1]);
    const expectedH = Number(v138Dims[2]);
    if (png.width !== expectedW || png.height !== expectedH) {
      errors.push(`diff.png dimensions ${png.width}x${png.height} do not match ${v138Size}`);
    }
  }

  let masks = customMasks;
  if (!masks) {
    try {
      masks = values?.component === "j3prose" && values.state === "markdown"
        ? proseMasks(values) : values?.pixels?.sheetLayout ? sheetMasks(values) : buildDialogDrawerMasks(values);
    } catch (error) {
      errors.push(error.message);
      masks = [];
    }
  }

  const counts = {};
  const boxes = {};
  let diffChanged = 0;
  let unassignedCount = 0;
  const unassignedSamples = [];
  let overlapCount = 0;
  const overlapSamples = [];

  if (png && masks.length > 0) {
    for (let y = 0; y < png.height; y++) {
      for (let x = 0; x < png.width; x++) {
        const idx = (y * png.width + x) * 4;
        if (
          png.data[idx] !== 255 ||
          png.data[idx + 1] !== 0 ||
          png.data[idx + 2] !== 255 ||
          png.data[idx + 3] !== 255
        ) {
          continue;
        }
        diffChanged += 1;
        const hits = [];
        for (const mask of masks) {
          if (mask.test(x, y)) hits.push(mask);
        }
        if (hits.length === 0) {
          unassignedCount += 1;
          if (unassignedSamples.length < 16) unassignedSamples.push([x, y]);
        } else if (hits.length > 1) {
          overlapCount += 1;
          if (overlapSamples.length < 16) {
            overlapSamples.push({ x, y, masks: hits.map(h => h.id) });
          }
        } else {
          const hit = hits[0];
          counts[hit.id] = (counts[hit.id] ?? 0) + 1;
          const b = boxes[hit.id];
          if (!b) {
            boxes[hit.id] = { minX: x, maxX: x, minY: y, maxY: y };
          } else {
            if (x < b.minX) b.minX = x;
            if (x > b.maxX) b.maxX = x;
            if (y < b.minY) b.minY = y;
            if (y > b.maxY) b.maxY = y;
          }
        }
      }
    }
  }

  if (png && Number.isSafeInteger(changed) && diffChanged !== changed) {
    errors.push(`diff.png changed pixel count (${diffChanged}) mismatch with values.json (${changed})`);
  }
  if (unassignedCount > 0) {
    errors.push(
      `Found ${unassignedCount} unassigned changed pixel(s) outside ruled region masks (samples: ${JSON.stringify(unassignedSamples.slice(0, 5))})`,
    );
  }
  if (overlapCount > 0) {
    errors.push(
      `Found ${overlapCount} changed pixel(s) matching multiple masks (samples: ${JSON.stringify(overlapSamples.slice(0, 5))})`,
    );
  }

  for (const id of ["a29-heading", "a29-fence"]) {
    if (boxes[id] && boxes[id].minY !== boxes[id].maxY) errors.push(id + " must occupy exactly one row");
  }
  const attributedSum = Object.values(counts).reduce((sum, n) => sum + n, 0);
  if (Number.isSafeInteger(changed) && attributedSum !== changed && errors.length === 0) {
    errors.push(`Attributed pixel sum (${attributedSum}) does not equal changed (${changed})`);
  }

  const causes = masks
    .filter(mask => (counts[mask.id] ?? 0) > 0)
    .map(mask => ({
      id: mask.id,
      ruling: mask.ruling,
      label: mask.label,
      temporary: Boolean(mask.temporary),
      pixels: counts[mask.id],
      box: boxes[mask.id],
    }));

  const temporary = causes.some(c => c.temporary);
  const removalTrigger = temporary ? 450 : 451;
  const ok =
    errors.length === 0 &&
    unassignedCount === 0 &&
    overlapCount === 0 &&
    attributedSum === changed;

  return {
    ok,
    component: values?.component ?? null,
    state: values?.state ?? null,
    profile: profileString(values?.profile),
    dpr: values?.profile?.dpr ?? null,
    changed: Number.isSafeInteger(changed) ? changed : null,
    diffChanged,
    attributedSum,
    unassignedCount,
    unassignedSamples,
    overlapCount,
    overlapSamples,
    v138Size,
    kitSize,
    v138Sha256,
    kitSha256,
    maxChannelDelta: pixels.maxChannelDelta ?? null,
    counts,
    boxes,
    causes,
    temporary,
    removalTrigger,
    errors,
  };
}

export function attributeCaptureDir(captureDir, options = {}) {
  const valuesPath = path.join(captureDir, "values.json");
  const diffPath = path.join(captureDir, "diff.png");
  if (!existsSync(valuesPath) || !existsSync(diffPath)) {
    throw new Error(`Capture directory ${captureDir} must contain values.json and diff.png`);
  }
  const values = JSON.parse(readFileSync(valuesPath, "utf8"));
  const diffPng = readFileSync(diffPath);
  return attributeCapture({ values, diffPng, ...options });
}

function collectCaptureDirs(reportDir) {
  const found = [];
  const walk = (dir, depth) => {
    if (depth > 4) return;
    if (existsSync(path.join(dir, "values.json")) && existsSync(path.join(dir, "diff.png"))) {
      found.push(dir);
      return;
    }
    for (const entry of readdirSync(dir).sort()) {
      const full = path.join(dir, entry);
      if (statSync(full).isDirectory()) walk(full, depth + 1);
    }
  };
  walk(reportDir, 0);
  return found;
}

export function attributeReportDirs(reportDirs, filters = {}) {
  const captures = [];
  for (const reportDir of reportDirs) {
    for (const dir of collectCaptureDirs(reportDir)) {
      const values = JSON.parse(readFileSync(path.join(dir, "values.json"), "utf8"));
      if (filters.component && values.component !== filters.component) continue;
      if (filters.state && values.state !== filters.state) continue;
      const prof = profileString(values.profile);
      if (filters.profile && prof !== filters.profile) continue;
      if (filters.fractionalOnly && Number.isInteger(values.profile?.dpr)) continue;
      if (!values.pixels?.changed || values.facts?.rectsEqual !== true) continue;
      const diffPng = readFileSync(path.join(dir, "diff.png"));
      captures.push(attributeCapture({ values, diffPng }));
    }
  }
  captures.sort((a, b) =>
    `${a.component}/${a.state}/${a.profile}`.localeCompare(`${b.component}/${b.state}/${b.profile}`),
  );
  const failed = captures.filter(c => !c.ok).length;
  return {
    ok: failed === 0 && captures.length > 0,
    total: captures.length,
    passed: captures.length - failed,
    failed,
    captures,
  };
}

export function formatMarkdown(report) {
  const rows = "captures" in report ? report.captures : [report];
  const lines = [
    "| Component | State | Profile | Changed | Per-cause region-mask counts | Trigger | Result |",
    "|---|---|---|---:|---|---|---|",
  ];
  for (const c of rows) {
    const breakdown = c.causes
      .map(item => `${item.id}=${item.pixels}`)
      .join(", ");
    lines.push(
      `| ${c.component} | ${c.state} | ${c.profile} | ${c.changed} | ${breakdown}${c.unassignedCount ? ` (UNASSIGNED=${c.unassignedCount})` : ""} | #${c.removalTrigger} | ${c.ok ? "PASS" : "FAIL"} |`,
    );
  }
  return lines.join("\n") + "\n";
}

function parseCli(argv) {
  const opts = {
    capture: null,
    reports: [],
    component: null,
    state: null,
    profile: null,
    fractionalOnly: false,
    format: "markdown",
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const next = () => {
      if (i + 1 >= argv.length || argv[i + 1].startsWith("--")) {
        throw new Error(`${flag} needs a value\n${USAGE}`);
      }
      return argv[++i];
    };
    if (flag === "--capture") opts.capture = path.resolve(next());
    else if (flag === "--report") opts.reports.push(path.resolve(next()));
    else if (flag === "--component") opts.component = next();
    else if (flag === "--state") opts.state = next();
    else if (flag === "--profile") opts.profile = next();
    else if (flag === "--fractional-only") opts.fractionalOnly = true;
    else if (flag === "--json") opts.format = "json";
    else if (flag === "--markdown") opts.format = "markdown";
    else throw new Error(`Unknown argument ${flag}\n${USAGE}`);
  }
  if (!opts.capture && opts.reports.length === 0) {
    throw new Error(`Provide --capture or --report\n${USAGE}`);
  }
  if (opts.capture && opts.reports.length > 0) {
    throw new Error(`Use either --capture or --report, not both\n${USAGE}`);
  }
  return opts;
}

export function main(argv = process.argv.slice(2)) {
  let opts;
  try {
    opts = parseCli(argv);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    return 2;
  }
  const result = opts.capture
    ? attributeCaptureDir(opts.capture)
    : attributeReportDirs(opts.reports, {
        component: opts.component,
        state: opts.state,
        profile: opts.profile,
        fractionalOnly: opts.fractionalOnly,
      });
  if (opts.format === "json") {
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  } else {
    process.stdout.write(formatMarkdown(result));
  }
  return result.ok ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exitCode = main(process.argv.slice(2));
}
