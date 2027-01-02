import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

async function fixture(page) {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/workspace-switcher.ts").then(() => document.fonts.ready).then(() => undefined));
  return page.locator("#example");
}

const size = locator => locator.evaluate(el => {
  const { width, height } = el.getBoundingClientRect();
  return [width, height];
});

test("the closed, open and disabled switcher has v1.38's measured look", verification({
  component: "j3workspaceswitcher", category: "appearance", states: ["closed", "open", "current", "disabled"], variants: ["default"],
  note: "Chromium computed values against v1.38's live example at 1280 px, and an axe scan of the closed and open list. No manual checks.",
}), async ({ page }) => {
  const trigger = await fixture(page);
  const root = page.locator(".j3-workspace-switcher").first();
  await expect(trigger).toHaveAccessibleName("Workspace Workboard");
  // v1.38: 112 x 45.25 with the label, 112 x 24 for the field.
  expect(await size(root)).toEqual([112, 45.25]);
  expect(await size(trigger)).toEqual([112, 24]);
  await expect(trigger).toHaveCSS("border-top-color", "rgb(152, 111, 114)");
  await expect(trigger.locator(".j3-select-value")).toHaveCSS("color", "rgb(233, 148, 153)");
  const scan = async () => (await new AxeBuilder({ page }).include("#switchers").analyze()).violations.map(item => item.id);
  expect(await scan()).toEqual([]);

  await trigger.click();
  const list = page.getByRole("listbox", { name: "Workspace" });
  await expect(list).toBeVisible();
  await expect(trigger).toHaveText("Workboard");
  await expect(trigger).toHaveCSS("border-top-color", "rgb(200, 26, 26)");
  const panel = root.locator(".j3-popover-panel");
  // Without the removed 20 px check slot (D-104), the list fits its content at 120 x 54, joined to the field's lower edge.
  expect(await size(panel)).toEqual([120, 54]);
  const current = list.getByRole("option", { selected: true });
  await expect(current).toHaveText("Workboard");
  await expect(current).toHaveCSS("background-color", "rgb(13, 7, 7)");
  await expect(current).toHaveCSS("font-weight", "700");
  await expect(current.locator("svg")).toHaveCount(0);
  const other = list.getByRole("option", { name: "Trade · /trade" });
  await expect(other).toHaveCSS("color", "rgb(233, 148, 153)");
  await expect(other.locator("svg")).toHaveCount(0);
  const currentLabelBox = await current.locator(".j3-select-text").boundingBox();
  const otherLabelBox = await other.locator(".j3-select-text").boundingBox();
  expect(currentLabelBox.x).toBe(otherLabelBox.x);
  await expect(page.getByRole("textbox", { name: "Filter options" })).toHaveCount(0);
  expect(await scan()).toEqual([]);
  await page.keyboard.press("Escape");

  const disabled = page.locator("#disabled");
  await expect(disabled).toBeDisabled();
  await expect(disabled).toHaveCSS("opacity", "0.38");
});

test("keys move through workspaces without switching, and only Enter or a press routes", verification({
  component: "j3workspaceswitcher", category: "keyboard", states: ["closed", "open", "current", "focus-visible"], variants: ["default"],
  note: "Chromium keyboard, focus return and event order. No screen reader claim.",
}), async ({ page }) => {
  await fixture(page);
  const trigger = page.locator("#list");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveCSS("outline-style", "solid");
  await expect(trigger).toHaveCSS("outline-color", "rgb(229, 57, 53)");
  await expect(trigger).toHaveCSS("outline-offset", "2px");
  await trigger.press("ArrowDown");
  const focused = page.locator('#switchers [role="option"]:focus');
  await expect(focused).toHaveText("Workboard");
  for (const [key, name] of [["ArrowDown", "Trade · /trade"], ["ArrowDown", "Finance"], ["End", "Atelier"], ["ArrowDown", "Workboard"],
    ["ArrowUp", "Atelier"], ["Home", "Workboard"], ["a", "Archive"], ["a", "Atelier"]]) {
    await page.keyboard.press(key);
    await expect(focused).toHaveText(name);
  }
  await expect(focused).toHaveCSS("outline-offset", "-1px");
  await expect(trigger).toHaveText("Workboard");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#events")).toHaveText("");
  await trigger.press("ArrowUp");
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveText("Atelier");
  await expect(page.locator("#events")).toHaveText("list key atelier\nlist select Atelier");
});

test("a parent that keeps its key keeps its current workspace", verification({
  component: "j3workspaceswitcher", category: "enhancements", states: ["open", "current"], variants: ["parent-owned"],
  note: "Chromium pointer presses with a parent that emits but does not store the new key.",
}), async ({ page }) => {
  await fixture(page);
  const trigger = page.locator("#held");
  await trigger.click();
  await page.getByRole("option", { name: "Trade · /trade" }).click();
  await expect(page.locator("#events")).toHaveText("held key trade\nheld select Trade · /trade");
  await expect(trigger).toHaveText("Workboard");
  await trigger.click();
  await expect(page.getByRole("option", { selected: true })).toHaveText("Workboard");
});

