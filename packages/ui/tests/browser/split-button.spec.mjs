import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async (page, scenario = "") => {
  await page.goto(`/tests/browser/harness.html?split=${scenario}`);
  await page.evaluate(() => import("/tests/browser/split-button.ts").then(() => undefined));
  await page.mouse.move(0, 0);
};

const CANVAS = "rgb(0, 0, 0)";
const CLEAR = "rgba(0, 0, 0, 0)";
const STRUCTURE = "rgb(106, 28, 26)";
const CONTROL = "rgb(200, 26, 26)";
const ACTIVE = "rgb(229, 57, 53)";
const PRIMARY = "rgb(125, 19, 16)";
const PRIMARY_HOVER = "rgb(145, 20, 16)";
const SELECT = "rgb(66, 15, 12)";
const SELECTED = "rgb(20, 8, 8)";
const ROSE = "rgb(233, 148, 153)";
const BRIGHT = "rgb(255, 162, 167)";
const HEADING = "rgb(244, 238, 238)";
const DANGER = "rgb(240, 113, 120)";
const FOCUS = "rgb(229, 57, 53)";

const dividerOf = locator => locator.evaluate(el => {
  const cs = getComputedStyle(el, "::before");
  return {
    bg: cs.backgroundColor,
    image: cs.backgroundImage,
    opacity: cs.opacity,
    width: cs.width,
    transitionDuration: cs.transitionDuration,
  };
});

const topOffsetOf = (root, child) => Promise.all([root.boundingBox(), child.boundingBox()]).then(
  ([rr, cr]) => Math.round((cr.y - rr.y) * 100) / 100,
);

