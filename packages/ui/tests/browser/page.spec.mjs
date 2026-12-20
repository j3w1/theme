import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";
import { PNG } from "pngjs";

// v1.38 values for inventory C2 rows 1 and 2 (J3Page, J3PageHeader), measured by hand in Playwright's Chromium 159 from
// the pinned docs-site-v1.38.html (84219155…) with its own fonts, at 1440 and 412 px, the specimens placed directly in
// the page body (A15: no docs-container rule applies). Geometry is in CSS pixels, rounded to 0.01 px.
const TEXT = "rgb(233, 148, 153)"; // v5 text
const HEADING = "rgb(244, 238, 238)"; // v5 heading
const MUTED = "rgb(212, 134, 139)"; // v5 muted
const LINE = "rgb(72, 43, 43)"; // v5 line
const CANVAS = "rgb(0, 0, 0)"; // v5 canvas
const WIDTHS = [1440, 412];

const fixture = async (page, width) => {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/page.ts").then(() => undefined));
  const root = page.locator("#pages");
  await expect(root.locator("#page h1")).toBeVisible();
  // The kit faces from fonts/, as v1.38 uses them; without them text geometry would measure a fallback font.
  expect(await page.evaluate(async () => {
    await document.fonts.ready;
    return ["400 13px", "700 22px"].map(face => document.fonts.check(`${face} "Hack Nerd Font"`));
  })).toEqual([true, true]);
  return root;
};

const css = (locator, names) => locator.evaluate((el, names) => {
  const style = getComputedStyle(el);
  return Object.fromEntries(names.map(name => [name, style.getPropertyValue(name)]));
}, names);

const round = value => Math.round(value * 100) / 100;
const box = async locator => {
  const { x, y, width, height } = await locator.evaluate(el => el.getBoundingClientRect().toJSON());
  return { x: round(x), y: round(y), width: round(width), height: round(height), right: round(x + width), bottom: round(y + height) };
};

const noOverflow = async (page, root) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  for (const part of await root.locator(".j3-page, .j3-page-header, .j3-page-header-text, .j3-page-header-actions").all()) {
    expect(await part.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  }
};