test("inside a real app bar the switcher keeps its name and still switches", verification({
  component: "j3workspaceswitcher", category: "enhancements", states: ["closed", "open", "current"], variants: ["app-bar"],
  note: "Chromium: J3AppBar at 900 px and narrowed to 240 px. How the bar tightens a picker is J3AppBar's own (issue 448) and is not checked here.",
}), async ({ page }) => {
  await fixture(page);
  const trigger = page.locator("#in-bar");
  for (const [width, from, to] of [[900, "Workboard", "Trade · /trade"], [240, "Trade · /trade", "Workboard"]]) {
    await page.evaluate(px => window.setBarWidth(px), width);
    await expect(trigger).toHaveAccessibleName(`Workspace ${from}`);
    await trigger.click();
    await page.getByRole("option", { name: to }).click();
    await expect(trigger).toHaveAccessibleName(`Workspace ${to}`);
  }
});

test("forced colours keep the current workspace, focus ring and disabled switcher readable", verification({
  component: "j3workspaceswitcher", category: "appearance", states: ["closed", "open", "current", "disabled", "focus-visible", "forced-colors"], variants: ["default"],
  note: "Chromium forced-colors emulation: system colours, outline style, width and offset, check and weight. No Windows high-contrast claim.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const trigger = await fixture(page);
  const system = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    const read = name => { probe.style.cssText = `forced-color-adjust:none;color:${name}`; return getComputedStyle(probe).color; };
    const colours = { Highlight: read("Highlight"), HighlightText: read("HighlightText"), GrayText: read("GrayText"), Canvas: read("Canvas") };
    probe.remove();
    return colours;
  });
  await page.keyboard.press("Tab");
  await expect(trigger).toBeFocused();
  const ring = async (locator, offset) => {
    await expect(locator).toHaveCSS("outline-style", "solid");
    await expect(locator).toHaveCSS("outline-width", "1px");
    await expect(locator).toHaveCSS("outline-offset", offset);
    await expect(locator).toHaveCSS("outline-color", system.Highlight);
  };
  await ring(trigger, "2px");
  await trigger.press("ArrowDown");
  const current = page.getByRole("option", { selected: true });
  await ring(current, "-1px");
  await expect(current).toHaveCSS("font-weight", "700");
  await expect(current).toHaveCSS("background-color", system.Highlight);
  await expect(current).toHaveCSS("color", system.HighlightText);
  await expect(current.locator("svg")).toHaveCount(0);
  expect(await current.evaluate(el => getComputedStyle(el).color)).not.toBe(system.Highlight);
  await page.keyboard.press("Escape");
  const disabled = page.locator("#disabled");
  await expect(disabled).toHaveCSS("opacity", "1");
  await expect(disabled).toHaveCSS("border-top-color", system.GrayText);
  await expect(disabled.locator(".j3-select-value")).toHaveCSS("color", system.GrayText);
});

test.describe("coarse pointer", () => {
  test.use({ hasTouch: true, viewport: { width: 412, height: 800 } });
  test("phones search the workspace sheet and tap to switch", verification({
    component: "j3workspaceswitcher", category: "enhancements", states: ["open", "filtered", "empty", "current"], variants: ["sheet"],
    note: "Chromium touch emulation at 412 px. No device or soft keyboard claim.",
  }), async ({ page }) => {
    await fixture(page);
    const trigger = page.locator("#list");
    await trigger.tap();
    const sheet = page.locator(".j3-popover-panel[data-sheet]");
    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveCSS("bottom", "0px");
    await expect(sheet.getByRole("option", { selected: true })).toHaveText("Workboard");
    const filter = sheet.getByRole("textbox", { name: "Filter options" });
    await filter.fill("trade");
    await expect(sheet.getByRole("option")).toHaveText(["Trade · /trade"]);
    await expect(sheet.locator("mark")).toHaveText(["Trade", "trade"]);
    await expect(trigger).toHaveText("Workboard");
    await filter.fill("nowhere");
    await expect(sheet.getByText("No matches")).toBeVisible();
    // The first Escape clears the filter, the next one closes the list; neither switches.
    await filter.press("Escape");
    await expect(filter).toHaveValue("");
    await expect(sheet.getByText("No matches")).toHaveCount(0);
    await expect(sheet).toBeVisible();
    await filter.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveText("Workboard");
    // From a match, Escape closes the list at once, even with text in the filter.
    await trigger.tap();
    await filter.fill("trade");
    await filter.press("ArrowDown");
    const match = sheet.getByRole("option", { name: "Trade · /trade" });
    await expect(match).toBeFocused();
    await match.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveText("Workboard");
    await trigger.tap();
    await filter.fill("fin");
    await sheet.getByRole("option", { name: "Finance" }).tap();
    await expect(sheet).toBeHidden();
    await expect(trigger).toHaveText("Finance");
    await expect(trigger).toBeFocused();
    await expect(page.locator("#events")).toHaveText("list key finance\nlist select Finance");
    // v1.38 shows no filter for its two example workspaces.
    await page.locator("#example").tap();
    await expect(sheet.getByRole("option")).toHaveCount(2);
    await expect(filter).toHaveCount(0);
  });
});
