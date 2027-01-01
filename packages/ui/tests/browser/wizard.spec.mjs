import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

async function fixture(page) {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/wizard.ts").then(() => undefined));
  await page.evaluate(async () => { await document.fonts.ready; });
  return page.getByRole("region", { name: "Release" });
}

const active = "rgb(229, 57, 53)";
const line = "1px solid rgb(72, 43, 43)";
const text = "rgb(196, 187, 187)";
const rose = "rgb(233, 148, 153)";
const heading = "rgb(244, 238, 238)";

// A15: Chromium, #j3wizard States at 1440 x 900, each real section placed in a plain 359 px block outside
// the article. Its ol wraps with an 8 px gap. The docs page's prose removes that row gap (html:6533).
test("the three wizard bands and step states match the measured layout", verification({
  component: "j3wizard", category: "appearance", states: ["first", "busy", "final"], variants: ["default"],
  note: "Chromium computed values for three steps at 359 px, disabled hover and the busy arc. Default text scale.",
}), async ({ page }) => {
  const first = await fixture(page);
  const busy = page.locator("#busy");
  const final = page.locator("#final");
  for (const [index, wizard] of [first, busy, final].entries()) {
    await expect(wizard).toHaveCSS("max-width", "520px");
    await expect(wizard).toHaveCSS("height", "132px");
    await expect(wizard).toHaveCSS("border", line);
    await expect(wizard).toHaveCSS("background-color", "rgb(0, 0, 0)");
    await expect(wizard).toHaveCSS("color", text);
    await expect(wizard).toHaveCSS("font-size", "13px");
    await expect(wizard).toHaveCSS("line-height", "18px");
    const list = wizard.getByRole("list");
    await expect(list).toHaveCSS("padding", "10px 12px");
    await expect(list).toHaveCSS("gap", "8px");
    await expect(list).toHaveCSS("border-bottom", line);
    const steps = list.getByRole("listitem");
    await expect(steps).toHaveCount(3);
    const connector = list.locator("li[aria-hidden]").first();
    await expect(connector).toHaveCSS("height", "1px");
    await expect(connector).toHaveCSS("width", "24px");
    await expect(connector).toHaveCSS("background-color", "rgb(72, 43, 43)");
    for (let i = 0; i < 3; i++) {
      const step = steps.nth(i);
      const mark = step.locator("[aria-hidden]");
      const muted = "rgb(166, 157, 157)";
      await expect(step).toHaveCSS("color", i < index ? text : i === index ? heading : muted);
      await expect(step).toHaveCSS("font-weight", i === index ? "700" : "400");
      await expect(mark).toHaveText(i < index ? "✓" : i === index ? "●" : "○");
      await expect(mark).toHaveCSS("color", i < index ? "rgb(130, 217, 160)" : i === index ? active : muted);
      await expect(mark).toHaveCSS("width", "12px");
      await expect(mark).toHaveCSS("line-height", "12px");
    }
    await expect(steps.nth(index)).toHaveAttribute("aria-current", "step");
    await expect(wizard.locator(".j3-wizard-body")).toHaveCSS("padding", "12px");
    const actions = wizard.locator(".j3-wizard-actions");
    await expect(actions).toHaveCSS("border-top", line);
    await expect(actions).toHaveCSS("padding", "8px 12px");
    await expect(actions).toHaveCSS("gap", "8px");
    await expect(actions).toHaveCSS("line-height", "17.25px");
    const back = actions.getByRole("button", { name: "Back" });
    const forward = actions.getByRole("button", { name: index === 2 ? "Finish" : "Next" });
    await expect(forward).toHaveCSS("background-color", "rgb(125, 19, 16)");
    await expect(forward).toHaveCSS("border-color", active);
    await expect(forward).toHaveCSS("height", "24px");
    await expect(forward).toHaveCSS("line-height", "22px");
    await expect(back).toHaveCSS("opacity", index === 2 ? "1" : "0.38");
    if (index !== 2) {
      await expect(back).toBeDisabled();
      await back.hover();
      await expect(back).toHaveCSS("color", rose);
      await expect(back).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(back).toHaveCSS("border-color", "rgb(42, 26, 26)");
    }
  }
  const next = busy.getByRole("button", { name: "Next" });
  await expect(next).toHaveAttribute("aria-busy", "true");
  await expect(next).toHaveAttribute("aria-disabled", "true");
  await expect(next.locator("svg")).toHaveCSS("width", "12px");
  await expect(next.locator("svg")).toHaveCSS("height", "12px");
  await expect(next.locator("svg")).toHaveCSS("color", heading);
});

