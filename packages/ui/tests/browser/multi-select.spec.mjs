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

  // First tick enters selection mode: all checkboxes show, bar shows Select all + count, live region announces.
  await checks.nth(0).locator("button.j3-checkbox-control").click();
  await expect(list.locator(".j3-ms-bar-all")).toBeVisible();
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
  note: "Chromium: a plain mouse click on a label-less J3Checkbox draws no focus outline; keyboard Tab draws a 1px solid outline inset -4px flush on the 16px box (#e53935 unchecked, #f4eeee checked/mixed) with no second outer square.",
}), async ({ page }) => {
  const root = await fixture(page);
  const bare = root.locator("#ms-bare-check-box .j3-checkbox");
  const control = bare.locator("button.j3-checkbox-control");

  await expect(bare).toHaveClass(/j3-checkbox--bare/);

  // Plain mouse click must not draw a focus frame.
  await control.click();
  await expect(control).toHaveAttribute("aria-checked", "true");
  const afterMouse = await control.evaluate((el) => ({
    outlineStyle: getComputedStyle(el).outlineStyle,
    focusVisible: el.matches(":focus-visible"),
  }));
  expect(afterMouse.focusVisible).toBe(false);
  expect(afterMouse.outlineStyle).toBe("none");

  // Keyboard Tab on unchecked bare checkbox draws 1 px focus-red ring flush on the 16 px box (not clipped).
  await root.locator("#ms-before-bare").focus();
  await page.keyboard.press("Tab");
  await expect(control).toBeFocused();
  const focusColors = await control.evaluate((el) => {
    const probe = (token) => {
      const i = el.ownerDocument.body.appendChild(document.createElement("i"));
      i.style.color = `var(${token})`;
      const c = getComputedStyle(i).color;
      i.remove();
      return c;
    };
    return { focus: probe("--color-v5-focus"), heading: probe("--color-v5-heading") };
  });

  // Toggle back to unchecked via Space to verify unchecked bare focus colour (#e53935).
  await page.keyboard.press("Space");
  await expect(control).toHaveAttribute("aria-checked", "false");
  const uncheckedFocus = await control.evaluate((el) => {
    const s = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const boxRect = el.querySelector(".j3-checkbox-box").getBoundingClientRect();
    return {
      outlineStyle: s.outlineStyle,
      outlineWidth: s.outlineWidth,
      outlineOffset: s.outlineOffset,
      outlineColor: s.outlineColor,
      focusVisible: el.matches(":focus-visible"),
      fitsInsideControl: boxRect.left >= rect.left && boxRect.right <= rect.right && boxRect.top >= rect.top && boxRect.bottom <= rect.bottom,
    };
  });
  expect(uncheckedFocus.focusVisible).toBe(true);
  expect(uncheckedFocus.outlineStyle).toBe("solid");
  expect(uncheckedFocus.outlineWidth).toBe("1px");
  expect(uncheckedFocus.outlineOffset).toBe("-4px");
  expect(uncheckedFocus.outlineColor).toBe(focusColors.focus);
  expect(uncheckedFocus.fitsInsideControl).toBe(true);

  // Toggle to checked via Space to verify checked bare focus colour (#f4eeee heading white on primary fill).
  await page.keyboard.press("Space");
  await expect(control).toHaveAttribute("aria-checked", "true");
  const checkedFocus = await control.evaluate((el) => {
    const s = getComputedStyle(el);
    return { outlineStyle: s.outlineStyle, outlineOffset: s.outlineOffset, outlineColor: s.outlineColor };
  });
  expect(checkedFocus.outlineStyle).toBe("solid");
  expect(checkedFocus.outlineOffset).toBe("-4px");
  expect(checkedFocus.outlineColor).toBe(focusColors.heading);
});

test("Flat J3SidebarNav item with icon uses icon gap token while plain item keeps 0px column-gap", verification({
  component: "j3sidebarnav",
  category: "rendering",
  states: ["flat-with-icon", "flat-plain"],
  variants: ["default"],
  note: "Chromium: a flat J3SidebarNav item with a leading J3Icon has 8px column-gap (--v5-size-control-icon-gap) so the icon never touches its label; a plain flat item without an icon keeps 0px.",
}), async ({ page }) => {
  const root = await fixture(page);
  const items = root.locator("#ms-sidebar-gap-box .j3-sidebar-nav > .j3-sidebar-nav-item");
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toHaveCSS("column-gap", "8px");
  await expect(items.nth(1)).toHaveCSS("column-gap", "0px");
});

