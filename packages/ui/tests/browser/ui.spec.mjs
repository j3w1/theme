import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

test(
  "J3Button tones and J3Provider pass axe contrast, compact-default layout, and selectable override checks",
  verification({
    component: "button",
    category: "axe",
    states: ["default", "disabled"],
    variants: ["default", "secondary", "tertiary", "destructive"],
    note: "Automated axe-core WCAG scan of J3Button tones inside J3Provider in Chromium only, plus compact-default layout and nested selectable=true inside selectable=false; does not prove manual keyboard or screen-reader conformance.",
  }),
  async ({ page }) => {
    await page.goto("/tests/browser/harness.html");

    const provider = page.locator(".j3-provider").first();
    await expect(provider).toHaveAttribute("data-j3-selectable", "true");

    const primary = page.getByRole("button", { name: /^Primary/ });
    await expect(primary).toBeVisible();
    await expect(primary).toHaveAttribute("data-j3-selectable", "false");

    const metrics = await primary.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        densityControlHeight: style.getPropertyValue("--density-control-height").trim(),
        rect: el.getBoundingClientRect().toJSON(),
      };
    });
    expect(metrics.densityControlHeight).toBe("24px");
    expect(metrics.rect.width).toBeGreaterThan(0);
    expect(metrics.rect.height).toBeGreaterThanOrEqual(24);

    // Explicit selectable=true inside a selectable=false parent must restore user-select: text.
    const locked = page.locator('[data-test="selectable-locked"]');
    const override = page.locator('[data-test="selectable-override"]');
    await expect(locked).toHaveAttribute("data-j3-selectable", "false");
    await expect(override).toHaveAttribute("data-j3-selectable", "true");
    const selectionStyles = await page.evaluate(() => ({
      locked: getComputedStyle(document.querySelector('[data-test="locked-text"]')).userSelect,
      override: getComputedStyle(document.querySelector('[data-test="override-text"]')).userSelect,
    }));
    expect(selectionStyles.locked).toBe("none");
    expect(selectionStyles.override).toBe("text");

    // Accessibility & contrast via axe-core in a real browser.
    const results = await new AxeBuilder({ page }).include("#app").analyze();
    expect(results.violations).toEqual([]);
  },
);
