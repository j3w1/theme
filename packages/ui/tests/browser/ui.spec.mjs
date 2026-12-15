import AxeBuilder from "@axe-core/playwright";
import { rgbCssToHex } from "../../../../scripts/lib/color.mjs";
import { contrastHex } from "../../../../scripts/lib/contrast.mjs";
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

test(
  "J3Button enforces 1px dashed focus ring at -2px offset, destructive active ring contrast, keyboard activation, quiet clicks, and forced-colors Highlight across all four variants",
  verification({
    component: "button",
    category: "keyboard",
    states: ["default", "focus-visible", "active"],
    variants: ["default", "secondary", "tertiary", "destructive"],
    note: "Keyboard Tab focus ring geometry (1px dashed at -2px offset) and tone-specific ring colours across all four button variants, quiet pointer click focus, Enter and Space activation without layout shift, unhovered keyboard Space active ring contrast (>=3:1) on destructive fill, and computed forced-colors Highlight override on all four variants in Chromium only; not a manual assistive-tech walk.",
  }),
  async ({ page }) => {
    await page.goto("/tests/browser/harness.html");

    const primary = page.getByRole("button", { name: /^Primary/ });
    const secondary = page.getByRole("button", { name: "Secondary" });
    const tertiary = page.getByRole("button", { name: "Tertiary" });
    const danger = page.getByRole("button", { name: /^Danger/ });
    await expect(primary).toBeVisible();

    const stateOf = (locator) =>
      locator.evaluate((el) => {
        const style = getComputedStyle(el);
        return {
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          outlineOffset: style.outlineOffset,
          outlineColor: style.outlineColor,
          backgroundColor: style.backgroundColor,
          active: el.matches(":active"),
          focusVisible: el.matches(":focus-visible"),
          hover: el.matches(":hover"),
          rect: el.getBoundingClientRect().toJSON(),
        };
      });

    // Pointer click activates without drawing a focus-visible ring.
    await primary.click();
    await expect(primary).toHaveText("Primary (1)");
    const afterClick = await stateOf(primary);
    expect(afterClick.outlineStyle === "none" || afterClick.outlineWidth === "0px").toBe(true);

    // Reload and move pointer to (0, 0) so no button is hovered during keyboard tests.
    await page.goto("/tests/browser/harness.html");
    await page.mouse.move(0, 0);

    // 1. Primary (default) variant: container ring (#ffa2a7) and Enter activation.
    await page.keyboard.press("Tab");
    await expect(primary).toBeFocused();
    const primaryFocus = await stateOf(primary);
    expect(primaryFocus.outlineStyle).toBe("dashed");
    expect(primaryFocus.outlineWidth).toBe("1px");
    expect(primaryFocus.outlineOffset).toBe("-2px");
    expect(primaryFocus.outlineColor).toBe("rgb(255, 162, 167)");

    await page.keyboard.press("Enter");
    await expect(primary).toHaveText("Primary (1)");
    const afterEnter = await stateOf(primary);
    expect(afterEnter.rect.height).toBe(primaryFocus.rect.height);
    expect(afterEnter.rect.top).toBe(primaryFocus.rect.top);

    // 2. Secondary variant: standard focus ring (#e53935).
    await page.keyboard.press("Tab");
    await expect(secondary).toBeFocused();
    const secondaryFocus = await stateOf(secondary);
    expect(secondaryFocus.outlineStyle).toBe("dashed");
    expect(secondaryFocus.outlineWidth).toBe("1px");
    expect(secondaryFocus.outlineOffset).toBe("-2px");
    expect(secondaryFocus.outlineColor).toBe("rgb(229, 57, 53)");

    // 3. Tertiary variant: standard focus ring (#e53935).
    await page.keyboard.press("Tab");
    await expect(tertiary).toBeFocused();
    const tertiaryFocus = await stateOf(tertiary);
    expect(tertiaryFocus.outlineStyle).toBe("dashed");
    expect(tertiaryFocus.outlineWidth).toBe("1px");
    expect(tertiaryFocus.outlineOffset).toBe("-2px");
    expect(tertiaryFocus.outlineColor).toBe("rgb(229, 57, 53)");

    // 4. Destructive (danger) variant: standard ring at rest, on-fill ring while pressed with Space.
    await page.keyboard.press("Tab");
    await expect(danger).toBeFocused();
    const dangerRest = await stateOf(danger);
    expect(dangerRest.outlineStyle).toBe("dashed");
    expect(dangerRest.outlineWidth).toBe("1px");
    expect(dangerRest.outlineOffset).toBe("-2px");
    expect(dangerRest.outlineColor).toBe("rgb(229, 57, 53)");
    expect(dangerRest.hover).toBe(false);

    // Press Space while focused and unhovered: destructive fill changes to pressed-bg (#ae1914)
    // and the focus ring must switch to the on-fill colour (#f9faf9) with >= 3:1 contrast.
    await page.keyboard.down("Space");
    const dangerActive = await stateOf(danger);
    expect(dangerActive.active).toBe(true);
    expect(dangerActive.focusVisible).toBe(true);
    expect(dangerActive.hover).toBe(false);
    expect(dangerActive.outlineStyle).toBe("dashed");
    expect(dangerActive.outlineWidth).toBe("1px");
    expect(dangerActive.outlineOffset).toBe("-2px");
    expect(dangerActive.backgroundColor).toBe("rgb(174, 25, 20)");
    expect(dangerActive.outlineColor).toBe("rgb(249, 250, 249)");
    const activeRingContrast = contrastHex(
      rgbCssToHex(dangerActive.outlineColor),
      rgbCssToHex(dangerActive.backgroundColor),
    );
    expect(activeRingContrast).toBeGreaterThanOrEqual(3);

    await page.keyboard.up("Space");
    await expect(danger).toHaveText("Danger (1)");

    // Forced-colors mode: resolve the real computed system Highlight and CanvasText colours
    // and verify all four variants keep 1px dashed -2px geometry and paint Highlight (not CanvasText).
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/tests/browser/harness.html");

    const systemColors = await page.evaluate(() => {
      const probe = (keyword) => {
        const el = document.createElement("button");
        el.style.outline = `1px dashed ${keyword}`;
        document.body.append(el);
        const color = getComputedStyle(el).outlineColor;
        el.remove();
        return color;
      };
      return { highlight: probe("Highlight"), canvasText: probe("CanvasText") };
    });
    expect(systemColors.highlight).not.toBe(systemColors.canvasText);

    for (const [label, locator] of [
      ["default", primary],
      ["secondary", secondary],
      ["tertiary", tertiary],
      ["destructive", danger],
    ]) {
      await page.keyboard.press("Tab");
      await expect(locator).toBeFocused();
      const forcedFocus = await stateOf(locator);
      expect(forcedFocus.outlineStyle, `${label} forced-colors outlineStyle`).toBe("dashed");
      expect(forcedFocus.outlineWidth, `${label} forced-colors outlineWidth`).toBe("1px");
      expect(forcedFocus.outlineOffset, `${label} forced-colors outlineOffset`).toBe("-2px");
      expect(forcedFocus.outlineColor, `${label} forced-colors outlineColor must equal Highlight`).toBe(
        systemColors.highlight,
      );
      expect(forcedFocus.outlineColor, `${label} forced-colors outlineColor must not equal CanvasText`).not.toBe(
        systemColors.canvasText,
      );
    }
  },
);
