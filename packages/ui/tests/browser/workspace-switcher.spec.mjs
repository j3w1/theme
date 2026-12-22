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
  await expect(trigger.locator(".j3-select-value")).toHaveCSS("color", "rgb(244, 238, 238)");
  const scan = async () => (await new AxeBuilder({ page }).include("#switchers").analyze()).violations.map(item => item.id);
  expect(await scan()).toEqual([]);

  await trigger.click();
  const list = page.getByRole("listbox", { name: "Workspace" });
  await expect(list).toBeVisible();
  await expect(trigger).toHaveText("Workboard");
  await expect(trigger).toHaveCSS("border-top-color", "rgb(200, 26, 26)");
  const panel = root.locator(".j3-popover-panel");
  // v1.38's list: 140 x 54, its frame joined to the field's lower edge.
  expect(await size(panel)).toEqual([140, 54]);
  const current = list.getByRole("option", { selected: true });
  await expect(current).toHaveText("Workboard");
  await expect(current).toHaveCSS("background-color", "rgb(13, 7, 7)");
  await expect(current).toHaveCSS("font-weight", "700");
  await expect(current.locator("svg")).toBeVisible();
  const other = list.getByRole("option", { name: "Trade · /trade" });
  await expect(other).toHaveCSS("color", "rgb(233, 148, 153)");
  await expect(other.locator("svg")).toHaveCount(0);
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

test("in an app bar the label and trigger tighten as v1.38's do", verification({
  component: "j3workspaceswitcher", category: "reflow", states: ["closed", "open", "current"], variants: ["app-bar"],
  note: "Chromium: a real J3AppBar narrowed in 4 px steps; the values are v1.38's at each fit step.",
}), async ({ page }) => {
  await fixture(page);
  const seen = {};
  for (let width = 480; width >= 140; width -= 4) {
    await page.evaluate(px => window.setBarWidth(px), width);
    const now = await page.locator("#bar").evaluate(async host => {
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      const row = host.querySelector(".j3-app-bar-row");
      const label = row.querySelector(".j3-select-label");
      const trigger = row.querySelector(".j3-select-trigger");
      const style = getComputedStyle(trigger);
      return {
        fit: row.dataset.wrap ? "wrap" : row.dataset.fit, padding: getComputedStyle(row).paddingBlock, bar: host.querySelector(".j3-app-bar").getBoundingClientRect().height,
        label: [getComputedStyle(label).position, label.getBoundingClientRect().height], limits: [style.minWidth, style.maxWidth],
        gap: getComputedStyle(row.querySelector(".j3-select-content")).columnGap, height: trigger.getBoundingClientRect().height,
        width: trigger.getBoundingClientRect().width, inside: trigger.getBoundingClientRect().right <= row.getBoundingClientRect().right,
      };
    });
    seen[now.fit] ??= now;
  }
  expect(Object.keys(seen)).toEqual(expect.arrayContaining(["full", "compact", "tight", "fallback", "fallback-dense"]));
  expect(seen.full).toMatchObject({ padding: "6px", bar: 59.25, label: ["static", 17.25], limits: ["112px", "100%"], gap: "8px", width: 112 });
  for (const fit of ["compact", "tight", "fallback"]) {
    expect(seen[fit]).toMatchObject({ padding: "6px", label: ["absolute", 1], limits: ["112px", "100%"], gap: "8px", height: 24, width: 112, inside: true });
  }
  expect(seen["fallback-dense"]).toMatchObject({ padding: "6px", label: ["absolute", 1], limits: ["44px", "72px"], gap: "4px", height: 24, inside: true });
  expect(seen["fallback-dense"].width).toBeLessThanOrEqual(72);
  // The clipped label and value still name the trigger, and the list still opens and switches.
  await page.evaluate(px => window.setBarWidth(px), 900);
  const trigger = page.locator("#in-bar");
  await expect(trigger).toHaveAccessibleName("Workspace Workboard");
  await trigger.click();
  await page.getByRole("option", { name: "Trade · /trade" }).click();
  await expect(trigger).toHaveText("Trade · /trade");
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
    const colours = { Highlight: read("Highlight"), GrayText: read("GrayText"), Canvas: read("Canvas") };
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
  await expect(current.locator("svg")).toBeVisible();
  expect(await current.evaluate(el => getComputedStyle(el).color)).not.toBe(system.Canvas);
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
