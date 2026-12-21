import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/tables.ts").then(() => undefined));
  const root = page.locator("#tables-harness");
  await expect(root.locator("#table-static-host table.j3-table")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) => locator.evaluate((el, properties) => {
  const style = getComputedStyle(el);
  return Object.fromEntries(properties.map((name) => [name, style.getPropertyValue(name)]));
}, properties);

const resolvedColor = (page, expr) => page.evaluate((value) => {
  const host = document.querySelector(".j3-provider") ?? document.body;
  const probe = document.createElement("span");
  probe.style.backgroundColor = value;
  host.appendChild(probe);
  const out = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return out;
}, expr);

test("J3Table, J3DataTable and J3FilterBar match v1.38 final cascade tokens, zebra stripes and A31 no-hover on disabled rows", verification({
  component: "j3table",
  category: "appearance",
  states: ["static", "zebra", "selected", "hover", "disabled", "skeleton", "error"],
  variants: ["table", "datatable", "filterbar"],
  note: "Chromium computed styles for J3Table (static rows with zero hover fill, caption-tone headers, structure header rule, hairline dividers under 6 rows, zebra stripes from 6 rows, neutral money kinds), J3DataTable (hover fill on enabled rows, selected fill, A31 disabled row keeping rest look under pointer, sortable headers, pagination) and J3FilterBar; inventory C3 rows 12-14.",
}), async ({ page }) => {
  const root = await fixture(page);

  const canvas = await resolvedColor(page, "var(--color-v5-canvas)");
  const text = await resolvedColor(page, "var(--color-v5-text)");
  const subtle = await resolvedColor(page, "var(--color-v5-subtle)");
  const structure = await resolvedColor(page, "var(--color-v5-structure)");
  const hairline = await resolvedColor(page, "var(--color-v5-hairline)");
  const zebra = await resolvedColor(page, "var(--color-v5-zebra)");
  const hover = await resolvedColor(page, "var(--color-v5-hover)");
  const heading = await resolvedColor(page, "var(--color-v5-heading)");
  const selected = await resolvedColor(page, "var(--color-v5-selected)");

  // Static J3Table typography, alignment, header rule and hairline row dividers (< 6 rows).
  const staticTable = root.locator("#table-static-host table.j3-table");
  expect(await styleOf(staticTable, ["font-size", "line-height", "color", "border-collapse"])).toEqual({
    "font-size": "11.5px",
    "line-height": "17.25px",
    color: text,
    "border-collapse": "separate",
  });
  await expect(staticTable.locator("thead th").first()).toHaveCSS("color", subtle);
  await expect(staticTable.locator("thead th.j3-table-numeric")).toHaveCSS("text-align", "end");
  expect(await staticTable.locator("thead > tr").evaluate((el) => getComputedStyle(el, "::after").backgroundColor)).toBe(structure);
  expect(await staticTable.locator("tbody:not(.j3-table-column-set) > tr").first().evaluate((el) => getComputedStyle(el, "::after").backgroundColor)).toBe(hairline);

  // Static J3Table rows NEVER lift on pointer hover (verified on every cell).
  const staticRow = staticTable.locator("tbody:not(.j3-table-column-set) > tr").nth(1);
  const staticCellRest = await staticRow.locator("td").evaluateAll((cells) =>
    cells.map((el) => ({ bg: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color })),
  );
  await staticRow.hover();
  const staticCellHovered = await staticRow.locator("td").evaluateAll((cells) =>
    cells.map((el) => ({ bg: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color })),
  );
  expect(staticCellHovered).toEqual(staticCellRest);

  // Zebra stripes appear from 6 body rows, and an even selected row wins over zebra on both row and sticky first cell.
  const zebraTable = root.locator("#table-zebra-host table.j3-table");
  await expect(zebraTable.locator("tbody > tr").nth(1)).toHaveCSS("background-color", zebra);
  await expect(zebraTable.locator("tbody > tr").nth(1).locator("td").first()).toHaveCSS("background-color", zebra);
  const evenSelectedRow = zebraTable.locator("tbody > tr").nth(3);
  await expect(evenSelectedRow).toHaveAttribute("aria-selected", "true");
  await expect(evenSelectedRow).toHaveCSS("background-color", selected);
  await expect(evenSelectedRow.locator("td").first()).toHaveCSS("background-color", selected);

  // Disabled row nested J3Money does not compound opacity below 38 % (a2.19).
  await expect(root.locator('#table-money-host tbody tr[aria-disabled="true"] .j3-money')).toHaveCSS("opacity", "1");

  // J3Table empty and loading skeleton match v1.38 computed values directly (Analyst A113 / A47.2 / A53 route;
  // v1.38 #examples .table-states sits inside a 240 px docs grid with sibling cross-stretch).
  const line = await resolvedColor(page, "var(--color-v5-line)");
  const skeletonFill = await resolvedColor(page, "var(--color-v5-skeleton)");
  const emptyTable = root.locator("#table-empty-host table.j3-table");
  await expect(emptyTable.locator("tbody td")).toHaveText("No rows to display.");
  expect(await styleOf(emptyTable.locator("tbody td"), ["padding-top", "padding-right", "padding-bottom", "padding-left", "font-size", "line-height", "color"])).toEqual({
    "padding-top": "6px",
    "padding-right": "12px",
    "padding-bottom": "6px",
    "padding-left": "12px",
    "font-size": "11.5px",
    "line-height": "17.25px",
    color: text,
  });

  const skeleton = root.locator("#table-skeleton-host .j3-table-skeleton");
  await expect(skeleton).toHaveAttribute("role", "status");
  expect(await styleOf(skeleton, [
    "display",
    "padding-top",
    "padding-right",
    "padding-bottom",
    "padding-left",
    "row-gap",
    "column-gap",
    "border-top-width",
    "border-top-style",
    "border-top-color",
    "font-size",
  ])).toEqual({
    display: "grid",
    "padding-top": "10px",
    "padding-right": "12px",
    "padding-bottom": "10px",
    "padding-left": "12px",
    "row-gap": "12px",
    "column-gap": "16px",
    "border-top-width": "1px",
    "border-top-style": "solid",
    "border-top-color": line,
    "font-size": "13px",
  });
  await expect(skeleton.locator(".j3-table-skeleton-cell")).toHaveCount(8);
  expect(await styleOf(skeleton.locator(".j3-table-skeleton-cell").first(), ["height", "border-top-left-radius", "background-color"])).toEqual({
    height: "10px",
    "border-top-left-radius": "999px",
    "background-color": skeletonFill,
  });

  // J3DataTable inner table keeps component-scoped 12 / 18 px typography (v1.38 html:794, Analyst A113),
  // selected row fill, interactive td hover fill, and A31 disabled row keeping rest look under pointer.
  const dtTable = root.locator("#datatable-main-host > .j3-data-table > .j3-data-table-table table.j3-table");
  expect(await styleOf(dtTable, ["font-size", "line-height"])).toEqual({
    "font-size": "12px",
    "line-height": "18px",
  });
  const dtRows = dtTable.locator("tbody:not(.j3-table-column-set) > tr");
  await expect(dtRows.nth(0)).toHaveAttribute("aria-selected", "true");
  await expect(dtRows.nth(0)).toHaveCSS("background-color", selected);

  // Enabled unselected row lifts EVERY cell (including sticky cell 0) to v5 hover fill and heading text under pointer
  // (v1.38 html:1257 and html:6167, Analyst A114).
  const enabledRow = dtRows.nth(1);
  await enabledRow.hover();
  await expect(enabledRow).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  const enabledCellsCount = await enabledRow.locator("td").count();
  expect(enabledCellsCount).toBe(4);
  for (let i = 0; i < enabledCellsCount; i += 1) {
    await expect(enabledRow.locator("td").nth(i)).toHaveCSS("background-color", hover);
    await expect(enabledRow.locator("td").nth(i)).toHaveCSS("color", heading);
  }

  // A31: disabled row NEVER lifts on hover and keeps its rest opacity, canvas sticky cell and rest text colour across ALL cells.
  const disabledRow = dtRows.nth(2);
  await expect(disabledRow).toHaveAttribute("aria-disabled", "true");
  await expect(disabledRow.locator(".j3-checkbox > .j3-checkbox-control")).toHaveCSS("opacity", "1");
  const disabledRestBg = await disabledRow.evaluate((el) => getComputedStyle(el).backgroundColor);
  const disabledCellsRest = await disabledRow.locator("td").evaluateAll((cells) =>
    cells.map((el) => ({ bg: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color })),
  );
  await disabledRow.hover({ force: true });
  expect(await disabledRow.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(disabledRestBg);
  const disabledCellsHovered = await disabledRow.locator("td").evaluateAll((cells) =>
    cells.map((el) => ({ bg: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color })),
  );
  expect(disabledCellsHovered).toEqual(disabledCellsRest);
  expect(disabledCellsRest[0]).toEqual({ bg: canvas, color: text });

  // A114: read-only J3DataTable (selectRows=false, plain cells) NEVER lifts on hover.
  const readOnlyRow = root.locator("#datatable-inline-host .j3-table tbody:not(.j3-table-column-set) > tr").nth(0);
  const readOnlyRest = await readOnlyRow.locator("td").evaluateAll((cells) =>
    cells.map((el) => ({ bg: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color })),
  );
  await readOnlyRow.hover();
  const readOnlyHovered = await readOnlyRow.locator("td").evaluateAll((cells) =>
    cells.map((el) => ({ bg: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color })),
  );
  expect(readOnlyHovered).toEqual(readOnlyRest);

  // a3.3: a plain static J3Table nested in a selectable J3DataTable slot NEVER inherits hover lift or 12/18 typography.
  const slottedStaticTable = root.locator("#slotted-static-table-host table.j3-table");
  expect(await styleOf(slottedStaticTable, ["font-size", "line-height"])).toEqual({
    "font-size": "11.5px",
    "line-height": "17.25px",
  });
  const slottedStaticRow = slottedStaticTable.locator("tbody > tr").first();
  const slottedRest = await slottedStaticRow.locator("td").evaluateAll((cells) =>
    cells.map((el) => ({ bg: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color })),
  );
  await slottedStaticRow.hover();
  const slottedHovered = await slottedStaticRow.locator("td").evaluateAll((cells) =>
    cells.map((el) => ({ bg: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color })),
  );
  expect(slottedHovered).toEqual(slottedRest);
});

test("J3Table keeps sticky first header and body cell pinned on horizontal scroll (LTR fine and RTL coarse)", verification({
  component: "j3table",
  category: "reflow",
  states: ["sticky-horizontal", "rtl-coarse"],
  variants: ["table"],
  note: "Chromium sticky first-column header and body pinning during horizontal scroll (fine LTR and coarse RTL).",
}), async ({ browser }) => {
  // Fine-pointer LTR horizontal scroll keeps both th:first-child and td:first-child pinned at viewport left.
  const fineCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, hasTouch: false, isMobile: false });
  const finePage = await fineCtx.newPage();
  try {
    const root = await fixture(finePage);
    const vp = root.locator("#table-wide-sticky-host .j3-scroll-area-viewport");
    const firstTh = root.locator("#table-wide-sticky-host thead th").first();
    const firstTd = root.locator("#table-wide-sticky-host tbody td").first();
    await expect(firstTh).toHaveCSS("position", "sticky");
    const before = await finePage.evaluate(() => {
      const v = document.querySelector("#table-wide-sticky-host .j3-scroll-area-viewport");
      const th = document.querySelector("#table-wide-sticky-host thead th:first-child");
      const td = document.querySelector("#table-wide-sticky-host tbody td:first-child");
      return { vLeft: v.getBoundingClientRect().left, thLeft: th.getBoundingClientRect().left, tdLeft: td.getBoundingClientRect().left };
    });
    await vp.evaluate((el) => { el.scrollLeft = 220; });
    const after = await finePage.evaluate(() => {
      const v = document.querySelector("#table-wide-sticky-host .j3-scroll-area-viewport");
      const th = document.querySelector("#table-wide-sticky-host thead th:first-child");
      const td = document.querySelector("#table-wide-sticky-host tbody td:first-child");
      return { scrollLeft: v.scrollLeft, vLeft: v.getBoundingClientRect().left, thLeft: th.getBoundingClientRect().left, tdLeft: td.getBoundingClientRect().left };
    });
    expect(after.scrollLeft).toBeGreaterThan(100);
    expect(Math.abs(after.thLeft - before.vLeft)).toBeLessThanOrEqual(1);
    expect(Math.abs(after.tdLeft - before.vLeft)).toBeLessThanOrEqual(1);
    await expect(firstTd).toBeVisible();
  } finally {
    await fineCtx.close();
  }

  // Coarse-pointer RTL horizontal scroll keeps both th:first-child and td:first-child pinned at viewport right (inline-start).
  const coarseCtx = await browser.newContext({ viewport: { width: 412, height: 900 }, hasTouch: true, isMobile: true });
  const coarsePage = await coarseCtx.newPage();
  try {
    const root = await fixture(coarsePage);
    const rtlVp = root.locator("#table-wide-sticky-rtl-host .j3-scroll-area-viewport");
    await rtlVp.evaluate((el) => { el.scrollLeft = -180; });
    const rtlMetrics = await coarsePage.evaluate(() => {
      const v = document.querySelector("#table-wide-sticky-rtl-host .j3-scroll-area-viewport");
      const th = document.querySelector("#table-wide-sticky-rtl-host thead th:first-child");
      const td = document.querySelector("#table-wide-sticky-rtl-host tbody td:first-child");
      return {
        scrollLeft: v.scrollLeft,
        vRight: v.getBoundingClientRect().right,
        thRight: th.getBoundingClientRect().right,
        tdRight: td.getBoundingClientRect().right,
      };
    });
    expect(Math.abs(rtlMetrics.scrollLeft)).toBeGreaterThan(50);
    expect(Math.abs(rtlMetrics.thRight - rtlMetrics.vRight)).toBeLessThanOrEqual(1);
    expect(Math.abs(rtlMetrics.tdRight - rtlMetrics.vRight)).toBeLessThanOrEqual(1);
  } finally {
    await coarseCtx.close();
  }
});

