import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// Chromium, v1.38 actions.js and layout.js markup outside the docs containers (A15).
const canvas = "rgb(0, 0, 0)", rose = "rgb(233, 148, 153)", heading = "rgb(244, 238, 238)";
const select = "rgb(66, 15, 12)", selected = "rgb(20, 8, 8)", bright = "rgb(255, 162, 167)";
const red = "rgb(229, 57, 53)", frame = "rgb(106, 28, 26)";
async function fixture(page) {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/toggle-button.ts").then(() => undefined));
  await page.mouse.move(0, 0);
  return name => page.getByRole("button", { name, exact: true });
}
async function face(button, bg, color, border, weight) {
  await expect(button).toHaveCSS("background-color", bg);
  await expect(button).toHaveCSS("color", color);
  await expect(button).toHaveCSS("border", border);
  await expect(button).toHaveCSS("font-weight", weight);
}
async function ring(button, offset) {
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS("outline", "1px solid rgb(229, 57, 53)");
  await expect(button).toHaveCSS("outline-offset", offset);
}

test("toggle has a stable name, latches on release and keeps its disabled look", verification({
  component: "j3togglebutton", category: "rendering", variants: ["secondary", "danger"],
  states: ["off", "on", "hover", "pressed", "disabled"],
  note: "Chromium mouse input on a secondary toggle and disabled danger toggle, including A18 B2.",
}), async ({ page }) => {
  const button = await fixture(page);
  const check = button("Check");
  const off = "1px solid rgb(72, 43, 43)";
  await expect(check).toHaveAttribute("aria-pressed", "false");
  await expect(check).toHaveCSS("height", "24px");
  await expect(check).toHaveCSS("padding", "0px 8px");
  await expect(check).toHaveCSS("font-size", "11.5px");
  await expect(check).toHaveCSS("line-height", "22px");
  await face(check, canvas, rose, off, "400");
  await check.hover();
  await face(check, selected, rose, off, "400");
  await page.mouse.down();
  await face(check, selected, rose, off, "400");
  await expect(check).toHaveAttribute("aria-pressed", "false");
  await page.mouse.up();
  await expect(check).toHaveAttribute("aria-pressed", "true");
  await expect(check).toHaveCSS("outline-style", "none");
  await page.mouse.move(0, 0);
  await face(check, select, heading, "1px solid " + select, "700");
  await check.hover();
  await face(check, "rgb(74, 22, 20)", heading, "1px solid rgb(74, 22, 20)", "700");
  await page.mouse.down();
  await face(check, "rgb(58, 17, 16)", heading, "1px solid rgb(58, 17, 16)", "700");
  await page.mouse.up();
  await expect(check).toHaveAttribute("aria-pressed", "false");
  const locked = button("Locked");
  await expect(locked).toBeDisabled();
  await expect(locked).toHaveCSS("opacity", "0.38");
  await expect(locked).toHaveCSS("cursor", "not-allowed");
  const disabled = () => face(locked, "rgba(0, 0, 0, 0)", "rgb(212, 134, 139)", "1px solid rgb(42, 26, 26)", "700");
  await disabled();
  await locked.hover();
  await disabled();
});

