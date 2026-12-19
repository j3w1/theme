import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// The v1.38 final cascade, measured by hand in Chromium on docs-site-v1.38.html (sha256 84219155…) at 1440 px and
// 412 px, DPR 1, on #j3panel and #j3card, read from components outside the A15 docs containers where the page has
// them (.case-example) and the clickable card's real :hover and keyboard focus. Pinned so a changed token fails.
const V138 = {
  canvas: "rgb(0, 0, 0)", // panel and card background (color.v5.canvas, color.v5.surface)
  line: "rgb(72, 43, 43)", // panel border and footer rule, #482b2b (color.v5.line)
  control: "rgb(200, 26, 26)", // card resting frame, #c81a1a (color.v5.control, ruling 2)
  hover: "rgb(13, 7, 7)", // link card hover fill, #0d0707 (color.v5.hover)
  edge: "rgb(152, 111, 114)", // link card hover border, #986f72 (color.v5.edge, docs.css:500)
  focus: "rgb(229, 57, 53)", // keyboard ring, #e53935 (color.v5.focus)
  padding: "12px", compactPadding: "8px", gap: "8px", border: "1px",
};

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/surface.ts").then(() => undefined));
  await page.waitForFunction(() => window.surfacesReady === true);
  return page.locator("#surfaces");
};