test("J3DataTable and J3FilterBar keyboard navigation, inset focus rings (A14) and forced-colors Highlight", verification({
  component: "j3datatable",
  category: "keyboard",
  states: ["focus-visible", "sorted", "cleared", "forced-colors"],
  variants: ["datatable", "filterbar"],
  note: "Chromium keyboard focus rings (-3 px inside table, -1 px in pagination, active frame on search inputs, Highlight under forced-colors), keyboard sort activation and J3FilterBar Clear reset; inventory C3 rows 13-14. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const focusColor = await resolvedColor(page, "var(--color-v5-focus)");
  const activeColor = await resolvedColor(page, "var(--color-v5-active)");

  // Sort header button draws -3 px inset keyboard focus ring and toggles aria-sort on Enter.
  const sortBtn = root.locator("#datatable-main-host > .j3-data-table > .j3-data-table-table thead th > button.j3-table-sort-btn").first();
  await sortBtn.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(sortBtn).toBeFocused();
  expect(await styleOf(sortBtn, ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
    "outline-style": "solid",
    "outline-width": "1px",
    "outline-color": focusColor,
    "outline-offset": "-3px",
  });
  await page.keyboard.press("Enter");
  await expect(root.locator("#datatable-main-host > .j3-data-table > .j3-data-table-table thead th").nth(1)).toHaveAttribute("aria-sort", "ascending");

  // Pagination button draws -1 px inset keyboard focus ring.
  const pageBtn = root.locator('#datatable-main-host .j3-data-table-page-btn[aria-current="page"]');
  await pageBtn.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(pageBtn).toBeFocused();
  expect(await styleOf(pageBtn, ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
    "outline-style": "solid",
    "outline-width": "1px",
    "outline-color": focusColor,
    "outline-offset": "-1px",
  });

  // J3FilterBar search input highlights its frame with active red and Clear resets query & active tab.
  const fbInput = root.locator("#filterbar-host .j3-search-field input");
  await fbInput.focus();
  await expect(root.locator("#filterbar-host .j3-text-field-box")).toHaveCSS("border-top-color", activeColor);
  await root.locator("#filterbar-host button.j3-filter-bar-clear").click();
  await expect(fbInput).toHaveValue("");
  await expect(root.locator('#filterbar-host button.j3-tabs-tab[aria-selected="true"]')).toHaveText("All");

  // Forced-colors Highlight on table sort button.
  await page.emulateMedia({ forcedColors: "active" });
  await sortBtn.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  const { actual, expected } = await sortBtn.evaluate((el) => {
    const probe = document.createElement("span");
    probe.style.outline = "1px solid Highlight";
    document.body.appendChild(probe);
    const out = { actual: getComputedStyle(el).outlineColor, expected: getComputedStyle(probe).outlineColor };
    probe.remove();
    return out;
  });
  expect(actual).toBe(expected);
  await page.emulateMedia({ forcedColors: "none" });
});

test("J3Table, J3DataTable and J3FilterBar hydrate from SSR markup with zero mismatch warnings", verification({
  component: "j3filterbar",
  category: "rendering",
  states: ["hydrated"],
  variants: ["table", "datatable", "filterbar"],
  note: "Chromium SSR renderToString + createSSRApp hydration check confirming zero Vue hydration warnings and interactive recovery; inventory C3 rows 12-14.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", (msg) => {
    if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
  });
  page.on("pageerror", (err) => warnings.push(err.message));

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/tables-ssr.ts").then(() => undefined));
  await expect(page.locator("#tables-ssr .j3-data-table").first()).toBeVisible();
  await expect(page.locator("#ssr-windowed-datatable .j3-data-table-window")).toBeVisible();
  const ssrWindowedRowCount = await page.locator("#ssr-windowed-datatable tbody tr.j3-data-table-row").count();
  expect(ssrWindowedRowCount).toBeGreaterThan(0);
  expect(ssrWindowedRowCount).toBeLessThan(40);
  await page.evaluate(() => window.hydrate());
  expect(await page.evaluate(() => window.ssrHydrated)).toBe(true);
  expect(warnings.filter((line) => /hydrat|mismatch|error/i.test(line))).toEqual([]);

  // Interactive check after hydration.
  await page.locator("#tables-ssr button.j3-data-table-page-next").click();
  await expect(page.locator('#tables-ssr .j3-data-table-page-btn[aria-current="page"]')).toHaveText("2");
});

test("J3Table, J3DataTable and J3FilterBar reflow at 1440, 412 and 320 px and 200% text scale with fine and coarse pointers", verification({
  component: "j3table",
  category: "reflow",
  states: ["fine-pointer", "coarse-pointer", "phone-stack", "text-200"],
  variants: ["table", "datatable", "filterbar"],
  note: "Chromium viewport reflow at 1440, 412 and 320 px plus 200% text scale with both fine and coarse pointers confirming zero page-level horizontal overflow and phone-stack card rendering; inventory C3 rows 12-14.",
}), async ({ browser }) => {
  for (const touch of [false, true]) {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      hasTouch: touch,
      isMobile: touch,
    });
    const page = await ctx.newPage();
    try {
      const root = await fixture(page);
      for (const width of [1440, 412, 320]) {
        await page.setViewportSize({ width, height: 900 });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `overflow at ${width}px (touch=${touch})`).toBeLessThanOrEqual(0);
      }
      if (touch) {
        await expect(root.locator("#table-stack-host table.j3-table--stack")).toHaveCSS("display", "block");
        await expect(root.locator("#datatable-main-host button.j3-data-table-page-more")).toBeVisible();
      }
      await page.setViewportSize({ width: 320, height: 900 });
      await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
      const scaledOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(scaledOverflow, `overflow at 320px / 200% text (touch=${touch})`).toBeLessThanOrEqual(0);
    } finally {
      await ctx.close();
    }
  }
});

