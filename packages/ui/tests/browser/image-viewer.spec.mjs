import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  canvas: "rgb(0, 0, 0)", raised: "rgb(7, 3, 3)", hover: "rgb(13, 7, 7)", select: "rgb(66, 15, 12)", rule: "rgb(36, 20, 20)",
  line: "rgb(72, 43, 43)", focus: "rgb(229, 57, 53)", heading: "rgb(244, 238, 238)", rose: "rgb(233, 148, 153)",
};
const load = async (page, query = "") => {
  await page.goto(`/tests/browser/harness.html${query}`);
  await page.evaluate(() => import("/tests/browser/image-viewer.ts").then(() => undefined));
  await expect(page.locator("#gallery .j3-image-viewer-image")).toBeVisible();
};
const withPage = async (browser, options, run, query) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...options });
  try {
    const page = await context.newPage();
    await load(page, query);
    await run(page);
  } finally {
    await context.close();
  }
};
const css = (locator, ...names) => locator.evaluate((el, list) => list.map((name) => getComputedStyle(el).getPropertyValue(name)), names);
const tool = (page, name) => page.locator("#gallery .j3-image-viewer-tools").getByRole("button", { name, exact: true });
/** The fill once the button's own colour transition has ended; before that it still reads as the old one. */
const settledFill = (button) => button.evaluate(async (el) => {
  await Promise.all(el.getAnimations().map((animation) => animation.finished));
  return getComputedStyle(el).backgroundColor;
});
const zoomValue = (page) => page.locator("#gallery .j3-image-viewer-zoom");
/** Where an element sits inside the frame around it, read at one moment, so a page still scrolling does not count. */
const inside = (locator, frame) => locator.evaluate((el, selector) => {
  const [box, outer] = [el, el.closest(selector)].map((node) => node.getBoundingClientRect());
  return { x: box.x - outer.x, y: box.y - outer.y, height: box.height };
}, frame);
const middle = async (locator) => {
  const box = await locator.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
};

test("J3ImageViewer draws the v1.38 gallery on v5 roles, with hover and keyboard focus on its controls", verification({
  component: "j3imageviewer", category: "appearance",
  states: ["gallery", "hover", "focus-visible", "pressed", "disabled"], variants: ["fine-pointer"],
  note: "Chromium computed styles for the bar, stage, strip, arrows, pressed tools and thumbnails, at rest, hovered and keyboard-focused.",
}), async ({ page }) => {
  await load(page);
  const root = page.locator("#gallery");
  const stage = root.locator(".j3-image-viewer-stage");
  const next = root.locator(".j3-image-viewer-nav--next");
  const previous = root.locator(".j3-image-viewer-nav--previous");
  expect(await css(root, "padding-top", "row-gap", "background-color")).toEqual(["0px", "0px", V5.canvas]);
  expect(await css(root.locator(".j3-image-viewer-bar"), "background-color", "border-bottom-color", "padding-left")).toEqual([V5.raised, V5.rule, "10px"]);
  expect(await css(stage, "background-color", "touch-action", "cursor")).toEqual([V5.raised, "pan-y", "auto"]);
  const { height } = page.viewportSize();
  expect((await stage.boundingBox()).height).toBeCloseTo(Math.max(280, Math.min(370, height * 0.42)), 0);
  expect(await css(root.locator(".j3-image-viewer-strip"), "background-color", "border-top-color")).toEqual([V5.raised, V5.rule]);

  await page.mouse.move(2, 2);
  await expect(next).toHaveCSS("opacity", "0");
  await expect(previous).toHaveCSS("opacity", "0.38");
  await stage.hover({ position: { x: 200, y: 40 } });
  await expect(next).toHaveCSS("opacity", "1");
  await next.hover();
  await expect(next).toHaveCSS("color", V5.heading);
  await expect.poll(() => css(next, "background-color")).toEqual(["color(srgb 0.0509804 0.027451 0.027451 / 0.85)"]);
  await previous.hover({ force: true });
  await expect(previous).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

  const fit = tool(page, "Fit");
  expect(await css(fit, "background-color", "color", "font-weight")).toEqual([V5.select, V5.heading, "700"]);
  await fit.hover();
  await expect(fit).toHaveCSS("background-color", V5.hover);
  const thumb = root.locator(".j3-image-viewer-thumb").first();
  await expect(thumb).toHaveCSS("background-color", V5.select);
  await thumb.hover();
  await expect(thumb).toHaveCSS("background-color", V5.hover);
  const other = root.locator(".j3-image-viewer-thumb").nth(1);
  await expect(other).toHaveCSS("color", V5.rose);
  await other.hover();
  await expect(other).toHaveCSS("background-color", V5.hover);
  await expect(other).toHaveCSS("color", V5.heading);

  await stage.evaluate((el) => el.focus());
  await page.keyboard.press("Tab");
  await expect(next).toBeFocused();
  expect(await css(next, "outline-style", "outline-width", "outline-color", "outline-offset")).toEqual(["solid", "1px", V5.focus, "2px"]);
  await expect(next).toHaveCSS("opacity", "1");
  await page.keyboard.press("Shift+Tab");
  await expect(stage).toBeFocused();
  expect(await css(stage, "outline-style", "outline-width", "outline-color", "outline-offset")).toEqual(["solid", "1px", V5.focus, "2px"]);

  // Pressed with no pointer over it, an icon-only tool keeps no fill (J3IconButton); a text tool takes the select fill.
  const zoomIn = tool(page, "Zoom in");
  await page.mouse.move(2, 2);
  await zoomIn.focus();
  await page.keyboard.down("Space");
  expect(await zoomIn.evaluate((el) => el.matches(":active"))).toBe(true);
  expect(await settledFill(zoomIn)).toBe("rgba(0, 0, 0, 0)");
  await page.keyboard.up("Space");
  await expect(zoomValue(page)).toHaveText("150%");
});

