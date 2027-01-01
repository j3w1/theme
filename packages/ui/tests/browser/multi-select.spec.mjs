import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/multi-select.ts").then(() => undefined));
  const root = page.locator("#multi-select-harness");
  await expect(root.locator("#ms-list .j3-list-ms-row").first()).toBeVisible();
  return root;
};

test("Standard multi-select desktop flow: idle, hover, selecting, Shift+click & Shift+Space range, Escape/Done, and live count", verification({
  component: "j3list",
  category: "keyboard",
  states: ["idle", "hover", "selecting", "shift-range", "escape-exit"],
  variants: ["desktop-fine-pointer"],
  note: "Chromium desktop: checkboxes hidden at rest, revealed on row hover/focus, selection mode on first tick, Shift+click and Shift+Space range skipping disabled rows, Escape/Done exit, polite aria-live count.",
}), async ({ page }) => {
  const root = await fixture(page);
  const list = root.locator("#ms-list");
  const rows = list.locator(".j3-list-ms-row");
  const checks = list.locator(".j3-list-ms-check");

  // Idle: checkboxes hidden at rest, no selection bar.
  await page.mouse.move(0, 0);
  await expect(checks.nth(0)).toHaveCSS("opacity", "0");
  await expect(list.locator(".j3-ms-bar")).toHaveCount(0);

  // Hover reveals only the hovered row's checkbox.
  await rows.nth(0).hover();
  await expect(checks.nth(0)).toHaveCSS("opacity", "1");
  await expect(checks.nth(1)).toHaveCSS("opacity", "0");

  // First tick enters selection mode: all checkboxes show, bar shows count, live region announces.
  await checks.nth(0).locator("button.j3-checkbox-control").click();
  await expect(list.locator(".j3-ms-bar-count")).toHaveText("1 selected");
  await expect(checks.nth(1)).toHaveCSS("opacity", "1");
  await expect(list.locator(".j3-ms-sr")).toHaveText("1 selected");

  // Shift+click on row 4 (index 3) selects range 0..3 skipping disabled index 2.
  await checks.nth(3).locator("button.j3-checkbox-control").click({ modifiers: ["Shift"] });
  await expect(list.locator(".j3-ms-bar-count")).toHaveText("3 selected");
  await expect(checks.nth(0).locator("button.j3-checkbox-control")).toHaveAttribute("aria-checked", "true");
  await expect(checks.nth(1).locator("button.j3-checkbox-control")).toHaveAttribute("aria-checked", "true");
  await expect(checks.nth(2).locator("button.j3-checkbox-control")).toHaveAttribute("aria-checked", "false");
  await expect(checks.nth(3).locator("button.j3-checkbox-control")).toHaveAttribute("aria-checked", "true");

  // Shift+Space on checkbox 5 (index 4) extends range by keyboard.
  await checks.nth(4).locator("button.j3-checkbox-control").focus();
  await page.keyboard.press("Shift+Space");
  await expect(list.locator(".j3-ms-bar-count")).toHaveText("4 selected");
  await expect(checks.nth(4).locator("button.j3-checkbox-control")).toHaveAttribute("aria-checked", "true");

  // Escape exits selection mode and announces clearance.
  await page.keyboard.press("Escape");
  await expect(list.locator(".j3-ms-bar")).toHaveCount(0);
  await expect(list.locator(".j3-ms-sr")).toHaveText("Selection cleared");
  await page.mouse.move(0, 0);
  await expect(checks.nth(0)).toHaveCSS("opacity", "0");
});

test("Filtered Select all and pruning hidden selected rows in J3DataTable", verification({
  component: "j3datatable",
  category: "rendering",
  states: ["filtered-select-all", "prune-hidden-rows"],
  variants: ["default"],
  note: "Chromium: Select all targets only filtered rows, and narrowing the filter removes hidden rows from selection.",
}), async ({ page }) => {
  const root = await fixture(page);
  const dt = root.locator("#ms-dt");
  const filter = dt.locator(".j3-search-field input");

  // Filter to "South" (3 rows: Lima, Cusco, Tacna).
  await filter.fill("South");
  await expect(dt.locator("tbody tr")).toHaveCount(3);

  // Select all selects only the 3 filtered rows.
  await dt.locator("thead button.j3-checkbox-control").click();
  await expect(dt.locator(".j3-data-table-bulk-count")).toHaveText("3 selected items");

  // Narrow filter to "Lima": hidden selected rows (Cusco, Tacna) are pruned automatically.
  await filter.fill("Lima");
  await expect(dt.locator("tbody tr")).toHaveCount(1);
  await expect(dt.locator(".j3-data-table-bulk-count")).toHaveText("1 selected item");
});

