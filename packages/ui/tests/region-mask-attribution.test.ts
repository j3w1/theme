import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

interface PngLike {
  width: number;
  height: number;
  data: Buffer;
}
interface PngConstructor {
  new (opts: { width: number; height: number }): PngLike;
  sync: { write(png: PngLike): Buffer };
}
const { PNG } = createRequire(import.meta.url)("pngjs") as { PNG: PngConstructor };

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const scriptPath = path.join(pkgRoot, "tests/parity/tools/region-mask-attribution.mjs");

const V138_SHA = "235364781805b4f3450c72264e29cf0858132fb91c72d669efb6b83a45daf401";
const KIT_SHA = "a590e870364487cb1813e4c8a01174604446fc8f47f1ba70fe2b6401c9bf7b92";

/** Builds a synthetic parity diff.png with dimmed grey background and magenta [255,0,255,255] changed pixels. */
function makeDiffPng(width: number, height: number, changedPoints: Array<[number, number]>): Buffer {
  const png = new PNG({ width, height });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      png.data[i] = 12;
      png.data[i + 1] = 12;
      png.data[i + 2] = 12;
      png.data[i + 3] = 255;
    }
  }
  for (const [x, y] of changedPoints) {
    const i = (y * width + x) * 4;
    png.data[i] = 255;
    png.data[i + 1] = 0;
    png.data[i + 2] = 255;
    png.data[i + 3] = 255;
  }
  return PNG.sync.write(png);
}

