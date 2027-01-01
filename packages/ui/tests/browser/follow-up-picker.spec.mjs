import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const FIXED_NOW = new Date("2026-01-01T10:30:00Z");

const fixture = async (page) => {
  await page.clock.install({ time: FIXED_NOW });
  await page.clock.resume();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/follow-up-picker.ts").then(() => undefined));
  const root = page.locator("#follow-up-pickers");
  await expect(root.locator("#fup-chosen button.j3-follow-up-picker-trigger")).toBeVisible();
  return root;
};

test(
  "J3FollowUpPicker quick choices, exact date and time, overdue, clear, time zones, boundaries and form submission",
  verification({
    component: "j3followuppicker",
    category: "rendering",
    states: ["empty", "quick choices open", "exact date and time", "chosen", "overdue"],
    variants: ["field", "button", "date-only"],
    note: "Verifies quick choices (Later today, Tomorrow, This weekend, Next week), exact date and time inside the same popover, overdue non-colour badge, Clear, late evening past choice handling, Friday/weekend, year boundary, Asia/Shanghai time zone, min/max/disabledDays, and named form submission.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    // Empty -> open quick choices -> pick Tomorrow
    const emptyTrigger = root.locator("#fup-empty button.j3-follow-up-picker-trigger");
    await expect(emptyTrigger).toContainText("Set follow-up");
    await emptyTrigger.click();
    const emptyDialog = root.locator('#fup-empty [role="dialog"]');
    await expect(emptyDialog).toBeVisible();
    const choices = emptyDialog.locator("button.j3-follow-up-picker-choice");
    await expect(choices).toHaveCount(4);
    await expect(choices.nth(0)).toContainText("Later today");
    await expect(choices.nth(0)).toContainText("Thu 1 Jan, 17:00");
    await expect(choices.nth(1)).toContainText("Tomorrow");
    await expect(choices.nth(1)).toContainText("Fri 2 Jan, 09:00");
    await expect(choices.nth(2)).toContainText("This weekend");
    await expect(choices.nth(2)).toContainText("Sat 3 Jan, 10:00");
    await expect(choices.nth(3)).toContainText("Next week");
    await expect(choices.nth(3)).toContainText("Mon 5 Jan, 09:00");

    await choices.nth(1).click();
    await expect(emptyDialog).toBeHidden();
    await expect(emptyTrigger).toContainText("Tomorrow 09:00, Fri 2 Jan");

    // Pick exact date and time in the same panel
    await emptyTrigger.click();
    await emptyDialog.locator("button.j3-follow-up-picker-custom-btn").click();
    await expect(emptyDialog.locator(".j3-follow-up-picker-cal")).toBeVisible();
    await emptyDialog.locator('button.j3-follow-up-picker-day[aria-label="2026-01-08"]').click();
    await emptyDialog.locator(".j3-follow-up-picker-time button.j3-time-picker-trigger").click();
    const nestedTimePanel = emptyDialog.locator(".j3-follow-up-picker-time .j3-popover-panel");
    await expect(nestedTimePanel).toBeVisible();
    await expect(nestedTimePanel).toHaveCSS("min-width", "176px");
    await emptyDialog.locator('.j3-follow-up-picker-time [role="option"]', { hasText: "14:30" }).click();
    await emptyDialog.locator(".j3-follow-up-picker-footer button", { hasText: "Set" }).click();
    await expect(emptyDialog).toBeHidden();
    await expect(emptyTrigger).toContainText("Thu 8 Jan, 14:30");

    // Clear removes the value
    await root.locator("#fup-empty button.j3-follow-up-picker-clear").click();
    await expect(emptyTrigger).toContainText("Set follow-up");

    // Overdue state has visible non-colour badge and data-overdue
    const overdueRoot = root.locator("#fup-overdue .j3-follow-up-picker");
    await expect(overdueRoot).toHaveAttribute("data-overdue", "true");
    await expect(overdueRoot.locator(".j3-follow-up-picker-overdue")).toContainText("Overdue");

    // Late evening disables Later today when pastChoices="disable"
    await root.locator("#fup-late button.j3-follow-up-picker-trigger").click();
    const lateChoices = root.locator("#fup-late button.j3-follow-up-picker-choice");
    await expect(lateChoices.nth(0)).toContainText("Later today");
    await expect(lateChoices.nth(0)).toBeDisabled();
    await page.keyboard.press("Escape");

    // Friday -> This weekend is Sat 3 Jan, Next week is Mon 5 Jan
    await root.locator("#fup-friday button.j3-follow-up-picker-trigger").click();
    const friChoices = root.locator("#fup-friday button.j3-follow-up-picker-choice");
    await expect(friChoices.nth(2)).toContainText("Sat 3 Jan");
    await expect(friChoices.nth(3)).toContainText("Mon 5 Jan");
    await page.keyboard.press("Escape");

    // Year boundary Dec 31 -> Tomorrow is Fri 1 Jan 2027
    await root.locator("#fup-year-end button.j3-follow-up-picker-trigger").click();
    await expect(root.locator("#fup-year-end button.j3-follow-up-picker-choice").nth(1)).toContainText("Fri 1 Jan 2027");
    await page.keyboard.press("Escape");

    // Asia/Shanghai time zone rollover: 2025-12-31T20:30:00Z = 2026-01-01 04:30 CST
    await root.locator("#fup-china button.j3-follow-up-picker-trigger").click();
    await expect(root.locator("#fup-china button.j3-follow-up-picker-choice").nth(0)).toContainText("Thu 1 Jan, 17:00");
    await page.keyboard.press("Escape");

    // Constrained min/max/disabledDays disables weekend days in calendar
    await root.locator("#fup-constrained button.j3-follow-up-picker-trigger").click();
    await root.locator("#fup-constrained button.j3-follow-up-picker-custom-btn").click();
    await expect(root.locator('#fup-constrained button.j3-follow-up-picker-day[aria-label="2026-01-01"]')).toBeDisabled();
    await expect(root.locator('#fup-constrained button.j3-follow-up-picker-day[aria-label="2026-01-03"]')).toBeDisabled();
    await expect(root.locator('#fup-constrained button.j3-follow-up-picker-day[aria-label="2026-01-05"]')).toBeEnabled();
    await page.keyboard.press("Escape");

    // Form submits named values
    await root.locator("#fup-submit").click();
    const submits = await page.evaluate(() => window.followUpFormSubmits);
    expect(submits[0]).toEqual({
      followUp: "2026-01-02T09:00",
      followUpDate: "2026-01-02",
      followUpTime: "09:00",
    });
  },
);

test(
  "J3FollowUpPicker keyboard navigation, Escape focus return and axe check",
  verification({
    component: "j3followuppicker",
    category: "keyboard",
    states: ["chosen", "quick choices open", "exact date and time"],
    variants: ["field"],
    note: "Verifies keyboard opening, arrow-key navigation in quick choices, Escape closing and returning focus to the trigger, and zero axe violations.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const trigger = root.locator("#fup-chosen button.j3-follow-up-picker-trigger");
    await trigger.focus();
    await page.keyboard.press("Enter");
    const panel = root.locator("#fup-chosen > .j3-follow-up-picker > .j3-popover > .j3-popover-panel");
    await expect(panel).toHaveAttribute("data-attach", "join");
    const dialog = root.locator('#fup-chosen [role="dialog"]');
    await expect(dialog).toBeVisible();

    // Roving tabindex: exactly one option has tabindex="0" and reopening focuses the selected option (Tomorrow)
    await expect(dialog.locator('button.j3-follow-up-picker-choice[tabindex="0"]')).toHaveCount(1);
    await expect(dialog.locator("button.j3-follow-up-picker-choice").nth(1)).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(dialog.locator("button.j3-follow-up-picker-choice").nth(2)).toBeFocused();

    const axe = await new AxeBuilder({ page }).include("#follow-up-pickers").analyze();
    expect(axe.violations).toEqual([]);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    // View switching keeps focus inside dialog and Escape returns focus even when all quick choices are disabled and min is next month
    const futureTrigger = root.locator("#fup-future-min button.j3-follow-up-picker-trigger");
    await futureTrigger.click();
    const futureDialog = root.locator('#fup-future-min [role="dialog"]');
    await expect(futureDialog).toBeVisible();
    await futureDialog.locator("button.j3-follow-up-picker-custom-btn").click();
    await expect(futureDialog.locator(".j3-follow-up-picker-month")).toHaveText("Feb 2026");
    await expect(futureDialog.locator('button.j3-follow-up-picker-day[aria-label="2026-02-05"]')).toBeFocused();
    await futureDialog.locator('button[aria-label="Back to quick choices"]').click();
    await expect(futureDialog.locator("button.j3-follow-up-picker-custom-btn")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(futureDialog).toBeHidden();
    await expect(futureTrigger).toBeFocused();
  },
);

test(
  "J3FollowUpPicker stays usable at 412 px, 768 px, desktop, touch sheet and doubled text (32 px root)",
  verification({
    component: "j3followuppicker",
    category: "reflow",
    states: ["empty", "quick choices open", "exact date and time", "chosen", "overdue"],
    variants: ["field", "button"],
    note: "Checks zero horizontal overflow and visible controls across desktop, 768 px and 412 px viewports and at 32 px root font size.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    for (const width of [1280, 768, 412]) {
      await page.setViewportSize({ width, height: 840 });
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "16px";
      });
      const overflow16 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow16).toBeLessThanOrEqual(1);

      // Doubled text (32 px root font)
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "32px";
      });
      const overflow32 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow32).toBeLessThanOrEqual(1);
      const trigger = root.locator("#fup-overdue button.j3-follow-up-picker-trigger");
      await trigger.click();
      const dialog = root.locator('#fup-overdue [role="dialog"]');
      await expect(dialog).toBeVisible();
      const dialogBox = await dialog.boundingBox();
      expect(dialogBox).not.toBeNull();
      expect(dialogBox.width).toBeLessThanOrEqual(width);
      await page.keyboard.press("Escape");
    }
  },
);

