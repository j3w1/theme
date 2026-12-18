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

test("decorative icons follow their tone, density and explicit size", verification({
  component: "j3icon", category: "appearance",
  states: ["default", "secondary", "active"], variants: ["default", "j3w1"],
  note: "Chromium computed styles and mark loading. No platform brand toggle or manual accessibility coverage.",
}), async ({ page }) => {
  const root = await fixture(page);
  const icons = root.locator('[data-j3-cmp="J3Icon"]');
  await expect(icons).toHaveCount(4);
  const roles = ["--color-icon-default", "--color-text-muted", "--color-text-bright"];
  for (const [i, role] of roles.entries()) {
    const icon = icons.nth(i);
    await expect(icon).toHaveAttribute("aria-hidden", "true");
    const expected = await icon.evaluate((el, token) => {
      const probe = el.appendChild(document.createElement("span"));
      probe.style.color = `var(${token})`;
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    }, role);
    await expect(icon).toHaveCSS("color", expected);
  }
  await expect(icons.first()).toHaveCSS("width", "12px");
  await root.evaluate(el => el.dataset.density = "comfortable");
  await expect(icons.first()).toHaveCSS("width", "16px");
  await expect(icons.nth(2)).toHaveCSS("width", "18px");
  const image = icons.last().locator("img");
  await image.evaluate(el => el.decode());
  await expect(image).toHaveCSS("height", "24px");
});
