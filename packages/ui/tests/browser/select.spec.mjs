import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

async function fixture(page) {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/select.ts").then(() => undefined));
  return page.locator("#supplier");
}

test("select field states and mouse focus", verification({
  component: "j3select", category: "appearance", states: ["default", "hover", "invalid", "disabled", "open"], variants: ["secondary"],
  note: "Chromium computed values for the v1.38 field and mouse press. No manual checks.",
}), async ({ page }) => {
  const trigger = await fixture(page);
  await expect(trigger).toHaveAccessibleName("Supplier Lin");
  await expect(trigger).toHaveCSS("height", "24px");
  await expect(trigger).toHaveCSS("min-width", "112px");
  await expect(trigger).toHaveCSS("font-size", "11.5px");
  await expect(trigger).toHaveCSS("border-top-color", "rgb(152, 111, 114)");
  await expect(trigger).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(trigger.locator(".j3-select-value")).toHaveCSS("color", "rgb(233, 148, 153)");
  await expect(trigger.locator("svg")).toHaveCSS("color", "rgb(233, 148, 153)");
  const invalid = page.locator("#invalid");
  await expect(invalid).toHaveCSS("border-top-color", "rgb(229, 57, 53)");
  await expect(invalid).toHaveAttribute("aria-invalid", "true");
  await expect(invalid).toHaveAccessibleDescription("Check this value.");
  await expect(page.getByRole("alert")).toHaveCSS("color", "rgb(240, 113, 120)");
  const disabled = page.locator("#disabled");
  await expect(disabled).toBeDisabled();
  await expect(disabled).toHaveCSS("opacity", "0.38");
  await expect(disabled).toHaveCSS("border-top-color", "rgb(42, 26, 26)");
  await trigger.hover();
  await expect(trigger).toHaveCSS("border-top-color", "rgb(229, 57, 53)");
  await expect(trigger).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await trigger.click();
  await expect(trigger).toHaveCSS("outline-style", "none");
  await expect(trigger).toHaveCSS("border-top-color", "rgb(200, 26, 26)");
  await expect(trigger.locator("svg")).toHaveCSS("color", "rgb(229, 57, 53)");
  const row = page.getByRole("option", { selected: true });
  const unselectedRow = page.getByRole("option", { selected: false }).first();
  await expect(row).toHaveCSS("height", "24px");
  await expect(row.locator(".j3-select-tick")).toHaveCount(0);
  await expect(row).toHaveCSS("font-weight", "700");
  await expect(row).toHaveCSS("background-color", "rgb(13, 7, 7)");
  await expect(row).toHaveCSS("outline-style", "none");
  const selectedTextBox = await row.locator(".j3-select-text").boundingBox();
  const unselectedTextBox = await unselectedRow.locator(".j3-select-text").boundingBox();
  expect(selectedTextBox.x).toBe(unselectedTextBox.x);
  await row.click();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveCSS("outline-style", "none");
});

test("an option's count is 11 px on a 16 px line (A417)", verification({
  component: "j3select", category: "appearance", states: ["open"], variants: ["count"],
  note: "Chromium computed values of the count in an open list; J3Multiselect draws the same row and style. No manual checks.",
}), async ({ page }) => {
  await fixture(page);
  await page.locator("#counted").click();
  const count = page.getByRole("option").filter({ hasText: "Open" }).locator("small");
  await expect(count).toHaveText("12");
  await expect(count).toHaveCSS("font-size", "11px");
  await expect(count).toHaveCSS("line-height", "16px");
});

test("arrows, Home, End and type-ahead rove independently of selection", verification({
  component: "j3select", category: "keyboard", states: ["closed", "open", "selected", "disabled", "focus-visible"], variants: ["secondary"],
  note: "Chromium keyboard and ARIA assertions on the listbox. No screen reader claim.",
}), async ({ page }) => {
  const trigger = await fixture(page);
  await page.keyboard.press("Tab");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveCSS("outline-offset", "2px");
  await expect(trigger).toHaveAttribute("aria-haspopup", "listbox");
  await trigger.press("ArrowDown");
  const list = page.getByRole("listbox", { name: "Supplier" });
  await expect(list).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-controls", await list.getAttribute("id"));
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  const selected = list.getByRole("option", { selected: true });
  await expect(selected).toBeFocused();
  await expect(list.getByRole("option", { name: "Chen" })).toBeDisabled();
  for (const [key, name] of [["ArrowDown", "Yu"], ["ArrowLeft", "Lin"], ["ArrowUp", "York"], ["ArrowRight", "Lin"],
    ["End", "York"], ["Home", "Lin"], ["y", "Yu"], ["o", "York"]]) {
    await page.keyboard.press(key);
    const cursor = list.locator('[tabindex="0"]');
    await expect(cursor).toHaveText(name);
    await expect(cursor).toBeFocused();
    await expect(selected).toHaveText("Lin");
  }
  await expect(list.locator(":focus")).toHaveCSS("outline-offset", "-1px");
  await expect(list.locator(":focus")).toHaveCSS("background-color", "rgb(20, 8, 8)");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).not.toHaveAttribute("aria-controls");
  await expect(trigger).toHaveText("Lin");
  await trigger.press("ArrowUp");
  await expect(list.getByRole("option", { name: "Lin" })).toBeFocused();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveText("York");
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await expect(list.getByRole("option", { name: "York" })).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.press("Space");
  await expect(trigger).toHaveText("Lin");
  await expect(trigger).toBeFocused();
});