for (const width of WIDTHS) {
  test(`J3Page at ${width} px: a main landmark with one level 1 heading and v1.38's frame, header and type values`, verification({
    component: "j3page", category: "appearance",
    states: ["default"], variants: ["default", "footer"],
    note: `Chromium computed style and geometry at ${width} × 1000 with the kit fonts, compared with values measured on v1.38; the accessibility tree's main landmark and headings; no horizontal overflow. Pixel comparison runs in packages/ui/tests/parity/j3page.mjs. No manual screen reader claim.`,
  }), async ({ page }) => {
    const root = await fixture(page, width);
    // Landmarks and headings: the default page is the one main; its header is no banner; its title is the one h1.
    const main = page.getByRole("main");
    await expect(main).toHaveCount(1);
    await expect(main).toHaveAttribute("id", "page");
    await expect(main.getByRole("banner")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(main.getByRole("heading", { level: 1, name: "Batch review" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Sign-off" })).toHaveAttribute("id", "page-footer");

    const frame = root.locator("#page");
    expect(await css(frame, ["display", "padding-top", "padding-right", "padding-bottom", "padding-left", "row-gap", "column-gap",
      "align-content", "min-width", "max-width", "overflow-wrap", "color", "font-size", "line-height", "border-top-width", "background-color"])).toEqual({
      display: "grid", "padding-top": "16px", "padding-right": "16px", "padding-bottom": "16px", "padding-left": "16px",
      "row-gap": "16px", "column-gap": "16px", "align-content": "start", "min-width": "0px", "max-width": "100%",
      "overflow-wrap": "anywhere", color: TEXT, "font-size": "13px", "line-height": "18px", "border-top-width": "0px",
      "background-color": "rgba(0, 0, 0, 0)",
    });
    const header = frame.locator("> header.j3-page-header");
    const text = header.locator("> .j3-page-header-text");
    const title = text.locator("> h1");
    const description = text.locator("> small");
    const actions = header.locator("> .j3-page-header-actions");
    expect(await css(header, ["display", "flex-wrap", "align-items", "row-gap", "column-gap", "min-height", "min-width", "padding-bottom",
      "color", "font-size", "line-height"])).toEqual({
      display: "flex", "flex-wrap": "wrap", "align-items": "center", "row-gap": "8px", "column-gap": "8px", "min-height": "28px",
      "min-width": "0px", "padding-bottom": "0px", color: TEXT, "font-size": "13px", "line-height": "18px",
    });
    expect(await css(title, ["font-size", "line-height", "font-weight", "color", "margin-top", "margin-bottom", "display"])).toEqual({
      "font-size": "22px", "line-height": "28.6px", "font-weight": "700", color: HEADING, "margin-top": "0px", "margin-bottom": "0px", display: "block",
    });
    expect(await css(description, ["font-size", "line-height", "font-weight", "color", "display"])).toEqual({
      "font-size": "11px", "line-height": "16px", "font-weight": "400", color: TEXT, display: "inline",
    });
    expect(await css(actions, ["display", "flex-wrap", "align-items", "column-gap", "font-size", "line-height"])).toEqual({
      display: "flex", "flex-wrap": "wrap", "align-items": "center", "column-gap": "8px", "font-size": "11.5px", "line-height": "17.25px",
    });

    const [f, h, t, h1, d, a, status] = await Promise.all([frame, header, text, title, description, actions, frame.locator("> .j3-status")].map(box));
    expect({ x: h.x - f.x, y: h.y - f.y, width: h.width, height: h.height }).toEqual({ x: 16, y: 16, width: round(f.width - 32), height: 46.59 });
    expect({ x: t.x - h.x, y: t.y - h.y, width: t.width, height: t.height }).toEqual({ x: 0, y: 0, width: 182, height: 46.59 });
    expect({ y: h1.y - h.y, width: h1.width, height: h1.height }).toEqual({ y: 0, width: 182, height: 28.59 });
    expect({ y: round(d.y - h.y), height: d.height }).toEqual({ y: 31.59, height: 13 });
    expect({ right: a.right, width: a.width }).toEqual({ right: h.right, width: 0 });
    expect(round(status.y - h.bottom)).toBe(16);
    expect(round(f.bottom - status.bottom)).toBe(16);

    // The footer row: right-aligned, 8 px under a 1 px v5 line.
    const footer = root.locator("#page-footer > footer.j3-page-footer");
    expect(await css(footer, ["display", "align-items", "justify-content", "column-gap", "min-width", "border-top-width", "border-top-style",
      "border-top-color", "padding-top"])).toEqual({
      display: "flex", "align-items": "center", "justify-content": "flow-end", "column-gap": "8px", "min-width": "0px",
      "border-top-width": "1px", "border-top-style": "solid", "border-top-color": LINE, "padding-top": "8px",
    });
    const [row, button, framed] = await Promise.all([footer, footer.locator("button"), root.locator("#page-footer")].map(box));
    expect({ right: button.right, top: round(button.y - row.y), height: row.height }).toEqual({ right: row.right, top: 9, height: round(9 + button.height) });
    expect(round(framed.bottom - row.bottom)).toBe(16);
    await noOverflow(page, root);
  });

  test(`J3PageHeader at ${width} px: v1.38's heading levels 1 to 4, a level 2 section row and the actions at its end`, verification({
    component: "j3pageheader", category: "appearance",
    states: ["default"], variants: ["level-1", "level-2", "level-3", "level-4", "count", "actions", "loose"],
    note: `Chromium computed style and geometry at ${width} × 1000 with the kit fonts, compared with values measured on v1.38 (including the J3Badge count "8" between title and actions); the accessibility tree's headings and banner; no horizontal overflow. Pixel comparison runs in packages/ui/tests/parity/j3pageheader.mjs. No manual screen reader claim.`,
  }), async ({ page }) => {
    const root = await fixture(page, width);
    // A header in a section is no landmark; one placed outside any page or section is the browser's banner.
    await expect(root.locator("#header").getByRole("banner")).toHaveCount(0);
    await expect(page.getByRole("banner")).toHaveCount(1);
    await expect(page.getByRole("banner")).toHaveAttribute("id", "loose");
    await expect(page.getByRole("heading", { level: 2, name: "Shipments" })).toHaveCount(2);

    // The docs example: level 2 with count 8 (J3Badge) and a Refresh action. The title takes the free width; 8 px below the row.
    const header = root.locator("#header > .j3-page-header");
    expect(await css(header, ["padding-bottom", "min-height", "row-gap", "column-gap", "align-items", "flex-wrap"])).toEqual({
      "padding-bottom": "8px", "min-height": "28px", "row-gap": "8px", "column-gap": "8px", "align-items": "center", "flex-wrap": "wrap",
    });
    const text = header.locator("> .j3-page-header-text");
    expect(await css(text, ["flex-grow", "flex-shrink", "flex-basis", "min-width"])).toEqual({ "flex-grow": "1", "flex-shrink": "1", "flex-basis": "auto", "min-width": "0px" });
    const badge = header.locator("> span.j3-badge.j3-badge--quiet");
    await expect(badge).toHaveText("8");
    expect(await css(badge, ["min-height", "height", "padding-top", "padding-right", "padding-bottom", "padding-left",
      "border-top-width", "border-top-style", "border-top-color", "border-radius", "background-color", "color",
      "font-size", "line-height", "font-weight", "user-select"])).toEqual({
      "min-height": "16px", height: "16px", "padding-top": "0px", "padding-right": "4px", "padding-bottom": "0px", "padding-left": "4px",
      "border-top-width": "1px", "border-top-style": "solid", "border-top-color": LINE, "border-radius": "0px",
      "background-color": CANVAS, color: MUTED, "font-size": "11px", "line-height": "14px", "font-weight": "400", "user-select": "none",
    });
    const [h, t, title, b, a, button] = await Promise.all([header, text, text.locator("h2"), badge, header.locator("> .j3-page-header-actions"),
      header.locator("button")].map(box));
    expect(title.height).toBe(23.39);
    expect({ width: b.width, height: b.height, fromTitle: round(b.x - t.right), toActions: round(a.x - b.right), top: round(b.y - h.y) })
      .toEqual({ width: 17, height: 16, fromTitle: 8, toActions: 8, top: 4 });
    expect({ right: a.right, height: round(h.height) }).toEqual({ right: h.right, height: round(Math.max(23.39, button.height) + 8) });
    expect(round(t.y - h.y)).toBe(round((h.height - 8 - 23.39) / 2));

    // Each level with a description, as v1.38 draws them outside a page.
    const measured = { 2: ["18px", "23.4px", 23.39, 49.39, 8], 3: ["15px", "19.5px", 19.5, 37.5, 0], 4: ["13px", "16.9px", 16.89, 34.89, 0] };
    for (const [level, [size, leading, height, row, below]] of Object.entries(measured)) {
      const head = root.locator(`#level-${level} > .j3-page-header`);
      const heading = head.locator(`h${level}`);
      expect(await css(heading, ["font-size", "line-height", "font-weight", "color", "margin-top", "margin-bottom"]), `level ${level}`).toEqual({
        "font-size": size, "line-height": leading, "font-weight": "700", color: HEADING, "margin-top": "0px", "margin-bottom": "0px",
      });
      const [hb, tb, title, small] = await Promise.all([head, head.locator(".j3-page-header-text"), heading, head.locator("small")].map(box));
      expect({ title: title.height, row: hb.height, text: tb.height, small: round(small.y - title.bottom), below: round(hb.bottom - tb.bottom) }, `level ${level}`)
        .toEqual({ title: height, row, text: round(height + 18), small: 3, below });
    }
    // The page's own header is level 1, 22 px on 28.6 px (see the J3Page test); outside a page it is the same element.
    expect(await css(root.locator("#loose h3"), ["font-size", "line-height"])).toEqual({ "font-size": "15px", "line-height": "19.5px" });
    await noOverflow(page, root);
  });
}

test.describe("on touch at 412 px", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("a page's one column shrinks to the page and its header stays within it", verification({
    component: "j3page", category: "reflow",
    states: ["default"], variants: ["touch"],
    note: "Chromium with touch emulation at 412 × 1000 (pointer: coarse): the grid column is the page's content width even with a child wider than the page, as v1.38's touch rule sets it, and the header's max-width is 100 %. No manual device claim.",
  }), async ({ page }) => {
    const root = await fixture(page, 412);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const frame = root.locator("#page");
    const columns = await frame.evaluate(el => {
      const wide = el.appendChild(document.createElement("div"));
      wide.style.width = "600px";
      const value = getComputedStyle(el).gridTemplateColumns;
      wide.remove();
      return [value, `${el.clientWidth - 32}px`];
    });
    expect(columns[0]).toBe(columns[1]);
    await expect(frame.locator("> .j3-page-header")).toHaveCSS("max-width", "100%");
    await noOverflow(page, root);
  });
});

test("without touch a page keeps v1.38's content-sized column and its header has no max-width", verification({
  component: "j3page", category: "reflow",
  states: ["default"], variants: ["pointer"],
  note: "Chromium at 1440 × 1000 with a fine pointer: the touch rule does not apply, so a child wider than the page widens the implicit column as in v1.38, and the header's max-width stays none. No manual device claim.",
}), async ({ page }) => {
  const root = await fixture(page, 1440);
  expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(false);
  const frame = root.locator("#page");
  expect(await frame.evaluate(el => {
    const wide = el.appendChild(document.createElement("div"));
    wide.style.width = "1600px";
    const value = getComputedStyle(el).gridTemplateColumns;
    wide.remove();
    return value;
  })).toBe("1600px");
  await expect(frame.locator("> .j3-page-header")).toHaveCSS("max-width", "none");
});

test("J3PageHeader levels 5 and 6 render their heading unstyled beyond inheritance, as v1.38 does", verification({
  component: "j3pageheader", category: "appearance",
  states: ["default"], variants: ["level-5", "level-6"],
  note: "Chromium computed style at 1440 × 1000: v1.38 renders h5 and h6 for levels 5 and 6 but styles only levels 1 to 4, so the heading keeps the browser's own size and weight and inherits the row's colour and line height. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page, 1440);
  for (const [level, size] of [[5, "10.79px"], [6, "8.71px"]]) {
    await expect(page.getByRole("heading", { level, name: "Shipments" })).toHaveCount(1);
    const head = root.locator(`#level-${level} > .j3-page-header`);
    const heading = head.locator(`> .j3-page-header-text > h${level}.j3-page-header-title`);
    expect(await css(heading, ["font-size", "font-weight", "color", "line-height"]), `level ${level}`).toEqual({
      "font-size": size, "font-weight": "700", color: TEXT, "line-height": "18px",
    });
  }
});

test("J3Page and J3PageHeader text follows the reader's text size at 0.8 and 2 (D-056)", verification({
  component: "j3page", category: "appearance",
  states: ["default"], variants: ["text-scale-0.8", "text-scale-2"],
  note: "Chromium computed style at 1440 × 1000 with the root font size set to 12.8 px and 32 px, as the parity tool scales text: every font size and text line height of the page, its header, title, description and actions scales with the root; the 16 px padding does not. No manual zoom or device claim.",
}), async ({ page }) => {
  const root = await fixture(page, 1440);
  const parts = {
    frame: root.locator("#page"), header: root.locator("#page > .j3-page-header"), title: root.locator("#page h1"),
    description: root.locator("#page small"), actions: root.locator("#page .j3-page-header-actions"), level2: root.locator("#header h2"),
  };
  // At 16 px: 13 on 18, 22 on 28.6, 11 on 16, 11.5 on 17.25, 18 on 23.4; each scales with the root.
  const at16 = { frame: [13, 18], header: [13, 18], title: [22, 28.6], description: [11, 16], actions: [11.5, 17.25], level2: [18, 23.4] };
  for (const scale of [0.8, 2]) {
    await page.evaluate(size => { document.documentElement.style.fontSize = `${size}px`; }, 16 * scale);
    for (const [name, locator] of Object.entries(parts)) {
      const values = await css(locator, ["font-size", "line-height"]);
      const [size, leading] = at16[name].map(value => `${round(value * scale)}px`);
      expect([values["font-size"], `${round(parseFloat(values["line-height"]))}px`], `${name} at ${scale}`).toEqual([size, leading]);
    }
    expect(await css(parts.frame, ["padding-top"])).toEqual({ "padding-top": "16px" });
  }
});

// The level 2 title line (.j3-page-header:has(> .j3-page-header-text > h2)::after): full width, bottom 0, a 1 px box in
// the title-line colour (D-058) scaled from the bottom to one device pixel at every A29 step, as v1.38 draws it
// (foundations.css:47-62; v1.38 scales only at 2 and 3 dppx).
const TITLE_LINE = "rgb(125, 19, 16)"; // v5 title line
const TITLE_RGB = [125, 19, 16];
// The scale at each step, as Chromium serialises calc(1 / dppx), and v1.38's 0.5 and 0.3334.
const SCALE_STEPS = [[1, null], [1.25, 0.8], [1.5, 0.666667], [1.75, 0.571429], [2, 0.5], [3, 0.3334]];
const titleLine = (locator) => locator.evaluate(el => {
  const after = getComputedStyle(el, "::after");
  return {
    content: after.content, position: after.position, bottom: after.bottom, left: after.left, right: after.right, height: after.height,
    width: after.width, background: after.backgroundColor, transform: after.transform, origin: after.transformOrigin,
    pointer: after.pointerEvents, own: getComputedStyle(el).position, header: `${el.getBoundingClientRect().width}px`,
  };
});

for (const [dpr, scale] of SCALE_STEPS) {
  test.describe(`at device pixel ratio ${dpr}`, () => {
    test.use({ deviceScaleFactor: dpr });

    test(`J3PageHeader level 2 draws its title line as one device pixel across its width (${dpr} dppx)`, verification({
      component: "j3pageheader", category: "appearance",
      states: ["default"], variants: ["level-2"],
      note: `Chromium at 1440 × 1000 and device scale factor ${dpr}. Computed style of the header's ::after: an absolute 1 px bar at bottom 0 across the header's full width in the v5 title-line colour (D-058), ${scale === null ? "unscaled" : `scaled from the bottom by ${scale}`} (A29 step); levels 1, 3 and 4 draw none. Raster: with the header placed on whole device pixels (left 200, top 300, width 734 CSS px), a screenshot column through the line holds exactly one device row of the title-line colour and the page background on every other row (the review's two-row defect at 2 dppx fails here). No manual display claim.`,
    }), async ({ page }) => {
      const root = await fixture(page, 1440);
      expect(await page.evaluate(() => devicePixelRatio)).toBe(dpr);
      const header = root.locator("#header > .j3-page-header");
      const line = await titleLine(header);
      // Raster: place the header so its bottom edge falls on a device pixel at every step, then sample one column from 4 CSS px
      // above the bottom to 4 below (whole device rows at every step); the line is the last device row above the bottom.
      await root.locator("#header").evaluate(el => Object.assign(el.style, { position: "absolute", left: "200px", top: "300px", width: "734px" }));
      const box = await header.boundingBox();
      const bottom = box.y + box.height;
      expect(Number.isInteger(bottom * dpr), `header bottom ${bottom} on a device pixel at ${dpr}`).toBe(true);
      const png = PNG.sync.read(await page.screenshot({ fullPage: true, clip: { x: box.x + 360, y: bottom - 4, width: 1, height: 8 } }));
      const rows = Array.from({ length: png.height }, (_, y) => Array.from(png.data.subarray(y * png.width * 4, y * png.width * 4 + 3)));
      const lineRows = rows.map((rgb, y) => (rgb.join() === TITLE_RGB.join() ? y : -1)).filter(y => y >= 0);
      expect(lineRows, `rows ${JSON.stringify(rows)}`).toEqual([4 * dpr - 1]);
      const background = rows[0];
      for (const [y, rgb] of rows.entries()) if (y !== 4 * dpr - 1) expect(rgb, `row ${y} of ${JSON.stringify(rows)}`).toEqual(background);
      expect(line).toEqual({
        content: '""', position: "absolute", bottom: "0px", left: "0px", right: "0px", height: "1px", width: line.header,
        background: TITLE_LINE, transform: scale === null ? "none" : `matrix(1, 0, 0, ${scale}, 0, 0)`, origin: line.origin,
        pointer: "none", own: "relative", header: line.header,
      });
      expect(line.origin.endsWith(" 1px")).toBe(true);
      for (const other of ["#page > .j3-page-header", "#level-3 > .j3-page-header", "#level-4 > .j3-page-header", "#loose"]) {
        expect((await titleLine(root.locator(other))).content, other).toBe("none");
      }
    });
  });
}