const frame = async (locator, { border, background, padding = V138.padding }) => {
  await expect(locator).toHaveCSS("display", "grid");
  await expect(locator).toHaveCSS("row-gap", V138.gap);
  await expect(locator).toHaveCSS("align-content", "start");
  for (const side of ["top", "right", "bottom", "left"]) {
    await expect(locator).toHaveCSS(`border-${side}-width`, V138.border);
    await expect(locator).toHaveCSS(`border-${side}-style`, "solid");
    await expect(locator).toHaveCSS(`border-${side}-color`, border);
    await expect(locator).toHaveCSS(`padding-${side}`, padding);
  }
  await expect(locator).toHaveCSS("background-color", background);
  await expect(locator).toHaveCSS("border-radius", "0px");
  await expect(locator).toHaveCSS("box-shadow", "none");
  await expect(locator).toHaveCSS("min-width", "0px");
  await expect(locator).toHaveCSS("max-width", "100%");
  expect(await locator.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
};

const footer = async locator => {
  await expect(locator).toHaveCSS("display", "flex");
  // flex-end, as Chromium 159 serialises it; the v1.38 footer measures the same "flow-end".
  await expect(locator).toHaveCSS("justify-content", "flow-end");
  await expect(locator).toHaveCSS("align-items", "center");
  await expect(locator).toHaveCSS("column-gap", V138.gap);
  await expect(locator).toHaveCSS("border-top", `1px solid ${V138.line}`);
  await expect(locator).toHaveCSS("padding-top", V138.gap);
  await expect(locator).toHaveCSS("padding-bottom", "0px");
};

const ring = locator => locator.evaluate(el => {
  const style = getComputedStyle(el);
  return { visible: el.matches(":focus-visible"), style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor, offset: style.outlineOffset };
});

test("panel default: the v1.38 frame on approved v5 roles, compact padding and the footer row", verification({
  component: "j3panel", category: "appearance",
  states: ["default"], variants: ["default", "compact", "footer", "nested"],
  note: "Chromium computed style at desktop 1280 px and narrow 360 px against the v1.38 final cascade measured by hand (no parity tool): 1 px #482b2b border, #000 fill, 12 px padding (8 px compact), 8 px gap, square, no shadow; footer flex end, 8 px gap and top padding, 1 px #482b2b rule. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await frame(root.locator("#panel"), { border: V138.line, background: V138.canvas });
  await frame(root.locator("#panel-compact"), { border: V138.line, background: V138.canvas, padding: V138.compactPadding });
  await footer(root.locator("#panel > footer"));
  const nested = root.locator("#card-in-panel");
  await expect(nested).toHaveCSS("border-top-width", "0px");
  await expect(nested).toHaveCSS("padding-top", "0px");
  await expect(nested).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

test("panel content with a height scrolls through v-j3-scroll and remembers its place only with a scrollKey", verification({
  component: "j3panel", category: "structure",
  states: ["default"], variants: ["height", "scroll-key", "no-scroll-key"],
  note: "Chromium, real component: both panels are 120 px tall over 40 lines; the native bar is hidden once v-j3-scroll mounts and its overlay is the content's next sibling. Both are scrolled to 200 and the page reloaded: only the panel with scrollKey surface-log returns to 200 (A8).",
}), async ({ page }) => {
  let root = await fixture(page);
  for (const id of ["panel-keyed", "panel-unkeyed"]) {
    const body = root.locator(`#${id} > .j3-panel-body`);
    await expect(body).toHaveCSS("height", "120px");
    await expect(body).toHaveCSS("overflow-y", "auto");
    await expect(body).toHaveClass(/\bj3-scroll\b/);
    await expect(body).toHaveCSS("scrollbar-width", "none");
    await expect(body).toHaveAttribute("role", "region");
    expect(await body.evaluate(el => el.nextElementSibling?.className)).toBe("j3-scroll-overlay");
    expect(await body.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
    await body.evaluate(el => { el.scrollTop = 200; });
  }
  await expect.poll(() => page.evaluate(() => history.state?.["j3:scroll:surface-log"]?.top)).toBe(200);
  await page.reload();
  await page.evaluate(() => import("/tests/browser/surface.ts").then(() => undefined));
  await page.waitForFunction(() => window.surfacesReady === true);
  root = page.locator("#surfaces");
  await expect.poll(() => root.locator("#panel-keyed > .j3-panel-body").evaluate(el => el.scrollTop)).toBe(200);
  await page.waitForTimeout(300);
  expect(await root.locator("#panel-unkeyed > .j3-panel-body").evaluate(el => el.scrollTop)).toBe(0);
});

test("panel content without JavaScript keeps the browser's own bar until the directive mounts", verification({
  component: "j3panel", category: "enhancements",
  states: ["default"], variants: ["no-js", "hydrated"],
  note: "Chromium: the same server-rendered panel (renderToString in the page), one copy never hydrated as a page without JavaScript sees it and one hydrated. Only the hydrated copy hides the native bar (A7).",
}), async ({ page }) => {
  await fixture(page);
  const plain = page.locator("#ssr-plain .j3-panel-body");
  const hydrated = page.locator("#ssr-hydrated .j3-panel-body");
  await expect(plain).toHaveCSS("overflow-y", "auto");
  await expect(plain).not.toHaveClass(/\bj3-scroll\b/);
  await expect(plain).toHaveCSS("scrollbar-width", "auto");
  expect(await page.locator("#ssr-plain .j3-scroll-overlay").count()).toBe(0);
  await expect(hydrated).toHaveClass(/\bj3-scroll\b/);
  await expect(hydrated).toHaveCSS("scrollbar-width", "none");
  expect(await page.locator("#ssr-hydrated .j3-scroll-overlay").count()).toBe(1);
});

test("card static and loading: the 1 px control-red frame at rest, no hover, and loading marked busy", verification({
  component: "j3card", category: "appearance",
  states: ["static", "loading"], variants: ["default", "compact", "footer"],
  note: "Chromium computed style at desktop 1280 px and narrow 360 px against the measured v1.38 cascade: 1 px #c81a1a frame (ruling 2), #000 fill, 12 px padding (8 px compact), 8 px gap. The pointer over a static card changes nothing. Loading checks aria-busy and the frame only: the skeleton waits for J3Skeleton and a role for #160b0b. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const card = root.locator("#card-static");
  await frame(card, { border: V138.control, background: V138.canvas });
  await frame(root.locator("#card-compact"), { border: V138.control, background: V138.canvas, padding: V138.compactPadding });
  await footer(root.locator("#card-static > footer"));
  await expect(card).toHaveJSProperty("tagName", "SECTION");
  await card.hover();
  await expect(card).toHaveCSS("background-color", V138.canvas);
  await expect(card).toHaveCSS("border-top-color", V138.control);
  await expect(card).toHaveCSS("cursor", "auto");
  const loading = root.locator("#card-loading");
  await expect(loading).toHaveAttribute("aria-busy", "true");
  await frame(loading, { border: V138.control, background: V138.canvas });
  await expect(card).not.toHaveAttribute("aria-busy", /.*/);
});

test("card clickable: hover lifts to #0d0707 with the edge border, keyboard focus draws the 1 px ring 2 px outside", verification({
  component: "j3card", category: "keyboard",
  states: ["clickable-hover", "clickable-focus"], variants: ["link"],
  note: "Chromium, real pointer and Tab: the link card rests on the control-red frame, hovers to #0d0707 with a #986f72 border (v1.38 docs.css:500, the measured cascade) and a pointer cursor; Tab focus shows 1 px solid #e53935 at 2 px offset (C0 focus table), a mouse press shows none; Enter follows the link. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const card = root.locator("#card-link");
  await expect(card).toHaveJSProperty("tagName", "A");
  await expect(card).toHaveAttribute("href", "#shipments");
  await frame(card, { border: V138.control, background: V138.canvas });
  await expect(card).toHaveCSS("text-decoration-line", "none");
  await card.hover();
  await expect(card).toHaveCSS("background-color", V138.hover);
  await expect(card).toHaveCSS("border-top-color", V138.edge);
  await expect(card).toHaveCSS("cursor", "pointer");
  await page.mouse.move(0, 0);
  await expect(card).toHaveCSS("background-color", V138.canvas);
  await expect(card).toHaveCSS("border-top-color", V138.control);
  await card.click();
  expect(await ring(card)).toMatchObject({ visible: false, style: "none" });
  await page.evaluate(() => { history.replaceState(null, "", location.pathname); document.activeElement?.blur(); });
  // Start the sequential focus just before the card, so the next Tab lands on it.
  await card.evaluate(el => {
    const anchor = el.parentElement.insertBefore(document.createElement("span"), el);
    anchor.tabIndex = -1;
    anchor.focus();
  });
  await page.keyboard.press("Tab");
  expect(await card.evaluate(el => el === document.activeElement)).toBe(true);
  expect(await ring(card)).toEqual({ visible: true, style: "solid", width: "1px", color: V138.focus, offset: "2px" });
  await page.keyboard.press("Enter");
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("#shipments");
});