test("primary, outline, danger, icon-only, disabled and loading states match v5 roles and geometry", verification({
  component: "j3splitbutton",
  category: "appearance",
  variants: ["primary", "outline", "danger", "icon-only"],
  states: ["rest", "disabled", "loading"],
  note: "Chromium computed styles and geometry for all variants at default compact density. No screen-reader check.",
}), async ({ page }) => {
  await fixture(page);

  // Primary rest
  const primary = page.locator("#split-primary");
  const primaryMain = primary.locator("> button.j3-split-button-main");
  const primaryTrigger = primary.locator("button.j3-split-button-trigger");
  const primaryChev = primaryTrigger.locator("svg.j3-split-button-chevron");
  await expect(primary).toHaveCSS("height", "24px");
  await expect(primary).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);
  await expect(primaryMain).toHaveCSS("height", "22px");
  await expect(primaryMain).toHaveCSS("background-color", CONTROL);
  await expect(primaryMain).toHaveCSS("color", HEADING);
  await expect(primaryMain).toHaveCSS("font-weight", "700");
  await expect(primaryTrigger).toHaveCSS("width", "26px");
  await expect(primaryTrigger).toHaveCSS("height", "22px");
  await expect(primaryTrigger).toHaveCSS("background-color", CONTROL);
  await expect(primaryChev).toHaveCSS("color", HEADING);
  await expect(primaryChev).toHaveCSS("width", "8px");
  await expect(primaryChev).toHaveCSS("height", "5px");
  await expect(primaryChev).toHaveCSS("transition-duration", "0.1s, 0.1s");
  await expect(primaryChev).toHaveCSS("transition-timing-function", "cubic-bezier(0.2, 0, 0, 1), cubic-bezier(0.2, 0, 0, 1)");
  expect(await dividerOf(primaryTrigger)).toMatchObject({ bg: PRIMARY, opacity: "1", width: "1px" });

  // Outline rest
  const outline = page.locator("#split-outline");
  const outlineMain = outline.locator("> button.j3-split-button-main");
  const outlineTrigger = outline.locator("button.j3-split-button-trigger");
  const outlineChev = outlineTrigger.locator("svg.j3-split-button-chevron");
  await expect(outline).toHaveCSS("height", "24px");
  await expect(outline).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);
  await expect(outlineMain).toHaveCSS("height", "22px");
  await expect(outlineMain).toHaveCSS("background-color", CANVAS);
  await expect(outlineMain).toHaveCSS("color", ROSE);
  await expect(outlineTrigger).toHaveCSS("width", "26px");
  await expect(outlineTrigger).toHaveCSS("background-color", CANVAS);
  await expect(outlineChev).toHaveCSS("color", ROSE);
  const outlineDiv = await dividerOf(outlineTrigger);
  expect(outlineDiv.opacity).toBe("1");
  expect(outlineDiv.image).toContain(STRUCTURE);

  // Danger rest (v1.38 html:1437 keeps labelled danger main at 24 px, root 26 px, trigger 22 px top-aligned)
  const danger = page.locator("#split-danger");
  const dangerMain = danger.locator("> button.j3-split-button-main");
  const dangerTrigger = danger.locator("button.j3-split-button-trigger");
  const dangerChev = dangerTrigger.locator("svg.j3-split-button-chevron");
  await expect(danger).toHaveCSS("height", "26px");
  await expect(danger).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);
  await expect(dangerMain).toHaveCSS("height", "24px");
  await expect(dangerMain).toHaveCSS("background-color", PRIMARY);
  await expect(dangerMain).toHaveCSS("color", HEADING);
  await expect(dangerTrigger).toHaveCSS("width", "26px");
  await expect(dangerTrigger).toHaveCSS("height", "22px");
  expect(await topOffsetOf(danger, dangerTrigger)).toBe(1);
  await expect(dangerTrigger).toHaveCSS("background-color", PRIMARY);
  await expect(dangerChev).toHaveCSS("color", HEADING);
  expect(await dividerOf(dangerTrigger)).toMatchObject({ bg: SELECT, opacity: "1", width: "1px" });

  // Icon-only outline rest (v1.38 html:1329 outranks html:4946 -> 32x22 px, root 24 px)
  const iconOnly = page.locator("#split-icon-only");
  const iconMain = iconOnly.locator("> button.j3-split-button-main");
  const iconTrigger = iconOnly.locator("button.j3-split-button-trigger");
  await expect(iconOnly).toHaveCSS("height", "24px");
  await expect(iconMain).toHaveCSS("width", "32px");
  await expect(iconMain).toHaveCSS("height", "22px");
  await expect(iconTrigger).toHaveCSS("height", "22px");
  await expect(iconMain).toHaveAccessibleName("Rotate");
  await expect(iconMain.locator("svg")).toHaveCSS("width", "18px");

  // Icon-only primary rest (v1.38 html:4950 -> 36x36 px main, root 38 px, trigger 22 px top-aligned)
  const iconPrimary = page.locator("#split-icon-only-primary");
  const iconPrimaryMain = iconPrimary.locator("> button.j3-split-button-main");
  const iconPrimaryTrigger = iconPrimary.locator("button.j3-split-button-trigger");
  await expect(iconPrimary).toHaveCSS("height", "38px");
  await expect(iconPrimaryMain).toHaveCSS("width", "36px");
  await expect(iconPrimaryMain).toHaveCSS("height", "36px");
  await expect(iconPrimaryTrigger).toHaveCSS("width", "26px");
  await expect(iconPrimaryTrigger).toHaveCSS("height", "22px");
  expect(await topOffsetOf(iconPrimary, iconPrimaryTrigger)).toBe(1);
  await expect(iconPrimaryMain.locator("svg")).toHaveCSS("width", "20px");

  // Icon-only danger rest (v1.38 html:4946 -> 32x32 px main, root 34 px, trigger 22 px top-aligned)
  const iconDanger = page.locator("#split-icon-only-danger");
  const iconDangerMain = iconDanger.locator("> button.j3-split-button-main");
  const iconDangerTrigger = iconDanger.locator("button.j3-split-button-trigger");
  await expect(iconDanger).toHaveCSS("height", "34px");
  await expect(iconDangerMain).toHaveCSS("width", "32px");
  await expect(iconDangerMain).toHaveCSS("height", "32px");
  await expect(iconDangerTrigger).toHaveCSS("width", "26px");
  await expect(iconDangerTrigger).toHaveCSS("height", "22px");
  expect(await topOffsetOf(iconDanger, iconDangerTrigger)).toBe(1);
  await expect(iconDangerMain.locator("svg")).toHaveCSS("width", "18px");

  // Disabled state (v1.38: structure frame, 38% opacity, transparent main, canvas trigger, variant seam kept)
  const disabled = page.locator("#split-disabled");
  const disabledMain = disabled.locator("> button.j3-split-button-main");
  const disabledTrigger = disabled.locator("button.j3-split-button-trigger");
  await expect(disabled).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);
  await expect(disabledMain).toBeDisabled();
  await expect(disabledTrigger).toBeDisabled();
  await expect(disabledMain).toHaveCSS("opacity", "0.38");
  await expect(disabledTrigger).toHaveCSS("opacity", "0.38");
  await expect(disabledMain).toHaveCSS("background-color", CLEAR);
  await expect(disabledTrigger).toHaveCSS("background-color", CANVAS);
  await expect(disabledMain).toHaveCSS("cursor", "not-allowed");
  expect(await dividerOf(disabledTrigger)).toMatchObject({ bg: PRIMARY, opacity: "1", width: "1px" });
  await disabledMain.hover({ force: true });
  await expect(disabledMain).toHaveCSS("background-color", CLEAR);
  await disabledTrigger.hover({ force: true });
  await expect(disabledTrigger).toHaveCSS("background-color", CANVAS);

  const disabledDanger = page.locator("#split-disabled-danger");
  const disabledDangerMain = disabledDanger.locator("> button.j3-split-button-main");
  const disabledDangerTrigger = disabledDanger.locator("button.j3-split-button-trigger");
  await expect(disabledDanger).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);
  await expect(disabledDangerMain).toHaveCSS("background-color", CLEAR);
  await expect(disabledDangerTrigger).toHaveCSS("background-color", CANVAS);
  expect(await dividerOf(disabledDangerTrigger)).toMatchObject({ bg: SELECT, opacity: "1", width: "1px" });

  const disabledOutline = page.locator("#split-disabled-outline");
  const disabledOutlineMain = disabledOutline.locator("> button.j3-split-button-main");
  const disabledOutlineTrigger = disabledOutline.locator("button.j3-split-button-trigger");
  await expect(disabledOutline).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);
  await expect(disabledOutlineMain).toHaveCSS("background-color", CLEAR);
  await expect(disabledOutlineTrigger).toHaveCSS("background-color", CANVAS);
  const disabledOutlineDiv = await dividerOf(disabledOutlineTrigger);
  expect(disabledOutlineDiv.opacity).toBe("1");
  expect(disabledOutlineDiv.image).toContain(STRUCTURE);

  // Loading state (busy arc colours per v1.38 html:849-852, disabled canvas trigger, busy main hover)
  const loading = page.locator("#split-loading");
  const loadingMain = loading.locator("> button.j3-split-button-main");
  const loadingTrigger = loading.locator("button.j3-split-button-trigger");
  const loadingArc = loadingMain.locator("svg.j3-button-arc");
  await expect(loadingMain).toHaveAttribute("aria-busy", "true");
  await expect(loadingMain).toHaveCSS("background-color", CONTROL);
  await expect(loadingArc).toBeVisible();
  await expect(loadingArc).toHaveCSS("color", HEADING);
  await expect(loadingTrigger).toBeDisabled();
  await expect(loadingTrigger).toHaveCSS("background-color", CANVAS);
  await loadingMain.hover();
  await expect(loadingMain).toHaveCSS("background-color", ACTIVE);

  const loadingDanger = page.locator("#split-loading-danger");
  const loadingDangerMain = loadingDanger.locator("> button.j3-split-button-main");
  const loadingDangerTrigger = loadingDanger.locator("button.j3-split-button-trigger");
  const loadingDangerArc = loadingDangerMain.locator("svg.j3-button-arc");
  await expect(loadingDangerMain).toHaveAttribute("aria-busy", "true");
  await expect(loadingDangerMain).toHaveCSS("background-color", PRIMARY);
  await expect(loadingDangerArc).toBeVisible();
  await expect(loadingDangerArc).toHaveCSS("color", DANGER);
  await expect(loadingDangerTrigger).toBeDisabled();
  await expect(loadingDangerTrigger).toHaveCSS("background-color", CANVAS);
  await loadingDangerMain.hover();
  await expect(loadingDangerMain).toHaveCSS("background-color", PRIMARY_HOVER);

  const loadingOutline = page.locator("#split-loading-outline");
  const loadingOutlineMain = loadingOutline.locator("> button.j3-split-button-main");
  const loadingOutlineTrigger = loadingOutline.locator("button.j3-split-button-trigger");
  const loadingOutlineArc = loadingOutlineMain.locator("svg.j3-button-arc");
  await expect(loadingOutlineMain).toHaveAttribute("aria-busy", "true");
  await expect(loadingOutlineMain).toHaveCSS("background-color", CANVAS);
  await expect(loadingOutlineArc).toBeVisible();
  await expect(loadingOutlineArc).toHaveCSS("color", ACTIVE);
  await expect(loadingOutlineTrigger).toBeDisabled();
  await expect(loadingOutlineTrigger).toHaveCSS("background-color", CANVAS);
  await loadingOutlineMain.hover();
  await expect(loadingOutlineMain).toHaveCSS("background-color", SELECTED);
  await page.mouse.move(0, 0);
});