test("removing a focused option keeps keyboard focus in the chooser", verification({
  component: "j3select", category: "keyboard", states: ["open", "disabled", "empty"], variants: ["secondary"],
  note: "Chromium focus after in-place changes to the bound options. No manual checks.",
}), async ({ page }) => {
  const trigger = await fixture(page);
  await trigger.press("ArrowDown");
  await expect(page.getByRole("option", { name: "Lin" })).toBeFocused();
  await page.evaluate(async () => { (await import("/tests/browser/select.ts")).options.shift(); });
  const next = page.getByRole("option", { name: "Yu" });
  await expect(next).toBeFocused();
  await expect(next).toHaveAttribute("tabindex", "0");
  await page.evaluate(async () => { (await import("/tests/browser/select.ts")).options.splice(0); });
  await expect(trigger).toBeFocused();
  await expect(page.getByText("No matches")).toBeVisible();
});

test("the field names the searchable list and Enter chooses its first enabled match", verification({
  component: "j3select", category: "keyboard", states: ["open", "filtered", "empty", "selected"], variants: ["searchable"],
  note: "Desktop Chromium input, filtering and focus return. No manual checks.",
}), async ({ page }) => {
  await fixture(page);
  const trigger = page.locator(".j3-field button").first();
  await expect(trigger).toHaveAccessibleName("City Lin");
  await expect(trigger).toHaveAccessibleDescription("Choose a city");
  await trigger.press("Space");
  const input = page.getByRole("textbox", { name: "Filter options" });
  await expect(input).toBeFocused();
  expect(Math.round((await page.locator(".j3-select-filter").boundingBox()).height)).toBe(24);
  await expect(page.getByRole("listbox", { name: "City" })).toHaveAttribute("aria-required", "true");
  await input.fill("zzz");
  await expect(page.getByText("No matches")).toBeVisible();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await input.press("Enter");
  await expect(page.locator("form")).not.toHaveAttribute("data-submitted");
  await expect(input).toBeFocused();
  await input.fill("Chen");
  await input.press("Enter");
  await expect(page.locator("form")).not.toHaveAttribute("data-submitted");
  await expect(input).toBeFocused();
  await input.fill("cafe");
  await expect(page.locator("mark")).toHaveText("Café");
  await input.press("ArrowDown");
  await expect(page.getByRole("option")).toBeFocused();
  await page.keyboard.press("s");
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("cafes");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await trigger.press("Enter");
  await expect(input).toHaveValue("");
  await input.fill("c");
  await input.press("Enter");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveText("Café");
});

test.describe("coarse pointer", () => {
  test.use({ hasTouch: true, viewport: { width: 412, height: 800 } });
  test("long lists open in a searchable bottom sheet", verification({
    component: "j3select", category: "appearance", states: ["open", "filtered", "selected"], variants: ["sheet"],
    note: "Chromium touch emulation at 412 px. No device or soft keyboard claim.",
  }), async ({ page }) => {
    await fixture(page);
    const trigger = page.locator("#long");
    await expect(trigger).toHaveCSS("height", "24px");
    await trigger.tap();
    const sheet = page.locator(".j3-popover-panel[data-sheet]");
    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveCSS("bottom", "0px");
    const search = sheet.locator('[data-j3-cmp="J3SearchField"]');
    await expect(search.getByRole("textbox", { name: "Filter options" })).toBeVisible();
    await expect(sheet.getByRole("option")).toHaveCount(80);
    await expect(sheet.getByRole("option").first()).toHaveCSS("height", "24px");
    const filter = sheet.getByRole("textbox", { name: "Filter options" });
    await expect(filter).not.toBeFocused();
    const searchWrap = sheet.locator(".j3-select-search");
    expect(Math.round((await searchWrap.boundingBox()).height)).toBe(32);
    // D-061 / A145: 30.875 rem cap narrows a 412 px sheet to 395.2 px at 0.8 text scale (12.8 px root).
    await page.evaluate(() => { document.documentElement.style.fontSize = "12.8px"; });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    expect((await sheet.boundingBox()).width).toBeCloseTo(30.875 * 12.8, 1);
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await filter.fill("79");
    await sheet.getByRole("option", { name: "Branch 79" }).tap();
    await expect(trigger).toHaveText("Branch 79");
    await expect(trigger).toBeFocused();
    await expect(sheet).toBeHidden();
  });

  test("Escape in the sheet's filter clears its text first, then closes", verification({
    component: "j3select", category: "keyboard", states: ["open", "filtered"],
    variants: ["sheet"], note: "Chromium touch emulation at 412 px with a hardware keyboard (#626). No device or soft keyboard claim.",
  }), async ({ page }) => {
    await fixture(page);
    const trigger = page.locator("#long");
    const sheet = page.locator(".j3-popover-panel[data-sheet]");
    const filter = sheet.getByRole("textbox", { name: "Filter options" });
    await trigger.tap();
    await expect(sheet).toBeVisible();
    // Only a focused option hands its keys to the filter.
    await page.keyboard.press("7");
    await expect(filter).toHaveValue("");
    await filter.tap();
    await page.keyboard.type("79");
    await expect(sheet.getByRole("option")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(filter).toHaveValue("");
    await expect(filter).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();
    // From an option it closes at once, with text in the filter.
    await trigger.tap();
    await filter.tap();
    await page.keyboard.type("79");
    await page.keyboard.press("ArrowDown");
    await expect(sheet.getByRole("option")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});