test("J3ImageViewer zooms around the pointer, pans 1:1 and frames the view in the minimap", verification({
  component: "j3imageviewer", category: "structure",
  states: ["zoomed", "panned", "minimap", "own-size"], variants: ["wheel", "double-click", "drag"],
  note: "Chromium with reduced motion, so a drag ends where the pointer ends. Checks that the picture point under the wheel stays put within 1 px, that a drag moves the picture by the pointer's distance, and the minimap frame.",
}), async ({ browser }) => {
  // Narrow enough that the zoomed picture is wider than the stage, so it can pan both ways.
  await withPage(browser, { reducedMotion: "reduce", viewport: { width: 700, height: 900 } }, async (page) => {
    const stage = page.locator("#gallery .j3-image-viewer-stage");
    const image = page.locator("#gallery .j3-image-viewer-image");
    const { box } = await middle(stage);
    const point = { x: box.x + box.width / 2 + 90, y: box.y + box.height / 2 - 50 };
    const place = () => image.evaluate((el, at) => {
      const rect = el.getBoundingClientRect();
      return [(at.x - rect.left) / rect.width, (at.y - rect.top) / rect.height, rect.width];
    }, point);
    const before = await place();
    await page.mouse.move(point.x, point.y);
    // At fit the page keeps a downward scroll.
    await page.mouse.wheel(0, 100);
    await expect(zoomValue(page)).toHaveText("100%");
    // The wheel scrolls smoothly: let it come to rest, or the page still moves under the measurements below.
    await expect.poll(() => page.evaluate(() => new Promise((done) => {
      const from = scrollY;
      setTimeout(() => done(from > 0 && scrollY === from), 100);
    }))).toBe(true);
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    for (const value of ["125%", "150%", "175%", "200%"]) {
      await page.mouse.wheel(0, -100);
      await expect(zoomValue(page)).toHaveText(value);
    }
    const after = await place();
    expect(Math.abs(after[0] - before[0]) * after[2]).toBeLessThanOrEqual(1);
    expect(Math.abs(after[1] - before[1]) * after[2]).toBeLessThanOrEqual(1);
    await expect(stage).toHaveCSS("cursor", "grab");
    await expect(stage).toHaveCSS("touch-action", "none");

    const map = page.locator("#gallery .j3-image-viewer-map");
    expect(await css(map, "width", "height", "border-top-color", "background-color")).toEqual(["96px", "64px", "rgb(247, 63, 53)", V5.canvas]);
    expect(await css(map.locator("i"), "background-color", "border-top-color")).toEqual(["color(srgb 0.968627 0.247059 0.207843 / 0.22)", V5.heading]);
    const frame = await inside(map.locator("i"), ".j3-image-viewer-map");
    const start = await inside(image, ".j3-image-viewer-stage");
    const resting = await stage.boundingBox();
    await page.mouse.down();
    await page.mouse.move(point.x - 30, point.y + 20, { steps: 4 });
    await page.mouse.up();
    const moved = await inside(image, ".j3-image-viewer-stage");
    expect(moved.x - start.x).toBeCloseTo(-30, 0);
    expect(moved.y - start.y).toBeCloseTo(20, 0);
    // Only the picture moves: the viewer keeps its place on the page.
    expect(await stage.boundingBox()).toEqual(resting);
    const shifted = await inside(map.locator("i"), ".j3-image-viewer-map");
    expect(shifted.x).toBeGreaterThanOrEqual(frame.x);
    expect(shifted.y).toBeLessThan(frame.y);
    // The minimap draws the picture 62 px high, so its frame moves the drag's share of that, the other way.
    expect(shifted.y - frame.y).toBeCloseTo(-20 * (62 / start.height), 0);

    await stage.dblclick({ position: { x: 200, y: 60 } });
    await expect(zoomValue(page)).toHaveText("100%");
    await stage.dblclick({ position: { x: 200, y: 60 } });
    await expect(tool(page, "1:1")).toHaveAttribute("aria-pressed", "true");
    expect((await image.boundingBox()).width).toBeCloseTo(1280, -1);
  });
});