/** Synthetic w1024-dpr1.5-s1.3 J3Dialog submitting values.json matching measured part rects. */
function makeSubmittingValues(changed: number, overrides: Record<string, unknown> = {}) {
  return {
    component: "j3dialog",
    state: "submitting",
    profile: { width: 1024, touch: false, dpr: 1.5, scale: 1.3 },
    differences: [
      { part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" },
      { part: "content", property: "line-height", v138: "27.04px", kit: "23.4px" },
    ],
    pixels: {
      changed,
      maxChannelDelta: 63,
      v138Size: "462x218",
      kitSize: "462x218",
      v138Sha256: V138_SHA,
      kitSha256: KIT_SHA,
    },
    facts: { valuesEqual: false, rectsEqual: true, rectDifferences: [], maxChannelDelta: 63 },
    v138: {
      rect: { x: 650, y: 402, width: 300, height: 137.40625 },
      rects: {
        root: { x: 650, y: 402, width: 300, height: 137.40625 },
        content: { x: 651, y: 403, width: 298, height: 135.40625 },
        header: { x: 651, y: 403, width: 298, height: 40 },
        title: { x: 667, y: 411.296875, width: 226, height: 23.40625 },
        close: { x: 901, y: 407, width: 32, height: 32 },
        closeGlyph: { x: 908, y: 414, width: 18, height: 18 },
        body: { x: 651, y: 443, width: 298, height: 55.40625 },
        footer: { x: 651, y: 498.40625, width: 298, height: 40 },
        cancel: { x: 772, y: 506.40625, width: 72, height: 24 },
        confirm: { x: 852, y: 506.40625, width: 81, height: 24 },
        busyArc: { x: 886.5, y: 512.40625, width: 12, height: 12 },
      },
    },
    ...overrides,
  };
}

function makeStandardValues(changed: number) {
  return makeSubmittingValues(changed, {
    state: "standard",
    differences: [
      { part: "cancel", property: "color", v138: "rgb(255, 162, 167)", kit: "rgb(233, 148, 153)" },
    ],
  });
}

describe("A112 region-mask attribution tool", () => {
  it("passes when every changed pixel falls in a ruled region mask and counts sum exactly", async () => {
    const mod = await import(pathToFileURL(scriptPath).href);
    const pts: Array<[number, number]> = [
      // 4 px on A29 header::after title line (y=66, x=31..34)
      [31, 66], [32, 66], [33, 66], [34, 66],
      // 2 px on A89 left/right frame border seam (y=67, x=7 and x=454)
      [7, 67], [454, 67],
      // 3 px inside closeGlyph rect (x=[393,420), y=[24,51))
      [397, 29], [398, 30], [412, 44],
      // 2 px inside busyArc rect (x=[360.75,378.75), y=[171.6,189.6))
      [365, 175], [370, 180],
    ];
    const diffPng = makeDiffPng(462, 218, pts);
    const values = makeSubmittingValues(pts.length);

    const res = mod.attributeCapture({ values, diffPng });
    expect(res.ok).toBe(true);
    expect(res.unassignedCount).toBe(0);
    expect(res.overlapCount).toBe(0);
    expect(res.attributedSum).toBe(pts.length);
    expect(res.changed).toBe(pts.length);
    expect(res.v138Sha256).toBe(V138_SHA);
    expect(res.kitSha256).toBe(KIT_SHA);
    expect(res.counts).toEqual({
      "a29-title-line": 4,
      "a89-frame-seam": 2,
      "a112-close-glyph-phase": 3,
      "a32-5-spinner-arc": 2,
    });
    expect(res.temporary).toBe(false);
    expect(res.removalTrigger).toBe(451);
  });

  it("gives J3ConfirmDialog's busy state, and no other of its states, the A32.5 arc region from the measured busyArc part (A263)", async () => {
    const mod = await import(pathToFileURL(scriptPath).href);
    const attribute = (state: string, point: [number, number], shift = 0) => {
      const values = makeSubmittingValues(1, { component: "j3confirmdialog", state });
      const arc = values.v138.rects.busyArc;
      values.v138.rects.busyArc = { ...arc, x: arc.x + shift };
      return mod.attributeCapture({ values, diffPng: makeDiffPng(462, 218, [point]) });
    };
    // The measured arc covers x 360..378 and y 171..189 in device pixels.
    for (const inside of [[360, 171], [378, 189]] as Array<[number, number]>) {
      expect(attribute("busy", inside), `${inside}`).toMatchObject({ ok: true, counts: { "a32-5-spinner-arc": 1 } });
    }
    for (const outside of [[359, 180], [379, 180], [370, 170], [370, 190]] as Array<[number, number]>) {
      expect(attribute("busy", outside), `${outside}`).toMatchObject({ ok: false, unassignedCount: 1 });
    }
    // The region moves with the part: 4 CSS px to the right is 6 device px.
    expect(attribute("busy", [360, 180], 4)).toMatchObject({ ok: false, unassignedCount: 1 });
    expect(attribute("busy", [384, 180], 4)).toMatchObject({ ok: true });
    for (const state of ["standard", "danger"]) {
      expect(attribute(state, [370, 180]), state).toMatchObject({ ok: false, unassignedCount: 1 });
    }
  });

  it("fails with zero tolerance when even one changed pixel is unassigned (no other/residual bucket)", async () => {
    const mod = await import(pathToFileURL(scriptPath).href);
    const pts: Array<[number, number]> = [
      [31, 66], [32, 66], // A29 title line
      [7, 67],            // A89 frame seam
      [120, 100],         // body interior: UNASSIGNED pixel!
    ];
    const diffPng = makeDiffPng(462, 218, pts);
    const values = makeSubmittingValues(pts.length);

    const res = mod.attributeCapture({ values, diffPng });
    expect(res.ok).toBe(false);
    expect(res.unassignedCount).toBe(1);
    expect(res.unassignedSamples).toEqual([[120, 100]]);
    expect(res.attributedSum).toBe(3);
    expect(res.changed).toBe(4);
    expect(res.counts).not.toHaveProperty("other");
    expect(res.counts).not.toHaveProperty("residual");
    expect(res.errors.some((e: string) => /unassigned/i.test(e))).toBe(true);
  });

  it("marks composite entries temporary (#450) when any #450 Cancel text pixel is attributed", async () => {
    const mod = await import(pathToFileURL(scriptPath).href);
    const pts: Array<[number, number]> = [
      [31, 66], [32, 66],   // A29 title line
      [7, 67], [454, 67],   // A89 frame seam
      [210, 175], [211, 175], [212, 175], // interior of cancel rect x=[189,297), y=[162.6,198.6)
    ];
    const diffPng = makeDiffPng(462, 218, pts);
    const values = makeStandardValues(pts.length);

    const res = mod.attributeCapture({ values, diffPng });
    expect(res.ok).toBe(true);
    expect(res.counts).toEqual({
      "a29-title-line": 2,
      "a89-frame-seam": 2,
      "a87-1-cancel-text": 3,
    });
    expect(res.temporary).toBe(true);
    expect(res.removalTrigger).toBe(450);
  });

  it("refuses captures with missing SHA-256 pins or diff.png vs values.json changed-count mismatch", async () => {
    const mod = await import(pathToFileURL(scriptPath).href);
    const diffPng = makeDiffPng(462, 218, [[31, 66]]);

    const missingSha = mod.attributeCapture({
      values: makeSubmittingValues(1, {
        pixels: { changed: 1, maxChannelDelta: 63, v138Size: "462x218", kitSize: "462x218", kitSha256: KIT_SHA },
      }),
      diffPng,
    });
    expect(missingSha.ok).toBe(false);
    expect(missingSha.errors.some((e: string) => /v138Sha256/i.test(e))).toBe(true);

    const countMismatch = mod.attributeCapture({
      values: makeSubmittingValues(2),
      diffPng,
    });
    expect(countMismatch.ok).toBe(false);
    expect(countMismatch.errors.some((e: string) => /mismatch/i.test(e))).toBe(true);
  });

  it("CLI exits 0 on exact-sum capture directory and exits 1 on unassigned-pixel fixture", () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), "j3w1-region-mask-test-"));
    try {
      const passDir = path.join(tmp, "pass");
      const failDir = path.join(tmp, "fail");
      const passPts: Array<[number, number]> = [[31, 66], [7, 67], [397, 29]];
      const failPts: Array<[number, number]> = [[31, 66], [120, 100]];

      mkdirSync(passDir, { recursive: true });
      mkdirSync(failDir, { recursive: true });
      writeFileSync(path.join(passDir, "values.json"), JSON.stringify(makeSubmittingValues(passPts.length)));
      writeFileSync(path.join(passDir, "diff.png"), makeDiffPng(462, 218, passPts));
      writeFileSync(path.join(failDir, "values.json"), JSON.stringify(makeSubmittingValues(failPts.length)));
      writeFileSync(path.join(failDir, "diff.png"), makeDiffPng(462, 218, failPts));

      const passRun = spawnSync(process.execPath, [scriptPath, "--capture", passDir, "--json"], { encoding: "utf8" });
      expect(passRun.status).toBe(0);
      const passJson = JSON.parse(passRun.stdout);
      expect(passJson.ok).toBe(true);
      expect(passJson.attributedSum).toBe(3);

      const failRun = spawnSync(process.execPath, [scriptPath, "--capture", failDir, "--json"], { encoding: "utf8" });
      expect(failRun.status).toBe(1);
      const failJson = JSON.parse(failRun.stdout);
      expect(failJson.ok).toBe(false);
      expect(failJson.unassignedCount).toBe(1);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("enforces A112 composite entry invariants across j3dialog.mjs and j3drawer.mjs", async () => {
    const j3dialog = (await import("./parity/j3dialog.mjs" as string)).default;
    const j3drawer = (await import("./parity/j3drawer.mjs" as string)).default;

    const allComposites = [
      ...(j3dialog.allow as Array<Record<string, unknown>>).filter((e) => String(e.id).startsWith("a112-composite-")),
      ...(j3drawer.allow as Array<Record<string, unknown>>).filter((e) => String(e.id).startsWith("a112-composite-")),
    ];
    expect(allComposites).toHaveLength(26);

    for (const entry of allComposites) {
      const pixels = entry.pixels as Record<string, Record<string, unknown>>;
      const profiles = Object.keys(pixels);
      expect(profiles).toHaveLength(1);
      const pin = pixels[profiles[0]!]!;
      expect(pin.v138Sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(pin.kitSha256).toMatch(/^[0-9a-f]{64}$/);
      expect(typeof pin.changed).toBe("number");

      const ruling = String(entry.ruling);
      expect(ruling).toContain("A112");
      expect(ruling).toContain("0 unassigned");
      expect(ruling).toContain("region-mask-attribution.mjs");

      const sumMatch = ruling.match(/\(([\d\s+]+)=\s*(\d+)\s*px,\s*0 unassigned/);
      expect(sumMatch).not.toBeNull();
      const parts = sumMatch![1]!.split("+").map((n) => Number(n.trim()));
      const total = Number(sumMatch![2]);
      expect(parts.reduce((a, b) => a + b, 0)).toBe(total);
      expect(total).toBe(pin.changed);

      if (/#450 Cancel text/.test(ruling)) {
        expect(entry.removalTrigger).toBe(450);
        expect(ruling).toContain("#451");
      } else {
        expect(entry.removalTrigger).toBe(451);
      }
    }

    const closeProbeEntry = allComposites.find((e) => e.id === "a112-composite-submitting-w1024-dpr1-5-s1-3");
    expect(closeProbeEntry).toBeDefined();
    expect(String(closeProbeEntry!.ruling)).toContain("A112: close-glyph raster phase at fractional DPR (A89 class)");
    expect(String(closeProbeEntry!.ruling)).toContain("Throwaway local probe");
    expect(String(closeProbeEntry!.ruling)).toContain("D-061");
    expect(String(closeProbeEntry!.ruling)).toContain("A50.1");
    expect(closeProbeEntry!.removalTrigger).toBe(451);
  });
});

it("attributes A155 Prose changes only to measured A29 rows and A98 code text", async () => {
  const { attributeCapture } = await import(pathToFileURL(scriptPath).href);
  const box = { x: 0, y: 20, width: 290, height: 80 };
  const layout = {
    rules: [{ x: 0, y: 0, width: 290, height: 20 }],
    fences: [{ box, bars: [{ ...box, height: 28 }], lines: [{ ...box, y: 60, height: 20 }] }],
  };
  const pair = { before: layout, after: layout };
  const values = makeSubmittingValues(3, {
    component: "j3prose", state: "markdown", profile: { width: 1440, dpr: 1.5, scale: 1 },
    facts: { valuesEqual: true, rectsEqual: true }, differences: [],
    pixels: { ...makeSubmittingValues(3).pixels, proseLayout: { v138: pair, kit: pair } },
  });
  const check = (y: number) => attributeCapture({ values, diffPng: makeDiffPng(462, 218, [[40, 34], [40, 76], [40, y]]) });
  expect(check(101).counts).toEqual({ "a29-heading": 1, "a29-fence": 1, "a98-shell": 1 });
  expect(check(101).ok).toBe(true);
  expect(check(90).unassignedCount).toBe(1);
});

it("attributes A168 sheet changes only to recorded text, icon and line edges", async () => {
  const { attributeCapture } = await import(pathToFileURL(scriptPath).href);
  const layout = [
    { kind: "frame", x: 0, y: 0, width: 300, height: 140 },
    { kind: "field", x: 13, y: 13, width: 274, height: 34 },
    { kind: "icon", x: 22, y: 56, width: 14, height: 14 },
    { kind: "text", x: 41, y: 56, width: 48, height: 11 },
    { kind: "divider", x: 13, y: 120, width: 274, height: 1 },
  ];
  const rect = { x: 0, y: 726, width: 300, height: 140 };
  const scrim = { part: "::backdrop", property: "background-color", v138: "rgba(0, 0, 0, 0.6)", kit: "rgba(0, 0, 0, 0.65)" };
  const base = makeSubmittingValues(5);
  const make = (kit = layout, differences = [scrim]) => makeSubmittingValues(5, {
    component: "j3menu", state: "example", profile: { width: 412, touch: true, dpr: 1.5, scale: 1 },
    facts: { valuesEqual: false, rectsEqual: true }, differences, v138: { rect }, kit: { rect },
    pixels: { ...base.pixels, sheetLayout: { v138: layout, kit } },
  });
  const run = (values: unknown, last: [number, number]) =>
    attributeCapture({ values, diffPng: makeDiffPng(462, 218, [[0, 100], [19, 40], [35, 90], [70, 90], last]) });
  const ok = run(make(), [200, 181]);
  expect(ok.errors).toEqual([]);
  expect(ok.counts).toEqual({ "a168-frame": 1, "a168-field": 1, "a168-icon": 1, "a168-text": 1, "a168-divider": 1 });
  // The sheet's open surface and the middle of the filter field belong to no element edge.
  expect(run(make(), [300, 150]).unassignedCount).toBe(1);
  // A217: a selected row counts at its edge only, never across its fill.
  const selected = [...layout, { kind: "row", x: 13, y: 80, width: 274, height: 28 }];
  const listed = make();
  Object.assign(listed.pixels, { sheetLayout: { v138: selected, kit: selected } });
  expect(run(listed, [200, 120]).counts).toMatchObject({ "a168-row": 1 });
  expect(run(listed, [200, 140]).unassignedCount).toBe(1);
  expect(run(make(), [200, 40]).unassignedCount).toBe(1);
  expect(run(make(layout.slice(1)), [200, 181]).ok).toBe(false);
  // At a fractional x the sheet paints one device pixel left of the crop's origin: the field's line is at 18-19, not 20.
  const shifted = make();
  Object.assign(shifted, { v138: { rect: { ...rect, x: 8.40625 } }, kit: { rect: { ...rect, x: 8.40625 } } });
  expect(run(shifted, [17, 40]).unassignedCount).toBe(0);
  expect(run(shifted, [22, 40]).unassignedCount).toBe(1);
  expect(run(make(layout, [{ ...scrim, part: "item" }]), [200, 181]).ok).toBe(false);
});

it("counts a sheet with a fractional top from the row it is cropped from (A210)", async () => {
  const { attributeCapture } = await import(pathToFileURL(scriptPath).href);
  // 807.59375 is drawn at 808, device row 1212 at DPR 1.5; the unrounded top would give row 1211.
  const rect = { x: 0, y: 807.59375, width: 300, height: 140 };
  const layout = [{ kind: "frame", x: 0, y: 0, width: 300, height: 140 }, { kind: "field", x: 13, y: 13, width: 274, height: 34 }];
  const values = makeSubmittingValues(5, {
    component: "j3hovercard", state: "tap", profile: { width: 412, touch: true, dpr: 1.5, scale: 1.15 },
    facts: { valuesEqual: true, rectsEqual: true }, differences: [], v138: { rect }, kit: { rect },
    pixels: { ...makeSubmittingValues(5).pixels, sheetLayout: { v138: layout, kit: layout } },
  });
  const run = (y: number) =>
    attributeCapture({ values, diffPng: makeDiffPng(462, 218, [[0, 100], [0, 101], [0, 102], [0, 103], [200, y]]) });
  expect(run(17).counts).toEqual({ "a168-frame": 4, "a168-field": 1 });
  expect(run(17).unassignedCount).toBe(0);
  expect(run(22).unassignedCount).toBe(1);
});
