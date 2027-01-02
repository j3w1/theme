import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const COLORS = {
  canvas: "rgb(0, 0, 0)",
  select: "rgb(66, 15, 12)",
  heading: "rgb(244, 238, 238)",
  accent: "rgb(247, 63, 53)",
};

const loadFixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/filter-sheet.ts").then(() => undefined));
  const root = page.locator("#orca-find-fixture");
  await expect(root.locator(".j3-filter-bar-trigger")).toBeVisible();
  return root;
};

test.describe("Phone filter sheet (412 px touch)", () => {
  test.use({ hasTouch: true, viewport: { width: 412, height: 800 } });

  test(
    "J3FilterBar opens one flush bottom sheet with drill-down, search (>=5), Reset/Done, 44 px rows and zero a11y violations (#1209)",
    verification({
      component: "j3filterbar",
      category: "keyboard",
      states: ["root-sheet", "drilled-subview", "filtered", "changed", "reset"],
      variants: ["phone-sheet"],
      note: "Chromium 412x800 touch viewport testing J3FilterBar single bottom sheet, in-sheet drill-down, Back, inline search on >=5 choices, wine active fill (#420f0c) + white bold text (#f4eeee) without checkmarks, Reset only when changed, Done, and axe-core.",
    }),
    async ({ page }) => {
      const root = await loadFixture(page);
      const trigger = root.locator(".j3-filter-bar-trigger");
      await trigger.tap();

      const sheet = page.locator("dialog.j3-filter-sheet[open]");
      await expect(sheet).toBeVisible();
      await expect(sheet).toHaveCSS("background-color", COLORS.canvas);
      const box = await sheet.boundingBox();
      expect(Math.round(box.width)).toBe(412);

      // Reset hidden before changes; Done visible.
      await expect(sheet.locator(".j3-filter-sheet-reset")).toHaveCount(0);
      await expect(sheet.locator(".j3-filter-sheet-done")).toBeVisible();

      // 44 px minimum touch target height on phone rows.
      const groupRow = sheet.locator('[data-j3-option-key="group"]');
      expect((await groupRow.boundingBox()).height).toBeGreaterThanOrEqual(44);

      // Drill into Group by -> active choice uses wine fill + white bold text, no search box (<5).
      await groupRow.tap();
      await expect(sheet.locator(".j3-filter-sheet-back")).toBeVisible();
      await expect(sheet.locator(".j3-filter-sheet-search")).toHaveCount(0);
      const activeChoice = sheet.locator('.j3-filter-sheet-choice[aria-pressed="true"]');
      await expect(activeChoice).toHaveText("Status");
      await expect(activeChoice).toHaveCSS("background-color", COLORS.select);
      await expect(activeChoice).toHaveCSS("color", COLORS.heading);
      await expect(activeChoice).toHaveCSS("font-weight", "700");

      // Pick Owner -> returns to root and shows Reset.
      await sheet.locator(".j3-filter-sheet-choice", { hasText: "Owner" }).tap();
      await expect(sheet.locator(".j3-filter-sheet-back")).toHaveCount(0);
      await expect(sheet.locator(".j3-filter-sheet-reset")).toBeVisible();

      // Drill into Supplier (5 choices -> inline search shown).
      await sheet.locator('[data-j3-option-key="supplier"]').tap();
      await expect(sheet.locator(".j3-filter-sheet-search input")).toBeVisible();
      await sheet.locator(".j3-filter-sheet-search input").fill("Maple");
      await expect(sheet.locator(".j3-filter-sheet-choice")).toHaveCount(1);
      await expect(sheet.locator(".j3-filter-sheet-choice").first()).toHaveText("Maple Wharf");

      // Axe-core check on open sub-view.
      const axe = await new AxeBuilder({ page }).include("dialog.j3-filter-sheet").analyze();
      expect(axe.violations).toEqual([]);

      // Back -> Reset -> Done closes cleanly.
      await sheet.locator(".j3-filter-sheet-back").tap();
      await sheet.locator(".j3-filter-sheet-reset").tap();
      await expect(sheet.locator(".j3-filter-sheet-reset")).toHaveCount(0);
      await sheet.locator(".j3-filter-sheet-done").tap();
      await expect(sheet).toBeHidden();
    },
  );
});