test("hovering each half and pressing update fills, chevron and divider visibility", verification({
  component: "j3splitbutton",
  category: "appearance",
  variants: ["primary", "outline", "danger"],
  states: ["hover", "pressed"],
  note: "Chromium pointer hover and held press on both main and trigger halves.",
}), async ({ page }) => {
  await fixture(page);

  // Outline: hover main, hover trigger, press main, press trigger
  const outline = page.locator("#split-outline");
  const outlineMain = outline.locator("> button.j3-split-button-main");
  const outlineTrigger = outline.locator("button.j3-split-button-trigger");
  const outlineChev = outlineTrigger.locator("svg.j3-split-button-chevron");

  await outlineMain.hover();
  await expect(outlineMain).toHaveCSS("background-color", SELECTED);
  await expect(outlineMain).toHaveCSS("color", BRIGHT);
  await expect(outlineTrigger).toHaveCSS("background-color", CANVAS);
  await expect(outlineChev).toHaveCSS("color", ROSE);
  await expect.poll(() => dividerOf(outlineTrigger).then(d => d.opacity)).toBe("0");

  await outlineTrigger.hover();
  await expect(outlineMain).toHaveCSS("background-color", CANVAS);
  await expect(outlineTrigger).toHaveCSS("background-color", SELECTED);
  await expect(outlineChev).toHaveCSS("color", BRIGHT);
  await expect.poll(() => dividerOf(outlineTrigger).then(d => d.opacity)).toBe("0");

  // Pressed outline main (mouse down)
  await outlineMain.hover();
  await page.mouse.down();
  await expect(outlineMain).toHaveCSS("background-color", SELECT);
  await expect.poll(() => dividerOf(outlineTrigger).then(d => d.opacity)).toBe("0");
  await page.mouse.up();

  // Primary: hover main and hover trigger both brighten to active red; held press on trigger paints select,
  // while held press on primary main stays active red (html:3520 excludes .primary).
  const primary = page.locator("#split-primary");
  const primaryMain = primary.locator("> button.j3-split-button-main");
  const primaryTrigger = primary.locator("button.j3-split-button-trigger");
  const primaryChev = primaryTrigger.locator("svg.j3-split-button-chevron");

  await primaryMain.hover();
  await expect(primaryMain).toHaveCSS("background-color", ACTIVE);
  await expect(primaryTrigger).toHaveCSS("background-color", CONTROL);
  expect((await dividerOf(primaryTrigger)).opacity).toBe("1");
  await page.mouse.down();
  await expect(primaryMain).toHaveCSS("background-color", ACTIVE);
  await page.mouse.up();

  await primaryTrigger.hover();
  await expect(primaryMain).toHaveCSS("background-color", CONTROL);
  await expect(primaryTrigger).toHaveCSS("background-color", ACTIVE);
  await expect(primaryChev).toHaveCSS("color", HEADING);
  expect((await dividerOf(primaryTrigger)).opacity).toBe("1");
  await page.mouse.down();
  await expect(primaryTrigger).toHaveCSS("background-color", SELECT);
  await page.mouse.up();
  await page.mouse.click(2, 2);

  // Danger: hover main and hover trigger both brighten to primary-hover (A121 R2 extended); held press paints select (html:3520).
  const danger = page.locator("#split-danger");
  const dangerMain = danger.locator("> button.j3-split-button-main");
  const dangerTrigger = danger.locator("button.j3-split-button-trigger");

  await dangerMain.hover();
  await expect(dangerMain).toHaveCSS("background-color", PRIMARY_HOVER);
  await expect(dangerMain).toHaveCSS("color", HEADING);
  await expect(dangerTrigger).toHaveCSS("background-color", PRIMARY);
  expect((await dividerOf(dangerTrigger)).opacity).toBe("1");
  await page.mouse.down();
  await expect(dangerMain).toHaveCSS("background-color", SELECT);
  await page.mouse.up();

  await dangerTrigger.hover();
  await expect(dangerMain).toHaveCSS("background-color", PRIMARY);
  await expect(dangerTrigger).toHaveCSS("background-color", PRIMARY_HOVER);
  expect((await dividerOf(dangerTrigger)).opacity).toBe("1");
  await page.mouse.down();
  await expect(dangerTrigger).toHaveCSS("background-color", SELECT);
  await page.mouse.up();
  await page.mouse.click(2, 2);
});

test("menu open state updates outer frame, chevron rotation and colour, and divider", verification({
  component: "j3splitbutton",
  category: "appearance",
  variants: ["primary", "outline", "danger"],
  states: ["menu-open"],
  note: "Chromium open-state visual check with J3Menu wired, driven by trigger aria-expanded, v-model:open, and outside click dismissal.",
}), async ({ page }) => {
  await fixture(page, "open");

  // Controlled open outline
  const controlled = page.locator("#split-open-controlled");
  const controlledMain = controlled.locator("> button.j3-split-button-main");
  const controlledTrigger = controlled.locator("button.j3-split-button-trigger");
  const controlledChev = controlledTrigger.locator("svg.j3-split-button-chevron");
  await expect(controlledTrigger).toHaveAttribute("aria-expanded", "true");
  await expect(controlled).toHaveCSS("border-top", `1px solid ${CONTROL}`);
  await expect(controlledMain).toHaveCSS("background-color", CANVAS);
  await expect(controlledTrigger).toHaveCSS("background-color", CANVAS);
  await expect(controlledChev).toHaveCSS("color", ACTIVE);
  await expect(controlledChev).toHaveCSS("transform", "matrix(-1, 0, 0, -1, 0, 0)");
  await expect.poll(() => dividerOf(controlledTrigger).then(d => d.opacity)).toBe("0");

  // Uncontrolled primary open
  const primary = page.locator("#split-primary");
  const primaryMain = primary.locator("> button.j3-split-button-main");
  const primaryTrigger = primary.locator("button.j3-split-button-trigger");
  const primaryChev = primaryTrigger.locator("svg.j3-split-button-chevron");
  await primaryTrigger.click();
  await page.mouse.move(0, 0);
  await expect(primaryTrigger).toHaveAttribute("aria-expanded", "true");
  await expect(primary).toHaveCSS("border-top", `1px solid ${CONTROL}`);
  await expect(primaryMain).toHaveCSS("background-color", CONTROL);
  await expect(primaryTrigger).toHaveCSS("background-color", CONTROL);
  await expect(primaryChev).toHaveCSS("color", HEADING);
  await expect(primaryChev).toHaveCSS("transform", "matrix(-1, 0, 0, -1, 0, 0)");
  expect(await dividerOf(primaryTrigger)).toMatchObject({ bg: PRIMARY, opacity: "1", width: "1px" });

  // Clicking outside closes uncontrolled primary
  await page.mouse.click(2, 2);
  await expect(primaryTrigger).toHaveAttribute("aria-expanded", "false");
  await expect(primary).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);

  // Uncontrolled danger open (A121 R5 fallback evidence against v1.38 cascade)
  const danger = page.locator("#split-danger");
  const dangerMain = danger.locator("> button.j3-split-button-main");
  const dangerTrigger = danger.locator("button.j3-split-button-trigger");
  const dangerChev = dangerTrigger.locator("svg.j3-split-button-chevron");
  await dangerTrigger.click();
  await page.mouse.move(0, 0);
  await expect(dangerTrigger).toHaveAttribute("aria-expanded", "true");
  await expect(danger).toHaveCSS("border-top", `1px solid ${CONTROL}`);
  await expect(dangerMain).toHaveCSS("background-color", PRIMARY);
  await expect(dangerTrigger).toHaveCSS("background-color", PRIMARY);
  await expect(dangerChev).toHaveCSS("color", HEADING);
  await expect(dangerChev).toHaveCSS("transform", "matrix(-1, 0, 0, -1, 0, 0)");
  expect(await dividerOf(dangerTrigger)).toMatchObject({ bg: SELECT, opacity: "1", width: "1px" });

  // Clicking outside closes uncontrolled danger
  await page.mouse.click(2, 2);
  await expect(dangerTrigger).toHaveAttribute("aria-expanded", "false");
  await expect(danger).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);
});