test("Multi-select regressions: interactive J3List row toggle, J3DocumentGallery Shift+Space and touch hold, J3Table bar outside scroll, J3DataTable zero-count exit", verification({
  component: "j3list",
  category: "keyboard",
  states: ["selecting", "range", "empty-selection-mode"],
  variants: ["interactive", "gallery", "table-shell", "data-table"],
  note: "Chromium: clicking an interactive J3List row body in selection mode toggles selection without firing activate; J3DocumentGallery supports Shift+Space range and touch long-press without immediate deselect; standalone J3Table renders J3SelectionBar outside .j3-table-wrap with no thead checkbox at rest; J3DataTable keeps bulk bar visible when unticking the last row until Clear selection exits.",
}), async ({ page }) => {
  const root = await fixture(page);

  // 1. Interactive J3List: clicking row body in selection mode toggles without firing activate; valid list/listitem ARIA.
  const iList = root.locator("#ms-list-interactive");
  await expect(iList.locator('[role="list"] > [role="listitem"]').first()).not.toHaveAttribute("aria-selected");
  await iList.locator('.j3-list-ms-check button[role="checkbox"]').nth(0).click();
  await expect(iList.locator(".j3-ms-bar-count")).toHaveText("1 selected");
  await iList.locator(".j3-list-ms-row").nth(1).locator(".j3-row-action").click();
  await expect(iList.locator(".j3-ms-bar-count")).toHaveText("2 selected");
  await expect(root.locator("#ms-list-activations")).toHaveText("0");

  // 2. J3DocumentGallery: Shift+Space on card checkbox selects contiguous range; touch long-press + click stays selected.
  const gallery = root.locator("#ms-gallery");
  const gBoxes = gallery.locator('.j3-doc-card-check button[role="checkbox"]');
  await gBoxes.nth(0).click();
  await expect(gallery.locator(".j3-doc-gallery-bulk > span")).toHaveText("1 selected");
  await gBoxes.nth(2).focus();
  await page.keyboard.press("Shift+Space");
  await expect(gallery.locator(".j3-doc-gallery-bulk > span")).toHaveText("3 selected");
  await gallery.locator(".j3-doc-gallery-clear").click();
  await expect(gallery.locator(".j3-doc-gallery-bulk")).toHaveCount(0);

  const gCard0 = gallery.locator(".j3-doc-card").first();
  await gCard0.evaluate((el) => {
    el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 2, pointerType: "touch", isPrimary: true, button: 0, clientX: 30, clientY: 30 }));
  });
  await page.waitForTimeout(580);
  await gCard0.evaluate((el) => {
    el.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 2, pointerType: "touch", isPrimary: true, button: 0, clientX: 30, clientY: 30 }));
    el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
  });
  await expect(gallery.locator(".j3-doc-gallery-bulk > span")).toHaveText("1 selected");
  await gallery.locator(".j3-doc-gallery-clear").click();

  // 3. Standalone J3Table: J3SelectionBar sits outside .j3-table-wrap scroll container and thead has no checkbox at rest.
  const tableShell = root.locator("#ms-table");
  await expect(tableShell.locator("thead button[role='checkbox']")).toHaveCount(0);
  await tableShell.locator("tbody button[role='checkbox']").nth(0).click();
  await expect(tableShell.locator(":scope > .j3-ms-bar .j3-ms-bar-count")).toHaveText("1 selected");
  await expect(tableShell.locator(".j3-table-wrap .j3-ms-bar")).toHaveCount(0);

  // 4. J3DataTable: unticking the last row keeps bulk bar visible until Clear selection exits selection mode.
  const dt = root.locator("#ms-dt");
  const dtBox0 = dt.locator("tbody button[role='checkbox']").nth(0);
  await dtBox0.click();
  await expect(dt.locator(".j3-data-table-bulk")).toBeVisible();
  await dtBox0.click();
  await expect(dt.locator(".j3-data-table-bulk")).toBeVisible();
  await dt.locator(".j3-data-table-bulk-clear").click();
  await expect(dt.locator(".j3-data-table-bulk")).toHaveCount(0);
});