test("J3VirtualList preserves ticks and Shift ranges across off-DOM rows", verification({
  component: "j3virtuallist",
  category: "rendering",
  states: ["virtual-shift-range", "off-dom-retention"],
  variants: ["default"],
  note: "Chromium: ticking row 1, scrolling to row 50, and Shift+clicking row 50 selects all 50 rows including rows not in the DOM.",
}), async ({ page }) => {
  const root = await fixture(page);
  const vl = root.locator("#ms-vl");
  const vp = vl.locator(".j3-scroll-area-viewport");

  await vl.locator('[aria-posinset="1"] button.j3-checkbox-control').click();
  await expect(vl.locator(".j3-ms-bar-count")).toHaveText("1 selected");

  await vp.evaluate((el) => {
    el.scrollTop = 45 * 26;
    el.dispatchEvent(new Event("scroll"));
  });
  const row50 = vl.locator('[aria-posinset="50"]');
  await expect(row50).toBeVisible();
  await row50.locator("button.j3-checkbox-control").click({ modifiers: ["Shift"] });
  await expect(vl.locator(".j3-ms-bar-count")).toHaveText("50 selected");
});

test("Touch phone viewport: checkboxes hidden at rest, long press starts selection mode and ticks row", verification({
  component: "j3list",
  category: "rendering",
  states: ["touch-idle", "touch-long-press", "touch-selecting"],
  variants: ["phone-412"],
  note: "Chromium touch context (412x915): checkboxes stay hidden at rest on touch, and a 550 ms touch long press enters selection mode and reveals all checkboxes.",
}), async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    const root = await fixture(page);
    const list = root.locator("#ms-list");
    const row0 = list.locator(".j3-list-ms-row").first();
    const checks = list.locator(".j3-list-ms-check");

    await expect(checks.nth(0)).toHaveCSS("opacity", "0");
    await expect(checks.nth(1)).toHaveCSS("opacity", "0");

    // Dispatch a touch pointerdown, wait past the 520 ms hold threshold, then pointerup.
    await row0.evaluate((el) => {
      el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1, pointerType: "touch", isPrimary: true, button: 0, clientX: 40, clientY: 40 }));
    });
    await page.waitForTimeout(580);
    await row0.evaluate((el) => {
      el.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1, pointerType: "touch", isPrimary: true, button: 0, clientX: 40, clientY: 40 }));
    });

    await expect(list.locator(".j3-ms-bar-count")).toHaveText("1 selected");
    await expect(checks.nth(0)).toHaveCSS("opacity", "1");
    await expect(checks.nth(1)).toHaveCSS("opacity", "1");
  } finally {
    await context.close();
  }
});

test("Label-less J3Checkbox draws no focus frame on plain mouse press and draws a flush box frame (no second outer square) on keyboard Tab", verification({
  component: "j3checkbox",
  category: "keyboard",
  states: ["bare-mouse-press", "bare-keyboard-focus-visible"],
  variants: ["label-less"],
  note: "Chromium: a plain mouse click on a label-less J3Checkbox draws neither outer outline nor box-shadow focus frame; keyboard Tab draws a flush box-shadow directly on .j3-checkbox-box with outlineStyle none on .j3-checkbox-control.",
}), async ({ page }) => {
  const root = await fixture(page);
  const bare = root.locator("#ms-bare-check-box .j3-checkbox");
  const control = bare.locator("button.j3-checkbox-control");
  const box = bare.locator(".j3-checkbox-box");

  await expect(bare).toHaveClass(/j3-checkbox--bare/);

  // Plain mouse click must not draw a focus frame.
  await control.click();
  await expect(control).toHaveAttribute("aria-checked", "true");
  const afterMouse = await control.evaluate((el) => {
    const b = el.querySelector(".j3-checkbox-box");
    return {
      outlineStyle: getComputedStyle(el).outlineStyle,
      boxShadow: b ? getComputedStyle(b).boxShadow : "none",
      focusVisible: el.matches(":focus-visible"),
    };
  });
  expect(afterMouse.focusVisible).toBe(false);
  expect(afterMouse.outlineStyle).toBe("none");
  expect(afterMouse.boxShadow).toBe("none");

  // Keyboard Tab triggers :focus-visible with flush box-shadow on .j3-checkbox-box and no outer second-square outline.
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(control).toBeFocused();
  const afterKeyboard = await control.evaluate((el) => {
    const b = el.querySelector(".j3-checkbox-box");
    return {
      outlineStyle: getComputedStyle(el).outlineStyle,
      boxShadow: b ? getComputedStyle(b).boxShadow : "none",
      focusVisible: el.matches(":focus-visible"),
    };
  });
  expect(afterKeyboard.focusVisible).toBe(true);
  expect(afterKeyboard.outlineStyle).toBe("none");
  expect(afterKeyboard.boxShadow).not.toBe("none");
});

test("Flat J3SidebarNav item with icon uses icon gap token while plain item keeps 0px column-gap", verification({
  component: "j3sidebarnav",
  category: "rendering",
  states: ["flat-with-icon", "flat-plain"],
  variants: ["default"],
  note: "Chromium: a flat J3SidebarNav item with a leading J3Icon has 8px column-gap (--v5-size-space-8) so the icon never touches its label; a plain flat item without an icon keeps 0px.",
}), async ({ page }) => {
  const root = await fixture(page);
  const items = root.locator("#ms-sidebar-gap-box .j3-sidebar-nav > .j3-sidebar-nav-item");
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toHaveCSS("column-gap", "8px");
  await expect(items.nth(1)).toHaveCSS("column-gap", "0px");
});