test("Tab reaches both halves with 1 px inset focus ring, Down opens and Escape returns to trigger", verification({
  component: "j3splitbutton",
  category: "keyboard",
  variants: ["primary", "outline"],
  states: ["focus-visible", "menu-open", "pressed"],
  note: "Chromium keyboard walk: Tab reaches both halves, inset -1 px focus ring on keyboard only, ArrowDown opens, Escape returns focus to trigger.",
}), async ({ page }) => {
  await fixture(page);

  const primaryMain = page.locator("#split-primary > button.j3-split-button-main");
  const primaryTrigger = page.locator("#split-primary button.j3-split-button-trigger");
  const outlineMain = page.locator("#split-outline > button.j3-split-button-main");
  const outlineTrigger = page.locator("#split-outline button.j3-split-button-trigger");
  const log = page.locator("#split-log");

  await page.keyboard.press("Tab");
  await expect(primaryMain).toBeFocused();
  await expect(primaryMain).toHaveCSS("outline", `1px solid ${FOCUS}`);
  await expect(primaryMain).toHaveCSS("outline-offset", "-1px");
  await page.keyboard.press("Enter");
  await expect(log).toHaveText("primary");

  await page.keyboard.press("Tab");
  await expect(primaryTrigger).toBeFocused();
  await expect(primaryTrigger).toHaveCSS("outline", `1px solid ${FOCUS}`);
  await expect(primaryTrigger).toHaveCSS("outline-offset", "-1px");

  // ArrowDown opens, Escape closes and keeps/returns focus on trigger
  await page.keyboard.press("ArrowDown");
  await expect(primaryTrigger).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(primaryTrigger).toHaveAttribute("aria-expanded", "false");
  await expect(primaryTrigger).toBeFocused();

  // ArrowDown opens, Tabbing away to next control closes via outside focusin
  await page.keyboard.press("ArrowDown");
  await expect(primaryTrigger).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(outlineMain).toBeFocused();
  await expect(primaryTrigger).toHaveAttribute("aria-expanded", "false");

  // Tab to outline main & trigger, verify Space press fill on outline
  await expect(outlineMain).toHaveCSS("outline", `1px solid ${FOCUS}`);
  await expect(outlineMain).toHaveCSS("outline-offset", "-1px");
  await page.keyboard.down("Space");
  await expect(outlineMain).toHaveCSS("background-color", SELECT);
  await page.keyboard.up("Space");
  await expect(log).toHaveText("primary,outline");

  await page.keyboard.press("Tab");
  await expect(outlineTrigger).toBeFocused();
  await expect(outlineTrigger).toHaveCSS("outline", `1px solid ${FOCUS}`);
  await expect(outlineTrigger).toHaveCSS("outline-offset", "-1px");

  // Mouse click never shows a focus ring
  await outlineMain.click();
  await expect(outlineMain).toHaveCSS("outline-style", "none");
  await outlineTrigger.click();
  await expect(outlineTrigger).toHaveCSS("outline-style", "none");
});

test("reduced motion suppresses chevron, divider and busy arc motion", verification({
  component: "j3splitbutton",
  category: "motion",
  variants: ["outline", "primary"],
  states: ["menu-open", "loading"],
  note: "Chromium animation and transition durations under plugin motion: reduce.",
}), async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await fixture(page, "reduce");
  await expect(page.locator("#reduce-loading svg.j3-button-arc")).toHaveCSS("animation-name", "none");
  await expect(page.locator("#reduce-open svg.j3-split-button-chevron")).toHaveCSS("transition-duration", "1e-05s");
  expect((await dividerOf(page.locator("#reduce-open button.j3-split-button-trigger"))).transitionDuration).toBe("1e-05s");
});

const LONG_LABEL = "Synchronise every account, ledger and statement from the first day";

// Every part of a narrow split button, measured in one frame. The first character comes from a Range, so text that
// overflows from its centre is seen even where no element box moves.
const narrowGeometry = (page, id) => page.locator(`#narrow-${id}`).evaluate(root => {
  const box = el => {
    const { left, right, width } = el.getBoundingClientRect();
    return { left, right, width };
  };
  const main = root.querySelector(":scope > .j3-split-button-main");
  const label = main.querySelector(":scope > .j3-button-label");
  // Vue brackets slot content with empty text nodes; the label is the first one with characters.
  const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
  let textNode = walker.nextNode();
  while (textNode && !textNode.data) textNode = walker.nextNode();
  const range = document.createRange();
  if (textNode) {
    range.setStart(textNode, 0);
    range.setEnd(textNode, 1);
  }
  const textBox = textNode?.parentElement;
  const textStyle = textBox && getComputedStyle(textBox);
  const icon = label.querySelector(":scope > :is(.j3-icon, .slot-glyph)");
  return {
    host: box(root.closest("[data-narrow]") ?? root.parentElement),
    root: box(root),
    main: box(main),
    trigger: box(root.querySelector(".j3-split-button-trigger")),
    label: box(label),
    icon: icon && box(icon),
    first: textNode && box(range),
    text: textBox && {
      ...box(textBox),
      display: textStyle.display,
      overflow: textStyle.overflowX,
      ellipsis: textStyle.textOverflow,
      clipped: textBox.scrollWidth > textBox.clientWidth,
    },
  };
});

const expectNarrow = (g, id) => {
  const inside = (inner, outer, part) => {
    expect.soft(inner.left, `${id}: ${part} starts inside`).toBeGreaterThanOrEqual(outer.left - 0.01);
    expect.soft(inner.right, `${id}: ${part} ends inside`).toBeLessThanOrEqual(outer.right + 0.01);
  };
  expect.soft(g.host.width, `${id}: container width`).toBe(290);
  inside(g.root, g.host, "frame");
  inside(g.trigger, g.root, "trigger");
  expect.soft(g.trigger.width, `${id}: trigger width`).toBe(26);
  inside(g.first, g.label, "first character");
  inside(g.text, g.label, "text box");
  inside(g.label, g.main, "label");
  // text-overflow paints only on a block container that clips, never on the inline-flex label itself.
  expect.soft(g.text, `${id}: text box paints an ellipsis`).toMatchObject({ display: "block", overflow: "hidden", ellipsis: "ellipsis", clipped: true });
  if (g.icon) {
    expect.soft(g.icon.width, `${id}: icon width`).toBe(16);
    inside(g.icon, g.main, "icon");
    expect.soft(g.first.left, `${id}: text follows the icon`).toBeGreaterThanOrEqual(g.icon.right);
  }
};

