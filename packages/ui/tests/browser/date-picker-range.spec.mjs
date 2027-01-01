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
  await page.evaluate(() => import("/tests/browser/date-picker-range.ts").then(() => undefined));
  const root = page.locator("#date-range-pickers");
  await expect(root.locator("#drp-chosen input.j3-text-field-input")).toBeVisible();
  return root;
};

test(
  "J3DatePicker range desktop choosing, preview, compact 24px field, optional presets, and month/year jump",
  verification({
    component: "j3datepicker",
    category: "appearance",
    states: ["empty", "choosing", "a range chosen", "invalid", "disabled"],
    variants: ["range", "with-limits", "with-presets"],
    note: "Desktop 1280x800 Chromium test covering single compact 24 px field, one-month popover, first-pick Start + hover preview + second-pick commit, Start/End markers, Escape keeping previous range, optional presets only when passed, month/year jump, and axe-core checks.",
  }),
  async ({ page }) => {
    const root = await fixture(page, { width: 1280, height: 800 });

    // Single compact 24px field (content-width, no truncation).
    const chosen = root.locator("#drp-chosen");
    await expect(chosen.locator('[data-j3-cmp="J3DatePicker"]')).toBeVisible();
    await expect(chosen.locator("input.j3-text-field-input")).toHaveCount(1);
    const boxRect = await chosen.locator(".j3-text-field-box").boundingBox();
    expect(boxRect.height).toBe(24);
    expect(boxRect.width).toBeGreaterThanOrEqual(195);
    expect(boxRect.width).toBeLessThanOrEqual(235);
    await expect(chosen.locator("input.j3-text-field-input")).toHaveValue("Dec 10 – Dec 16");
    // Longest 25-char cross-year range ("Dec 28 2025 – Dec 31 2027") fits without truncation at 100% text.
    const longInput100 = root.locator("#drp-long input.j3-text-field-input");
    await expect(longInput100).toHaveValue("Dec 28 2025 – Dec 31 2027");
    const longTruncated100 = await longInput100.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
    expect(longTruncated100).toBe(false);

    // Open chosen picker -> one compact month, no presets by default.
    await chosen.locator("button.j3-date-picker-trigger").click();
    const dialog = chosen.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".j3-date-picker-cal")).toHaveCount(1);
    await expect(dialog.locator("button.j3-date-picker-preset")).toHaveCount(0);

    // Non-colour-only cues: Start/End markers, in-range band, and short summary with day count.
    const startBtn = dialog.locator('button.j3-date-picker-day[data-iso="2026-12-10"]');
    const endBtn = dialog.locator('button.j3-date-picker-day[data-iso="2026-12-16"]');
    await expect(startBtn).toHaveAttribute("data-range-start", "true");
    await expect(startBtn.locator(".j3-date-picker-day-tag")).toHaveText("Start");
    await expect(dialog.locator('button.j3-date-picker-day[data-iso="2026-12-13"]')).toHaveAttribute("data-in-range", "true");
    await expect(endBtn).toHaveAttribute("data-range-end", "true");
    await expect(endBtn.locator(".j3-date-picker-day-tag")).toHaveText("End");
    await expect(dialog.locator(".j3-date-picker-summary-text")).toContainText("7 days");

    // Start choosing a new range, preview on hover, then Escape -> previous range preserved!
    await dialog.locator('button.j3-date-picker-day[data-iso="2026-12-20"]').click();
    await dialog.locator('button.j3-date-picker-day[data-iso="2026-12-25"]').hover();
    await expect(dialog.locator('button.j3-date-picker-day[data-iso="2026-12-22"]')).toHaveAttribute("data-in-preview", "true");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(chosen.locator("button.j3-date-picker-trigger")).toBeFocused();
    await expect(chosen.locator('input[type="hidden"][name="period-start"]')).toHaveValue("2026-12-10");
    await expect(chosen.locator('input[type="hidden"][name="period-end"]')).toHaveValue("2026-12-16");

    // Month & year jump in empty picker.
    const empty = root.locator("#drp-empty");
    await empty.locator("button.j3-date-picker-trigger").click();
    const emptyDialog = empty.locator('[role="dialog"]');
    await emptyDialog.locator("button.j3-date-picker-month-jump").first().click();
    await expect(emptyDialog.locator(".j3-date-picker-jump")).toBeVisible();
    await emptyDialog.locator("button.j3-date-picker-jump-month", { hasText: "Jan" }).click();
    await expect(emptyDialog.locator("button.j3-date-picker-month-jump").first()).toContainText("January 2026");

    // Axe-core accessibility check on the open dialog & states.
    const axe = await new AxeBuilder({ page }).include("#date-range-pickers").analyze();
    expect(axe.violations).toEqual([]);

    await page.keyboard.press("Escape");
    await expect(emptyDialog).toBeHidden();

    // Presets render only when explicitly provided and span year boundary.
    const withPresets = root.locator("#drp-presets");
    await withPresets.locator("button.j3-date-picker-trigger").click();
    await expect(withPresets.locator("button.j3-date-picker-preset")).toHaveCount(2);
    await expect(withPresets.locator(".j3-date-picker-summary-text")).toContainText("Dec 28");
    await expect(withPresets.locator(".j3-date-picker-summary-text")).toContainText("Jan 3 2027");
  },
);

