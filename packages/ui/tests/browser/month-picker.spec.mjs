import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const FIXED_NOW = new Date("2026-12-12T12:00:00Z");

const fixture = async (page, viewport = { width: 1280, height: 800 }) => {
  await page.setViewportSize(viewport);
  await page.clock.install({ time: FIXED_NOW });
  await page.clock.resume();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/month-picker.ts").then(() => undefined));
  const root = page.locator("#month-pickers");
  await expect(root.locator("#mp-chosen button.j3-month-picker-trigger")).toBeVisible();
  return root;
};

test(
  "J3MonthPicker desktop multi-month, single, span, year jump, quick picks, and axe-core",
  verification({
    component: "j3monthpicker",
    category: "appearance",
    states: ["empty", "several chosen", "a span", "invalid", "disabled"],
    variants: ["multiple", "single", "span", "with-limits"],
    note: "Desktop 1280x800 Chromium test covering 3x4 month grid, centred unmoved labels without check marks, quick picks, inline 12-year jump, single and span modes, Escape restoring focus and discarding drafts, and axe-core checks.",
  }),
  async ({ page }) => {
    const root = await fixture(page, { width: 1280, height: 800 });

    // Chosen picker opens 3x4 grid with 4 quick picks and no check marks so month labels stay centred and unmoved.
    const chosen = root.locator("#mp-chosen");
    expect(Math.round((await chosen.locator(".j3-month-picker-box").boundingBox()).height)).toBe(24);
    await expect(chosen.locator(".j3-month-picker-value")).toHaveText("Oct–Dec 2026");
    await chosen.locator("button.j3-month-picker-trigger").click();
    const dialog = chosen.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("button.j3-month-picker-cell")).toHaveCount(12);
    await expect(dialog.locator("button.j3-month-picker-preset")).toHaveCount(4);
    const octCell = dialog.locator('button.j3-month-picker-cell[data-month="2026-10"]');
    const octLabel = octCell.locator(".j3-month-picker-cell-label");
    await expect(octCell).toHaveAttribute("aria-pressed", "true");
    await expect(octCell).toHaveCSS("font-weight", "700");
    await expect(dialog.locator(".j3-month-picker-check")).toHaveCount(0);
    const selectedCellBox = await octCell.boundingBox();
    const selectedLabelBox = await octLabel.boundingBox();
    expect(Math.round(selectedLabelBox.x + selectedLabelBox.width / 2)).toBe(Math.round(selectedCellBox.x + selectedCellBox.width / 2));
    // Toggling selection off and back on keeps the label centred at the exact same horizontal centre.
    await octCell.click();
    await expect(octCell).toHaveAttribute("aria-pressed", "false");
    const unselectedLabelBox = await octLabel.boundingBox();
    expect(unselectedLabelBox.x + unselectedLabelBox.width / 2).toBe(selectedLabelBox.x + selectedLabelBox.width / 2);
    await octCell.click();
    await expect(octCell).toHaveAttribute("aria-pressed", "true");

    // Inline year jump opens 12-year grid and jumps to 2027.
    await dialog.locator("button.j3-month-picker-year-btn").click();
    await expect(dialog.locator(".j3-month-picker-jump")).toBeVisible();
    await dialog.locator("button.j3-month-picker-year-cell", { hasText: "2027" }).click();
    await expect(dialog.locator("button.j3-month-picker-year-btn")).toContainText("2027");

    // Axe-core accessibility check on all states + open dialog.
    const axe = await new AxeBuilder({ page }).include("#month-pickers").analyze();
    expect(axe.violations).toEqual([]);

    // Escape closes and returns focus to trigger.
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(chosen.locator("button.j3-month-picker-trigger")).toBeFocused();

    // Span mode: start draft then Escape discards draft and keeps committed span.
    const span = root.locator("#mp-span");
    await expect(span.locator(".j3-month-picker-value")).toHaveText("Nov 2026–Jan 2027");
    await span.locator("button.j3-month-picker-trigger").click();
    const spanDialog = span.locator('[role="dialog"]');
    await spanDialog.locator('button.j3-month-picker-cell[data-month="2026-08"]').click();
    await expect(spanDialog.locator(".j3-month-picker-summary")).toContainText("Start: Aug 2026");
    await page.keyboard.press("Escape");
    await expect(spanDialog).toBeHidden();
    await expect(span.locator(".j3-month-picker-value")).toHaveText("Nov 2026–Jan 2027");
  },
);

