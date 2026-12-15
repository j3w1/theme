import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

test(
  "J3Button tones and J3Provider pass axe contrast and compact-default layout checks",
  verification({
    component: "button",
    category: "axe",
    states: ["default", "disabled"],
    variants: ["default", "secondary", "tertiary", "destructive"],
    note: "Automated axe-core WCAG scan of J3Button tones inside J3Provider in Chromium only; covers the @j3w1/ui Vite harness and does not prove manual keyboard or screen-reader conformance.",
  }),
  async ({ page }) => {
    await page.goto("/tests/browser/harness.html");

    const provider = page.locator(".j3-provider");
    await expect(provider).toHaveAttribute("data-j3-selectable", "true");

    const primary = page.getByRole("button", { name: /^Primary/ });
    await expect(primary).toBeVisible();
    await expect(primary).toHaveAttribute("data-j3-selectable", "true");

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

    // Accessibility & contrast via axe-core in a real browser.
    const results = await new AxeBuilder({ page }).include("#app").analyze();
    expect(results.violations).toEqual([]);
  },
);

test(
  "J3Button enforces 1px dashed focus ring at -2px offset, keyboard activation, quiet clicks, and forced-colors Highlight",
  verification({
    component: "button",
    category: "keyboard",
    states: ["default", "focus-visible"],
    variants: ["default", "secondary", "tertiary", "destructive"],
    note: "Keyboard Tab focus ring geometry (1px dashed at -2px offset), tone-specific ring colours, quiet pointer click focus, Enter activation without layout shift, and forced-colors Highlight override in Chromium only; not a manual assistive-tech walk.",
  }),
  async ({ page }) => {
    await page.goto("/tests/browser/harness.html");

    const primary = page.getByRole("button", { name: /^Primary/ });
    const secondary = page.getByRole("button", { name: "Secondary" });
    await expect(primary).toBeVisible();

    const outlineOf = (locator) =>
      locator.evaluate((el) => {
        const style = getComputedStyle(el);
        return {
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          outlineOffset: style.outlineOffset,
          outlineColor: style.outlineColor,
          rect: el.getBoundingClientRect().toJSON(),
        };
      });

    // Pointer click activates without drawing a focus-visible ring.
    await primary.click();
    await expect(primary).toHaveText("Primary (1)");
    const afterClick = await outlineOf(primary);
    expect(afterClick.outlineStyle === "none" || afterClick.outlineWidth === "0px").toBe(true);

    // Reload to test fresh keyboard Tab navigation onto primary and secondary buttons.
    await page.goto("/tests/browser/harness.html");
    await page.keyboard.press("Tab");
    await expect(primary).toBeFocused();

    const primaryFocus = await outlineOf(primary);
    expect(primaryFocus.outlineStyle).toBe("dashed");
    expect(primaryFocus.outlineWidth).toBe("1px");
    expect(primaryFocus.outlineOffset).toBe("-2px");
    expect(primaryFocus.outlineColor).toBe("rgb(255, 162, 167)");

    // Keyboard activation increments counter without layout shift.
    await page.keyboard.press("Enter");
    await expect(primary).toHaveText("Primary (1)");
    const afterEnter = await outlineOf(primary);
    expect(afterEnter.rect.height).toBe(primaryFocus.rect.height);
    expect(afterEnter.rect.top).toBe(primaryFocus.rect.top);

    // Secondary button uses the standard focus ring tone (#e53935).
    await page.keyboard.press("Tab");
    await expect(secondary).toBeFocused();
    const secondaryFocus = await outlineOf(secondary);
    expect(secondaryFocus.outlineStyle).toBe("dashed");
    expect(secondaryFocus.outlineWidth).toBe("1px");
    expect(secondaryFocus.outlineOffset).toBe("-2px");
    expect(secondaryFocus.outlineColor).toBe("rgb(229, 57, 53)");

    // Forced-colors mode preserves 1px dashed -2px geometry and yields colour to Highlight.
    await page.emulateMedia({ forcedColors: "active" });
    const forcedFocus = await outlineOf(secondary);
    expect(forcedFocus.outlineStyle).toBe("dashed");
    expect(forcedFocus.outlineWidth).toBe("1px");
    expect(forcedFocus.outlineOffset).toBe("-2px");
    expect(forcedFocus.outlineColor).not.toBe("rgb(229, 57, 53)");
  },
);