test("0px shift: showing or hiding multi-select checkboxes moves no content horizontally across all 7 listing components (mouse, keyboard, selection mode)", verification({
  component: "j3list",
  category: "rendering",
  states: ["rest", "hover", "focus", "selecting"],
  variants: ["list", "table", "data-table", "virtual-list", "file-browser", "message-list", "document-gallery"],
  note: "Chromium: exact getBoundingClientRect().x equality before and after mouse hover, checkbox keyboard focus, selection mode entry, and exit across J3List, J3Table, J3DataTable (with ID text), J3VirtualList, J3FileBrowser, J3MessageList, and J3DocumentGallery (with thumbnails).",
}), async ({ page }) => {
  const root = await fixture(page);
  const measureX = (loc) => loc.evaluate((el) => el.getBoundingClientRect().x);

  const cases = [
    {
      name: "J3List",
      row: root.locator("#ms-list .j3-list-ms-row").nth(0),
      checkbox: root.locator('#ms-list .j3-list-ms-check button[role="checkbox"]').nth(0),
      content: root.locator("#ms-list .j3-list-ms-row").nth(0).locator(".j3-row-content"),
      exit: () => root.locator("#ms-list .j3-ms-bar-done").click(),
    },
    {
      name: "J3Table",
      row: root.locator("#ms-table tbody tr").nth(0),
      checkbox: root.locator('#ms-table tbody button[role="checkbox"]').nth(0),
      content: root.locator("#ms-table tbody tr").nth(0).locator("td").nth(1),
      exit: () => root.locator("#ms-table .j3-ms-bar-done").click(),
    },
    {
      name: "J3DataTable (with ID column)",
      row: root.locator("#ms-dt tbody tr").nth(0),
      checkbox: root.locator('#ms-dt tbody button[role="checkbox"]').nth(0),
      content: root.locator("#ms-dt tbody tr").nth(0).locator("td").nth(1),
      exit: () => root.locator("#ms-dt .j3-data-table-bulk-clear").click(),
    },
    {
      name: "J3VirtualList",
      row: root.locator("#ms-vl .j3-virtual-list-row").nth(0),
      checkbox: root.locator('#ms-vl .j3-virtual-list-check button[role="checkbox"]').nth(0),
      content: root.locator("#ms-vl .j3-virtual-list-row").nth(0).locator(".j3-vl-text"),
      exit: () => root.locator("#ms-vl .j3-ms-bar-done").click(),
    },
    {
      name: "J3FileBrowser",
      row: root.locator("#ms-fb .j3-ex-row").nth(0),
      checkbox: root.locator('#ms-fb .j3-ex-ms-check button[role="checkbox"]').nth(0),
      content: root.locator("#ms-fb .j3-ex-row").nth(0).locator(".j3-ex-ellipsis").first(),
      exit: () => root.locator("#ms-fb .j3-ms-bar-done").click(),
    },
    {
      name: "J3MessageList",
      row: root.locator("#ms-msg .j3-message-list-slot").nth(0),
      checkbox: root.locator('#ms-msg .j3-message-list-slot button[role="checkbox"]').nth(0),
      content: root.locator("#ms-msg .j3-message-list-slot").nth(0).locator(".j3-message-bubble"),
      exit: () => root.locator("#ms-msg .j3-ms-bar-done").click(),
    },
    {
      name: "J3DocumentGallery (thumbnail + title)",
      row: root.locator("#ms-gallery .j3-doc-card").nth(0),
      checkbox: root.locator('#ms-gallery .j3-doc-card-check button[role="checkbox"]').nth(0),
      content: root.locator("#ms-gallery .j3-doc-card").nth(0).locator(".j3-doc-card-thumb"),
      exit: () => root.locator("#ms-gallery .j3-doc-gallery-clear").click(),
    },
  ];

  for (const c of cases) {
    const restX = await measureX(c.content);

    // Mouse hover reveals checkbox with 0px content shift.
    await c.row.hover();
    expect(await measureX(c.content), `${c.name}: hover x`).toBe(restX);

    // Keyboard focus on checkbox reveals it with 0px content shift.
    await c.checkbox.focus();
    expect(await measureX(c.content), `${c.name}: focus x`).toBe(restX);

    // Entering selection mode reveals all checkboxes with 0px content shift.
    await c.checkbox.click();
    expect(await measureX(c.content), `${c.name}: selecting x`).toBe(restX);

    // Exiting selection mode hides checkboxes with 0px content shift.
    await c.exit();
    await page.mouse.move(0, 0);
    expect(await measureX(c.content), `${c.name}: after exit x`).toBe(restX);
  }
});

