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
const DISABLED_BORDER = "rgb(42, 26, 26)";
const FOCUS = "rgb(229, 57, 53)";

const dividerOf = locator => locator.evaluate(el => {
  const cs = getComputedStyle(el, "::before");
  return {
    bg: cs.backgroundColor,
    image: cs.backgroundImage,
    opacity: cs.opacity,
    width: cs.width,
  };
});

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

  // Danger rest
  const danger = page.locator("#split-danger");
  const dangerMain = danger.locator("> button.j3-split-button-main");
  const dangerTrigger = danger.locator("> button.j3-split-button-trigger");
  const dangerChev = dangerTrigger.locator("svg.j3-split-button-chevron");
  await expect(danger).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);
  await expect(dangerMain).toHaveCSS("background-color", PRIMARY);
  await expect(dangerMain).toHaveCSS("color", HEADING);
  await expect(dangerTrigger).toHaveCSS("background-color", PRIMARY);
  await expect(dangerChev).toHaveCSS("color", HEADING);
  expect(await dividerOf(dangerTrigger)).toMatchObject({ bg: SELECT, opacity: "1", width: "1px" });

  // Icon-only outline rest
  const iconOnly = page.locator("#split-icon-only");
  const iconMain = iconOnly.locator("> button.j3-split-button-main");
  await expect(iconOnly).toHaveCSS("height", "24px");
  await expect(iconMain).toHaveCSS("width", "32px");
  await expect(iconMain).toHaveCSS("height", "22px");
  await expect(iconMain).toHaveAccessibleName("Rotate");
  await expect(iconMain.locator("svg")).toHaveCSS("width", "18px");

  // Disabled state (38% opacity, disabled border, transparent fill, not-allowed, no hover change)
  const disabled = page.locator("#split-disabled");
  const disabledMain = disabled.locator("> button.j3-split-button-main");
  const disabledTrigger = disabled.locator("> button.j3-split-button-trigger");
  await expect(disabled).toHaveCSS("border-top", `1px solid ${DISABLED_BORDER}`);
  await expect(disabledMain).toBeDisabled();
  await expect(disabledTrigger).toBeDisabled();
  await expect(disabledMain).toHaveCSS("opacity", "0.38");
  await expect(disabledMain).toHaveCSS("background-color", CLEAR);
  await expect(disabledMain).toHaveCSS("cursor", "not-allowed");
  await disabledMain.hover({ force: true });
  await expect(disabledMain).toHaveCSS("background-color", CLEAR);
  await disabledTrigger.hover({ force: true });
  await expect(disabledTrigger).toHaveCSS("background-color", CLEAR);

  // Loading state (busy arc on main, trigger disabled)
  const loading = page.locator("#split-loading");
  const loadingMain = loading.locator("> button.j3-split-button-main");
  const loadingTrigger = loading.locator("> button.j3-split-button-trigger");
  await expect(loadingMain).toHaveAttribute("aria-busy", "true");
  await expect(loadingMain).toHaveCSS("background-color", CONTROL);
  await expect(loadingMain.locator("svg.j3-button-arc")).toBeVisible();
  await expect(loadingTrigger).toBeDisabled();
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

  // Primary: hover main and hover trigger both brighten to active red; divider stays visible
  const primary = page.locator("#split-primary");
  const primaryMain = primary.locator("> button.j3-split-button-main");
  const primaryTrigger = primary.locator("> button.j3-split-button-trigger");
  const primaryChev = primaryTrigger.locator("svg.j3-split-button-chevron");

  await primaryMain.hover();
  await expect(primaryMain).toHaveCSS("background-color", ACTIVE);
  await expect(primaryTrigger).toHaveCSS("background-color", CONTROL);
  expect((await dividerOf(primaryTrigger)).opacity).toBe("1");

  await primaryTrigger.hover();
  await expect(primaryMain).toHaveCSS("background-color", CONTROL);
  await expect(primaryTrigger).toHaveCSS("background-color", ACTIVE);
  await expect(primaryChev).toHaveCSS("color", HEADING);
  expect((await dividerOf(primaryTrigger)).opacity).toBe("1");

  // Danger: hover main and hover trigger both brighten to primary-hover; divider stays visible
  const danger = page.locator("#split-danger");
  const dangerMain = danger.locator("> button.j3-split-button-main");
  const dangerTrigger = danger.locator("> button.j3-split-button-trigger");

  await dangerMain.hover();
  await expect(dangerMain).toHaveCSS("background-color", PRIMARY_HOVER);
  await expect(dangerTrigger).toHaveCSS("background-color", PRIMARY);
  expect((await dividerOf(dangerTrigger)).opacity).toBe("1");

  await dangerTrigger.hover();
  await expect(dangerMain).toHaveCSS("background-color", PRIMARY);
  await expect(dangerTrigger).toHaveCSS("background-color", PRIMARY_HOVER);
  expect((await dividerOf(dangerTrigger)).opacity).toBe("1");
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
  const controlledTrigger = controlled.locator("> button.j3-split-button-trigger");
  const controlledChev = controlledTrigger.locator("svg.j3-split-button-chevron");
  await expect(controlledTrigger).toHaveAttribute("aria-expanded", "true");
  await expect(controlled).toHaveCSS("border-top", `1px solid ${CONTROL}`);
  await expect(controlledChev).toHaveCSS("color", ACTIVE);
  await expect(controlledChev).toHaveCSS("transform", "matrix(-1, 0, 0, -1, 0, 0)");
  await expect.poll(() => dividerOf(controlledTrigger).then(d => d.opacity)).toBe("0");

  // Uncontrolled primary open
  const primary = page.locator("#split-primary");
  const primaryTrigger = primary.locator("> button.j3-split-button-trigger");
  const primaryChev = primaryTrigger.locator("svg.j3-split-button-chevron");
  await primaryTrigger.click();
  await page.mouse.move(0, 0);
  await expect(primaryTrigger).toHaveAttribute("aria-expanded", "true");
  await expect(primary).toHaveCSS("border-top", `1px solid ${CONTROL}`);
  await expect(primaryChev).toHaveCSS("color", HEADING);
  await expect(primaryChev).toHaveCSS("transform", "matrix(-1, 0, 0, -1, 0, 0)");
  expect((await dividerOf(primaryTrigger)).opacity).toBe("1");

  // Clicking outside closes uncontrolled primary
  await page.mouse.click(2, 2);
  await expect(primaryTrigger).toHaveAttribute("aria-expanded", "false");
  await expect(primary).toHaveCSS("border-top", `1px solid ${STRUCTURE}`);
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

  // Tab to outline main & trigger, verify Space press fill on outline
  await page.keyboard.press("Tab");
  await expect(outlineMain).toBeFocused();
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
});