for (const id of ["primary", "outline", "danger", "icon", "slot", "loading"]) {
  test(`a long label ellipsizes in a 290 px container and keeps the menu trigger inside: ${id}`, verification({
    component: "j3splitbutton",
    category: "reflow",
    variants: [["primary", "outline", "danger"].includes(id) ? id : id === "slot" ? "outline" : "primary"],
    states: [id === "loading" ? "loading" : "rest"],
    note: "Chromium geometry of the frame, both halves, the icon and the text box in a 290 px container; the ellipsis is proved by the text box's computed clipping, not by pixels. No screen-reader check.",
  }), async ({ page }) => {
    await fixture(page, "narrow");
    expectNarrow(await narrowGeometry(page, id), id);
    await expect(page.locator(`#narrow-${id} > .j3-split-button-main`)).toHaveAccessibleName(LONG_LABEL);
  });
}

for (const id of ["stack", "grid", "row", "nested", "titled"]) {
  test(`a long label ellipsizes in a 290 px parent that sizes to its children: ${id}`, verification({
    component: "j3splitbutton",
    category: "reflow",
    variants: ["primary"],
    states: ["rest"],
    note: "Chromium geometry in a J3Stack, a grid with an auto track, a flex row beside J3Button, the same row inside a J3Stack, and a flex row beside a long title.",
  }), async ({ page }) => {
    await fixture(page, "parents");
    const g = await narrowGeometry(page, id);
    expectNarrow(g, id);
    expect.soft(g.root.width, `${id}: the frame keeps room for the start of its label`).toBeGreaterThanOrEqual(128);
  });
}

test("a short label is never cut in a crowded row where it fits", verification({
  component: "j3splitbutton",
  category: "reflow",
  variants: ["primary"],
  states: ["rest"],
  note: "Chromium geometry at text scales 0.8, 1 and 1.3 beside a title that gives way, in a nested row, a toolbar row, J3AppBar, a J3Dialog footer, J3Cluster and J3ButtonGroup. Guards behaviour that did not change.",
}), async ({ page }) => {
  await fixture(page, "parents");
  for (const scale of ["80%", "100%", "130%"]) {
    await page.evaluate(value => { document.documentElement.style.fontSize = value; }, scale);
    const alone = await narrowGeometry(page, "short-alone");
    for (const id of ["row", "nested", "toolbar", "app-bar", "footer", "cluster", "group"]) {
      const g = await narrowGeometry(page, `short-${id}`);
      expect.soft(g.text.clipped, `${id} at ${scale}: label cut`).toBe(false);
      expect.soft(g.root.width, `${id} at ${scale}: frame width`).toBeCloseTo(alone.root.width, 1);
      expect.soft(g.text.width, `${id} at ${scale}: label width`).toBeCloseTo(alone.text.width, 1);
    }
  }
});

test("an icon slot of any shape leaves the label visible", verification({
  component: "j3splitbutton",
  category: "reflow",
  variants: ["primary"],
  states: ["rest"],
  note: "Chromium geometry for an svg without a size, with size attributes and with a CSS size, and for bare text, with a short label in 900 px and a long one in 290 px.",
}), async ({ page }) => {
  await fixture(page, "slots");
  const plain = await narrowGeometry(page, "short-none");
  for (const [shape, icon] of [["unsized", 0], ["sized", 16], ["styled", 16]]) {
    const short = await narrowGeometry(page, `short-${shape}`);
    expect.soft(short.icon.width, `${shape}: icon beside a short label`).toBe(icon);
    expect.soft(short.text.width, `${shape}: short label width`).toBeCloseTo(plain.text.width, 1);
    expect.soft(short.root.width, `${shape}: icon and one 8 px gap`).toBeCloseTo(plain.root.width + icon + 8, 1);

    const long = await narrowGeometry(page, `long-${shape}`);
    expect.soft(long.icon.width, `${shape}: icon beside a long label`).toBe(icon);
    expect.soft(long.text, `${shape}: long label ellipsizes`).toMatchObject({ clipped: true, ellipsis: "ellipsis" });
    expect.soft(long.text.width, `${shape}: long label keeps the free width`).toBeCloseTo(long.label.width - icon - 8, 1);
    expect.soft(long.first.left, `${shape}: long label starts after the icon`).toBeGreaterThanOrEqual(long.icon.right);
  }
  // Bare text in the slot runs on into the label, with no gap of its own.
  const seam = await page.locator("#narrow-short-text > .j3-split-button-main > .j3-button-label").evaluate(label => {
    const range = document.createRange();
    range.selectNodeContents(label);
    range.setEndBefore(label.querySelector(".j3-button-text"));
    return label.querySelector(".j3-button-text").getBoundingClientRect().left - range.getBoundingClientRect().right;
  });
  expect(seam).toBeCloseTo(0, 1);
});

test("a label is cut at its own end in right-to-left text", verification({
  component: "j3splitbutton",
  category: "reflow",
  variants: ["primary"],
  states: ["rest"],
  note: "Chromium geometry for a Latin and a Hebrew label under dir=rtl and dir=ltr; the first letter must stay inside the text box.",
}), async ({ page }) => {
  await fixture(page, "rtl");
  const widths = {};
  for (const dir of ["rtl", "ltr"]) for (const id of ["long", "hebrew", "short"]) {
    const g = await narrowGeometry(page, `${dir}-${id}`);
    expect.soft(g.first.left, `${dir} ${id}: first letter starts inside`).toBeGreaterThanOrEqual(g.text.left - 0.01);
    expect.soft(g.first.right, `${dir} ${id}: first letter ends inside`).toBeLessThanOrEqual(g.text.right + 0.01);
    expect.soft(g.text.clipped, `${dir} ${id}: label cut`).toBe(id !== "short");
    if (id === "short") widths[dir] = [g.root.width, g.text.width];
  }
  expect(widths.rtl).toEqual(widths.ltr);
});

