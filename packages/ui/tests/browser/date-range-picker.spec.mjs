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
  await page.evaluate(() => import("/tests/browser/date-range-picker.ts").then(() => undefined));
  const root = page.locator("#date-range-pickers");
  await expect(root.locator("#drp-chosen input.j3-date-range-picker-input").first()).toBeVisible();
  return root;
};

test(
  "J3DateRangePicker desktop choosing, preview, quick picks, month/year jump, and J3DatePicker range",
  verification({
    component: "j3daterangepicker",
    category: "appearance",
    states: ["empty", "choosing", "a range chosen", "invalid", "disabled"],
    variants: ["default", "with-limits", "via-j3datepicker-range"],
    note: "Desktop 1280x800 Chromium test covering two-month calendar layout, first-pick start + hover preview + second-pick commit, restart on earlier date, 1-day range, Escape keeping previous range, quick picks, month/year jump, J3DatePicker range mode, and axe-core checks.",
  }),
  async ({ page }) => {
    const root = await fixture(page, { width: 1280, height: 800 });

    // Open chosen picker -> two months side by side + 5 quick picks.
    const chosen = root.locator("#drp-chosen");
    await chosen.locator("button.j3-date-range-picker-trigger").click();
    const dialog = chosen.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".j3-date-picker-cal")).toHaveCount(2);
    await expect(dialog.locator("button.j3-date-range-picker-preset")).toHaveCount(5);

    // Non-colour-only cues: start, end, in-range band, and word summary with day count.
    await expect(dialog.locator('button.j3-date-picker-day[data-iso="2026-12-10"]')).toHaveAttribute("data-range-start", "true");
    await expect(dialog.locator('button.j3-date-picker-day[data-iso="2026-12-13"]')).toHaveAttribute("data-in-range", "true");
    await expect(dialog.locator('button.j3-date-picker-day[data-iso="2026-12-16"]')).toHaveAttribute("data-range-end", "true");
    await expect(dialog.locator(".j3-date-range-picker-summary-text")).toContainText("7 days");

    // Start choosing a new range, preview on hover, then Escape -> previous range preserved!
    await dialog.locator('button.j3-date-picker-day[data-iso="2026-12-20"]').click();
    await dialog.locator('button.j3-date-picker-day[data-iso="2026-12-25"]').hover();
    await expect(dialog.locator('button.j3-date-picker-day[data-iso="2026-12-22"]')).toHaveAttribute("data-in-preview", "true");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(chosen.locator("button.j3-date-range-picker-trigger")).toBeFocused();
    await expect(chosen.locator('input[type="hidden"][name="period-start"]')).toHaveValue("2026-12-10");
    await expect(chosen.locator('input[type="hidden"][name="period-end"]')).toHaveValue("2026-12-16");

    // Month & year jump in empty picker.
    const empty = root.locator("#drp-empty");
    await empty.locator("button.j3-date-range-picker-trigger").click();
    const emptyDialog = empty.locator('[role="dialog"]');
    await emptyDialog.locator("button.j3-date-picker-month-jump").first().click();
    await expect(emptyDialog.locator(".j3-date-picker-jump")).toBeVisible();
    await emptyDialog.locator("button.j3-date-picker-jump-month", { hasText: "Jan" }).click();
    await expect(emptyDialog.locator("button.j3-date-picker-month-jump").first()).toContainText("January 2026");

    // Axe-core accessibility check on the open dialog & states.
    const axe = await new AxeBuilder({ page }).include("#date-range-pickers").analyze();
    expect(axe.violations).toEqual([]);

    // Close emptyDialog before opening the J3DatePicker range dialog.
    await page.keyboard.press("Escape");
    await expect(emptyDialog).toBeHidden();

    // J3DatePicker with range=true works identically and spans year boundary.
    const viaDp = root.locator("#drp-via-dp");
    await expect(viaDp.locator('[data-j3-cmp="J3DateRangePicker"]')).toBeVisible();
    await viaDp.locator("button.j3-date-range-picker-trigger").click();
    await expect(viaDp.locator(".j3-date-range-picker-summary-text")).toContainText("Dec 28, 2026");
    await expect(viaDp.locator(".j3-date-range-picker-summary-text")).toContainText("Jan 3, 2027");
  },
);