test("J3DataTable windows 10,000 rows with bounded DOM, sticky thead, logical zebra, cross-window selection, keyboard nav and zero overflow", verification({
  component: "j3datatable",
  category: "rendering",
  states: ["windowed-10000", "sticky-header", "selected-across-window", "keyboard-nav", "reflow"],
  variants: ["datatable-windowed"],
  note: "Chromium A57 table-row windowing on a 10,000-row J3DataTable: bounded tbody tr count (< 80), sticky thead remaining visible during vertical scroll, updating aria-rowindex and logical zebra parity without flicker, selection preserved across top and row ~5,000, keyboard navigation (ArrowDown/ArrowUp/PageDown/PageUp/End/Home) and pinned focus across scroll, plus zero horizontal document overflow at 1440 px and 412 px. No manual screen reader claim.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);
  const host = root.locator("#datatable-windowed-host");
  const table = host.locator("table.j3-data-table-windowed");
  const viewport = host.locator(".j3-data-table-window > .j3-scroll-area-viewport");
  const thead = table.locator("thead");

  await expect(table).toBeVisible();
  await expect(table).toHaveAttribute("aria-rowcount", "10001");

  // 1. Strictly bounded tbody tr count (including any spacers): < 80, NOT 10,000.
  const initialTrCount = await table.locator("tbody > tr").count();
  expect(initialTrCount).toBeGreaterThan(5);
  expect(initialTrCount).toBeLessThan(80);

  const zebraColor = await resolvedColor(page, "var(--color-v5-zebra)");
  const canvasColor = await resolvedColor(page, "var(--color-v5-canvas)");
  const selectedColor = await resolvedColor(page, "var(--color-v5-selected)");

  // Select rows 0 and 1 near the top.
  const row0 = table.locator('tbody tr.j3-data-table-row[data-row-index="0"]');
  const row1 = table.locator('tbody tr.j3-data-table-row[data-row-index="1"]');
  await expect(row0).toHaveAttribute("aria-rowindex", "2");
  await expect(row1).toHaveAttribute("aria-rowindex", "3");
  await expect(row1).toHaveCSS("background-color", zebraColor);

  await row0.locator("button.j3-checkbox-control").click();
  await row1.locator("button.j3-checkbox-control").click();
  await expect(row0).toHaveAttribute("aria-selected", "true");
  await expect(row1).toHaveAttribute("aria-selected", "true");
  await expect(row1).toHaveCSS("background-color", selectedColor);
  await expect(host.locator(".j3-data-table-bulk-count")).toHaveText("2 selected items");

  // 2. Scroll down to row ~5,000 and verify bounded DOM, updated aria-rowindex/text, sticky thead, and zebra parity.
  const rowHeight = await row0.evaluate((el) => el.getBoundingClientRect().height);
  expect(rowHeight).toBeGreaterThan(20);
  await viewport.evaluate((el, top) => {
    el.scrollTop = top;
    el.dispatchEvent(new Event("scroll"));
  }, Math.round(4999 * rowHeight));

  const row5000 = table.locator('tbody tr.j3-data-table-row[data-row-index="4999"]');
  await expect(row5000).toBeVisible();
  await expect(row5000).toHaveAttribute("aria-rowindex", "5001");
  await expect(row5000).toContainText("W-05000");

  const midTrCount = await table.locator("tbody > tr").count();
  expect(midTrCount).toBeGreaterThan(5);
  expect(midTrCount).toBeLessThan(80);

  // Sticky thead stays pinned at the top of the scroll viewport and visible.
  await expect(thead).toBeVisible();
  const stickyMetrics = await page.evaluate(() => {
    const vp = document.querySelector("#datatable-windowed-host .j3-data-table-window > .j3-scroll-area-viewport");
    const th = document.querySelector("#datatable-windowed-host table.j3-data-table-windowed thead");
    if (!vp || !th) return null;
    return {
      scrollTop: vp.scrollTop,
      vpTop: vp.getBoundingClientRect().top,
      headTop: th.getBoundingClientRect().top,
      headHeight: th.getBoundingClientRect().height,
    };
  });
  expect(stickyMetrics).not.toBeNull();
  expect(stickyMetrics.scrollTop).toBeGreaterThan(50_000);
  expect(Math.abs(stickyMetrics.headTop - stickyMetrics.vpTop)).toBeLessThanOrEqual(1.5);
  expect(stickyMetrics.headHeight).toBeGreaterThan(20);

  // Move pointer away from the table so hover fill does not mask rest zebra/canvas colours after scrolling.
  await page.mouse.move(0, 0);

  // Logical zebra parity: index 4999 (odd -> even zebra row) vs index 5000 (even -> canvas row).
  const row5001 = table.locator('tbody tr.j3-data-table-row[data-row-index="5000"]');
  await expect(row5000).toHaveCSS("background-color", zebraColor);
  await expect(row5001).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(row5001.locator("td").first()).toHaveCSS("background-color", canvasColor);

  // 3. Select row 5,000, scroll back to top, and verify ALL 3 selections remain intact.
  await row5000.locator("button.j3-checkbox-control").click();
  await expect(row5000).toHaveAttribute("aria-selected", "true");
  await expect(host.locator(".j3-data-table-bulk-count")).toHaveText("3 selected items");

  await viewport.evaluate((el) => {
    el.scrollTop = 0;
    el.dispatchEvent(new Event("scroll"));
  });
  await expect(row0).toBeVisible();
  await expect(row0).toHaveAttribute("aria-selected", "true");
  await expect(row0.locator("button.j3-checkbox-control")).toHaveAttribute("aria-checked", "true");
  await expect(row1).toHaveAttribute("aria-selected", "true");
  await expect(row1.locator("button.j3-checkbox-control")).toHaveAttribute("aria-checked", "true");
  await expect(host.locator(".j3-data-table-bulk-count")).toHaveText("3 selected items");

  // 4. Keyboard navigation across the 10,000-row window: focus row 0 checkbox, ArrowDown -> row 1,
  //    ArrowDown skips disabled row 2 -> row 3, End -> row 9,999, Home -> row 0.
  const row0Check = row0.locator("button.j3-checkbox-control");
  await row0Check.focus();
  await page.keyboard.press("ArrowDown");
  await expect(row1.locator("button.j3-checkbox-control")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  const row3 = table.locator('tbody tr.j3-data-table-row[data-row-index="3"]');
  await expect(row3.locator("button.j3-checkbox-control")).toBeFocused();

  const initialEnd = await table.locator("tr[data-row-index]").last().evaluate((el) => Number(el.dataset.rowIndex));
  const focusedIndex = () => table.locator("tbody tr:has(button.j3-checkbox-control:focus)")
    .evaluate((el) => Number(el.dataset.rowIndex));
  await page.keyboard.press("PageDown");
  const firstPage = await focusedIndex();
  expect(firstPage).toBeGreaterThan(3);
  await page.keyboard.press("PageDown");
  expect(await focusedIndex()).toBeGreaterThan(initialEnd);
  await page.keyboard.press("PageUp");
  expect(await focusedIndex()).toBe(firstPage);
  await page.keyboard.press("ArrowUp");
  expect(await focusedIndex()).toBe(firstPage - 1);

  await page.keyboard.press("End");
  const lastRow = table.locator('tbody tr.j3-data-table-row[data-row-index="9999"]');
  await expect(lastRow).toBeVisible();
  await expect(lastRow).toHaveAttribute("aria-rowindex", "10001");
  await expect(lastRow.locator("button.j3-checkbox-control")).toBeFocused();

  await page.keyboard.press("Home");
  await expect(row0Check).toBeFocused();

  // Scrolling a focused row out of view keeps focus pinned inside the table (never drops to body).
  await viewport.evaluate((el, top) => {
    el.scrollTop = top;
    el.dispatchEvent(new Event("scroll"));
  }, Math.round(4999 * rowHeight));
  await expect(row5000).toBeVisible();
  const activeInTable = await page.evaluate(() => {
    const t = document.querySelector("#datatable-windowed-host table.j3-data-table-windowed");
    const active = document.activeElement;
    return Boolean(t && active && active !== document.body && t.contains(active));
  });
  expect(activeInTable).toBe(true);

  // 5. Zero horizontal document overflow at 1440 px and 412 px.
  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `windowed J3DataTable document overflow at ${width}px`).toBeLessThanOrEqual(0);
  }
});