test("an icon-only main half keeps its size in a 290 px container and short labels are never cut", verification({
  component: "j3splitbutton",
  category: "reflow",
  variants: ["primary", "outline", "danger", "icon-only"],
  states: ["rest", "disabled", "loading"],
  note: "Chromium geometry at text scales 0.8, 1, 1.15 and 1.3. Guards behaviour that did not change.",
}), async ({ page }) => {
  await fixture(page, "narrow");
  const iconOnly = await narrowGeometry(page, "icon-only");
  expect(iconOnly.main.width).toBe(32);
  expect(iconOnly.icon.width).toBe(18);
  expect(iconOnly.trigger.width).toBe(26);

  await fixture(page);
  for (const scale of ["80%", "100%", "115%", "130%"]) {
    await page.evaluate(value => { document.documentElement.style.fontSize = value; }, scale);
    const cut = await page.locator(".j3-split-button-main:not(.j3-button--icon-only) > .j3-button-label").evaluateAll(labels => labels
      .flatMap(label => [label, ...label.children])
      .filter(el => el.scrollWidth > el.clientWidth)
      .map(el => el.textContent));
    expect(cut, scale).toEqual([]);
  }
});

test("comfortable density keeps the 8x5 chevron unclipped inside the 26 px trigger", verification({
  component: "j3splitbutton",
  category: "appearance",
  variants: ["primary", "outline", "danger"],
  states: ["rest"],
  note: "Chromium comfortable-density J3Provider geometry and trigger chevron bounds.",
}), async ({ page }) => {
  await fixture(page, "comfortable");
  for (const [id, rootH, mainH] of [
    ["#comf-primary", "32px", "30px"],
    ["#comf-outline", "32px", "30px"],
    ["#comf-danger", "34px", "32px"],
  ]) {
    const root = page.locator(id);
    const main = root.locator("> button.j3-split-button-main");
    const trigger = root.locator("button.j3-split-button-trigger");
    const label = trigger.locator("> .j3-button-label");
    const chev = trigger.locator("svg.j3-split-button-chevron");
    await expect(root).toHaveCSS("height", rootH);
    await expect(main).toHaveCSS("height", mainH);
    await expect(trigger).toHaveCSS("width", "26px");
    await expect(trigger).toHaveCSS("height", "30px");
    await expect(trigger).toHaveCSS("padding-left", "8px");
    await expect(trigger).toHaveCSS("padding-right", "8px");
    const labelBox = await label.boundingBox();
    const chevBox = await chev.boundingBox();
    expect(labelBox.width).toBeGreaterThanOrEqual(8);
    expect(chevBox.width).toBe(8);
    expect(chevBox.height).toBe(5);
    expect(chevBox.x).toBeGreaterThanOrEqual(labelBox.x - 0.5);
    expect(chevBox.x + chevBox.width).toBeLessThanOrEqual(labelBox.x + labelBox.width + 0.5);
  }
});

test.describe("coarse pointer touch hit region", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 } });

  test("a long label stays clipped in a 290 px container while the halves overflow for touch reach", verification({
    component: "j3splitbutton",
    category: "reflow",
    variants: ["primary", "outline", "danger"],
    states: ["rest"],
    note: "Chromium coarse-pointer emulation: the main half has overflow visible, so the label's own boxes must clip. Hit tests at the seam, no real touch device.",
  }), async ({ page }) => {
    await fixture(page, "narrow");
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    for (const id of ["primary", "outline", "danger", "icon"]) {
      await expect(page.locator(`#narrow-${id} > .j3-split-button-main`)).toHaveCSS("overflow", "visible");
      const g = await narrowGeometry(page, id);
      expectNarrow(g, id);
      const hits = await page.locator(`#narrow-${id}`).evaluate((root, seam) => {
        const { top, height } = root.getBoundingClientRect();
        return [seam - 2, seam + 2].map(x => document.elementFromPoint(x, top + height / 2)?.closest("button")?.className ?? "");
      }, g.trigger.left);
      expect.soft(hits[0], `${id}: left of the seam`).toContain("j3-split-button-main");
      expect.soft(hits[1], `${id}: right of the seam`).toContain("j3-split-button-trigger");
    }
  });

  test("compact split buttons extend hit target to 24 px without enlarging painted height or crossing halves", verification({
    component: "j3splitbutton",
    category: "enhancements",
    variants: ["primary", "outline", "danger"],
    states: ["rest"],
    note: "Chromium mobile emulation (pointer: coarse) verifying 24 px transparent ::after hit target on both halves without crossing the seam. Not a real device.",
  }), async ({ page }) => {
    await fixture(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    // The danger main half already paints 24 px (v1.38 geometry), so only its 22 px trigger needs the extension.
    for (const [id, rootH, mainH, mainExtends] of [
      ["#split-primary", "24px", "22px", true],
      ["#split-outline", "24px", "22px", true],
      ["#split-danger", "26px", "24px", false],
    ]) {
      const root = page.locator(id);
      const main = root.locator("> button.j3-split-button-main");
      const trigger = root.locator("button.j3-split-button-trigger");
      await expect(root).toHaveCSS("height", rootH);
      await expect(main).toHaveCSS("height", mainH);
      await expect(trigger).toHaveCSS("height", "22px");
      const metrics = await root.evaluate(el => {
        const m = el.querySelector(":scope > button.j3-split-button-main");
        const t = el.querySelector("button.j3-split-button-trigger");
        const mBox = m.getBoundingClientRect();
        const tBox = t.getBoundingClientRect();
        const mAfter = getComputedStyle(m, "::after");
        const tAfter = getComputedStyle(t, "::after");
        return {
          mW: Math.round(mBox.width),
          tW: Math.round(tBox.width),
          mAfterH: parseFloat(mAfter.height),
          mAfterW: Math.round(parseFloat(mAfter.width)),
          tAfterH: parseFloat(tAfter.height),
          tAfterW: Math.round(parseFloat(tAfter.width)),
          topEdgeMainHit: document.elementFromPoint(mBox.left + mBox.width / 2, mBox.top - 0.5)?.className ?? "",
          topEdgeTrigHit: document.elementFromPoint(tBox.left + tBox.width / 2, tBox.top - 0.5)?.className ?? "",
        };
      });
      expect(metrics.mAfterH).toBeGreaterThanOrEqual(24);
      expect(metrics.mAfterW).toBeLessThanOrEqual(metrics.mW);
      expect(metrics.tAfterH).toBeGreaterThanOrEqual(24);
      expect(metrics.tAfterW).toBeLessThanOrEqual(metrics.tW);
      if (mainExtends) expect(metrics.topEdgeMainHit).toContain("j3-split-button-main");
      expect(metrics.topEdgeTrigHit).toContain("j3-split-button-trigger");
    }
  });
});

const HOVER = "rgb(13, 7, 7)";
const LINE = "rgb(72, 43, 43)";
const BACKDROP = "rgba(0, 0, 0, 0.65)";

const styleOf = (locator, properties) => locator.evaluate((el, props) => {
  const s = getComputedStyle(el);
  return Object.fromEntries(props.map(p => [p, s.getPropertyValue(p)]));
}, properties);

const settle = page => page.evaluate(async () => {
  for (const animation of document.getAnimations()) {
    if (Number.isFinite(animation.effect?.getComputedTiming().endTime ?? Infinity)) animation.finish();
  }
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
});

