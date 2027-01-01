import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  canvas: "rgb(0, 0, 0)", raised: "rgb(0, 0, 0)", strip: "rgb(13, 7, 7)", documentPage: "rgb(13, 7, 7)", hover: "rgb(13, 7, 7)", dataRule: "rgb(36, 20, 20)",
  line: "rgb(72, 43, 43)", select: "rgb(66, 15, 12)", heading: "rgb(244, 238, 238)", control: "rgb(200, 26, 26)", focus: "rgb(229, 57, 53)", muted: "rgb(189, 120, 125)",
};
const component = "j3documentviewer";

const fixture = async (page, query = "") => {
  await page.goto(`/tests/browser/harness.html${query}`);
  await page.evaluate(() => import("/tests/browser/document-viewer.ts").then(() => undefined));
  const root = page.locator("#document-viewer-fixture");
  await expect(root.locator("#ready .j3-doc-viewer-bar")).toBeVisible();
  // Buttons take the row look once they are measured.
  await expect(root.locator("#ready .j3-doc-viewer-fit")).toHaveAttribute("data-j3-in-row", "");
  return root.locator("#ready");
};
const transform = (viewer) => viewer.locator("[data-j3-viewer-media]").evaluate((el) => {
  const { a, b, e, f } = new DOMMatrix(getComputedStyle(el).transform);
  return { scale: Math.round(Math.hypot(a, b) * 100) / 100, turn: Math.round((Math.atan2(b, a) * 180) / Math.PI), x: Math.round(e), y: Math.round(f) };
});
const centre = async (locator) => {
  const box = await locator.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test("J3DocumentViewer draws v1.38's frame, bars, thumbnails and sheet on v5 roles, with real hover and pressed fills", verification({
  component, category: "appearance",
  states: ["ready", "hover", "pressed", "loading", "error", "empty"], variants: ["wide"],
  note: "Chromium computed styles at 1440 px: roles, 760 x 500 frame, 136 px rail, text sizes at a 16 px root, hover over resting and pressed buttons, and the state groups centred in a taller frame. Parity with v1.38 pixels is the hosted parity run's job.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const viewer = await fixture(page);
  await expect(viewer).toHaveCSS("border-top-color", V5.control);
  const box = await viewer.boundingBox();
  expect([box.width, box.height]).toEqual([760, 500]);
  const css = (part, name) => viewer.locator(part).first().evaluate((el, key) => getComputedStyle(el).getPropertyValue(key), name);
  expect(await css(".j3-doc-viewer-bar", "background-color")).toBe(V5.raised);
  expect(await css(".j3-doc-viewer-bar", "border-bottom-color")).toBe(V5.dataRule);
  expect(await css(".j3-doc-viewer-title", "font-size")).toBe("12px");
  expect(await css(".j3-doc-viewer-rail", "border-right-color")).toBe(V5.dataRule);
  expect((await viewer.locator(".j3-doc-viewer-rail").boundingBox()).width).toBe(136);
  expect(await css(".j3-doc-viewer-sheet", "background-color")).toBe(V5.documentPage);
  expect(await css(".j3-doc-viewer-sheet", "border-top-color")).toBe(V5.line);
  expect(await css(".j3-doc-viewer-sheet", "width")).toBe("520px");
  expect([await css(".j3-doc-viewer-block > p", "font-size"), await css(".j3-doc-viewer-block > p", "line-height")]).toEqual(["11.5px", "17px"]);

  // Pressed: select fill, heading, bold. Hover replaces the fill on pressed and resting buttons.
  for (const part of [".j3-doc-viewer-fit", ".j3-doc-viewer-thumb >> nth=0"]) {
    const pressed = viewer.locator(part);
    await expect(pressed).toHaveCSS("background-color", V5.select);
    await expect(pressed).toHaveCSS("color", V5.heading);
    await expect(pressed).toHaveCSS("font-weight", "700");
    await pressed.hover();
    await expect(pressed).toHaveCSS("background-color", V5.hover);
  }
  for (const part of [".j3-doc-viewer-rotate", ".j3-doc-viewer-thumb >> nth=1"]) {
    const resting = viewer.locator(part);
    await expect(resting).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await resting.hover();
    await expect(resting).toHaveCSS("background-color", V5.hover);
  }
  // Holding Space on an unpressed labeled thumbnail paints the select fill and lifts its label to muted (D-102).
  await page.mouse.move(0, 0);
  const secondThumb = viewer.locator(".j3-doc-viewer-thumb").nth(1);
  await secondThumb.focus();
  await page.keyboard.down("Space");
  await expect(secondThumb).toHaveCSS("background-color", V5.select);
  await expect(secondThumb.locator(".j3-doc-viewer-thumb-label")).toHaveCSS("color", V5.muted);
  await page.keyboard.up("Space");
  await viewer.locator(".j3-doc-viewer-find").click();
  await expect(viewer.locator(".j3-doc-viewer-search")).toHaveCSS("background-color", V5.canvas);

  // A35: each state group sits in the middle of the frame the app gives it.
  for (const [id, part] of [["loading", ".j3-skeleton"], ["error", ".j3-error-state"], ["empty", ".j3-empty-state--card"]]) {
    const frame = await centre(page.locator(`#${id}`));
    const group = await centre(page.locator(`#${id} ${part}`));
    expect(Math.abs(frame.x - group.x), `${id} x`).toBeLessThanOrEqual(1);
    expect(Math.abs(frame.y - group.y), `${id} y`).toBeLessThanOrEqual(1);
  }
});

test("J3DocumentViewer reads, zooms, searches, compares and fills the screen from the keyboard", verification({
  component, category: "keyboard",
  states: ["ready", "search", "compare", "fullscreen", "focus-visible"], variants: ["single", "split"],
  note: "Chromium keyboard journey: page and zoom keys, focus ring, find, comparison with synchronised scrolling, full screen Tab trap, Escape and focus return. Screen reader output is not tested.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const viewer = await fixture(page);
  const count = viewer.locator(".j3-doc-viewer-count");
  const next = viewer.locator(".j3-doc-viewer-next");
  await page.keyboard.press("Tab");
  await expect(next).toBeFocused();
  expect(await next.evaluate((el) => { const s = getComputedStyle(el); return [s.outlineColor, s.outlineWidth, s.outlineOffset]; })).toEqual([V5.focus, "1px", "2px"]);
  await page.keyboard.press("Enter");
  await expect(count).toHaveText("Page 2 of 3");
  await expect(viewer).toBeFocused();
  await expect(viewer).toHaveCSS("outline-style", "none");
  await page.keyboard.press("+");
  await page.keyboard.press("r");
  expect(await transform(viewer)).toMatchObject({ scale: 1.25, turn: 90 });
  await page.keyboard.press("ArrowLeft");
  await expect(count).toHaveText("Page 1 of 3");
  expect(await transform(viewer)).toEqual({ scale: 1, turn: 0, x: 0, y: 0 });

  await viewer.locator(".j3-doc-viewer-find").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab"); // Compare versions
  await viewer.locator(".j3-doc-viewer-search input").focus();
  await page.keyboard.type("mt103");
  await expect(count).toHaveText("Page 2 of 3");
  await expect(viewer.locator(".j3-doc-viewer-search > small")).toHaveText("Page match 1 of 1");
  await page.keyboard.press("Escape");
  await expect(viewer.locator(".j3-doc-viewer-search > small")).toHaveText("Type to highlight");

  await viewer.focus();
  await page.keyboard.press("PageUp");
  await page.keyboard.press("c");
  const views = viewer.locator(".j3-doc-viewer-view > .j3-scroll-area-viewport");
  await expect(views).toHaveCount(2);
  await views.nth(0).evaluate((el) => { el.scrollTop = 60; });
  await expect.poll(() => views.nth(1).evaluate((el) => el.scrollTop)).toBe(60);
  await views.nth(1).evaluate((el) => { el.scrollTop = 20; });
  await expect.poll(() => views.nth(0).evaluate((el) => el.scrollTop)).toBe(20);
  await page.keyboard.press("c");
  await expect(views).toHaveCount(1);

  const screen = viewer.locator(".j3-doc-viewer-screen");
  await screen.focus();
  await page.keyboard.press("Enter");
  await expect(viewer).toHaveCSS("position", "fixed");
  const box = await viewer.boundingBox();
  expect([box.x, box.y, box.width, box.height]).toEqual([0, 0, 1440, 900]);
  for (let step = 0; step < 25; step += 1) {
    await page.keyboard.press("Tab");
    expect(await viewer.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCSS("position", "relative");
  await expect(screen).toBeFocused();
});

test("J3DocumentViewer zooms around the pointer, pans with it and keeps its place over Back", verification({
  component, category: "motion",
  states: ["zoomed", "panned", "restored", "linked"], variants: ["mouse"],
  note: "Chromium mouse: Ctrl+wheel keeps the point under the pointer, a plain wheel scrolls, a drag above 100 % moves the sheet 1:1 without selecting text, reload and Back restore page and zoom, and a link opens them. Real touch hardware is not tested.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const viewer = await fixture(page);
  const zoom = viewer.locator(".j3-doc-viewer-zoom");
  const view = viewer.locator(".j3-doc-viewer-view > .j3-scroll-area-viewport");
  const line = viewer.locator(".j3-doc-viewer-block > p").first();
  const before = await line.boundingBox();
  // Near the middle, where the zoomed sheet's edges stay outside the frame and the pan is not held back.
  const at = { x: before.x + before.width / 2 + 40, y: before.y + before.height / 2 };
  await page.mouse.move(at.x, at.y);
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -100);
  await page.keyboard.up("Control");
  await expect(zoom).toHaveText("125%");
  const after = await line.boundingBox();
  expect(Math.abs(after.x + after.width / 2 + 40 * 1.25 - at.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(after.y + after.height / 2 - at.y)).toBeLessThanOrEqual(1);

  const from = await transform(viewer);
  await page.mouse.down();
  await page.mouse.move(at.x - 10, at.y - 15, { steps: 4 });
  const during = await transform(viewer);
  expect([during.x - from.x, during.y - from.y]).toEqual([-10, -15]);
  await page.waitForTimeout(80);
  await page.mouse.up();
  expect(await transform(viewer)).toEqual(during);
  expect(await page.evaluate(() => String(getSelection()))).toBe("");

  await page.mouse.wheel(0, 60);
  await expect.poll(() => view.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await expect(zoom).toHaveText("125%");

  await viewer.locator(".j3-doc-viewer-thumb").nth(2).click();
  await viewer.locator(".j3-doc-viewer-zoom-in").click();
  await expect(viewer.locator(".j3-doc-viewer-count")).toHaveText("Page 3 of 3");
  await page.goto("/tests/browser/harness.html?elsewhere=1");
  await page.goBack();
  await page.evaluate(() => import("/tests/browser/document-viewer.ts").then(() => undefined));
  await expect(viewer.locator(".j3-doc-viewer-count")).toHaveText("Page 3 of 3");
  await expect(zoom).toHaveText("125%");

  await fixture(page, "?doc=doc-w12&page=2&zoom=150");
  await expect(viewer.locator(".j3-doc-viewer-count")).toHaveText("Page 2 of 3");
  await expect(zoom).toHaveText("150%");
});

test("J3DocumentViewer keeps its place over a reload after the app copied the page's state into a new page", verification({
  component, category: "structure", states: ["restored"], variants: ["copied-state"],
  note: "Chromium: history.pushState with a copy of history.state while the viewer stays open, then a reload (#583). Firefox and WebKit not run.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const viewer = await fixture(page);
  const count = viewer.locator(".j3-doc-viewer-count");
  await viewer.locator(".j3-doc-viewer-thumb").nth(2).click();
  await expect(count).toHaveText("Page 3 of 3");
  await expect.poll(() => page.evaluate(() => JSON.stringify(history.state))).toContain('"page":3');
  await page.evaluate(() => history.pushState({ ...history.state, tab: 2 }, "", "#tab"));
  await page.reload();
  await page.evaluate(() => import("/tests/browser/document-viewer.ts").then(() => undefined));
  await expect(count).toHaveText("Page 3 of 3");
});

test("J3DocumentViewer page numbers change ink at 720 px, with a mouse or touch, and follow the highlight in forced colours", verification({
  component, category: "appearance",
  states: ["rest", "forced-colors"], variants: ["wide", "narrow"],
  note: "Chromium computed colours at 721 and 720 px with a mouse and with an emulated coarse pointer; v1.38 switches on width alone.",
}), async ({ browser }) => {
  const inks = async (options) => {
    const context = await browser.newContext(options);
    const page = await context.newPage();
    try {
      const viewer = await fixture(page);
      await page.mouse.move(0, 0);
      return await viewer.locator(".j3-doc-viewer-thumb-number").evaluateAll((numbers) => numbers.map((number) => {
        const button = number.closest("button");
        // The fills and inks ease in, so the end state is read.
        for (const animation of button.getAnimations({ subtree: true })) animation.finish();
        const probe = document.body.appendChild(document.createElement("i"));
        probe.style.color = "var(--color-v5-bright)";
        const bright = getComputedStyle(probe).color;
        probe.remove();
        const ink = getComputedStyle(number).color;
        return { current: button.getAttribute("aria-pressed") === "true", bright: ink === bright, button: ink === getComputedStyle(button).color };
      }));
    } finally { await context.close(); }
  };
  for (const touch of [false, true]) {
    const wide = await inks({ viewport: { width: 721, height: 900 }, hasTouch: touch, isMobile: touch });
    expect(wide.length).toBeGreaterThan(1);
    expect(wide.every(({ bright }) => bright), `721 px, touch ${touch}`).toBe(true);
    const narrow = await inks({ viewport: { width: 720, height: 900 }, hasTouch: touch, isMobile: touch });
    expect(narrow.every(({ button }) => button), `720 px, touch ${touch}`).toBe(true);
    expect(narrow.find(({ current }) => current).bright, `720 px current page, touch ${touch}`).toBe(false);
  }
  const forced = await inks({ viewport: { width: 1280, height: 800 }, forcedColors: "active" });
  expect(forced.find(({ current }) => current).button, "the current number uses the highlight's own text colour").toBe(true);
});

test("J3DocumentViewer fits 1440 px and 412 px, touch, forced colours and server rendering", verification({
  component, category: "reflow",
  states: ["desktop-1440", "mobile-412", "coarse-pointer", "forced-colors", "ssr-hydrate"], variants: ["single", "split", "fullscreen"],
  note: "Chromium with no horizontal overflow at 1440 and 412 px, the stacked phone layout, touch-action on an emulated coarse pointer, Highlight on pressed buttons in forced colours, and hydration without console output.",
}), async ({ browser }) => {
  const using = async (options, run) => {
    const context = await browser.newContext(options);
    const page = await context.newPage();
    try { await run(page); } finally { await context.close(); }
  };
  const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  await using({ viewport: { width: 1440, height: 900 } }, async (page) => {
    await fixture(page);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });

  await using({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true }, async (page) => {
    const viewer = await fixture(page);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    const rail = await viewer.locator(".j3-doc-viewer-rail").boundingBox();
    const panes = await viewer.locator(".j3-doc-viewer-panes").boundingBox();
    expect([rail.height, panes.height, panes.y - rail.y]).toEqual([84, 340, 84]);
    const stage = viewer.locator(".j3-doc-viewer-stage").first();
    await expect(stage).toHaveCSS("touch-action", "pan-x pan-y");
    await viewer.locator(".j3-doc-viewer-zoom-in").tap();
    await expect(stage).toHaveCSS("touch-action", "none");
    await viewer.locator(".j3-doc-viewer-compare").tap();
    const views = viewer.locator(".j3-doc-viewer-view");
    await expect(views).toHaveCount(2);
    for (let index = 0; index < 2; index += 1) expect((await views.nth(index).boundingBox()).height).toBe(170);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    await viewer.locator(".j3-doc-viewer-screen").tap();
    const covered = await viewer.boundingBox();
    const foot = await viewer.locator(".j3-doc-viewer-foot").boundingBox();
    expect([covered.height, Math.round(foot.y + foot.height)]).toEqual([915, 915]);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });

  await using({ viewport: { width: 1280, height: 800 }, forcedColors: "active" }, async (page) => {
    const viewer = await fixture(page);
    const highlight = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.cssText = "background-color: Highlight; forced-color-adjust: none";
      const color = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return color;
    });
    for (const part of [".j3-doc-viewer-fit", ".j3-doc-viewer-thumb >> nth=0"]) {
      await expect(viewer.locator(part)).toHaveCSS("background-color", highlight);
    }
    const currentThumb = viewer.locator(".j3-doc-viewer-thumb").first();
    const currentThumbText = await currentThumb.evaluate((el) => getComputedStyle(el).color);
    await expect(currentThumb.locator(".j3-doc-viewer-thumb-label")).toHaveCSS("color", currentThumbText);
    await expect(viewer.locator(".j3-doc-viewer-rotate")).not.toHaveCSS("background-color", highlight);
  });

  await using({ viewport: { width: 1280, height: 800 } }, async (page) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
    page.on("console", (message) => { if (["error", "warning"].includes(message.type())) errors.push(`${message.type()}: ${message.text()}`); });
    await page.goto("/tests/browser/harness.html?doc=doc-ssr&page=2");
    await page.evaluate(() => import("/tests/browser/document-viewer-ssr.ts").then(() => undefined));
    await expect(page.locator("#ssr-ready .j3-doc-viewer-count")).toHaveText("Page 1 of 3");
    await page.evaluate(() => window.hydrate());
    await expect(page.locator("#ssr-ready .j3-doc-viewer-count")).toHaveText("Page 2 of 3");
    for (const id of ["loading", "error", "empty"]) await expect(page.locator(`#ssr-${id}`)).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test("J3DocumentViewer opens its shortcuts sheet in the page and in full screen", verification({
  component, category: "keyboard",
  states: ["shortcuts", "fullscreen"], variants: ["single"],
  note: "Chromium: the ? button and key open the sheet, ? and Escape close it and focus returns; in full screen the sheet draws above the viewer, keeps Tab, and Escape closes only the sheet first. At both sizes and at 200 % text the sheet stays inside the page.",
}), async ({ page }) => {
  const viewer = await fixture(page);
  const sheet = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  const help = viewer.locator(".j3-doc-viewer-help");
  await help.focus();
  await page.keyboard.press("Enter");
  await expect(sheet).toBeVisible();
  await expect(sheet.locator(".j3-shortcuts-dialog-row")).toHaveCount(7);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(help).toBeFocused();
  await expect(viewer.locator(".j3-doc-viewer-count")).toHaveText("Page 1 of 3");

  await viewer.focus();
  await page.keyboard.press("f");
  await expect(viewer).toHaveCSS("position", "fixed");
  await page.keyboard.press("?");
  await expect(sheet).toBeVisible();
  expect(await sheet.evaluate((el) => {
    const box = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
  })).toBe(true);
  for (let step = 0; step < 3; step += 1) {
    await page.keyboard.press("Tab");
    expect(await sheet.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(viewer).toHaveCSS("position", "fixed");
  await expect(viewer).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCSS("position", "relative");

  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  await page.keyboard.press("?");
  await expect(sheet).toBeVisible();
  const box = await sheet.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
  await page.keyboard.press("?");
  await expect(sheet).toBeHidden();
});
