import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's computed values for J3Splitter, measured in Chromium on docs-site-v1.38.html (#j3splitter, the splitter in
// its own context, final cascade including the pin block). Colours are pinned so a changed token fails.
const TRACK = "rgb(36, 20, 20)"; // --track, color.v5.track
const ACTIVE = "rgb(229, 57, 53)"; // --active, color.v5.active
const ACCENT = "rgb(247, 63, 53)"; // --accent, color.v5.accent
const FOCUS = "rgb(229, 57, 53)"; // --focus, color.v5.focus
const CANVAS = "rgb(0, 0, 0)";
const TEXT = "rgb(233, 148, 153)";
const grip = colour => `${colour} 0px -7px 0px 0px, ${colour} 0px 7px 0px 0px`;

const fixture = async (page, width = 1440, reducedMotion = "reduce") => {
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ reducedMotion });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/splitter.ts").then(() => undefined));
  const root = page.locator("#splitters");
  await expect(root.locator("#split-example")).toBeVisible();
  return root;
};

const handleOf = (root, id) => root.locator(`#${id} > [role="separator"]`);
const values = page => page.evaluate(() => [...window.splitterValues]);
const before = locator => locator.evaluate(el => {
  const s = getComputedStyle(el, "::before");
  return { content: s.content, width: s.width, height: s.height, radius: s.borderRadius, background: s.backgroundColor, shadow: s.boxShadow, align: s.alignSelf };
});
const line = locator => locator.evaluate(el => {
  const s = getComputedStyle(el);
  return { image: s.backgroundImage, size: s.backgroundSize, position: s.backgroundPosition, repeat: s.backgroundRepeat, color: s.backgroundColor };
});
const ring = locator => locator.evaluate(el => {
  const s = getComputedStyle(el);
  return { visible: el.matches(":focus-visible"), style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
});

test("J3Splitter at rest matches the v1.38 frame, panes, divider line and grip", verification({
  component: "j3splitter", category: "appearance",
  states: ["rest"], variants: ["default", "example-734"],
  note: "Chromium computed style and layout at 1440 px against v1.38's measured final cascade (inventory C2 row 4, Rest handle). The inventory's 6 px names no measured part: v1.38 draws a 10 px divider column with a 1 px line and 4 px dots (ruling 4: the pixels decide). No manual screen reader claim.",
}), async ({ page }) => {
  // The line widens over the fast motion time; under reduced motion it changes at once.
  let root = await fixture(page, 1440, "no-preference");
  await expect(handleOf(root, "split-example")).toHaveCSS("transition", "background-size 0.1s cubic-bezier(0.2, 0, 0, 1)");
  root = await fixture(page);
  await expect(handleOf(root, "split-example")).toHaveCSS("transition-property", "none");
  const split = root.locator("#split-example");
  await expect(split).toHaveCSS("display", "grid");
  // 734 px wide, 1 px frame: 38 % of the 732 px content box less 5 px, the 10 px divider, the rest.
  await expect(split).toHaveCSS("grid-template-columns", "273.156px 10px 448.844px");
  for (const side of ["top", "right", "bottom", "left"]) await expect(split).toHaveCSS(`border-${side}`, `1px solid ${TRACK}`);
  await expect(split).toHaveCSS("border-radius", "0px");
  await expect(split).toHaveCSS("background-color", CANVAS);
  await expect(split).toHaveCSS("color", TEXT);
  await expect(split).toHaveCSS("font-size", "13px");
  await expect(split).toHaveCSS("line-height", "18px");
  await expect(split).toHaveCSS("padding", "0px");
  await expect(split).toHaveCSS("box-shadow", "none");
  for (const pane of await split.locator(".j3-splitter-pane").all()) {
    await expect(pane).toHaveCSS("padding", "8px 12px");
    await expect(pane).toHaveCSS("min-width", "0px");
  }
  const handle = handleOf(root, "split-example");
  const box = await handle.boundingBox();
  expect(box.width).toBe(10);
  expect(box.height).toBeGreaterThanOrEqual(60);
  await expect(handle).toHaveCSS("min-height", "60px");
  await expect(handle).toHaveCSS("cursor", "col-resize");
  await expect(handle).toHaveCSS("touch-action", "none");
  await expect(handle).toHaveCSS("user-select", "none");
  await expect(handle).toHaveCSS("outline-style", "none");
  for (const side of ["top", "right", "bottom", "left"]) await expect(handle).toHaveCSS(`border-${side}-width`, "0px");
  expect(await line(handle)).toEqual({ image: `linear-gradient(${ACTIVE}, ${ACTIVE})`, size: "1px 100%", position: "50% 50%", repeat: "no-repeat", color: "rgba(0, 0, 0, 0)" });
  expect(await before(handle)).toEqual({ content: '""', width: "4px", height: "4px", radius: "50%", background: ACTIVE, shadow: grip(ACTIVE), align: "center" });
  // The dots sit in the middle of the divider, centred both ways.
  const dot = await handle.evaluate(el => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  expect(dot.x).toBe(box.x + 5);
  await expect(handle).toHaveAttribute("aria-valuenow", "38");
  await expect(handle).toHaveAttribute("aria-valuemin", "10");
  await expect(handle).toHaveAttribute("aria-valuemax", "80");
  await expect(handle).toHaveAttribute("aria-label", "Resize panels");
  await expect(handle).toHaveAttribute("aria-orientation", "vertical");
});

test("J3Splitter hover and drag turn the line and grip accent red at 2 px; Escape restores the start", verification({
  component: "j3splitter", category: "rendering",
  states: ["hover", "active", "dragging"], variants: ["example-734"],
  note: "Chromium, real mouse input at 1440 px: hover, a held press and a drag outside the divider (pointer capture), committed by release and cancelled by Escape; inventory C2 row 4 (Focused / active).",
}), async ({ page }) => {
  const root = await fixture(page);
  const split = root.locator("#split-example");
  const handle = handleOf(root, "split-example");
  const box = await handle.boundingBox();
  const frame = await split.boundingBox();
  await handle.hover();
  expect(await line(handle)).toMatchObject({ image: `linear-gradient(${ACCENT}, ${ACCENT})`, size: "2px 100%" });
  expect(await before(handle)).toMatchObject({ background: ACCENT, shadow: grip(ACCENT) });
  await page.mouse.down();
  await expect(handle).toHaveClass(/j3-splitter-handle--dragging/);
  // A pointer press focuses the divider but never shows the keyboard ring.
  await expect(handle).toBeFocused();
  expect(await ring(handle)).toMatchObject({ visible: false, style: "none" });
  // Moving well below and past the splitter still steers it: the divider holds the pointer.
  await page.mouse.move(frame.x + frame.width * 0.6, frame.y + frame.height + 200);
  await expect(handle).toHaveAttribute("aria-valuenow", "60");
  expect(await line(handle)).toMatchObject({ image: `linear-gradient(${ACCENT}, ${ACCENT})`, size: "2px 100%" });
  await page.mouse.move(frame.x + frame.width + 400, frame.y);
  await expect(handle).toHaveAttribute("aria-valuenow", "80");
  await page.keyboard.press("Escape");
  await expect(handle).toHaveAttribute("aria-valuenow", "38");
  await expect(handle).not.toHaveClass(/j3-splitter-handle--dragging/);
  await page.mouse.up();
  await page.mouse.move(frame.x + 4, frame.y + 4);
  expect(await line(handle)).toMatchObject({ image: `linear-gradient(${ACTIVE}, ${ACTIVE})`, size: "1px 100%" });
  // A drag commits on release.
  await page.mouse.move(box.x + 5, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(frame.x + frame.width * 0.25, box.y + box.height / 2);
  await page.mouse.up();
  await expect(handle).toHaveAttribute("aria-valuenow", "25");
  await expect(handle).not.toHaveClass(/j3-splitter-handle--dragging/);
  await expect(split).toHaveCSS("grid-template-columns", "178px 10px 544px");
});

test("J3Splitter keyboard journey: Tab reaches the divider, the arrows move it 2 points, Home and End to the limits", verification({
  component: "j3splitter", category: "keyboard",
  states: ["focus-visible"], variants: ["example-734", "default"],
  note: "Chromium, real key presses at 1440 px; the ring is the C0 focus table's 1 px solid v5 focus red 2 px outside (v1.38 final cascade, A14). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const handle = handleOf(root, "split-example");
  await page.focus("#before");
  await page.keyboard.press("Tab");
  await expect(handle).toBeFocused();
  expect(await ring(handle)).toEqual({ visible: true, style: "solid", width: "1px", color: FOCUS, offset: "2px" });
  for (const [key, now] of [["ArrowRight", "40"], ["ArrowRight", "42"], ["ArrowLeft", "40"], ["End", "80"], ["ArrowRight", "80"], ["Home", "10"], ["ArrowLeft", "10"]]) {
    await page.keyboard.press(key);
    await expect(handle).toHaveAttribute("aria-valuenow", now);
  }
  await expect(root.locator("#split-example")).toHaveCSS("grid-template-columns", "68.1875px 10px 653.812px");
  // Keys it does not use leave the page to scroll or move focus as usual.
  const scrolled = await page.evaluate(() => scrollY);
  await page.keyboard.press("ArrowUp");
  await expect(handle).toHaveAttribute("aria-valuenow", "10");
  expect(await page.evaluate(() => scrollY)).toBeGreaterThanOrEqual(scrolled);
  // The page's tab order: each splitter is one stop, the panes add none.
  const stops = [];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("Tab");
    stops.push(await page.evaluate(() => document.activeElement.id || document.activeElement.parentElement.id));
  }
  expect(stops).toEqual(["split-stack", "split-plain", "after"]);
  await expect(handleOf(root, "split-plain")).toHaveAttribute("aria-valuenow", "42");
  await expect(handleOf(root, "split-plain")).toHaveAttribute("aria-valuemin", "15");
  await expect(handleOf(root, "split-plain")).toHaveAttribute("aria-valuemax", "85");
  expect(await values(page)).toEqual([40, 42, 40, 80, 80, 10, 10]);
});

test("J3Splitter stacks on a phone-width screen only when asked, and never overflows", verification({
  component: "j3splitter", category: "reflow",
  states: ["rest"], variants: ["stack", "default"],
  note: "Chromium at 412 px and 1440 px: stack shows one column with a 12 px gap and no divider at 600 px or less (v1.38 media rule); without stack the panes stay side by side. Placement and spacing only, never a size change.",
}), async ({ page }) => {
  let root = await fixture(page, 412);
  const stack = root.locator("#split-stack");
  await expect(stack).toHaveCSS("display", "flex");
  await expect(stack).toHaveCSS("flex-direction", "column");
  await expect(stack).toHaveCSS("gap", "12px");
  await expect(handleOf(root, "split-stack")).toBeHidden();
  await expect(root.locator("#split-plain")).toHaveCSS("display", "grid");
  await expect(handleOf(root, "split-plain")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(412);
  root = await fixture(page, 1440);
  await expect(root.locator("#split-stack")).toHaveCSS("display", "grid");
  await expect(handleOf(root, "split-stack")).toBeVisible();
});

test("J3Splitter breaks a long name inside a narrow pane; tables and code keep their own wrapping (A294)", verification({
  component: "j3splitter", category: "reflow",
  states: ["rest"], variants: ["long-name", "nested-component"],
  note: "Chromium layout, ruling A294: in a 374 px splitter at 38 % a 43-character file name wraps and every line of it ends inside the pane's padding, both as plain text and in a J3Stack, whose grid column must become narrower than the name. The short label of a J3DescriptionList with a long value stays on one line (A295). A J3Table cell keeps nowrap and a J3Code line its own white-space and overflow-wrap.",
}), async ({ page }) => {
  const root = await fixture(page);
  const split = root.locator("#split-names");
  const names = await split.locator(".long-name").evaluateAll(els => els.map((el) => {
    const inner = (box) => {
      const s = getComputedStyle(box);
      return box.getBoundingClientRect().right - parseFloat(s.paddingRight) - parseFloat(s.borderRightWidth);
    };
    const range = document.createRange();
    range.selectNodeContents(el);
    const lines = [...range.getClientRects()].filter(rect => rect.width > 0);
    const limits = [inner(el.closest(".j3-splitter-pane"))];
    if (el.closest(".j3-stack")) limits.push(inner(el.closest(".j3-stack")));
    return { lines: new Set(lines.map(rect => Math.round(rect.top))).size, over: Math.max(...lines.map(rect => rect.right)) - Math.min(...limits) };
  }));
  expect(names).toHaveLength(2);
  for (const name of names) {
    expect(name.lines).toBeGreaterThan(1);
    expect(name.over).toBeLessThanOrEqual(0.05);
  }
  // A295: only the long value breaks; the short label beside it stays on one line.
  const label = await split.locator("dt").first().evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return { text: el.textContent.trim(), lines: new Set([...range.getClientRects()].filter(rect => rect.width > 0).map(rect => Math.round(rect.top))).size };
  });
  expect(label).toEqual({ text: "Owner", lines: 1 });
  const cell = split.locator(".j3-table tbody td").first();
  await expect(cell).toHaveCSS("white-space", "nowrap");
  await expect(cell).toHaveCSS("overflow-wrap", "normal");
  const code = split.locator(".j3-code pre > code").first();
  await expect(code).toHaveCSS("white-space", "pre");
  await expect(code).toHaveCSS("overflow-wrap", "normal");
});

test("J3Splitter on a touch screen takes every drag that starts on the divider", verification({
  component: "j3splitter", category: "reflow",
  states: ["rest"], variants: ["touch"],
  note: "Chromium with hasTouch and isMobile at 412 px and 1024 px (pointer: coarse): the divider's touch-action stays none as v1.38's final cascade computes it (its coarse-pointer pan-y pinch-zoom rule loses to a more specific none rule), so a touch drag moves the divider instead of scrolling.",
}), async ({ browser }) => {
  for (const width of [412, 1024]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: true, isMobile: width === 412, baseURL: test.info().project.use.baseURL });
    const page = await context.newPage();
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/splitter.ts").then(() => undefined));
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    for (const id of ["split-example", "split-plain"]) {
      await expect(page.locator(`#${id} > [role="separator"]`)).toHaveCSS("touch-action", "none");
    }
    await context.close();
  }
});