test("J3SplitButton opens J3Menu on click/ArrowDown/ArrowUp, selects options, closes on Escape/outside and honours disabled/loading", verification({
  component: "j3splitbutton",
  category: "keyboard",
  variants: ["primary", "outline", "danger"],
  states: ["menu-open", "disabled", "loading"],
  note: "Chromium desktop test verifying J3Menu wiring in J3SplitButton: click/ArrowDown/ArrowUp open, aria-controls, option mapping (divider, disabled, danger, icon, keys/keycap), select payload, focus return to trigger, Escape, outside press, v-model:open, and disabled/loading guards.",
}), async ({ page }) => {
  await fixture(page, "menu");

  const primary = page.locator("#menu-primary");
  const trigger = primary.locator("button.j3-split-button-trigger");
  const panel = primary.locator(".j3-popover-panel");
  const menu = primary.locator('[role="menu"]');
  const log = page.locator("#menu-select-log");

  // Click opens real J3Menu with aria-controls matching menu id
  await trigger.click();
  await expect(panel).toBeVisible();
  await expect(menu).toBeVisible();
  const menuId = await menu.getAttribute("id");
  expect(menuId).toBeTruthy();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(trigger).toHaveAttribute("aria-controls", menuId);
  await expect(menu.locator('[role="menuitem"]')).toHaveCount(5);
  await expect(menu.locator('[role="separator"]')).toHaveCount(2);

  // Disabled item click is ignored and keeps menu open
  await menu.locator('[role="menuitem"]').nth(3).click({ force: true });
  await expect(panel).toBeVisible();
  await expect(log).toHaveText("");

  // Clicking first option emits original string, closes menu, returns focus to trigger
  await menu.locator('[role="menuitem"]').nth(0).click();
  await expect(panel).toBeHidden();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
  await expect(log).toHaveText("From a date");

  // ArrowDown opens and focuses first enabled item; Escape closes and returns focus to trigger
  await page.keyboard.press("ArrowDown");
  await expect(panel).toBeVisible();
  await expect(menu.locator('[role="menuitem"]').nth(0)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();

  // ArrowUp opens and focuses last enabled item (danger object option); Enter selects it and returns focus
  await page.keyboard.press("ArrowUp");
  await expect(panel).toBeVisible();
  await expect(menu.locator('[role="menuitem"]').nth(4)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(log).toContainText('"value":"delete"');

  // Outside press closes the open menu
  await trigger.click();
  await expect(panel).toBeVisible();
  await page.locator("#menu-outside").click();
  await expect(panel).toBeHidden();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");

  // Controlled v-model:open opens and closes the menu
  const controlled = page.locator("#menu-controlled");
  await page.locator("#menu-toggle-controlled").click();
  await expect(controlled.locator('[role="menu"]')).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(controlled.locator('[role="menu"]')).toBeHidden();

  // Disabled and loading stay closed
  await page.locator("#menu-disabled button.j3-split-button-trigger").click({ force: true });
  await expect(page.locator('#menu-disabled [role="menu"]')).toHaveCount(0);
  await page.locator("#menu-loading button.j3-split-button-trigger").click({ force: true });
  await expect(page.locator('#menu-loading [role="menu"]')).toHaveCount(0);
});

test("focus landing on the main half after a disabled-row press or a lost focus closes the menu (#513)", verification({
  component: "j3splitbutton",
  category: "keyboard",
  variants: ["primary"],
  states: ["menu-open"],
  note: "Chromium: a press on the disabled row keeps the menu open, then focus on the main half closes it. Chromium gives that press's focus to the panel's scroll viewport, so a second pass scripts the blur to nothing that the menu must also survive. No screen-reader check.",
}), async ({ page }) => {
  await fixture(page, "menu");
  const root = page.locator("#menu-primary");
  const main = root.locator("button.j3-split-button-main");
  const trigger = root.locator("button.j3-split-button-trigger");
  const menu = root.locator('[role="menu"]');

  for (const lost of [false, true]) {
    await trigger.focus();
    await page.keyboard.press("ArrowDown");
    await expect(menu.locator('[role="menuitem"]').nth(0)).toBeFocused();
    await menu.locator('[role="menuitem"]').nth(3).click({ force: true });
    if (lost) {
      await page.evaluate(() => document.activeElement.blur());
      expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    }
    await expect(menu).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");

    await main.focus();
    await expect(trigger, lost ? "after a lost focus" : "after the press").toHaveAttribute("aria-expanded", "false");
    await expect(menu).toHaveCount(0);
    await expect(main).toBeFocused();
  }
});

test("A121 R5: menu-open split button frame and J3Menu cascade values match v1.38", verification({
  component: "j3splitbutton",
  category: "appearance",
  variants: ["primary", "outline", "danger"],
  states: ["menu-open", "hover", "focus-visible", "disabled", "danger"],
  note: "A121 R5 (A47.2 route): verifies v1.38 cascade values with J3Menu visibly open across primary, outline and danger frames, plus menu panel, menuitem rest/hover/focus-visible/danger/disabled, icon slot, J3Kbd keycaps and divider.",
}), async ({ page }) => {
  await fixture(page, "menu");

  // Primary open: #c81a1a frame, filled halves, heading chevron, plus open menu panel & item cascade
  const primary = page.locator("#menu-primary");
  const primaryTrigger = primary.locator("button.j3-split-button-trigger");
  await primaryTrigger.click();
  const panel = primary.locator(".j3-popover-panel");
  await expect(panel).toBeVisible();
  await page.mouse.move(0, 0);
  await settle(page);

  await expect(primary).toHaveCSS("border-top", `1px solid ${CONTROL}`);
  await expect(primary).toHaveAttribute("data-j3-join", "below");
  await expect(panel).toHaveAttribute("data-attach", "join");
  await expect(panel).toHaveAttribute("data-side", "below");
  const primaryBox = await primary.boundingBox();
  const panelBox = await panel.boundingBox();
  expect(Math.abs(panelBox.x - primaryBox.x)).toBeLessThanOrEqual(0.5);
  expect(panelBox.width).toBeGreaterThanOrEqual(primaryBox.width - 0.5);
  expect(Math.abs(panelBox.y - (primaryBox.y + primaryBox.height - 1))).toBeLessThanOrEqual(0.5);
  await expect(primary.locator("button.j3-split-button-main")).toHaveCSS("background-color", CONTROL);
  await expect(primaryTrigger).toHaveCSS("background-color", CONTROL);
  await expect(primaryTrigger.locator("svg.j3-split-button-chevron")).toHaveCSS("color", HEADING);

  expect(await styleOf(panel, [
    "background-color", "border-top-width", "border-top-color", "border-radius",
    "padding-top", "padding-right", "padding-bottom", "padding-left",
    "box-shadow", "font-size", "line-height",
  ])).toEqual({
    "background-color": CANVAS,
    "border-top-width": "1px",
    "border-top-color": CONTROL,
    "border-radius": "0px",
    "padding-top": "2px",
    "padding-right": "2px",
    "padding-bottom": "2px",
    "padding-left": "2px",
    "box-shadow": "none",
    "font-size": "11.5px",
    "line-height": "16px",
  });

  const items = panel.locator('[role="menuitem"]');
  const first = items.nth(0);
  const withIconKeys = items.nth(1);
  const withKeycap = items.nth(2);
  const disabledItem = items.nth(3);
  const dangerItem = items.nth(4);
  const divider = panel.locator('[role="separator"]').first();

  // Rest item
  expect(await styleOf(first, [
    "height", "padding-top", "padding-right", "padding-bottom", "padding-left",
    "background-color", "color", "font-size", "line-height",
  ])).toEqual({
    height: "24px",
    "padding-top": "4px",
    "padding-right": "8px",
    "padding-bottom": "4px",
    "padding-left": "8px",
    "background-color": CLEAR,
    color: ROSE,
    "font-size": "11.5px",
    "line-height": "16px",
  });

  // Hover lift
  await withIconKeys.hover();
  await settle(page);
  expect(await styleOf(withIconKeys, ["background-color", "color"])).toEqual({
    "background-color": HOVER,
    color: HEADING,
  });

  // Disabled item (38 %, no hover lift)
  await disabledItem.hover({ force: true });
  await settle(page);
  expect(await styleOf(disabledItem, ["background-color", "color", "opacity", "cursor"])).toEqual({
    "background-color": CLEAR,
    color: ROSE,
    opacity: "0.38",
    cursor: "not-allowed",
  });

  // Danger item ink
  await page.mouse.move(0, 0);
  await settle(page);
  expect(await styleOf(dangerItem, ["color", "background-color"])).toEqual({
    color: DANGER,
    "background-color": CLEAR,
  });

  // Keyboard focus-visible inset ring
  await page.keyboard.press("ArrowDown");
  await expect(withIconKeys).toBeFocused();
  await settle(page);
  expect(await styleOf(withIconKeys, ["outline-style", "outline-width", "outline-color", "outline-offset", "background-color", "color"])).toEqual({
    "outline-style": "solid",
    "outline-width": "1px",
    "outline-color": FOCUS,
    "outline-offset": "-1px",
    "background-color": SELECTED,
    color: HEADING,
  });

  // Icon slot (16 px / 14 px), J3Kbd keycaps (from keys and keycap), divider (1 px #482b2b)
  expect(await styleOf(withIconKeys.locator(".j3-menu-icon"), ["width", "height"])).toEqual({ width: "16px", height: "16px" });
  expect(await styleOf(withIconKeys.locator(".j3-menu-icon [data-j3-cmp='J3Icon']"), ["width", "height"])).toEqual({ width: "14px", height: "14px" });
  expect(await styleOf(withKeycap.locator(".j3-kbd").first(), ["height", "line-height", "font-size"])).toEqual({
    height: "16px", "line-height": "14px", "font-size": "11px",
  });
  expect(await styleOf(divider, ["height", "margin-top", "margin-bottom", "background-color"])).toEqual({
    height: "1px", "margin-top": "2px", "margin-bottom": "2px", "background-color": LINE,
  });

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(primary).not.toHaveAttribute("data-j3-join");
  await expect(primary).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);

  // Outline open: #c81a1a frame, active red chevron, hidden seam, visible menu
  const outline = page.locator("#menu-outline");
  const outlineTrigger = outline.locator("button.j3-split-button-trigger");
  await outlineTrigger.click();
  await page.mouse.move(0, 0);
  await expect(outline.locator('[role="menu"]')).toBeVisible();
  await expect(outline).toHaveCSS("border-top", `1px solid ${CONTROL}`);
  await expect(outlineTrigger.locator("svg.j3-split-button-chevron")).toHaveCSS("color", ACTIVE);
  await page.keyboard.press("Escape");
  await expect(outline).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);

  // Danger open: #c81a1a frame, primary fill, heading chevron, visible menu
  const danger = page.locator("#menu-danger");
  const dangerTrigger = danger.locator("button.j3-split-button-trigger");
  await dangerTrigger.click();
  await page.mouse.move(0, 0);
  await expect(danger.locator('[role="menu"]')).toBeVisible();
  await expect(danger).toHaveCSS("border-top", `1px solid ${CONTROL}`);
  await expect(danger.locator("button.j3-split-button-main")).toHaveCSS("background-color", PRIMARY);
  await expect(dangerTrigger.locator("svg.j3-split-button-chevron")).toHaveCSS("color", HEADING);
  await page.keyboard.press("Escape");
  await expect(danger).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);
});

