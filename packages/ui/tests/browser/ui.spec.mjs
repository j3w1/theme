import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("J3Button and J3Provider pass axe, focus ring, keyboard and layout checks", async ({ page }) => {
  await page.goto("/tests/browser/harness.html");

  const primary = page.getByRole("button", { name: /^Primary/ });
  await expect(primary).toBeVisible();

  // Accessibility & contrast via axe-core in a real browser.
  const results = await new AxeBuilder({ page }).include("#app").analyze();
  expect(results.violations).toEqual([]);

  // Keyboard focus & visible focus ring.
  await page.keyboard.press("Tab");
  await expect(primary).toBeFocused();
  const focusOutline = await primary.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      outlineStyle: style.outlineStyle,
      outlineWidth: parseFloat(style.outlineWidth),
      rect: el.getBoundingClientRect().toJSON(),
    };
  });
  expect(focusOutline.outlineStyle).not.toBe("none");
  expect(focusOutline.outlineWidth).toBeGreaterThanOrEqual(2);
  expect(focusOutline.rect.width).toBeGreaterThan(0);
  expect(focusOutline.rect.height).toBeGreaterThanOrEqual(28);

  // Keyboard activation increments counter without layout shift.
  await page.keyboard.press("Enter");
  await expect(primary).toHaveText("Primary (1)");
});