test("Tab skips the step list and disabled Back, and step updates preserve button focus", verification({
  component: "j3wizard", category: "keyboard", states: ["first", "current", "final", "busy", "focus-visible"], variants: ["default"],
  note: "Chromium Tab, Shift+Tab, Enter, Space and a mouse press. Checks live region content, without a screen reader.",
}), async ({ page }) => {
  const wizard = await fixture(page);
  const next = wizard.getByRole("button", { name: "Next" });
  const back = wizard.getByRole("button", { name: "Back" });
  const live = wizard.locator('[aria-live="polite"]');
  await page.keyboard.press("Tab");
  await expect(next).toBeFocused();
  await expect(next).toHaveCSS("outline", "1px solid " + active);
  await expect(next).toHaveCSS("outline-offset", "1px");
  await page.keyboard.press("Enter");
  await expect(next).toBeFocused();
  await expect(live).toHaveText("Step 2 of 3: Verify");
  await expect(wizard.locator("[aria-current=step]")).toContainText("2. Verify");
  await expect(wizard.getByRole("listitem").first()).toContainText("(done)");
  await page.keyboard.press("Space");
  const finish = wizard.getByRole("button", { name: "Finish" });
  await expect(finish).toBeFocused();
  await expect(live).toHaveText("Step 3 of 3: Send");
  await page.keyboard.press("Enter");
  await expect(page.locator("output")).toHaveText("1");
  await page.keyboard.press("Shift+Tab");
  await expect(back).toBeFocused();
  await expect(back).toHaveCSS("outline", "1px solid " + active);
  await expect(back).toHaveCSS("outline-offset", "2px");
  await page.keyboard.press("Space");
  await expect(back).toBeFocused();
  await expect(live).toHaveText("Step 2 of 3: Verify");
  await page.keyboard.press("Enter");
  await expect(back).toBeDisabled();
  await expect(next).toBeFocused();
  await expect(live).toHaveText("Step 1 of 3: Prepare");
  await page.keyboard.press("Enter");
  await expect(live).toHaveText("Step 2 of 3: Verify");
  await page.keyboard.press("Shift+Tab");
  await expect(back).toBeFocused();
  await next.click();
  await expect(finish).toHaveCSS("outline-style", "none");
  await page.keyboard.press("Tab");
  const busy = page.locator("#busy").getByRole("button", { name: "Next" });
  await expect(busy).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(busy).toBeFocused();
});

test("a disabled Next hands focus to Back, then to the content when both actions are disabled", verification({
  component: "j3wizard", category: "keyboard", states: ["first", "current", "disabled"], variants: ["default"],
  note: "Chromium keyboard focus after the parent accepts the step but blocks further progress.",
}), async ({ page }) => {
  await fixture(page);
  const wizard = page.getByRole("region", { name: "Incomplete" });
  const next = wizard.getByRole("button", { name: "Next" });
  const back = wizard.getByRole("button", { name: "Back" });
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(next).toBeDisabled();
  await expect(back).toBeFocused();
  await page.keyboard.press("Space");
  await expect(back).toBeDisabled();
  await expect(next).toBeDisabled();
  await expect(wizard.locator(".j3-wizard-body")).toBeFocused();
  await expect(wizard.locator(".j3-wizard-body")).toHaveCSS("outline", "1px solid " + active);
  await expect(wizard.locator(".j3-wizard-body")).toHaveCSS("outline-offset", "-1px");
});

test("the body fallback focus ring maps to Highlight in forced-colors mode (a5.3)", verification({
  component: "j3wizard", category: "appearance",
  states: ["focus-visible", "forced-colors", "disabled"], variants: ["default"],
  note: "Chromium forced-colors: active check for J3Wizard body fallback focus-visible outline-color mapped to system Highlight.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await fixture(page);
  const wizard = page.getByRole("region", { name: "Incomplete" });
  const next = wizard.getByRole("button", { name: "Next" });
  const body = wizard.locator(".j3-wizard-body");
  await next.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await expect(body).toBeFocused();
  const { visible, style, width, offset, actual, expected } = await body.evaluate(el => {
    const probe = document.createElement("span");
    probe.style.outline = "1px solid Highlight";
    document.body.appendChild(probe);
    const expected = getComputedStyle(probe).outlineColor;
    probe.remove();
    const cs = getComputedStyle(el);
    return {
      visible: el.matches(":focus-visible"),
      style: cs.outlineStyle,
      width: cs.outlineWidth,
      offset: cs.outlineOffset,
      actual: cs.outlineColor,
      expected,
    };
  });
  expect(visible).toBe(true);
  expect(style).toBe("solid");
  expect(width).toBe("1px");
  expect(offset).toBe("-1px");
  expect(actual).toBe(expected);
});