test("Space and Enter toggle, Tab visits each independent group action except disabled", verification({
  component: "j3buttongroup", category: "keyboard", variants: ["button", "toggle"],
  states: ["off", "on", "disabled", "busy", "focus-visible"],
  note: "Chromium native Tab order, keyboard activation, ARIA and inset rings. No screen reader check.",
}), async ({ page }) => {
  const button = await fixture(page);
  const key = k => page.keyboard.press(k);
  await key("Tab");
  const check = button("Check");
  await ring(check, "1px");
  await key("Space");
  await expect(check).toHaveAttribute("aria-pressed", "true");
  await key("Enter");
  await expect(check).toHaveAttribute("aria-pressed", "false");
  await expect(check).not.toHaveAttribute("aria-checked", /.+/);
  await key("Tab");
  await ring(button("Back"), "-3px");
  await expect(button("Back")).toHaveCSS("color", heading);
  await key("ArrowRight");
  await expect(button("Back")).toBeFocused();
  await key("Enter");
  await expect(page.locator("output")).toHaveText("Back");
  await key("Tab");
  const busy = button("Reload");
  await ring(busy, "-3px");
  await expect(busy).toHaveAttribute("aria-busy", "true");
  await expect(busy).toHaveAttribute("aria-disabled", "true");
  await key("Space");
  await key("Enter");
  await expect(page.locator("output")).toHaveText("Back");
  await key("Tab");
  await ring(button("Pin"), "-3px");
  await expect(button("Pin")).toHaveAttribute("aria-pressed", "true");
  await key("Shift+Tab");
  await expect(busy).toBeFocused();
});

test("a single group frame surrounds borderless members and full-strength joins", verification({
  component: "j3buttongroup", category: "rendering", variants: ["secondary", "primary", "toggle"],
  states: ["default", "hover", "pressed", "disabled", "busy", "on"],
  note: "Chromium pointer, computed group and member styles, both sides of a fill, and busy arc geometry.",
}), async ({ page }) => {
  const button = await fixture(page);
  const group = page.getByRole("group", { name: "History" });
  await expect(group).toHaveCSS("border", "1px solid " + frame);
  await expect(group).toHaveCSS("height", "24px");
  await expect(group).toHaveCSS("gap", "0px");
  await expect(group).toHaveCSS("background-color", canvas);
  const back = button("Back"), next = button("Next"), busy = button("Reload");
  await expect(back).toHaveAttribute("data-j3-in-row", "");
  await expect(back).toHaveCSS("height", "22px");
  await expect(back).toHaveCSS("border-width", "0px");
  await expect(back).toHaveCSS("color", rose);
  await expect(next).toBeDisabled();
  await expect(next).toHaveCSS("opacity", "1");
  await expect(next).toHaveCSS("color", bright);
  await expect(next.locator(".j3-button-label")).toHaveCSS("opacity", "0.38");
  await expect(next.locator(".j3-button-label")).toHaveCSS("line-height", "16px");
  await next.hover();
  await expect(next).toHaveCSS("color", bright);
  const arc = busy.locator(".j3-button-arc");
  await expect(arc).toHaveCSS("width", "12px");
  await expect(arc).toHaveCSS("height", "12px");
  await expect(arc).toHaveCSS("color", red);
  await expect(busy).toHaveCSS("-webkit-text-fill-color", "rgba(0, 0, 0, 0)");
  const seam = target => target.evaluate(el => {
    const s = getComputedStyle(el, "::before");
    return [s.width, s.height, s.backgroundImage, s.opacity];
  });
  const join = ["1px", "13.1875px", "linear-gradient(rgba(0, 0, 0, 0), rgb(106, 28, 26) 12%, rgb(106, 28, 26) 88%, rgba(0, 0, 0, 0))", "1"];
  await expect.poll(() => seam(next)).toEqual(join);
  await expect.poll(() => seam(busy)).toEqual(join);
  await expect.poll(() => seam(button("Pin"))).toEqual([...join.slice(0, 3), "0"]);
  await expect.poll(() => seam(button("Save"))).toEqual([...join.slice(0, 3), "0"]);
  await back.hover();
  await expect(back).toHaveCSS("background-color", selected);
  await expect(back).toHaveCSS("color", bright);
  await expect.poll(() => seam(next)).toEqual([...join.slice(0, 3), "0"]);
  await page.mouse.down();
  await expect(back).toHaveCSS("background-color", select);
  await page.mouse.up();
  await expect(back).toHaveCSS("outline-style", "none");
  await busy.hover();
  await expect.poll(() => seam(busy)).toEqual([...join.slice(0, 3), "0"]);
});