test(
  "J3FollowUpPicker touch coarse-pointer bottom sheet opens and picks cleanly",
  verification({
    component: "j3followuppicker",
    category: "enhancements",
    states: ["empty", "quick choices open"],
    variants: ["field"],
    note: "Verifies J3Popover bottom-sheet presentation on a coarse-pointer 412 px viewport.",
  }),
  async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 412, height: 840 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    try {
      const root = await fixture(page);
      const trigger = root.locator("#fup-empty button.j3-follow-up-picker-trigger");
      await trigger.tap();
      const panel = root.locator("#fup-empty .j3-popover-panel");
      await expect(panel).toBeVisible();
      await expect(panel).toHaveAttribute("data-sheet", "");
      await panel.locator("button.j3-follow-up-picker-choice").nth(0).tap();
      await expect(panel).toBeHidden();
      await expect(trigger).toContainText("Today 17:00, Thu 1 Jan");
    } finally {
      await context.close();
    }
  },
);

test(
  "J3FollowUpPicker SSR HTML hydrates cleanly without mismatches or console errors",
  verification({
    component: "j3followuppicker",
    category: "rendering",
    states: ["chosen", "empty"],
    variants: ["field"],
    note: "Renders J3FollowUpPicker with Vue server renderer (both explicit now and omitted live clock) and hydrates in Chromium with zero Vue warnings or errors.",
  }),
  async ({ page }) => {
    const errors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" || msg.type() === "warning") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(String(err)));

    await page.clock.install({ time: FIXED_NOW });
    await page.clock.resume();
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/follow-up-picker-ssr.ts").then(() => undefined));
    const ssrHtml = await page.evaluate(() => window.ssrHtml);
    expect(ssrHtml).toContain("Tomorrow 09:00, Fri 2 Jan");
    expect(ssrHtml).toContain("Fri 2 Jan 2026, 09:00");

    await page.evaluate(() => window.hydrate());
    const hydrated = await page.evaluate(() => window.ssrHydrated);
    expect(hydrated).toBe(true);
    expect(errors).toEqual([]);
  },
);