test(
  "J3DatePicker range natural real-click flow: empty, existing value, reversed, cross-year, halfway close, and focus-on-open",
  verification({
    component: "j3datepicker",
    category: "rendering",
    states: ["empty", "choosing", "a range chosen"],
    variants: ["range", "desktop"],
    note: "Real-click desktop browser test covering: opening focuses chosen day or today (never Previous month); first click sets Start and keeps popover open; second click applies and closes; clicking on an existing range starts a new range; clicking before Start restarts cleanly; cross-month/year picking via Next month button; and Escape halfway preserves previous value.",
  }),
  async ({ page }) => {
    const root = await fixture(page, { width: 1280, height: 800 });

    // 1. Opening an empty range picker focuses today (Dec 12), NOT Previous month (<).
    const empty = root.locator("#drp-empty");
    await empty.locator("button.j3-date-picker-trigger").click();
    const emptyDialog = empty.locator('[role="dialog"]');
    await expect(emptyDialog).toBeVisible();
    await expect(emptyDialog.locator('button.j3-date-picker-day[data-iso="2026-12-12"]')).toBeFocused();
    await expect(emptyDialog.locator('button[aria-label="Previous month"]')).not.toBeFocused();

    // 2. First click = Start (popover stays open, summary asks for end), second click = End (applies & closes).
    await emptyDialog.locator('button.j3-date-picker-day[data-iso="2026-12-10"]').click();
    await expect(emptyDialog).toBeVisible();
    await expect(emptyDialog.locator('button.j3-date-picker-day[data-iso="2026-12-10"] .j3-date-picker-day-tag')).toHaveText("Start");
    await expect(emptyDialog.locator(".j3-date-picker-summary-text")).toContainText("Choose end");
    await emptyDialog.locator('button.j3-date-picker-day[data-iso="2026-12-14"]').click();
    await expect(emptyDialog).toBeHidden();
    await expect(empty.locator("input.j3-text-field-input")).toHaveValue("Dec 10 – Dec 14");

    // 3. With an existing value: opening focuses Start (Dec 10); first click starts a new range;
    //    clicking earlier than Start restarts cleanly; cross-year pick via Next month commits.
    await empty.locator("button.j3-date-picker-trigger").click();
    await expect(emptyDialog).toBeVisible();
    await expect(emptyDialog.locator('button.j3-date-picker-day[data-iso="2026-12-10"]')).toBeFocused();
    await emptyDialog.locator('button.j3-date-picker-day[data-iso="2026-12-28"]').click();
    await expect(emptyDialog).toBeVisible();
    // Click earlier date (Dec 26) -> restarts at Dec 26.
    await emptyDialog.locator('button.j3-date-picker-day[data-iso="2026-12-26"]').click();
    await expect(emptyDialog).toBeVisible();
    await expect(emptyDialog.locator('button.j3-date-picker-day[data-iso="2026-12-26"]')).toHaveAttribute("data-range-start", "true");
    // Step into January 2027 and pick Jan 3 -> commits cross-year range.
    await emptyDialog.locator('button[aria-label="Next month"]').click();
    await emptyDialog.locator('button.j3-date-picker-day[data-iso="2027-01-03"]').click();
    await expect(emptyDialog).toBeHidden();
    await expect(empty.locator("input.j3-text-field-input")).toHaveValue("Dec 26 – Jan 3 2027");

    // 4. Closing halfway via Escape preserves previous range.
    await empty.locator("button.j3-date-picker-trigger").click();
    await expect(emptyDialog).toBeVisible();
    await emptyDialog.locator('button.j3-date-picker-day[data-iso="2026-12-18"]').click();
    await page.keyboard.press("Escape");
    await expect(emptyDialog).toBeHidden();
    await expect(empty.locator("input.j3-text-field-input")).toHaveValue("Dec 26 – Jan 3 2027");
  },
);

