import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

async function fixture(page) {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(async () => {
    const { render } = await import("/tests/browser/multiselect.ts");
    render();
    await document.fonts.ready;
  });
}

test("empty, selected and disabled fields and the searchable list", verification({
  component: "j3multiselect", category: "appearance", states: ["empty", "selected", "disabled", "hover", "open"],
  variants: ["searchable"], note: "Chromium computed values and accessibility tree. No screen reader claim.",
}), async ({ page }) => {
  await fixture(page);
  const empty = page.locator("#empty");
  await expect(empty).toHaveAccessibleName("Colours Choose");
  await expect(empty).toHaveCSS("height", "24px");
  await expect(empty).toHaveCSS("border-top-color", "rgb(152, 111, 114)");
  await empty.hover();
  await expect(empty).toHaveCSS("border-top-color", "rgb(229, 57, 53)");
  await expect(empty).toHaveCSS("background-color", "rgb(0, 0, 0)");
  const disabled = page.locator(".j3-multiselect:has(#disabled)");
  await expect(disabled.locator("button:disabled")).toHaveCount(3);
  await expect(disabled.locator(".j3-multiselect-frame")).toHaveCSS("opacity", "0.38");
  const trigger = page.locator("#topics");
  await expect(trigger).toHaveAccessibleName("Topics · 2 selected items");
  await expect(trigger).toHaveCSS("font-size", "11.5px");
  const chip = page.locator(".j3-multiselect:has(#topics) .j3-chip").first();
  await expect(chip).toHaveCSS("height", "18px");
  await expect(chip).toHaveCSS("column-gap", "4px");
  await expect(chip.locator("svg")).toHaveCSS("width", "7px");
  await trigger.locator("svg").click();
  const list = page.getByRole("listbox", { name: "Topics" });
  await expect(list).toHaveAttribute("aria-multiselectable", "true");
  await expect(trigger).toHaveAttribute("aria-controls", await list.getAttribute("id"));
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(list.getByRole("option", { selected: true })).toHaveCount(2);
  const row = list.getByRole("option").first();
  await expect(row).toHaveCSS("height", "24px");
  await expect(row).toHaveCSS("background-color", "rgb(13, 7, 7)");
  await expect(row).toHaveCSS("font-weight", "700");
  const box = row.locator(".j3-multiselect-box");
  await expect(box).toHaveCSS("width", "16px");
  await expect(box).toHaveCSS("background-color", "rgb(125, 19, 16)");
  await expect(list.getByRole("option").last().locator(".j3-multiselect-box")).toHaveCSS("border-top-color", "rgb(200, 26, 26)");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(list.getByRole("option", { selected: true })).toHaveCount(0);
  await expect(trigger).toHaveAccessibleName("Topics Choose");
});

test("Space and Enter toggle in place, type-ahead roves and Escape returns to the opener", verification({
  component: "j3multiselect", category: "keyboard", states: ["empty", "open", "selected", "disabled", "focus-visible"],
  variants: ["default"], note: "Chromium keyboard events, including a change of trigger contents.",
}), async ({ page }) => {
  await fixture(page);
  const trigger = page.locator("#empty");
  await page.keyboard.press("Tab");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveCSS("outline-offset", "2px");
  await trigger.press("ArrowDown");
  const list = page.getByRole("listbox");
  await expect(list.getByRole("separator")).toHaveCount(1);
  for (const [key, label] of [["ArrowUp", "Blue"], ["ArrowLeft", "Rose"], ["Home", "Red"], ["End", "Blue"], ["r", "Red"]]) {
    await page.keyboard.press(key);
    await expect(list.getByRole("option", { name: label })).toBeFocused();
  }
  await page.keyboard.press("Space");
  await expect(list.getByRole("option", { selected: true })).toHaveText("Red");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(list.getByRole("option", { selected: true })).toHaveCount(2);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAccessibleName("Colours · 2 selected items");
  await page.getByRole("button", { name: "Remove Red" }).first().click();
  await expect(trigger).toHaveAccessibleName("Colours · 1 selected item");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("search takes printable keys, preserves selections and lets Space toggle the focused row", verification({
  component: "j3multiselect", category: "keyboard", states: ["open", "filtered", "selected"],
  variants: ["searchable"], note: "Chromium focus and input events. No IME or manual check.",
}), async ({ page }) => {
  await fixture(page);
  const trigger = page.locator("#topics");
  await trigger.press("Enter");
  const input = page.getByPlaceholder("Filter topics");
  await expect(input).toBeFocused();
  await input.press("ArrowDown");
  await page.keyboard.press("g");
  await expect(input).toHaveValue("g");
  await input.press("Enter");
  const guides = page.getByRole("option", { name: "Guides" });
  await expect(guides).toHaveAttribute("aria-selected", "true");
  await input.press("ArrowDown");
  await page.keyboard.press("Space");
  await expect(guides).toBeFocused();
  await expect(guides).toHaveAttribute("aria-selected", "false");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAccessibleName("Topics · 2 selected items");
});

test.describe("coarse pointer", () => {
  test.use({ hasTouch: true, viewport: { width: 412, height: 800 } });
  test("long choices open in a searchable bottom sheet at desktop sizes", verification({
    component: "j3multiselect", category: "appearance", states: ["open", "filtered", "selected"],
    variants: ["sheet"], note: "Chromium touch emulation only, without a soft keyboard.",
  }), async ({ page }) => {
    await fixture(page);
    const trigger = page.locator("#long");
    await expect(trigger).toHaveCSS("height", "24px");
    await trigger.tap();
    const sheet = page.locator(".j3-popover-panel[data-sheet]");
    await expect(sheet).toHaveCSS("bottom", "0px");
    await expect(sheet.getByRole("option")).toHaveCount(80);
    const input = sheet.getByRole("textbox");
    await expect(input).not.toBeFocused();
    await input.fill("79");
    const row = sheet.getByRole("option", { name: "Branch 79" });
    await expect(row).toHaveCSS("height", "24px");
    await row.tap();
    await expect(row).toHaveAttribute("aria-selected", "true");
    await expect(sheet).toBeVisible();
  });
});
