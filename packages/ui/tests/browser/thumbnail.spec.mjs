import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const missing = "/tests/browser/missing-thumbnail.png";

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/thumbnail.ts").then(() => undefined));
  const root = page.locator("#thumbnails");
  await expect(root.locator("#thumb-cover img")).toHaveJSProperty("complete", true);
  return root;
};

const events = page => page.evaluate(() => [...window.thumbnailEvents]);
const zooms = async page => (await events(page)).filter(event => event.startsWith("zoom:"));

/** A colour token resolved the way the browser computes a colour. */
const colour = (root, name) => root.evaluate((el, name) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.color = `var(${name})`;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, name);

const rect = locator => locator.evaluate(el => {
  const { x, y, width, height } = el.getBoundingClientRect();
  return { x, y, width, height };
});

/** Grey levels of the element's own screenshot at the given CSS pixel points. */
const pixels = async (locator, points) => {
  const shot = (await locator.screenshot({ animations: "disabled" })).toString("base64");
  return locator.page().evaluate(async ([shot, points]) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${shot}`)).blob());
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    return points.map(([x, y]) => [...context.getImageData(x, y, 1, 1).data.slice(0, 3)]);
  }, [shot, points]);
};

test("J3Thumbnail at rest is 160 px wide at 4:3 on the canvas with a 1 px line border and the image covering the box", verification({
  component: "j3thumbnail", category: "appearance",
  states: ["default"], variants: ["cover", "fallback-empty", "fallback-loading"],
  note: "Chromium computed style and layout against the v5 roles; inventory row 13 (default) at the v1.38 final cascade (A15, census v5 row 91): 160 x 120, canvas fill, 1 px line border, mono 13 / 18 px type in the v5 text colour. Fallback boxes keep 100 px, the edge border and no fill. The loading box stands in for J3Skeleton until that component is promoted. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const thumb = root.locator("#thumb-cover");
  await expect(thumb).toHaveAttribute("aria-label", "Zoom Receipt");
  const box = await rect(thumb);
  expect(box.width).toBe(160);
  expect(box.height).toBe(120);
  for (const side of ["top", "right", "bottom", "left"]) {
    await expect(thumb).toHaveCSS(`border-${side}-width`, "1px");
    await expect(thumb).toHaveCSS(`border-${side}-style`, "solid");
    await expect(thumb).toHaveCSS(`border-${side}-color`, await colour(root, "--color-v5-line"));
  }
  await expect(thumb).toHaveCSS("background-color", await colour(root, "--color-v5-canvas"));
  // v1.38's type on the image button (mono, 13 / 18 px) and its text colour, not the browser's button font.
  const mono = await root.evaluate((element) => {
    const probe = document.createElement("span");
    probe.style.fontFamily = "var(--v5-type-mono)";
    element.append(probe);
    const family = getComputedStyle(probe).fontFamily;
    probe.remove();
    return family;
  });
  await expect(thumb).toHaveCSS("font-family", mono);
  await expect(thumb).toHaveCSS("font-size", "13px");
  await expect(thumb).toHaveCSS("line-height", "18px");
  await expect(thumb).toHaveCSS("color", await colour(root, "--color-v5-text"));
  await expect(thumb).toHaveCSS("outline-style", "none");
  await expect(thumb).toHaveCSS("cursor", "pointer");
  await expect(thumb).toHaveCSS("user-select", "none");
  const image = thumb.locator("img");
  await expect(image).toHaveCSS("object-fit", "cover");
  const inner = await rect(image);
  expect(inner).toEqual({ x: box.x + 1, y: box.y + 1, width: 158, height: 118 });
  // Fallback boxes: 100 px wide at 4:3, 11 px muted centred text.
  for (const [id, text] of [["#thumb-empty", "Name needed"], ["#thumb-loading", "Loading preview"]]) {
    const fallback = root.locator(id);
    await expect(fallback).toHaveText(text);
    expect(await rect(fallback)).toMatchObject({ width: 100, height: 75 });
    await expect(fallback).toHaveCSS("color", await colour(root, "--color-v5-muted"));
    await expect(fallback).toHaveCSS("font-size", "11px");
    await expect(fallback).toHaveCSS("line-height", "16px");
    await expect(fallback).toHaveCSS("text-align", "center");
    await expect(fallback).toHaveCSS("border-top-color", await colour(root, "--color-v5-edge"));
    await expect(fallback).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  }
  await expect(root.locator("#thumb-loading")).toHaveAttribute("aria-busy", "true");
  await expect(root.locator("#thumb-empty")).not.toHaveAttribute("aria-busy");
});

test("J3Thumbnail border turns v5 active under a real mouse hover, and a disabled one does not", verification({
  component: "j3thumbnail", category: "appearance",
  states: ["hover", "disabled"], variants: ["cover"],
  note: "Chromium with a real mouse move (hover: hover in both projects); inventory row 13 (hover, border #e53935 = v5 active), back to the v5 line border when the pointer leaves. Disabled keeps the v5 disabled border and no fill at v5 disabled opacity.",
}), async ({ page }) => {
  const root = await fixture(page);
  const thumb = root.locator("#thumb-cover");
  const at = await rect(thumb);
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await expect(thumb).toHaveCSS("border-top-color", await colour(root, "--color-v5-active"));
  await expect(thumb).toHaveCSS("border-left-color", await colour(root, "--color-v5-active"));
  await page.mouse.move(0, 0);
  await expect(thumb).toHaveCSS("border-top-color", await colour(root, "--color-v5-line"));
  const disabled = root.locator("#thumb-disabled");
  const off = await rect(disabled);
  await page.mouse.move(off.x + off.width / 2, off.y + off.height / 2);
  await expect(disabled).toHaveCSS("border-top-color", await colour(root, "--color-v5-disabled-border"));
  await expect(disabled).toHaveCSS("opacity", "0.38");
  await expect(disabled).toHaveCSS("cursor", "not-allowed");
  await expect(disabled).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

test("J3Thumbnail with an image shrinks to a narrower container: 120 px wide at 4:3 inside a 120 px box", verification({
  component: "j3thumbnail", category: "rendering",
  states: ["default"], variants: ["cover", "narrow-container"],
  note: "Chromium layout of a thumbnail inside a 120 px wide block: max-width 100 % caps the 160 px width and the 4:3 ratio sets the height (v1.38 final cascade, A15, census v5 row 91).",
}), async ({ page }) => {
  const root = await fixture(page);
  const narrow = await rect(root.locator("#thumb-narrow"));
  expect(narrow.width).toBe(120);
  expect(narrow.height).toBe(90);
});

test("Tab reaches each enabled thumbnail and shows the one solid ring; a mouse press shows none", verification({
  component: "j3thumbnail", category: "keyboard",
  states: ["focus", "focus-visible", "mouse-focus", "disabled"], variants: ["cover", "contain"],
  note: "Chromium keyboard Tab order from a preceding button; ring computed as a 1 px solid v5 focus outline 2 px outside the edge, the default offset the v1.38 build gives a thumbnail button. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await root.locator("#before").focus();
  await page.keyboard.press("Tab");
  const cover = root.locator("#thumb-cover");
  await expect(cover).toBeFocused();
  await expect(cover).toHaveCSS("outline-style", "solid");
  await expect(cover).toHaveCSS("outline-width", "1px");
  await expect(cover).toHaveCSS("outline-offset", "2px");
  await expect(cover).toHaveCSS("outline-color", await colour(root, "--color-v5-focus"));
  // The disabled thumbnail is skipped.
  await page.keyboard.press("Tab");
  const contain = root.locator("#thumb-contain");
  await expect(contain).toBeFocused();
  await expect(contain).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Tab");
  await expect(root.locator("#after")).toBeFocused();
  // A mouse press focuses the button without the keyboard ring.
  await contain.click();
  await expect(contain).toBeFocused();
  expect(await contain.evaluate(el => el.matches(":focus-visible"))).toBe(false);
  await expect(contain).toHaveCSS("outline-style", "none");
  await expect(contain).toHaveCSS("outline-width", "0px");
});

test("Enter and Space press a thumbnail to zoom with its src; a disabled one never zooms", verification({
  component: "j3thumbnail", category: "keyboard",
  states: ["pressed", "disabled"], variants: ["cover", "contain"],
  note: "Chromium real key presses and mouse clicks; the zoom event carries the src. The disabled native button takes no click.",
}), async ({ page }) => {
  const root = await fixture(page);
  await root.locator("#thumb-cover").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await root.locator("#thumb-contain").focus();
  await page.keyboard.press("Space");
  expect(await zooms(page)).toEqual(["zoom:cover:wide", "zoom:cover:wide", "zoom:contain:wide"]);
  await root.locator("#thumb-disabled").click({ force: true });
  const off = await rect(root.locator("#thumb-disabled"));
  await page.mouse.click(off.x + off.width / 2, off.y + off.height / 2);
  await root.locator("#thumb-disabled").dispatchEvent("click");
  await expect(root.locator("#thumb-disabled")).toBeDisabled();
  expect(await zooms(page)).toEqual(["zoom:cover:wide", "zoom:cover:wide", "zoom:contain:wide"]);
});

test("a real broken image emits error and shows Preview unavailable", verification({
  component: "j3thumbnail", category: "rendering",
  states: ["failed"], variants: ["load-error"],
  note: "Chromium loading a src the test server answers with 404; the fallback replaces the button, so it adds no tab stop.",
}), async ({ page }) => {
  expect((await page.request.get(missing)).status()).toBe(404);
  const root = await fixture(page);
  const broken = root.locator("#thumb-broken");
  await expect(broken).toHaveText("Preview unavailable");
  await expect(broken).toHaveJSProperty("tagName", "SPAN");
  await expect(broken.locator("img, button")).toHaveCount(0);
  await expect(broken).toHaveCSS("color", await colour(root, "--color-v5-muted"));
  expect(await events(page)).toContain("error:broken");
});

test("server-rendered thumbnails hydrate as they rendered, and one that failed before hydration stays a button (known limit)", verification({
  component: "j3thumbnail", category: "rendering",
  states: ["default"], variants: ["ssr-load-error", "ssr-loaded"],
  note: "Chromium: server-rendered markup (renderToString in the page) whose images settle natively before createSSRApp hydrates it. A PNG and a 0-wide SVG stay images. Known limit, as in v1.38: the 404 had already fired its error event, so it stays a button over the broken image and emits nothing.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", message => { if (message.type() === "warning" || message.type() === "error") warnings.push(message.text()); });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/thumbnail-ssr.ts").then(() => undefined));
  await page.waitForFunction(() => window.ssrHydrated === true);
  // Every image had settled, the 404 included, before the app hydrated.
  expect(await page.evaluate(() => window.ssrSettled)).toEqual({ "ssr-broken": true, "ssr-good": true, "ssr-svg": true });
  for (const id of ["#ssr-good", "#ssr-svg", "#ssr-broken"]) {
    await expect(page.locator(id)).toHaveJSProperty("tagName", "BUTTON");
    await expect(page.locator(id + " img")).toHaveCount(1);
  }
  await page.evaluate(() => new Promise(done => setTimeout(done, 300)));
  expect(await page.evaluate(() => window.ssrEvents)).toEqual([]);
  expect(warnings.filter(text => /hydration/i.test(text))).toEqual([]);
});

test("contain shows a 2:1 image whole with bands above and below, cover fills the 4:3 box", verification({
  component: "j3thumbnail", category: "rendering",
  states: ["default"], variants: ["cover", "contain"],
  note: "Chromium screenshot pixels of a flat grey 160 x 80 image: with cover the inner top row is image grey, with contain it is the band behind the letterboxed image. A point inside the image area, (36, 27), is image grey in both.",
}), async ({ page }) => {
  const root = await fixture(page);
  await expect(root.locator("#thumb-contain img")).toHaveCSS("object-fit", "contain");
  // Inside the 1 px border: a point in the top inner row (x 36, y 3) and one inside the image area (36, 27).
  const [coverTop, coverCentre] = await pixels(root.locator("#thumb-cover"), [[36, 3], [36, 27]]);
  const [containTop, containCentre] = await pixels(root.locator("#thumb-contain"), [[36, 3], [36, 27]]);
  const grey = [200, 200, 200];
  const near = (a, b) => a.every((value, i) => Math.abs(value - b[i]) <= 3);
  expect(near(coverCentre, grey), `cover centre ${coverCentre}`).toBe(true);
  expect(near(containCentre, grey), `contain centre ${containCentre}`).toBe(true);
  expect(near(coverTop, grey), `cover top ${coverTop}`).toBe(true);
  expect(near(containTop, grey), `contain top ${containTop}`).toBe(false);
});