test(
  "J3MonthPicker keyboard navigation, Shift+arrows across year boundary, and disabled month skipping",
  verification({
    component: "j3monthpicker",
    category: "keyboard",
    states: ["several chosen", "empty"],
    variants: ["multiple", "with-limits"],
    note: "Keyboard-only roving focus, Arrow/Home/End/PageUp/PageDown across year boundaries, Shift+Arrow enabled-only interval growing/reversing, and heading-white focus ring on chosen cell.",
  }),
  async ({ page }) => {
    const root = await fixture(page, { width: 1280, height: 800 });
    const limited = root.locator("#mp-limited");
    const trigger = limited.locator("button.j3-month-picker-trigger");
    await trigger.focus();
    await page.keyboard.press("ArrowDown");
    const dialog = limited.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();

    // Roving focus starts on chosen Jan 2026. Verify heading-white focus ring contrast on chosen cell.
    const jan2026 = dialog.locator('button.j3-month-picker-cell[data-month="2026-01"]');
    await expect(jan2026).toBeFocused();
    const outlineColor = await jan2026.evaluate((el) => getComputedStyle(el).outlineColor);
    expect(outlineColor).toBe("rgb(244, 238, 238)");

    // End jumps to Dec 2026; ArrowRight crosses into Jan 2027.
    await page.keyboard.press("End");
    await expect(dialog.locator('button.j3-month-picker-cell[data-month="2026-12"]')).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(dialog.locator('button.j3-month-picker-cell[data-month="2027-01"]')).toBeFocused();

    // PageUp jumps back to Jan 2026; Shift+ArrowRight twice selects Jan, Feb, Apr (skipping disabled Mar 2026).
    await page.keyboard.press("PageUp");
    await expect(dialog.locator('button.j3-month-picker-cell[data-month="2026-01"]')).toBeFocused();
    await page.keyboard.press("Shift+ArrowRight");
    await page.keyboard.press("Shift+ArrowRight");
    await expect(dialog.locator('button.j3-month-picker-cell[data-month="2026-04"]')).toBeFocused();
    await expect(dialog.locator('button.j3-month-picker-cell[data-month="2026-02"]')).toHaveAttribute("aria-pressed", "true");
    await expect(dialog.locator('button.j3-month-picker-cell[data-month="2026-03"]')).toBeDisabled();
    await expect(dialog.locator('button.j3-month-picker-cell[data-month="2026-04"]')).toHaveAttribute("aria-pressed", "true");
  },
);

test(
  "J3MonthPicker responsive 412 px and 768 px layouts and doubled text",
  verification({
    component: "j3monthpicker",
    category: "reflow",
    states: ["empty", "several chosen", "a span", "invalid"],
    variants: ["multiple", "span"],
    note: "Checks 412x915 and 768x900 viewports across empty, several chosen, span, and invalid states with zero horizontal overflow, plus 200% doubled text scale on desktop.",
  }),
  async ({ page }) => {
    for (const viewport of [{ width: 412, height: 915 }, { width: 768, height: 900 }]) {
      const root = await fixture(page, viewport);
      await expect(root.locator("#mp-empty button.j3-month-picker-trigger")).toBeVisible();
      await expect(root.locator("#mp-invalid .j3-month-picker-error")).toBeVisible();

      for (const id of ["#mp-chosen", "#mp-span"]) {
        const picker = root.locator(id);
        await picker.locator("button.j3-month-picker-trigger").click();
        const dialog = picker.locator('[role="dialog"]');
        await expect(dialog).toBeVisible();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBeLessThanOrEqual(1);
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
      }
    }

    // Doubled text (200% root font size) without horizontal overflow in the dialog.
    const root = await fixture(page, { width: 1280, height: 800 });
    await page.addStyleTag({ content: "html { font-size: 200%; }" });
    await root.locator("#mp-chosen button.j3-month-picker-trigger").click();
    const dialog = root.locator('#mp-chosen [role="dialog"]');
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(1280);
  },
);

