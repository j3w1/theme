import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/provider-icon.ts").then(() => undefined));
  return page.locator("#provider-icons");
};

test("provider scopes keep editing available and reduce motion", verification({
  component: "j3provider", category: "appearance",
  states: ["chrome", "content", "reduced-motion"], variants: ["default"],
  note: "Chromium computed selection and motion styles in nested scopes. No manual keyboard or screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await expect(root.locator('[data-j3-cmp="J3Provider"]')).toHaveCount(2);
  await expect(root.getByText("Chrome")).toHaveCSS("user-select", "none");
  await expect(root.getByText("Content")).toHaveCSS("user-select", "text");
  await expect(root.locator("input")).toHaveCSS("user-select", "text");
  await expect(root.locator("code")).toHaveCSS("user-select", "all");
  const duration = await root.locator("p").evaluate(el => getComputedStyle(el).transitionDuration);
  expect(parseFloat(duration)).toBeLessThanOrEqual(0.00001);
});

test("decorative icons inherit their container colour, density, stroke and explicit size", verification({
  component: "j3icon", category: "appearance",
  states: ["default", "secondary", "active", "brand-off", "brand-on"], variants: ["default", "j3w1"],
  note: "Chromium computed styles and mark loading. J3Icon has no colour of its own: each container supplies the light icon, muted or active role, and brand mode adds only its class, so brand on and off in a heading container both resolve to heading. Stroke width is 1.8 user units of the 24-unit viewBox (D-051), not CSS pixels. No platform brand colours (C5) or manual accessibility coverage.",
}), async ({ page }) => {
  const root = await fixture(page);
  const icons = root.locator('[data-j3-cmp="J3Icon"]');
  await expect(icons).toHaveCount(6);
  const roles = ["--color-v5-icon", "--color-v5-muted", "--color-v5-active", "--color-v5-heading", "--color-v5-heading"];
  for (const [i, role] of roles.entries()) {
    const icon = icons.nth(i);
    await expect(icon).toHaveAttribute("aria-hidden", "true");
    const expected = await icon.evaluate((el, token) => {
      const probe = el.parentElement.appendChild(document.createElement("span"));
      probe.style.color = `var(${token})`;
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    }, role);
    await expect(icon).toHaveCSS("color", expected);
    const glyph = icon.locator("svg");
    await expect(glyph).toHaveAttribute("viewBox", "0 0 24 24");
    await expect(glyph).toHaveCSS("stroke", expected);
    // Chromium reports SVG user units with a px suffix; inside the 24-unit viewBox this is 1.8 units.
    await expect(glyph).toHaveCSS("stroke-width", "1.8px");
  }
  await expect(icons.nth(3)).not.toHaveClass(/j3-icon-brand/);
  await expect(icons.nth(4)).toHaveClass(/j3-icon-brand/);
  await expect(icons.first()).toHaveCSS("width", "12px");
  await root.evaluate(el => el.dataset.density = "comfortable");
  // The mode is removed: the attribute changes nothing.
  await expect(icons.first()).toHaveCSS("width", "12px");
  await expect(icons.nth(2)).toHaveCSS("width", "18px");
  const image = icons.last().locator("img");
  await image.evaluate(el => el.decode());
  await expect(image).toHaveCSS("height", "24px");
  // The mark keeps its 290 x 318 viewBox ratio with no added side margin.
  for (const box of [await icons.last().boundingBox(), await image.boundingBox()]) {
    expect(box.width).toBeCloseTo(24 * 290 / 318, 1);
  }
});

test("a hidden icon is not displayed, alone or in a wrapper inside a grouped button", verification({
  component: "j3icon", category: "appearance",
  states: ["hidden"], variants: ["default", "explicit-size", "j3w1"],
  note: "Chromium layout boxes with and without the hidden attribute. An icon without it keeps its box.",
}), async ({ page }) => {
  await fixture(page);
  const icons = page.locator("#hidden-icons");
  for (const id of ["alone", "sized", "mark", "grouped"]) {
    await expect(icons.locator(`#hidden-${id}`), id).toHaveCSS("display", "none");
    expect(await icons.locator(`#hidden-${id}`).boundingBox(), id).toBeNull();
  }
  await expect(icons.locator("#shown-icon")).toHaveCSS("display", "inline-flex");
  expect((await icons.locator("#shown-icon").boundingBox())?.width).toBe(18);
});