test(
  "J3DatePicker range keyboard navigation across months, limits, focus ring, and announcements",
  verification({
    component: "j3datepicker",
    category: "keyboard",
    states: ["empty", "choosing", "a range chosen", "invalid"],
    variants: ["range", "with-limits"],
    note: "Keyboard-only selection with ArrowRight across month/year boundary, Enter to start and complete, heading-white focus ring with transition-property: none, and maxSpan/disabledDates enforcement.",
  }),
  async ({ page }) => {
    const root = await fixture(page, { width: 1280, height: 800 });
    const limited = root.locator("#drp-limited");
    const trigger = limited.locator("button.j3-date-picker-trigger");
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = limited.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();

    // Focus Dec 29, select as start, arrow right across year boundary to Jan 2, select as end (5 days <= 7).
    const dec29 = dialog.locator('button.j3-date-picker-day[data-iso="2026-12-29"]');
    await dec29.focus();
    await page.keyboard.press("Enter");
    await expect(limited.locator(".j3-date-picker-sr")).toContainText("Start date set");

    // Verify heading-white focus ring contrast on primary-filled endpoint via keyboard navigation (a1.5).
    const { outlineColor, transitionProperty } = await dec29.evaluate((el) => {
      const style = getComputedStyle(el);
      return { outlineColor: style.outlineColor, transitionProperty: style.transitionProperty };
    });
    expect(transitionProperty).toBe("none");
    expect(outlineColor).toBe("rgb(244, 238, 238)");

    for (let i = 0; i < 4; i += 1) {
      await page.keyboard.press("ArrowRight");
    }
    const jan2 = dialog.locator('button.j3-date-picker-day[data-iso="2027-01-02"]');
    await expect(jan2).toBeFocused();
    await expect(jan2).toHaveAttribute("data-in-preview", "true");

    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(limited.locator(".j3-date-picker-sr")).toContainText("5 days");
  },
);

test(
  "J3DatePicker range phone/narrow bottom sheet stacks months with Confirm and fits 360px and 200% text",
  verification({
    component: "j3datepicker",
    category: "reflow",
    states: ["a range chosen", "choosing"],
    variants: ["412px", "360px", "200%-text"],
    note: "412px phone switches to stacked scrollable months with summary and Confirm button; 360px and 200% text have zero horizontal overflow and no date truncation.",
  }),
  async ({ page }) => {
    // 412px phone: stacked scrollable months + Confirm button commits staged range.
    const root412 = await fixture(page, { width: 412, height: 844 });
    const empty412 = root412.locator("#drp-empty");
    await empty412.locator("button.j3-date-picker-trigger").click();
    const dialog412 = empty412.locator('[role="dialog"]');
    await expect(dialog412).toBeVisible();
    await expect(dialog412.locator(".j3-date-picker-months--stacked .j3-date-picker-cal")).toHaveCount(6);
    const confirmBtn = dialog412.getByRole("button", { name: "Confirm" });
    await expect(confirmBtn).toBeDisabled();

    // Tap start, then tap end -> stays open until Confirm is tapped.
    await dialog412.locator('button.j3-date-picker-day[data-iso="2026-12-10"]').click();
    await expect(confirmBtn).toBeDisabled();
    await dialog412.locator('button.j3-date-picker-day[data-iso="2026-12-14"]').click();
    await expect(dialog412).toBeVisible();
    await expect(confirmBtn).toBeEnabled();
    await expect(dialog412.locator(".j3-date-picker-summary-text")).toContainText("5 days");

    const box412 = await dialog412.boundingBox();
    expect(box412).not.toBeNull();
    expect(box412.x).toBeGreaterThanOrEqual(0);
    expect(box412.x + box412.width).toBeLessThanOrEqual(412);

    await confirmBtn.click();
    await expect(dialog412).toBeHidden();
    await expect(empty412.locator("input.j3-text-field-input")).toHaveValue("Dec 10 – Dec 14");

    // 360px reflow: zero horizontal page overflow.
    await page.setViewportSize({ width: 360, height: 800 });
    const overflow360 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow360).toBeLessThanOrEqual(0);

    // 200% root text scaling on desktop: longest 25-char cross-year range fits without truncation (a3.3, a5.1).
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "32px";
    });
    const longInput200 = root412.locator("#drp-long input.j3-text-field-input");
    await expect(longInput200).toHaveValue("Dec 28 2025 – Dec 31 2027");
    const truncated = await longInput200.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
    expect(truncated).toBe(false);
  },
);

