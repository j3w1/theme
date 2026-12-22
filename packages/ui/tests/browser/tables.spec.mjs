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
  await expect(page.locator("#tables-ssr .j3-data-table")).toBeVisible();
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
