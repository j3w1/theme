import { rgbCssToHex } from "../../../../scripts/lib/color.mjs";
import { contrastHex } from "../../../../scripts/lib/contrast.mjs";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const HEADING = "rgb(244, 238, 238)";
const FOCUS = "rgb(229, 57, 53)";
const main = id => `#${id} > button.j3-split-button-main`;
const trigger = id => `#${id} button.j3-split-button-trigger`;

async function fixture(page) {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/filled-ring.ts").then(() => undefined));
  await page.mouse.move(0, 0);
}
// A scrolling table adds its own stop, so Tab may need more than one press to reach the next button.
async function tabTo(page, target) {
  for (let press = 0; press < 3; press += 1) {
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
  ["#group-primary-off", FOCUS, "-3px"], ["#group-danger-off", FOCUS, "-3px"],
  ["#cell-secondary", FOCUS, "-3px"], ["#cell-primary", HEADING, "-3px"], ["#cell-danger-on", HEADING, "-3px"],
  [main("cell-split"), HEADING, "-3px"], [trigger("cell-split"), HEADING, "-3px"],
  ["#cell-group-primary", HEADING, "-3px"],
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

test("forced colours keep the system ring colours on filled buttons (#766)", verification({
  component: "j3buttongroup", category: "appearance",
  states: ["focus-visible", "on"], variants: ["primary", "danger", "grouped", "forced-colors"],
  note: "Chromium's forced-colors emulation: the ring on a split button's filled half and on a grouped primary button is Highlight, and on a pressed grouped danger toggle, which is filled with Highlight, HighlightText.",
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
  for (const [selector, color] of [[main("split-primary"), highlight], ["#group-primary", highlight], ["#group-danger-on", highlightText]]) {
    const target = page.locator(selector);
    await page.keyboard.press("Tab");
    await target.focus();
    await expect(target, selector).toHaveCSS("outline-style", "solid");
    await expect(target, selector).toHaveCSS("outline-color", color);
  }
});