test("J3ImageViewer keyboard journey, full screen and details", verification({
  component: "j3imageviewer", category: "keyboard",
  states: ["full-screen", "details", "end-of-set"], variants: ["keyboard"],
  note: "Chromium keyboard only: arrows, zoom, turn, details, full screen with Tab kept inside, Escape and focus return.",
}), async ({ page }) => {
  await load(page);
  const root = page.locator("#gallery");
  const stage = root.locator(".j3-image-viewer-stage");
  await stage.evaluate((el) => el.focus());
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#shown")).toHaveText("1");
  await expect(tool(page, "Info")).toBeDisabled();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(root.locator(".j3-image-viewer-nav--next")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#shown")).toHaveText("2");
  await expect(stage).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("i");
  const viewport = page.viewportSize();
  const stageWidth = (await stage.boundingBox()).width;
  await expect(root.locator(".j3-image-viewer-info")).toHaveCSS("width", viewport.width > 640 ? "220px" : `${stageWidth}px`);
  await page.keyboard.press("r");
  await expect(root.locator(".j3-image-viewer-image").last()).toHaveAttribute("style", /rotate\(90deg\)/);

  await page.keyboard.press("f");
  await expect(root).toBeFocused();
  expect(await root.boundingBox()).toEqual({ x: 0, y: 0, ...viewport });
  await expect(tool(page, "Exit")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Shift+Tab");
  await expect(root.locator(".j3-image-viewer-thumb").last()).toBeFocused();
  await page.keyboard.press("Tab");
  expect(await root.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(root).toHaveCSS("position", "relative");
  await expect(stage).toBeFocused();
});

test("J3ImageViewer opens its shortcuts sheet in the page and in full screen", verification({
  component: "j3imageviewer", category: "keyboard",
  states: ["shortcuts", "full-screen"], variants: ["default"],
  note: "Chromium: the ? button and key open the sheet, ? and Escape close it and focus returns; in full screen Escape closes only the sheet first. At both sizes and at 200 % text the sheet stays inside the page.",
}), async ({ page }) => {
  await load(page);
  const root = page.locator("#gallery");
  const stage = root.locator(".j3-image-viewer-stage");
  const sheet = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  const help = tool(page, "Keyboard shortcuts");
  await help.focus();
  await page.keyboard.press("Enter");
  await expect(sheet).toBeVisible();
  await expect(sheet.locator(".j3-shortcuts-dialog-row")).toHaveCount(7);
  await page.keyboard.press("+");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(help).toBeFocused();
  await expect(zoomValue(page)).toHaveText("100%");

  await stage.evaluate((el) => el.focus());
  await page.keyboard.press("f");
  await page.keyboard.press("?");
  await expect(sheet).toBeVisible();
  // The sheet draws above the full-screen viewer and keeps Tab inside itself.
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
  await expect(root).toHaveCSS("position", "fixed");
  await expect(root).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(root).toHaveCSS("position", "relative");

  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  await page.keyboard.press("?");
  await expect(sheet).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  const box = await sheet.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
  await page.keyboard.press("?");
  await expect(sheet).toBeHidden();
});

test("J3ImageViewer keeps keyboard focus when the app changes the picture behind its shortcuts sheet", verification({
  component: "j3imageviewer", category: "keyboard",
  states: ["shortcuts", "disabled"], variants: ["default"],
  note: "Chromium: the sheet opens from Next image, the app then shows the last picture, which turns that button off. Closing the sheet gives focus to the stage instead of dropping it on the page.",
}), async ({ page }) => {
  await load(page);
  const root = page.locator("#gallery");
  const sheet = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  const next = root.getByRole("button", { name: "Next image" });
  await next.focus();
  await page.keyboard.press("?");
  await expect(sheet).toBeVisible();
  await page.evaluate(() => window.showPicture(2));
  await expect(next).toBeDisabled();
  expect(await sheet.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(root.locator(".j3-image-viewer-stage")).toBeFocused();
});

test("J3Lightbox is a modal: focus, arrows, zoom, Escape and its round steps", verification({
  component: "j3lightbox", category: "keyboard",
  states: ["fit", "zoomed", "hover", "pressed", "disabled", "focus-visible"], variants: ["modal", "inline"],
  note: "Chromium: focus enters the view and returns to the opener, arrows and zoom keys work, the steps hover and keep their fill under a held Space, and the inline specimens show the fit and 200 % views.",
}), async ({ page }) => {
  await load(page);
  const opener = page.locator("#open-lightbox");
  await opener.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Picture viewer" });
  const view = dialog.locator(".j3-lightbox-view");
  await expect(view).toBeFocused();
  expect(await css(dialog, "padding-top", "background-color")).toEqual(["10px", V5.canvas]);
  expect(await css(view, "outline-style", "outline-width", "outline-color", "outline-offset")).toEqual(["solid", "1px", V5.focus, "2px"]);
  const caption = dialog.locator(".j3-lightbox-caption");
  await expect(caption).toHaveText(/1 \/ 3 · Fit$/);
  await page.keyboard.press("+");
  await expect(caption).toHaveText(/1 \/ 3 · 150%$/);
  await page.keyboard.press("ArrowRight");
  await expect(caption).toHaveText(/2 \/ 3 · Fit$/);

  const next = dialog.locator(".j3-lightbox-step--next");
  expect(await css(next, "width", "height", "border-top-color", "border-top-left-radius", "background-color")).toEqual(["24px", "24px", V5.line, "50%", V5.canvas]);
  // A held Space keeps the round fill; leaving the button drops the press.
  await next.focus();
  await page.keyboard.down("Space");
  expect(await next.evaluate((el) => el.matches(":active"))).toBe(true);
  expect(await settledFill(next)).toBe(V5.canvas);
  await view.focus();
  await page.keyboard.up("Space");
  await expect(caption).toHaveText(/2 \/ 3 · Fit$/);
  await next.hover();
  await expect(next).toHaveCSS("background-color", V5.hover);
  await expect(next).toHaveCSS("color", V5.heading);
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(caption).toHaveText(/3 \/ 3 · Fit$/);
  await expect(view).toBeFocused();
  await expect(next).toBeDisabled();
  await expect(next).toHaveCSS("opacity", "0.38");
  for (let press = 0; press < 5; press += 1) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();

  const zoomed = page.locator("#specimen-zoomed .j3-lightbox-image");
  await expect(page.locator("#specimen-zoomed .j3-lightbox-caption")).toHaveText("Parcel outline · 2 / 3 · 200%");
  const fit = await page.locator("#specimen .j3-lightbox-image").boundingBox();
  expect((await zoomed.boundingBox()).width).toBeCloseTo(fit.width * 2, 0);
  expect(await page.locator("#specimen-zoomed .j3-lightbox-stage").boundingBox()).toMatchObject({ width: fit.width, height: fit.height });
});

test("J3ImageViewer and J3Lightbox respond to touch, reduced motion and forced colours", verification({
  component: "j3imageviewer", category: "appearance",
  states: ["coarse", "reduced-motion", "forced-colors"], variants: ["media-query", "provider"],
  note: "Chromium with a touch context, prefers-reduced-motion, the provider's motion=reduce, and forced colours. Forced colours check the outline style and width as well as its colour.",
}), async ({ browser }) => {
  await withPage(browser, { hasTouch: true, isMobile: true, viewport: { width: 412, height: 900 } }, async (page) => {
    await expect(page.locator("#gallery .j3-image-viewer-nav--next")).toHaveCSS("opacity", "1");
    await expect(page.locator("#specimen .j3-lightbox-hint--keys")).toBeHidden();
    await expect(page.locator("#specimen .j3-lightbox-hint--touch")).toBeVisible();
    const stage = page.locator("#gallery .j3-image-viewer-stage");
    await stage.scrollIntoViewIfNeeded();
    const at = await middle(stage);
    // A swipe at fit moves on; a double tap zooms.
    await stage.evaluate((el, { x, y }) => {
      const send = (type, dx) => el.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: "touch", isPrimary: true, bubbles: true, cancelable: true, button: 0, buttons: type === "pointerup" ? 0 : 1, clientX: x + dx, clientY: y }));
      el.setPointerCapture = () => {};
      send("pointerdown", 0);
      send("pointermove", -40);
      send("pointermove", -90);
      send("pointerup", -90);
      delete el.setPointerCapture;
    }, at);
    await expect(page.locator("#shown")).toHaveText("1");
    await page.touchscreen.tap(at.x, at.y);
    await page.touchscreen.tap(at.x, at.y);
    await expect(zoomValue(page)).not.toHaveText("100%");
  });
  const still = async (page) => {
    await page.locator("#gallery .j3-image-viewer-thumb").nth(1).click();
    await expect(page.locator("#gallery .j3-image-viewer-image")).toHaveCount(1);
    expect(await css(page.locator("#gallery .j3-image-viewer-image"), "transition-property")).toEqual(["none"]);
    expect(await css(page.locator("#gallery .j3-image-viewer-nav--next"), "transition-property")).toEqual(["none"]);
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.effect.target.closest(".j3-image-viewer-stage")).length)).toBe(0);
    // The minimap's frame and picture move at once with the image, not one frame later.
    await tool(page, "Zoom in").click();
    const parts = page.locator("#gallery .j3-image-viewer-map > *");
    await expect(parts).toHaveCount(2);
    for (const part of await parts.all()) expect(await css(part, "transition-property")).toEqual(["none"]);
  };
  await withPage(browser, { reducedMotion: "reduce" }, still);
  await withPage(browser, {}, still, "?motion=reduce");
  await withPage(browser, { forcedColors: "active" }, async (page) => {
    const highlight = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.cssText = "forced-color-adjust: none; color: Highlight";
      const { color } = getComputedStyle(probe);
      probe.remove();
      return color;
    });
    const stage = page.locator("#gallery .j3-image-viewer-stage");
    await page.keyboard.press("Tab");
    await stage.evaluate((el) => el.focus());
    expect(await css(stage, "outline-style", "outline-width", "outline-color", "outline-offset")).toEqual(["solid", "1px", highlight, "2px"]);
    expect(await css(tool(page, "Fit"), "border-top-style", "border-top-width", "border-top-color")).toEqual(["solid", "1px", highlight]);
    const view = page.locator("#specimen .j3-lightbox-view");
    await view.evaluate((el) => el.focus());
    expect(await css(view, "outline-style", "outline-width", "outline-color", "outline-offset")).toEqual(["solid", "1px", highlight, "2px"]);
  });
});

