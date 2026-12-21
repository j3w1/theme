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
  const primaryTrigger = primary.locator("> button.j3-split-button-trigger");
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
  const outlineTrigger = outline.locator("> button.j3-split-button-trigger");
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
  const dangerTrigger = danger.locator("> button.j3-split-button-trigger");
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
  const iconTrigger = iconOnly.locator("> button.j3-split-button-trigger");
  await expect(iconOnly).toHaveCSS("height", "24px");
  await expect(iconMain).toHaveCSS("width", "32px");
  await expect(iconMain).toHaveCSS("height", "22px");
  await expect(iconTrigger).toHaveCSS("height", "22px");
  await expect(iconMain).toHaveAccessibleName("Rotate");
  await expect(iconMain.locator("svg")).toHaveCSS("width", "18px");

  // Icon-only primary rest (v1.38 html:4950 -> 36x36 px main, root 38 px, trigger 22 px top-aligned)
  const iconPrimary = page.locator("#split-icon-only-primary");
  const iconPrimaryMain = iconPrimary.locator("> button.j3-split-button-main");
  const iconPrimaryTrigger = iconPrimary.locator("> button.j3-split-button-trigger");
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
  const iconDangerTrigger = iconDanger.locator("> button.j3-split-button-trigger");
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
  const disabledTrigger = disabled.locator("> button.j3-split-button-trigger");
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
  const disabledDangerTrigger = disabledDanger.locator("> button.j3-split-button-trigger");
  await expect(disabledDanger).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);
  await expect(disabledDangerMain).toHaveCSS("background-color", CLEAR);
  await expect(disabledDangerTrigger).toHaveCSS("background-color", CANVAS);
  expect(await dividerOf(disabledDangerTrigger)).toMatchObject({ bg: SELECT, opacity: "1", width: "1px" });

  const disabledOutline = page.locator("#split-disabled-outline");
  const disabledOutlineMain = disabledOutline.locator("> button.j3-split-button-main");
  const disabledOutlineTrigger = disabledOutline.locator("> button.j3-split-button-trigger");
  await expect(disabledOutline).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);
  await expect(disabledOutlineMain).toHaveCSS("background-color", CLEAR);
  await expect(disabledOutlineTrigger).toHaveCSS("background-color", CANVAS);
  const disabledOutlineDiv = await dividerOf(disabledOutlineTrigger);
  expect(disabledOutlineDiv.opacity).toBe("1");
  expect(disabledOutlineDiv.image).toContain(STRUCTURE);

  // Loading state (busy arc colours per v1.38 html:849-852, disabled canvas trigger, busy main hover)
  const loading = page.locator("#split-loading");
  const loadingMain = loading.locator("> button.j3-split-button-main");
  const loadingTrigger = loading.locator("> button.j3-split-button-trigger");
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
  const loadingDangerTrigger = loadingDanger.locator("> button.j3-split-button-trigger");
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
  const loadingOutlineTrigger = loadingOutline.locator("> button.j3-split-button-trigger");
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
  const outlineTrigger = outline.locator("> button.j3-split-button-trigger");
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
  const primaryTrigger = primary.locator("> button.j3-split-button-trigger");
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
  const dangerTrigger = danger.locator("> button.j3-split-button-trigger");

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
  note: "Chromium open-state visual check driven by trigger aria-expanded and v-model:open (part 1, pre-J3Menu).",
}), async ({ page }) => {
  await fixture(page);

  // Controlled open outline
  const controlled = page.locator("#split-open-controlled");
  const controlledMain = controlled.locator("> button.j3-split-button-main");
  const controlledTrigger = controlled.locator("> button.j3-split-button-trigger");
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
  const primaryTrigger = primary.locator("> button.j3-split-button-trigger");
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
  const dangerTrigger = danger.locator("> button.j3-split-button-trigger");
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
  const primaryTrigger = page.locator("#split-primary > button.j3-split-button-trigger");
  const outlineMain = page.locator("#split-outline > button.j3-split-button-main");
  const outlineTrigger = page.locator("#split-outline > button.j3-split-button-trigger");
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
  expect((await dividerOf(page.locator("#reduce-open > button.j3-split-button-trigger"))).transitionDuration).toBe("1e-05s");
});

test("a long label in a narrow container ellipsizes the main half and keeps the trigger inside", verification({
  component: "j3splitbutton",
  category: "reflow",
  variants: ["primary", "outline", "danger", "icon"],
  states: ["rest"],
  note: "Chromium, a 290 px container and a label wider than it: the frame stays inside, the 26 px trigger keeps its size, and the main label ellipsizes. v1.38 as built pushes the trigger 25 px past the container (J3Button flex none).",
}), async ({ page }) => {
  await fixture(page);
  const full = "Synchronise every account, ledger and statement from the first day";
  for (const variant of ["primary", "outline", "danger", "icon"]) {
    const root = page.locator(`#split-narrow-${variant}`);
    const host = page.locator(`[data-narrow="${variant}"]`);
    const main = root.locator("> button.j3-split-button-main");
    const trigger = root.locator("> button.j3-split-button-trigger");
    const label = main.locator("> .j3-button-label");
    const hostBox = await host.boundingBox();
    const rootBox = await root.boundingBox();
    const triggerBox = await trigger.boundingBox();
    expect(rootBox.x + rootBox.width).toBeLessThanOrEqual(hostBox.x + hostBox.width + 0.01);
    expect(triggerBox.x + triggerBox.width).toBeLessThanOrEqual(rootBox.x + rootBox.width + 0.01);
    expect(triggerBox.width).toBe(26);
    // The text clips at its end inside its own box: the first character starts inside the label and the box
    // stays inside it, so the ellipsis is painted rather than the text overflowing from its centre.
    const text = label.locator("> .j3-split-button-text");
    const geometry = await text.evaluate(el => {
      const range = document.createRange();
      range.setStart(el.firstChild, 0);
      range.setEnd(el.firstChild, 1);
      const first = range.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      const host = el.parentElement.getBoundingClientRect();
      return { first: first.left, left: box.left, right: box.right, labelLeft: host.left, labelRight: host.right,
        clipped: el.scrollWidth > el.clientWidth };
    });
    expect(geometry.first).toBeGreaterThanOrEqual(geometry.labelLeft - 0.5);
    expect(geometry.left).toBeGreaterThanOrEqual(geometry.labelLeft - 0.5);
    expect(geometry.right).toBeLessThanOrEqual(geometry.labelRight + 0.5);
    expect(geometry.clipped).toBe(true);
    await expect(text).toHaveCSS("text-overflow", "ellipsis");
    // The main half keeps its full name when the text is cut short (Analyst, #487).
    await expect(main).toHaveAccessibleName(full);
    if (variant === "icon") {
      const icon = label.locator("> .j3-icon");
      const iconBox = await icon.boundingBox();
      const mainBox = await main.boundingBox();
      expect(iconBox.width).toBe(16);
      expect(iconBox.x).toBeGreaterThanOrEqual(mainBox.x - 0.01);
    }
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
    const trigger = root.locator("> button.j3-split-button-trigger");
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
      const trigger = root.locator("> button.j3-split-button-trigger");
      await expect(root).toHaveCSS("height", rootH);
      await expect(main).toHaveCSS("height", mainH);
      await expect(trigger).toHaveCSS("height", "22px");
      const metrics = await root.evaluate(el => {
        const m = el.querySelector(":scope > button.j3-split-button-main");
        const t = el.querySelector(":scope > button.j3-split-button-trigger");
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