test("J3DataTable keeps focus visible on controlled sort and plain slot destinations", verification({
  component: "j3datatable",
  category: "rendering",
  states: ["controlled-sort", "slot-navigation", "row-focus"],
  variants: ["datatable-windowed"],
  note: "Chromium keyboard and geometry checks with a cancelled slot key and a destination without a control. No screen reader verification.",
}), async ({ page }) => {
  const root = await fixture(page);
  const measured = root.locator("#datatable-measured-host");
  const start = measured.getByRole("button", { name: "First action" });
  await start.focus();
  await page.keyboard.press("ArrowDown");
  await expect(start).toBeFocused();
  await page.keyboard.press("End");
  await expect(measured.locator('tr[data-row-index="9999"]')).toBeFocused();
  await page.keyboard.press("Home");
  await expect(start).toBeFocused();

  const orders = root.locator("#datatable-windowed-host");
  const check = orders.locator("tbody").getByRole("checkbox", { name: "W-00001", exact: true });
  await expect(check).toHaveAccessibleName("W-00001");
  await check.focus();
  // A parent prop change must leave keyboard focus on the original order.
  await measured.getByText("Reverse orders").evaluate((el) => el.click());
  await expect(check).toBeFocused();
  await expect(orders.locator('tr[data-row-index="9999"]')).toContainText("W-00001");
  expect(await check.evaluate((el) => {
    const view = el.closest(".j3-scroll-area-viewport");
    const rect = el.getBoundingClientRect();
    return rect.top >= view.querySelector("thead").getBoundingClientRect().bottom &&
      rect.bottom <= view.getBoundingClientRect().bottom;
  })).toBe(true);

  const tall = root.locator("#datatable-tall-sort-host");
  const action = tall.getByRole("button", { name: "Open order", exact: true });
  await action.focus();
  await tall.getByText("Reverse tall orders").evaluate((el) => el.click());
  await expect(tall.locator('tr[data-row-index="200"] button')).toBeFocused();
  await expect(action).toBeFocused();
  expect(await action.evaluate((el) => {
    const view = el.closest(".j3-scroll-area-viewport");
    const rect = el.getBoundingClientRect();
    return el.closest("tr").getBoundingClientRect().height > view.clientHeight &&
      rect.top >= view.querySelector("thead").getBoundingClientRect().bottom &&
      rect.bottom <= view.getBoundingClientRect().bottom;
  })).toBe(true);
});