test("J3ImageViewer crossfades between images", verification({
  component: "j3imageviewer", category: "motion",
  states: ["switching"], variants: ["auto"],
  note: "Chromium with motion on: the entering and leaving pictures overlap in one cell and only opacity changes, over 140 ms.",
}), async ({ page }) => {
  await load(page);
  const during = await page.locator("#gallery .j3-image-viewer-thumb").nth(1).evaluate(async (button) => {
    button.click();
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    return [...document.querySelectorAll("#gallery .j3-image-viewer-image")].map((el) => {
      const style = getComputedStyle(el);
      return [style.transitionProperty, style.transitionDuration, style.gridRowStart, style.gridColumnStart];
    });
  });
  expect(during).toEqual([["opacity", "0.14s", "1", "1"], ["opacity", "0.14s", "1", "1"]]);
  await expect(page.locator("#gallery .j3-image-viewer-image")).toHaveCount(1);
});

test("The image viewers centre their states, reflow at 1440 and 412 px, and hydrate cleanly", verification({
  component: "j3imageviewer", category: "reflow",
  states: ["loading", "error", "empty", "desktop-1440", "mobile-412", "ssr-hydrate"], variants: ["text-scale-2"],
  note: "Chromium at 1440 and 412 px, also at 200 % root text: no horizontal overflow. Loading, error and empty sit in the middle of a 200 px frame (A35). SSR hydrates without console or page messages.",
}), async ({ browser }) => {
  for (const width of [1440, 412]) {
    await withPage(browser, { viewport: { width, height: 900 } }, async (page) => {
      for (const [id, part] of [["loading", ".j3-skeleton"], ["error", ".j3-error-state"], ["empty", ".j3-empty-state"]]) {
        const frame = await middle(page.locator(`#${id}`));
        const group = await middle(page.locator(`#${id} > ${part}`));
        expect(Math.abs(frame.y - group.y), `${id} is centred vertically`).toBeLessThanOrEqual(1);
        expect(Math.abs(frame.x - group.x), `${id} is centred horizontally`).toBeLessThanOrEqual(1);
      }
      for (const scale of ["100%", "200%"]) {
        await page.evaluate((size) => { document.documentElement.style.fontSize = size; }, scale);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `no horizontal overflow at ${width} px and ${scale}`).toBeLessThanOrEqual(0);
      }
    });
  }
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const messages = [];
  page.on("pageerror", (error) => messages.push(`pageerror: ${error.message}`));
  page.on("console", (message) => { if (["error", "warning"].includes(message.type())) messages.push(message.text()); });
  try {
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/image-viewer-ssr.ts").then(() => undefined));
    await page.evaluate(() => window.hydrate());
    await page.locator('#ssr-gallery button[aria-label="Next image"]').click();
    await expect(page.locator("#ssr-gallery .j3-image-viewer-missing")).toBeVisible();
    await expect(page.locator("#ssr-specimen .j3-lightbox-caption")).toHaveText("Parcel · 1 / 2 · 200%");
    expect(await page.evaluate(() => window.ssrHtml.includes("alert(1)"))).toBe(false);
    expect(messages).toEqual([]);
  } finally {
    await context.close();
  }
});