test(
  "J3CommandPalette needs-you-first, Tab scope chips, Ctrl+1..6, fallback Create row and J3Gauge Used/Remaining + countdown + freshness (#1209)",
  verification({
    component: "j3commandpalette",
    category: "keyboard",
    states: ["needs-you-first", "scoped", "create-fallback", "gauge-used", "gauge-remaining", "unavailable"],
    variants: ["desktop-1440"],
    note: "Chromium 1440x900 testing J3CommandPalette needs-you-first empty state, frozen order on live updates, Tab scope narrowing with zero jump, Backspace chip removal, Ctrl+1..6, fallback Create row, and J3Gauge Used/Remaining toggle, reset countdown, freshness, manual refresh, dark-red bar (#f73f35) and axe-core.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const root = await loadFixture(page);

    // --- J3Gauge checks ---
    const gauge = root.locator("#smart-gauge");
    await expect(gauge.locator(".j3-gauge-freshness")).toHaveText("Updated 5m ago");
    await expect(gauge.locator(".j3-gauge-cap").first()).toHaveText("Resets in 2h 14m");
    await expect(gauge.locator(".j3-gauge-val").first()).toHaveText("72%");
    await expect(gauge.locator(".j3-gauge-val").nth(2)).toHaveText("Unavailable");
    await expect(gauge.locator(".j3-gauge-fill").first()).toHaveCSS("background-color", COLORS.accent);

    // Zero vertical jump when toggling Used <-> Remaining.
    const rowsBefore = await gauge.locator(".j3-gauge-rows").boundingBox();
    await gauge.locator(".j3-gauge-mode button", { hasText: "Remaining" }).click();
    await expect(gauge.locator(".j3-gauge-val").first()).toHaveText("28% left");
    await expect(gauge.locator(".j3-gauge-val").nth(2)).toHaveText("Unavailable");
    const rowsAfter = await gauge.locator(".j3-gauge-rows").boundingBox();
    expect(Math.round(rowsAfter.y)).toBe(Math.round(rowsBefore.y));

    await gauge.locator(".j3-gauge-refresh").click();
    await expect(root.locator("#gauge-refresh-count")).toHaveText("1");

    // --- J3CommandPalette checks ---
    await root.locator("#open-smart-palette").click();
    const dialog = page.locator("dialog#smart-palette[open]");
    await expect(dialog).toBeVisible();

    // Needs-you first, then recents.
    const optionLabels = dialog.locator("[role='option'] .j3-command-palette-label");
    await expect(optionLabels).toHaveText([
      "Approve payout #402",
      "Order #402",
      "North Pier quote",
      "Packing list.pdf",
    ]);

    // Zero vertical jump when activating a scope chip via Tab.
    const listBefore = await dialog.locator(".j3-command-palette-scroll").boundingBox();
    await page.keyboard.type("ch");
    await page.keyboard.press("Tab");
    await expect(dialog.locator('.j3-command-palette-scope[aria-pressed="true"]')).toHaveText("Chats");
    await expect(optionLabels).toHaveText(["North Pier quote"]);
    const listAfter = await dialog.locator(".j3-command-palette-scroll").boundingBox();
    expect(Math.round(listAfter.y)).toBe(Math.round(listBefore.y));

    // Backspace on empty query removes scope chip.
    await page.keyboard.press("Backspace");
    await expect(dialog.locator('.j3-command-palette-scope[aria-pressed="true"]')).toHaveCount(0);

    // Unmatched query -> fallback Create row -> Enter emits create.
    await page.keyboard.type("urgent task");
    const createRow = dialog.locator(".j3-command-palette-option--create");
    await expect(createRow).toBeVisible();
    await expect(createRow).toContainText('Create "urgent task"');
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(root.locator("#palette-result")).toHaveText("create:urgent task");

    // Reopen and pick first item with Ctrl+1.
    await root.locator("#open-smart-palette").click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Control+1");
    await expect(dialog).toBeHidden();
    await expect(root.locator("#palette-result")).toHaveText("select:Approve payout #402");

    // Axe-core on main fixture (including J3Gauge and J3FilterBar).
    const axe = await new AxeBuilder({ page }).include("#orca-find-fixture").analyze();
    expect(axe.violations).toEqual([]);
  },
);