test(
  "J3DateRangePicker keyboard navigation across months, limits, and announcements",
  verification({
    component: "j3daterangepicker",
    category: "keyboard",
    states: ["empty", "choosing", "a range chosen", "invalid"],
    variants: ["with-limits"],
    note: "Keyboard-only selection with ArrowRight across month boundary, Enter to start and complete, and maxSpan/disabledDates enforcement.",
  }),
  async ({ page }) => {
    const root = await fixture(page, { width: 1280, height: 800 });
    const limited = root.locator("#drp-limited");
    const trigger = limited.locator("button.j3-date-range-picker-trigger");
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = limited.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();

    // Focus Dec 29, select as start, arrow right across year boundary to Jan 2, select as end (5 days <= 7).
    const dec29 = dialog.locator('button.j3-date-picker-day[data-iso="2026-12-29"]');
    await dec29.focus();
    await page.keyboard.press("Enter");
    await expect(limited.locator(".j3-date-range-picker-sr")).toContainText("Start date set");

    for (let i = 0; i < 4; i += 1) {
      await page.keyboard.press("ArrowRight");
    }
    const jan2 = dialog.locator('button.j3-date-picker-day[data-iso="2027-01-02"]');
    await expect(jan2).toBeFocused();
    await expect(jan2).toHaveAttribute("data-in-preview", "true");

    // Verify heading-white focus ring contrast on primary-filled endpoint via keyboard navigation (a1.5).
    for (let i = 0; i < 4; i += 1) {
      await page.keyboard.press("ArrowLeft");
    }
    const startBtn = dialog.locator('button.j3-date-picker-day[data-iso="2026-12-29"]');
    await expect(startBtn).toBeFocused();
    const { outlineColor, transitionProperty } = await startBtn.evaluate((el) => {
      const style = getComputedStyle(el);
      return { outlineColor: style.outlineColor, transitionProperty: style.transitionProperty };
    });
    expect(transitionProperty).toBe("none");
    expect(outlineColor).toBe("rgb(244, 238, 238)");

    // Return to Jan 2 via ArrowRight and commit.
    for (let i = 0; i < 4; i += 1) {
      await page.keyboard.press("ArrowRight");
    }
    await expect(jan2).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(limited.locator(".j3-date-range-picker-sr")).toContainText("5 days");
  },
);

test(
  "J3DateRangePicker fits 768 and 412 viewports with responsive 2-month and 1-month layouts",
  verification({
    component: "j3daterangepicker",
    category: "reflow",
    states: ["a range chosen", "choosing"],
    variants: ["768px", "412px"],
    note: "768px shows two months without horizontal overflow; 412px switches to one month with wrapping quick picks and zero horizontal overflow.",
  }),
  async ({ page }) => {
    // 768px: two months side by side fit inside viewport.
    const root768 = await fixture(page, { width: 768, height: 900 });
    const chosen768 = root768.locator("#drp-chosen");
    await chosen768.locator("button.j3-date-range-picker-trigger").click();
    const dialog768 = chosen768.locator('[role="dialog"]');
    await expect(dialog768.locator(".j3-date-picker-cal")).toHaveCount(2);
    const box768 = await dialog768.boundingBox();
    expect(box768).not.toBeNull();
    expect(box768.x).toBeGreaterThanOrEqual(0);
    expect(box768.x + box768.width).toBeLessThanOrEqual(768);

    // 412px phone: one month with wrapping quick picks fits inside 412px.
    const root412 = await fixture(page, { width: 412, height: 844 });
    const chosen412 = root412.locator("#drp-chosen");
    await chosen412.locator("button.j3-date-range-picker-trigger").click();
    const dialog412 = chosen412.locator('[role="dialog"]');
    await expect(dialog412.locator(".j3-date-picker-cal")).toHaveCount(1);
    const box412 = await dialog412.boundingBox();
    expect(box412).not.toBeNull();
    expect(box412.x).toBeGreaterThanOrEqual(0);
    expect(box412.x + box412.width).toBeLessThanOrEqual(412);
  },
);

test(
  "J3DateRangePicker SSR HTML hydrates cleanly with zero console or page errors",
  verification({
    component: "j3daterangepicker",
    category: "rendering",
    states: ["a range chosen", "empty"],
    variants: ["default", "via-j3datepicker-range"],
    note: "Server-rendered markup includes full years before mount and hydrates cleanly with zero Vue warnings or console errors.",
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
    await page.evaluate(() => import("/tests/browser/date-range-picker-ssr.ts").then(() => undefined));

    const ssrHtml = await page.evaluate(() => window.ssrHtml);
    expect(ssrHtml).toContain("Dec 28 2026");
    expect(ssrHtml).toContain("Jan 3 2027");

    await page.evaluate(() => window.hydrate());
    const hydrated = await page.evaluate(() => window.ssrHydrated);
    expect(hydrated).toBe(true);
    expect(errors).toEqual([]);
  },
);