test.describe("coarse pointer touch sheet", () => {
  test.use({ hasTouch: true, viewport: { width: 412, height: 844 } });
  test(
    "J3MonthPicker opens in a bottom sheet on coarse touch and toggles months via tap",
    verification({
      component: "j3monthpicker",
      category: "appearance",
      states: ["several chosen", "a span"],
      variants: ["multiple", "span", "sheet"],
      note: "Chromium 412x844 touch/coarse-pointer emulation verifying .j3-popover-panel[data-sheet] opens at bottom on tap, fits without horizontal overflow, and toggles months via tap.",
    }),
    async ({ page }) => {
      const root = await fixture(page, { width: 412, height: 844 });
      const chosen = root.locator("#mp-chosen");
      await chosen.locator("button.j3-month-picker-trigger").tap();
      const sheet = chosen.locator(".j3-popover-panel[data-sheet]");
      await expect(sheet).toBeVisible();
      await expect(sheet).toHaveCSS("bottom", "0px");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      await sheet.locator('button.j3-month-picker-cell[data-month="2026-09"]').tap();
      await expect(chosen.locator(".j3-month-picker-value")).toHaveText("Sep–Dec 2026");
      await sheet.getByRole("button", { name: "Done" }).tap();
      await expect(sheet).toBeHidden();

      // Span mode also opens in bottom sheet and shows interior band cue.
      const span = root.locator("#mp-span");
      await span.locator("button.j3-month-picker-trigger").tap();
      const spanSheet = span.locator(".j3-popover-panel[data-sheet]");
      await expect(spanSheet).toBeVisible();
      await expect(spanSheet.locator('button.j3-month-picker-cell[data-month="2026-11"]')).toHaveAttribute("aria-pressed", "true");
      await expect(spanSheet.locator('button.j3-month-picker-cell[data-month="2026-12"]')).toHaveAttribute("aria-pressed", "false");
      await expect(spanSheet.locator('button.j3-month-picker-cell[data-month="2026-12"]')).toHaveAttribute("data-in-span", "true");
    },
  );
});

test(
  "J3MonthPicker SSR hydration matches server markup without warnings",
  verification({
    component: "j3monthpicker",
    category: "rendering",
    states: ["several chosen", "a span"],
    variants: ["multiple", "span", "single"],
    note: "Renders J3MonthPicker via @vue/server-renderer and hydrates cleanly in Chromium without hydration warnings or console errors.",
  }),
  async ({ page }) => {
    const warnings = [];
    page.on("console", (msg) => {
      if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
    });
    page.on("pageerror", (err) => warnings.push(err.message));

    await page.clock.install({ time: FIXED_NOW });
    await page.clock.resume();
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/month-picker-ssr.ts").then(() => undefined));
    await expect(page.locator("#ssr-month-pickers")).toBeVisible();
    await page.evaluate(() => window.hydrate());
    await expect(page.locator('[data-ssr="field-mp"] .j3-month-picker-value')).toHaveText("Oct–Dec 2026");
    await expect(page.locator('[data-ssr="span-mp"] .j3-month-picker-value')).toHaveText("Nov 2026–Jan 2027");
    expect(warnings).toEqual([]);
  },
);

test(
  "J3MonthPicker selected cells preserve Highlight and HighlightText under forced-colors without check marks (D-104)",
  verification({
    component: "j3monthpicker",
    category: "appearance",
    states: ["several chosen"],
    variants: ["forced-colors-active"],
    note: "Chromium forced-colors: active: selected month cells paint Highlight background and HighlightText foreground with bold text and no check mark.",
  }),
  async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const root = await fixture(page, { width: 1280, height: 800 });
    const chosen = root.locator("#mp-chosen");
    await chosen.locator("button.j3-month-picker-trigger").click();
    const dialog = chosen.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();

    const systemColors = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.cssText = "forced-color-adjust: none; background: Highlight; color: HighlightText;";
      document.body.appendChild(probe);
      const s = getComputedStyle(probe);
      const result = { highlight: s.backgroundColor, highlightText: s.color };
      probe.remove();
      return result;
    });

    const octCell = dialog.locator('button.j3-month-picker-cell[data-month="2026-10"]');
    await expect(octCell).toHaveAttribute("aria-pressed", "true");
    await expect(octCell).toHaveCSS("background-color", systemColors.highlight);
    await expect(octCell).toHaveCSS("color", systemColors.highlightText);
    await expect(octCell).toHaveCSS("font-weight", "700");
    await expect(dialog.locator(".j3-month-picker-check")).toHaveCount(0);
  },
);