test("J3DataTable restores editing hosts and checkboxes through controlled column shifts", verification({
  component: "j3datatable",
  category: "keyboard",
  states: ["controlled-filter", "contenteditable", "row-selection"],
  variants: ["datatable-windowed"],
  note: "Chromium focus and native End handling across both shell changes. No screen reader verification.",
}), async ({ page }) => {
  const host = (await fixture(page)).locator("#datatable-editor-host");
  const toggle = host.getByRole("button", { name: "Toggle query" });
  const editor = host.locator('tbody [contenteditable="true"]').first();
  await editor.focus();
  await toggle.evaluate((el) => el.click());
  await expect(host.locator("table")).toHaveAttribute("aria-rowcount", "202");
  await expect(editor).toBeFocused();
  await page.keyboard.press("End");
  await expect(editor).toBeFocused();
  const check = host.locator("tbody").getByRole("checkbox", { name: "W-00001", exact: true });
  await check.focus();
  await toggle.evaluate((el) => el.click());
  await expect(host.locator("tbody tr")).toHaveCount(99);
  await expect(check).toBeFocused();
});

test("J3DataTable measures tall slotted rows on desktop and stacked phones", verification({
  component: "j3datatable",
  category: "rendering",
  states: ["end-alignment", "mixed-heights", "stacked"],
  variants: ["datatable-windowed"],
  note: "Chromium checks the actual 200 px slot and the action near its bottom against the sticky header and viewport. No physical device verification.",
}), async ({ browser }) => {
  for (const touch of [false, true]) {
    const context = await browser.newContext({
      viewport: { width: touch ? 412 : 1440, height: 900 }, hasTouch: touch, isMobile: touch,
    });
    try {
      const page = await context.newPage();
      const host = (await fixture(page)).locator("#datatable-measured-host");
      await host.getByText("Show tall row").click();
      const target = host.locator('tr[data-row-index="5000"]');
      if (touch) await expect(target).toHaveCSS("display", "grid");
      await expect(target.getByRole("button", { name: "Open" })).toBeVisible();
      const metrics = await target.evaluate((row) => {
        const view = row.closest(".j3-scroll-area-viewport");
        const button = row.querySelector("button").getBoundingClientRect();
        return {
          height: row.getBoundingClientRect().height,
          belowHeader: button.top >= view.querySelector("thead").getBoundingClientRect().bottom,
          aboveBottom: button.bottom <= view.getBoundingClientRect().bottom,
          endAligned: Math.round(row.getBoundingClientRect().bottom - view.getBoundingClientRect().top) === view.clientHeight,
        };
      });
      expect(metrics.height).toBeGreaterThanOrEqual(200);
      expect(metrics.belowHeader).toBe(true);
      expect(metrics.aboveBottom).toBe(true);
      expect(metrics.endAligned).toBe(true);
      expect(await host.locator("tbody tr").count()).toBeLessThan(80);
    } finally {
      await context.close();
    }
  }
});