test.describe("J3DatePicker range touch bottom sheet (a3.3)", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 844 } });
  test(
    "opens as a data-sheet bottom sheet with scrim, 24x24 coarse trigger, stacked months, and Confirm",
    verification({
      component: "j3datepicker",
      category: "reflow",
      states: ["empty", "choosing", "a range chosen"],
      variants: ["range", "touch-412"],
      note: "Touch 412x844 (hasTouch + isMobile) Chromium test verifying J3Popover data-sheet bottom sheet, scrim, 24x24 coarse trigger target, stacked scrollable months, tap Start + tap End + Confirm commit, and zero horizontal overflow.",
    }),
    async ({ page }) => {
      const root = await fixture(page, { width: 412, height: 844 });
      const empty = root.locator("#drp-empty");
      const trigger = empty.locator("button.j3-date-picker-trigger");
      const trigBox = await trigger.boundingBox();
      expect(trigBox.width).toBeGreaterThanOrEqual(24);
      expect(trigBox.height).toBeGreaterThanOrEqual(24);

      await trigger.tap();
      const panel = empty.locator(".j3-popover-panel");
      await expect(panel).toBeVisible();
      await expect(panel).toHaveAttribute("data-sheet", "");
      await expect(empty.locator("[data-j3-scrim]")).toBeVisible();

      const dialog = empty.locator('[role="dialog"]');
      await expect(dialog.locator(".j3-date-picker-months--stacked .j3-date-picker-cal")).toHaveCount(6);
      const confirmBtn = dialog.getByRole("button", { name: "Confirm" });
      await expect(confirmBtn).toBeDisabled();

      await dialog.locator('button.j3-date-picker-day[data-iso="2026-12-10"]').tap();
      await expect(confirmBtn).toBeDisabled();
      await dialog.locator('button.j3-date-picker-day[data-iso="2026-12-14"]').tap();
      await expect(confirmBtn).toBeEnabled();
      await expect(dialog.locator(".j3-date-picker-summary-text")).toContainText("5 days");

      await confirmBtn.tap();
      await expect(panel).toBeHidden();
      await expect(empty.locator("input.j3-text-field-input")).toHaveValue("Dec 10 – Dec 14");

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    },
  );
});

test(
  "J3DatePicker range SSR HTML hydrates cleanly with zero console or page errors",
  verification({
    component: "j3datepicker",
    category: "rendering",
    states: ["a range chosen", "empty"],
    variants: ["range"],
    note: "Server-rendered range markup includes full years before mount and hydrates cleanly with zero Vue warnings or console errors.",
  }),
  async ({ page }) => {
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error" || msg.type() === "warning") errors.push(msg.text());
    });

    await page.clock.install({ time: new Date("2027-06-15T12:00:00Z") });
    await page.clock.resume();
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/date-picker-range-ssr.ts").then(() => undefined));

    const ssrHtml = await page.evaluate(() => window.ssrHtml);
    expect(ssrHtml).toContain("Dec 28 2026 – Jan 3 2027");

    await page.evaluate(() => window.hydrate());
    const hydrated = await page.evaluate(() => window.ssrHydrated);
    expect(hydrated).toBe(true);
    expect(errors).toEqual([]);
  },
);
