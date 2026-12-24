import { rgbCssToHex } from "../../../../scripts/lib/color.mjs";
import { contrastHex } from "../../../../scripts/lib/contrast.mjs";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const HEADING = "rgb(244, 238, 238)";
const FOCUS = "rgb(229, 57, 53)";
const main = id => `#${id} > button.j3-split-button-main`;
const trigger = id => `#${id} button.j3-split-button-trigger`;

async function fixture(page, ring = "") {
  await page.goto(`/tests/browser/harness.html?ring=${ring}`);
  await page.evaluate(() => import("/tests/browser/filled-ring.ts").then(() => undefined));
  await page.mouse.move(0, 0);
}
// A scrolling table adds its own stop, so Tab may need more than one press to reach the next button.
async function tabTo(page, target, most = 3) {
  for (let press = 0; press < most; press += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate(el => el === document.activeElement)) return;
  }
  await expect(target).toBeFocused();
}
const contrast = target => target.evaluate(el => {
  const style = getComputedStyle(el);
  return [style.outlineColor, style.backgroundColor];
}).then(([ring, fill]) => contrastHex(rgbCssToHex(ring), rgbCssToHex(fill)));

// [selector, ring colour, offset] in Tab order.
const RINGS = [
  [main("split-primary"), HEADING, "-1px"], [trigger("split-primary"), HEADING, "-1px"],
  [main("split-danger"), HEADING, "-1px"], [trigger("split-danger"), HEADING, "-1px"],
  [main("split-outline"), FOCUS, "-1px"], [trigger("split-outline"), FOCUS, "-1px"],
  ["#group-secondary", FOCUS, "-3px"], ["#group-primary", HEADING, "-3px"],
  ["#group-primary-on", HEADING, "-3px"], ["#group-danger-on", HEADING, "-3px"],
  ["#group-primary-off", FOCUS, "-3px"], ["#group-danger-off", FOCUS, "-3px"], ["#group-primary-unpressed", HEADING, "-3px"],
  ["#cell-secondary", FOCUS, "-3px"], ["#cell-primary", HEADING, "-3px"], ["#cell-danger-on", HEADING, "-3px"],
  [main("cell-split"), HEADING, "-3px"], [trigger("cell-split"), HEADING, "-3px"],
  ["#cell-group-primary", HEADING, "-3px"],
];
// [selector, ring colour, the part whose fill the ring crosses], after RINGS in Tab order.
const CROSSED = [
  ["#cell-checked", HEADING, ".j3-checkbox-box"], ["#cell-mixed", HEADING, ".j3-checkbox-box"], ["#cell-unchecked", FOCUS, ".j3-checkbox-box"],
  ["#cell-on", HEADING, ".j3-switch-track"], ["#cell-off", FOCUS, ".j3-switch-track"],
];

test("a keyboard ring inside a filled button is heading white and reaches 3:1, at rest and under the pointer (#766)", verification({
  component: "j3splitbutton", category: "keyboard",
  states: ["focus-visible", "hover", "on", "off"], variants: ["primary", "danger", "outline", "grouped", "table-cell"],
  note: "Chromium, real Tab presses through J3SplitButton halves, J3ButtonGroup members and buttons in J3Table cells: computed ring colour, width, style and offset, and the ring's contrast on the button's own fill at rest and under the pointer. Unfilled buttons keep the focus red. Not Firefox or WebKit.",
}), async ({ page }) => {
  await fixture(page);
  for (const [selector, color, offset] of RINGS) {
    const target = page.locator(selector);
    await tabTo(page, target);
    await expect.soft(target, selector).toHaveCSS("outline", `1px solid ${color}`);
    await expect.soft(target, selector).toHaveCSS("outline-offset", offset);
    await expect.poll(() => contrast(target), selector).toBeGreaterThanOrEqual(3);
    if (color !== HEADING) continue;
    const rest = await target.evaluate(el => getComputedStyle(el).backgroundColor);
    await target.hover();
    await expect.soft(target, `${selector} hovered`).not.toHaveCSS("background-color", rest);
    await target.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
    expect.soft(await contrast(target), `${selector} hovered`).toBeGreaterThanOrEqual(3);
    await expect.soft(target, `${selector} hovered`).toHaveCSS("outline", `1px solid ${color}`);
    await page.mouse.move(0, 0);
  }
});