test("0px shift on touch (coarse pointer): J3Table stack card mode, J3List, J3DataTable, and J3DocumentGallery move 0px on long-press and selection mode", verification({
  component: "j3table",
  category: "rendering",
  states: ["rest", "long-press", "selecting"],
  variants: ["coarse-pointer", "stack-card", "thumbnail"],
  note: "Chromium coarse-pointer 390x844: exact getBoundingClientRect().x equality before and after touch long-press selection mode entry and exit on J3Table stack card mode, J3List, J3DataTable, and J3DocumentGallery.",
}), async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    const root = await fixture(page);
    const measureX = (loc) => loc.evaluate((el) => el.getBoundingClientRect().x);

    const touchCases = [
      {
        name: "J3Table stack card",
        target: root.locator("#ms-table tbody tr").nth(0),
        content: root.locator("#ms-table tbody tr").nth(0).locator("td").nth(1),
        exit: () => root.locator("#ms-table .j3-ms-bar-done").click(),
      },
      {
        name: "J3List touch",
        target: root.locator("#ms-list .j3-list-ms-row").nth(0),
        content: root.locator("#ms-list .j3-list-ms-row").nth(0).locator(".j3-row-content"),
        exit: () => root.locator("#ms-list .j3-ms-bar-done").click(),
      },
      {
        name: "J3DataTable touch",
        target: root.locator("#ms-dt tbody tr").nth(0),
        content: root.locator("#ms-dt tbody tr").nth(0).locator("td").nth(1),
        exit: () => root.locator("#ms-dt .j3-data-table-bulk-clear").click(),
      },
      {
        name: "J3DocumentGallery touch thumbnail",
        target: root.locator("#ms-gallery .j3-doc-card").nth(0),
        content: root.locator("#ms-gallery .j3-doc-card").nth(0).locator(".j3-doc-card-thumb"),
        exit: () => root.locator("#ms-gallery .j3-doc-gallery-clear").click(),
      },
    ];

    for (const tc of touchCases) {
      const restX = await measureX(tc.content);
      await tc.target.evaluate((el) => {
        el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 9, pointerType: "touch", isPrimary: true, button: 0, clientX: 30, clientY: 30 }));
      });
      await page.waitForTimeout(580);
      await tc.target.evaluate((el) => {
        el.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 9, pointerType: "touch", isPrimary: true, button: 0, clientX: 30, clientY: 30 }));
      });
      expect(await measureX(tc.content), `${tc.name}: selecting x`).toBe(restX);
      await tc.exit();
      expect(await measureX(tc.content), `${tc.name}: after exit x`).toBe(restX);
    }
  } finally {
    await context.close();
  }
});