test.describe("coarse pointer bottom sheet", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 }, reducedMotion: "reduce" });

  test("opens alternatives in a bottom sheet over the scrim at 412 px and selects/dismisses", verification({
    component: "j3splitbutton",
    category: "reflow",
    variants: ["primary"],
    states: ["menu-open"],
    note: "Chromium 412x915 touch/coarse-pointer emulation verifying J3SplitButton opens J3Menu in J3Popover's bottom sheet (data-sheet) with v5 backdrop dim, compact 24 px rows, scrim tap dismissal, and option selection.",
  }), async ({ page }) => {
    await fixture(page, "menu");
    const size = await page.evaluate(() => ({ width: document.documentElement.clientWidth, height: document.documentElement.clientHeight }));
    const primary = page.locator("#menu-primary");
    const trigger = primary.locator("button.j3-split-button-trigger");
    const panel = primary.locator(".j3-popover-panel");

    await trigger.tap();
    await expect(panel).toBeVisible();
    await settle(page);
    await expect(panel).toHaveAttribute("data-sheet", "");
    await expect(panel).not.toHaveAttribute("data-attach");
    await expect(primary).not.toHaveAttribute("data-j3-join");
    await expect(primary).toHaveCSS("border-top", `1px solid ${CONTROL}`);

    const box = await panel.evaluate(el => el.getBoundingClientRect().toJSON());
    expect(box.width).toBe(Math.min(size.width, 30.875 * 16));
    expect(Math.round(box.bottom)).toBe(size.height);
    expect(await panel.evaluate(el => getComputedStyle(el, "::backdrop").backgroundColor)).toBe(BACKDROP);
    expect(await styleOf(panel.locator('[role="menuitem"]').nth(0), ["height"])).toEqual({ height: "24px" });

    // Tap scrim above the sheet to dismiss
    await page.touchscreen.tap(200, 100);
    await expect(panel).toBeHidden();
    await expect(primary).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);

    // Reopen and tap an option to select it
    await trigger.tap();
    await expect(panel).toBeVisible();
    await panel.locator('[role="menuitem"]').nth(1).tap();
    await expect(panel).toBeHidden();
    await expect(page.locator("#menu-select-log")).toContainText('"label":"Full history"');
  });
});