test("a table cell's ring stays visible where it crosses a checked checkbox or a switch that is on, on a pressed day, and on a confirm dialog's danger button (#766)", verification({
  component: "j3table", category: "keyboard",
  states: ["focus-visible", "checked", "mixed", "unchecked", "on", "off", "open"], variants: ["checkbox", "switch", "day-chip", "confirm-dialog", "table-cell"],
  note: "Chromium, real Tab presses in J3Table cells: ring colour, width, style and offset, that the ring's box overlaps the checkbox box or switch track, and its contrast on that part's fill; the ring on a pressed and an unpressed J3TimePicker day; and the same ring on the filled danger button of an open J3ConfirmDialog placed in a cell. Not Firefox or WebKit.",
}), async ({ page }) => {
  await fixture(page);
  await page.locator("#cell-group-primary").focus();
  for (const [selector, color, part] of CROSSED) {
    const target = page.locator(selector);
    await tabTo(page, target);
    await expect.soft(target, selector).toHaveCSS("outline", `1px solid ${color}`);
    await expect.soft(target, selector).toHaveCSS("outline-offset", "-3px");
    const { crosses, fill } = await target.evaluate((el, inner) => {
      const own = el.getBoundingClientRect(), child = el.querySelector(inner), box = child.getBoundingClientRect();
      // The ring's left line lies 2 to 3 px inside the control.
      return { crosses: box.left < own.left + 3 && box.right > own.left + 2, fill: getComputedStyle(child).backgroundColor };
    }, part);
    expect.soft(crosses, selector).toBe(true);
    expect.soft(contrastHex(rgbCssToHex(color), rgbCssToHex(fill)), selector).toBeGreaterThanOrEqual(3);
  }

  // The first day is pressed, the second is not; the range's two time buttons come before them.
  const day = page.locator(".j3-table .j3-day-chip");
  for (const [index, pressed, color] of [[0, "true", HEADING], [1, "false", FOCUS]]) {
    await tabTo(page, day.nth(index), 6);
    await expect(day.nth(index)).toHaveAttribute("aria-pressed", pressed);
    await expect.soft(day.nth(index), `day ${index}`).toHaveCSS("outline", `1px solid ${color}`);
    await expect.soft(day.nth(index), `day ${index}`).toHaveCSS("outline-offset", "-3px");
    await expect.poll(() => contrast(day.nth(index)), `day ${index}`).toBeGreaterThanOrEqual(3);
  }

  await fixture(page, "confirm");
  const remove = page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true });
  await expect(remove).toBeVisible();
  await tabTo(page, remove);
  await expect(remove).toHaveCSS("outline", `1px solid ${HEADING}`);
  await expect(remove).toHaveCSS("outline-offset", "-3px");
  await expect.poll(() => contrast(remove)).toBeGreaterThanOrEqual(3);
});

test("forced colours keep the system ring colours on filled buttons (#766)", verification({
  component: "j3buttongroup", category: "appearance",
  states: ["focus-visible", "on"], variants: ["primary", "danger", "grouped", "forced-colors"],
  note: "Chromium's forced-colors emulation: the ring on a split button's filled half and on a grouped primary button is Highlight, and on a pressed danger toggle in a group or a table cell and a pressed day in a cell, which are filled with Highlight, HighlightText.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await fixture(page);
  const [highlight, highlightText] = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.cssText = "forced-color-adjust:none; background:Highlight; color:HighlightText";
    const style = getComputedStyle(probe);
    const colours = [style.backgroundColor, style.color];
    probe.remove();
    return colours;
  });
  for (const [selector, color] of [[main("split-primary"), highlight], ["#group-primary", highlight], ["#group-danger-on", highlightText],
    ["#cell-danger-on", highlightText], [".j3-table .j3-day-chip[aria-pressed=true]", highlightText]]) {
    const target = page.locator(selector);
    await page.keyboard.press("Tab");
    await target.focus();
    await expect(target, selector).toHaveCSS("outline-style", "solid");
    await expect(target, selector).toHaveCSS("outline-color", color);
  }
});