test("0px vertical and horizontal movement: entering and exiting selection mode moves no content across all 7 listing components and J3List #toolbar at 1440px and 412px", verification({
  component: "j3list",
  category: "rendering",
  states: ["rest", "selecting", "exit"],
  variants: ["1440px", "412px", "toolbar-replace", "wrapped-actions"],
  note: "Chromium 1440x900 and 412x915: exact getBoundingClientRect() x and y equality before, during, and after selection mode across J3List (standalone and #toolbar with wrapping actions), J3Table, J3DataTable, J3VirtualList, J3FileBrowser, J3MessageList, and J3DocumentGallery; also asserts exact toolbar-replacement top and height at 1440px.",
}), async ({ browser }) => {
  const measurePos = (loc) => loc.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x + window.scrollX, y: r.y + window.scrollY };
  });
  const measureBox = (loc) => loc.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { top: r.top + window.scrollY, height: r.height };
  });

  for (const viewport of [{ width: 1440, height: 900 }, { width: 412, height: 915 }]) {
    const context = await browser.newContext({ viewport });
    try {
      const page = await context.newPage();
      const root = await fixture(page);

      const cases = [
        {
          name: "J3List standalone",
          checkbox: root.locator('#ms-list .j3-list-ms-check button[role="checkbox"]').nth(0),
          content: root.locator("#ms-list .j3-list-ms-row").nth(0).locator(".j3-row-content"),
          exit: () => root.locator("#ms-list .j3-ms-bar-done").click(),
        },
        {
          name: "J3List #toolbar",
          checkbox: root.locator('#ms-list-toolbar .j3-list-ms-check button[role="checkbox"]').nth(0),
          content: root.locator("#ms-list-toolbar .j3-list-ms-row").nth(0).locator(".j3-row-content"),
          toolbar: root.locator("#ms-list-toolbar .j3-list-toolbar"),
          bar: root.locator("#ms-list-toolbar .j3-ms-bar"),
          exit: () => root.locator("#ms-list-toolbar .j3-ms-bar-done").click(),
        },
        {
          name: "J3Table",
          checkbox: root.locator('#ms-table tbody button[role="checkbox"]').nth(0),
          content: root.locator("#ms-table tbody tr").nth(0).locator("td").nth(1),
          exit: () => root.locator("#ms-table .j3-ms-bar-done").click(),
        },
        {
          name: "J3DataTable",
          checkbox: root.locator('#ms-dt tbody button[role="checkbox"]').nth(0),
          content: root.locator("#ms-dt tbody tr").nth(0).locator("td").nth(1),
          exit: () => root.locator("#ms-dt .j3-data-table-bulk-clear").click(),
        },
        {
          name: "J3VirtualList",
          checkbox: root.locator('#ms-vl .j3-virtual-list-check button[role="checkbox"]').nth(0),
          content: root.locator("#ms-vl .j3-virtual-list-row").nth(0).locator(".j3-vl-text"),
          exit: () => root.locator("#ms-vl .j3-ms-bar-done").click(),
        },
        {
          name: "J3FileBrowser",
          checkbox: root.locator('#ms-fb .j3-ex-ms-check button[role="checkbox"]').nth(0),
          content: root.locator("#ms-fb .j3-ex-row").nth(0).locator(".j3-ex-ellipsis").first(),
          toolbar: root.locator("#ms-fb .j3-ex-strip"),
          bar: root.locator("#ms-fb .j3-ms-bar"),
          exit: () => root.locator("#ms-fb .j3-ms-bar-done").click(),
        },
        {
          name: "J3MessageList",
          checkbox: root.locator('#ms-msg .j3-message-list-slot button[role="checkbox"]').nth(0),
          content: root.locator("#ms-msg .j3-message-list-slot").nth(0).locator(".j3-message-bubble"),
          exit: () => root.locator("#ms-msg .j3-ms-bar-done").click(),
        },
        {
          name: "J3DocumentGallery",
          checkbox: root.locator('#ms-gallery .j3-doc-card-check button[role="checkbox"]').nth(0),
          content: root.locator("#ms-gallery .j3-doc-card").nth(0).locator(".j3-doc-card-thumb"),
          toolbar: root.locator("#ms-gallery .j3-doc-gallery-toolbar"),
          bar: root.locator("#ms-gallery .j3-doc-gallery-bulk"),
          exit: () => root.locator("#ms-gallery .j3-doc-gallery-clear").click(),
        },
      ];

      for (const c of cases) {
        await c.content.scrollIntoViewIfNeeded();
        const before = await measurePos(c.content);
        const toolbarBox = c.toolbar ? await measureBox(c.toolbar) : null;

        await c.checkbox.click();
        const during = await measurePos(c.content);
        expect(during, `${c.name} @ ${viewport.width}px: during selection`).toEqual(before);

        if (toolbarBox && c.bar && viewport.width >= 1440) {
          const barBox = await measureBox(c.bar);
          expect(barBox.top, `${c.name} @ ${viewport.width}px: bar top matches toolbar`).toBe(toolbarBox.top);
          expect(barBox.height, `${c.name} @ ${viewport.width}px: bar height matches toolbar`).toBe(toolbarBox.height);
        }

        await c.exit();
        const after = await measurePos(c.content);
        expect(after, `${c.name} @ ${viewport.width}px: after exit`).toEqual(before);
      }
    } finally {
      await context.close();
    }
  }
});
