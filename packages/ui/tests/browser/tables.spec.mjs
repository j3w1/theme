import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";
import { PNG } from "pngjs";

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
  const pageBtn = root.locator('#datatable-main-host .j3-pagination-page[aria-current="page"]');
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
  await page.locator("#tables-ssr button.j3-pagination-next").click();
  await expect(page.locator('#tables-ssr .j3-pagination-page[aria-current="page"]')).toHaveText("2");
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
        await expect(root.locator("#datatable-main-host button.j3-pagination-more")).toBeVisible();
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

test("J3DataTable hydrates a bounded server-rendered window with zero mismatch warnings", verification({
  component: "j3datatable",
  category: "rendering",
  states: ["hydrated", "windowed"],
  variants: ["datatable-windowed"],
  note: "Chromium hydrates a 500-row windowed J3DataTable from renderToString markup and scrolls it. No screen reader verification.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", (msg) => {
    if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
  });
  page.on("pageerror", (err) => warnings.push(err.message));
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/tables-ssr.ts").then(() => undefined));
  const host = page.locator("#tables-ssr-windowed");
  await expect(host.locator(".j3-data-table-window")).toBeVisible();
  const count = await host.locator("tbody tr.j3-data-table-row").count();
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThan(40);
  await page.evaluate(() => window.hydrate());
  expect(warnings.filter((line) => /hydrat|mismatch|error/i.test(line))).toEqual([]);
  await host.locator(".j3-scroll-area-viewport").evaluate((el) => { el.scrollTop = el.scrollHeight; });
  await expect(host.locator('tr[data-row-index="499"]')).toContainText("Lot 500");
});

for (const name of ["even", "notes"]) for (const place of ["in the drawn rows", "below the drawn rows", "at the end"]) {
  test(`J3DataTable keeps its place when it hydrates after a scroll (${name}, ${place})`, verification({
    component: "j3datatable",
    category: "rendering",
    states: ["hydrated", "windowed", "scrolled-before-hydration"],
    variants: ["datatable-windowed"],
    note: "Chromium scrolls the renderToString markup of a 1,000-row J3DataTable and then hydrates it: rows of one height, and every 25th row with five lines.",
  }), async ({ page }) => {
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/tables-ssr.ts").then(() => undefined));
    const host = page.locator(`#tables-ssr-${name}`);
    const read = () => host.evaluate((el) => {
      const view = el.querySelector(".j3-scroll-area-viewport");
      const top = el.querySelector("thead").getBoundingClientRect().bottom;
      const rows = [...el.querySelectorAll(".j3-data-table-row")].map((row) => {
        const box = row.getBoundingClientRect();
        return { index: Number(row.dataset.rowIndex), top: box.top - top, height: box.height };
      });
      return { rows, scrollTop: view.scrollTop, end: view.scrollHeight - view.clientHeight, body: view.getBoundingClientRect().top + view.clientHeight - top };
    });
    const sizes = (await read()).rows;
    const line = sizes[4].height;
    const extra = sizes[3].height - line;
    expect(extra > 0).toBe(name === "notes");

    await host.locator(".j3-scroll-area-viewport").evaluate((el, to) => { el.scrollTop = to ?? el.scrollHeight; },
      { "in the drawn rows": 240, "below the drawn rows": 5000 }[place]);
    const before = await read();
    await page.evaluate(async () => {
      window.hydrate();
      for (let i = 0; i < 6; i += 1) await new Promise(requestAnimationFrame);
    });
    const after = await read();

    // The body of the view is filled with rows, without empty space.
    expect(after.rows[0].top).toBeLessThan(1);
    const last = after.rows.at(-1);
    expect(last.top + last.height).toBeGreaterThan(after.body - 1);
    if (place === "at the end") {
      expect(last.index).toBe(999);
      expect(Math.abs(after.scrollTop - after.end)).toBeLessThan(1.5);
      return;
    }
    const first = after.rows.find((row) => row.top + row.height > 1);
    expect(first.index).toBe(Math.floor((before.scrollTop - extra) / line));
    if (place === "in the drawn rows") {
      // The rows that were on the screen before do not move.
      const shown = before.rows.find((row) => row.top > 0);
      expect(Math.abs(after.rows.find((row) => row.index === shown.index).top - shown.top)).toBeLessThan(1.5);
      expect(Math.abs(after.scrollTop - before.scrollTop)).toBeLessThan(1.5);
    } else {
      // The scroll bar's gutter changes the width, so the heights of rows no longer drawn are estimated again: the
      // position can change by the extra height of the one tall row above, while the same row stays at the top.
      expect(Math.abs(after.scrollTop - before.scrollTop)).toBeLessThan(extra + 1.5);
    }
  });
}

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

test("J3DataTable keeps checkbox focus visible on controlled sort", verification({
  component: "j3datatable",
  category: "rendering",
  states: ["controlled-sort", "row-focus"],
  variants: ["datatable-windowed"],
  note: "Chromium checks the focused checkbox against the sticky header and viewport after a controlled sort. No screen reader verification.",
}), async ({ page }) => {
  const root = await fixture(page);
  const measured = root.locator("#datatable-measured-host");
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
});

test("J3DataTable settles with each row at its own height when some amounts are empty", verification({
  component: "j3datatable",
  category: "rendering",
  states: ["windowed", "mixed-money-cells"],
  variants: ["datatable-windowed"],
  note: "Chromium only. Checks that an idle windowed table stops measuring and that the last row can be reached.",
}), async ({ page }) => {
  const root = await fixture(page);
  const table = root.locator("#datatable-money-host");
  await table.scrollIntoViewIfNeeded();
  const result = await table.evaluate(async (host) => {
    const view = host.querySelector(".j3-scroll-area-viewport");
    const frames = async (n) => { for (let i = 0; i < n; i += 1) await new Promise(requestAnimationFrame); };
    const heights = (money) => [...host.querySelectorAll(".j3-data-table-row")]
      .filter((row) => Boolean(row.querySelector(".j3-money")) === money).map((row) => row.getBoundingClientRect().height);
    const out = [];
    for (const share of [0, 0.25, 0.5013, 0.777, 1]) {
      view.scrollTop = share * (view.scrollHeight - view.clientHeight);
      await frames(6);
      let changes = 0;
      const observer = new MutationObserver((list) => { changes += list.length; });
      observer.observe(host, { subtree: true, childList: true, attributes: true });
      await frames(12);
      observer.disconnect();
      out.push({ share, changes, money: heights(true), empty: heights(false) });
    }
    view.scrollTop = view.scrollHeight;
    await frames(6);
    const last = host.querySelector('[data-row-index="999"]')?.getBoundingClientRect();
    const box = view.getBoundingClientRect();
    return { out, last: last && { bottom: last.bottom, top: last.top }, box: { bottom: box.bottom, top: box.top } };
  });
  for (const at of result.out) {
    expect(at.changes, `idle changes at ${at.share}`).toBe(0);
    expect(at.money.length, `rows with money at ${at.share}`).toBeGreaterThan(3);
    expect(at.empty.length, `rows without money at ${at.share}`).toBeGreaterThan(3);
    // 31 px with this harness's fallback font; with the kit's own font the same row is 32 px, as in v1.38 (A450).
    for (const height of at.money) expect(Math.abs(height - 31), `row with money at ${at.share}: ${height}`).toBeLessThan(0.02);
    for (const height of at.empty) expect(Math.abs(height - 30), `row without money at ${at.share}`).toBeLessThan(0.02);
  }
  expect(result.last.bottom).toBeLessThanOrEqual(result.box.bottom + 1);
  expect(result.last.top).toBeGreaterThan(result.box.top);
});

for (const [name, css] of [["zoom", "zoom: 1.25"], ["scale", "transform: scale(1.1); transform-origin: 0 0"]]) {
  test(`J3DataTable keeps its row heights inside a parent with ${name}`, verification({
    component: "j3datatable",
    category: "rendering",
    states: ["windowed", "mixed-money-cells"],
    variants: ["datatable-windowed", `parent-${name}`],
    note: "Chromium only. Checks the heights of both kinds of row over 40 frames.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const heights = await root.locator("#datatable-money-host").evaluate(async (host, css) => {
      const read = () => [...host.querySelectorAll(".j3-data-table-row")]
        .map((row) => [Boolean(row.querySelector(".j3-money")), Number.parseFloat(getComputedStyle(row).height)]);
      const frames = async (n) => { for (let i = 0; i < n; i += 1) await new Promise(requestAnimationFrame); };
      await frames(4);
      const out = [read()];
      host.style.cssText = css;
      const view = host.querySelector(".j3-scroll-area-viewport");
      // A new width makes the table measure again; a transform alone does not.
      for (let i = 0; i < 4; i += 1) {
        host.style.width = `${600 + i}px`;
        view.scrollTop += 700;
        await frames(10);
        out.push(read());
      }
      return out;
    }, css);
    for (const [at, rows] of heights.entries()) {
      expect(rows.length).toBeGreaterThan(5);
      // At zoom 1.25 a row with money measures 31.6 px, because the browser rounds to whole screen pixels.
      const withMoney = name === "zoom" && at > 0 ? 31.6 : 31;
      for (const [money, height] of rows) expect(Math.abs(height - (money ? withMoney : 30)), `reading ${at}: ${height}`).toBeLessThan(0.1);
    }
  });
}

test("J3DataTable scrolls to a row when the first taller rows are at the destination", verification({
  component: "j3datatable",
  category: "rendering",
  states: ["windowed", "scroll-to-index"],
  variants: ["datatable-windowed"],
  note: "Chromium only. Rows 0 to 499 have no amount, so their rows are lower.",
}), async ({ page }) => {
  const root = await fixture(page);
  const host = root.locator("#datatable-late-host");
  const offset = (index, edge) => host.evaluate((el, [index, edge]) => {
    const row = el.querySelector(`[data-row-index="${index}"]`)?.getBoundingClientRect();
    const view = el.querySelector(".j3-scroll-area-viewport").getBoundingClientRect();
    if (!row) return null;
    return edge === "end" ? row.bottom - view.bottom : row.top - el.querySelector("thead").getBoundingClientRect().bottom;
  }, [index, edge]);
  await host.getByRole("button", { name: "Go to row 700" }).click();
  await expect.poll(async () => { const at = await offset(700); return at !== null && Math.abs(at) < 2; }).toBe(true);
  await host.getByRole("button", { name: "Go to the end" }).click();
  await expect.poll(async () => { const at = await offset(999, "end"); return at !== null && at < 2; }).toBe(true);
});

for (const [name, options] of [["desktop", { viewport: { width: 1280, height: 800 } }], ["phone", { viewport: { width: 412, height: 800 }, hasTouch: true, isMobile: true }]]) {
  test(`J3DataTable scrolls, moves focus and keeps the selection over rows of different heights (${name})`, verification({
    component: "j3datatable",
    category: "keyboard",
    states: ["windowed", "row-selection", "row-focus", "scroll-to-index"],
    variants: ["datatable-windowed", ...(name === "phone" ? ["coarse-pointer"] : [])],
    note: "Chromium only, with touch emulation for the phone. The fixture shows line breaks in cells, so every 25th row has five lines.",
  }), async ({ browser }) => {
    const context = await browser.newContext(options);
    try {
      const page = await context.newPage();
      const root = await fixture(page);
      const host = root.locator("#datatable-notes-host");
      await host.scrollIntoViewIfNeeded();
      const read = () => host.evaluate((el) => {
        const view = el.querySelector(".j3-scroll-area-viewport");
        const top = el.querySelector("thead").getBoundingClientRect().bottom;
        const rows = [...el.querySelectorAll(".j3-data-table-row:not(.j3-data-table-row--pinned)")].map((row) => {
          const rect = row.getBoundingClientRect();
          return { index: Number(row.dataset.rowIndex), top: rect.top - top, bottom: rect.bottom - top, height: rect.height };
        });
        return { rows, end: view.getBoundingClientRect().bottom - top, focus: Number(document.activeElement?.closest("tr")?.dataset.rowIndex) };
      });
      const frames = () => page.evaluate(async () => { for (let i = 0; i < 4; i += 1) await new Promise(requestAnimationFrame); });
      const oneLine = (await read()).rows[0].height;
      const check = async (what) => {
        await frames();
        const at = await read();
        for (const [i, row] of at.rows.entries()) {
          if (row.index % 25 === 3) expect(row.height, `${what}: row ${row.index} has five lines`).toBeGreaterThan(oneLine + 50);
          else expect(Math.abs(row.height - oneLine), `${what}: row ${row.index} has one line`).toBeLessThan(0.02);
          if (i) expect(Math.abs(row.top - at.rows[i - 1].bottom), `${what}: no gap above row ${row.index}`).toBeLessThan(0.02);
        }
        // Rows fill the view from the header to its lower edge.
        expect(at.rows[0].top, what).toBeLessThan(1);
        expect(at.rows.at(-1).bottom, what).toBeGreaterThan(at.end - 20);
        return at;
      };
      await check("start");
      const first = host.locator('[data-row-index="0"] .j3-checkbox-control');
      await first.click();
      await first.focus();

      await host.getByRole("button", { name: "Go to note 700" }).evaluate((el) => el.click());
      const there = await check("row 700");
      expect(Math.abs(there.rows.find((row) => row.index === 700).top)).toBeLessThan(2);

      // Up over rows that were never drawn: each step moves the rows in view by exactly that step.
      for (let step = 0; step < 12; step += 1) {
        const before = await read();
        const mark = before.rows.find((row) => row.top >= 0);
        await host.locator(".j3-scroll-area-viewport").evaluate((el) => { el.scrollTop -= 60; });
        const after = await check(`step ${step}`);
        const moved = after.rows.find((row) => row.index === mark.index);
        expect(Math.abs(moved.top - mark.top - 60), `step ${step}`).toBeLessThan(1.5);
      }

      await first.focus();
      await page.keyboard.press("End");
      const end = await check("end");
      expect(end.focus).toBe(999);
      expect(end.rows.at(-1).index).toBe(999);
      expect(end.rows.at(-1).bottom).toBeLessThanOrEqual(end.end + 1);
      await page.keyboard.press("PageUp");
      const up = await check("page up");
      expect(up.focus).toBeLessThan(995);
      expect(up.rows.find((row) => row.index === up.focus).top).toBeGreaterThan(-1);
      await page.keyboard.press("Home");
      expect((await check("home")).focus).toBe(0);
      await expect(host.locator('[data-row-index="0"]')).toHaveAttribute("aria-selected", "true");
      await expect(host.locator('[aria-selected="true"]')).toHaveCount(1);
    } finally {
      await context.close();
    }
  });
}

test("J3DataTable opens new rows at the real scroll position and keeps the application's own scroll", verification({
  component: "j3datatable",
  category: "rendering",
  states: ["windowed", "rows-replaced"],
  variants: ["datatable-windowed"],
  note: "Chromium only. Every 25th row has five lines.",
}), async ({ page }) => {
  const root = await fixture(page);
  const host = root.locator("#datatable-notes-host");
  const press = async (name) => {
    await host.getByRole("button", { name, exact: true }).evaluate((el) => el.click());
    await page.evaluate(async () => { for (let i = 0; i < 6; i += 1) await new Promise(requestAnimationFrame); });
  };
  const read = () => host.evaluate((el) => {
    const view = el.querySelector(".j3-scroll-area-viewport");
    const top = el.querySelector("thead").getBoundingClientRect().bottom;
    const rows = [...el.querySelectorAll(".j3-data-table-row")].map((row) => [Number(row.dataset.rowIndex), row.getBoundingClientRect().top - top]);
    return { scrollTop: view.scrollTop, first: rows[0], last: rows.at(-1)[1], height: view.clientHeight };
  });
  await press("Go to note 700");
  expect((await read()).scrollTop).toBeGreaterThan(20000);
  await press("Clear notes");
  await press("Load other notes");
  const fresh = await read();
  expect(fresh.scrollTop).toBe(0);
  expect(fresh.first[0]).toBe(0);
  expect(Math.abs(fresh.first[1])).toBeLessThan(1);

  await press("Load notes and scroll");
  const scrolled = await read();
  // Rows drawn for the first time after the scroll may be taller, so the view can move by their extra height only.
  expect(scrolled.scrollTop).toBeGreaterThanOrEqual(8999);
  expect(scrolled.scrollTop).toBeLessThan(9200);
  expect(scrolled.first[1]).toBeLessThan(1);
  expect(scrolled.last).toBeGreaterThan(scrolled.height - 80);
});

for (const viewport of [{ width: 412, height: 800 }, { width: 800, height: 360 }]) test(`J3DataTable Load more keeps its place when the new rows start windowing (${viewport.width} by ${viewport.height})`, verification({
  component: "j3datatable",
  category: "rendering",
  states: ["load-more", "windowed"],
  variants: ["datatable-windowed", "coarse-pointer"],
  note: "Chromium with touch emulation, portrait and landscape. No real phone.",
}), async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport });
  try {
    const page = await context.newPage();
    const root = await fixture(page);
    const host = root.locator("#datatable-more-host");
    const inView = (index) => host.evaluate((el, index) => {
      const row = el.querySelectorAll("tbody > tr:not([aria-hidden])");
      const target = el.querySelector(`[data-row-index="${index}"]`) ?? (el.querySelector("[data-row-index]") ? null : row[index]);
      if (!target) return false;
      const rect = target.getBoundingClientRect();
      const view = el.querySelector(".j3-scroll-area-viewport").getBoundingClientRect();
      return rect.top >= Math.max(0, view.top) && rect.bottom <= Math.min(innerHeight, view.bottom);
    }, index);
    const more = host.getByRole("button", { name: "Load more" });
    await more.tap();
    await expect(host.locator("table")).toHaveAttribute("aria-rowcount", "301");
    await expect.poll(() => inView(149)).toBe(true);
    await expect.poll(() => inView(150)).toBe(true);
    if (viewport.height > 700) await expect(more).toBeInViewport();
    const view = host.locator(".j3-scroll-area-viewport");
    const top = await view.evaluate((el) => el.scrollTop);
    await more.tap();
    await expect(host.locator("table")).toHaveAttribute("aria-rowcount", "451");
    expect(await view.evaluate((el) => el.scrollTop)).toBe(top);
  } finally {
    await context.close();
  }
});

test("J3DataTable renders every row of a table with editable cells across the windowing threshold", verification({
  component: "j3datatable",
  category: "keyboard",
  states: ["controlled-filter", "contenteditable", "row-selection"],
  variants: ["datatable-static"],
  note: "Chromium checks that a table with an editable cell slot is never windowed: every row and the same editing host are present on both sides of the threshold. No screen reader verification.",
}), async ({ page }) => {
  const host = (await fixture(page)).locator("#datatable-editor-host");
  const toggle = host.getByRole("button", { name: "Toggle query" });
  const editor = host.locator('tbody [contenteditable="true"]').first();
  await editor.fill("Draft with changes");
  const original = await editor.evaluateHandle((el) => {
    getSelection().setBaseAndExtent(el.firstChild, 2, el.firstChild, 7);
    return el;
  });
  await toggle.evaluate((el) => el.click());
  await expect(host.locator("tbody tr")).toHaveCount(201);
  await expect(host.locator(".j3-data-table-window")).toHaveCount(0);
  await expect(editor).toHaveText("Draft with changes");
  expect(await original.evaluate((el) => {
    const selection = getSelection();
    return el.isConnected && document.activeElement === el &&
      selection.anchorNode === el.firstChild && selection.focusNode === el.firstChild &&
      selection.anchorOffset === 2 && selection.focusOffset === 7;
  })).toBe(true);
  await expect(editor).toBeFocused();
  await page.keyboard.press("End");
  await expect(editor).toBeFocused();
  const check = host.locator("tbody").getByRole("checkbox", { name: "W-00001", exact: true });
  await check.focus();
  await toggle.evaluate((el) => el.click());
  await expect(host.locator("tbody tr")).toHaveCount(99);
  await expect(check).toBeFocused();
});

for (const setting of ["system", "provider"]) {
  test(`a striped table keeps its row colour after visibility hides and shows it with reduced motion (${setting})`, verification({
    component: "j3table",
    category: "appearance",
    states: ["zebra", "reduced-motion"],
    variants: ["table"],
    note: "Chromium painted pixels: with reduced motion from the system setting or from data-j3-motion, the even rows of J3Table show the zebra colour past the first cell before and after visibility hides and shows the table. Computed styles do not show the fault.",
  }), async ({ page }) => {
    if (setting === "system") await page.emulateMedia({ reducedMotion: "reduce" });
    const root = await fixture(page);
    if (setting === "provider") {
      await page.evaluate(() => { for (const el of document.querySelectorAll(".j3-provider")) el.dataset.j3Motion = "reduce"; });
    }
    const host = root.locator("#table-zebra-host");
    const row = host.locator("tbody:not(.j3-table-column-set) > tr").nth(1);
    await row.scrollIntoViewIfNeeded();
    const zebra = (await resolvedColor(page, "var(--color-v5-zebra)")).match(/\d+/g).slice(0, 3).map(Number);
    // The colour 4 px inside the second cell, where no text stands.
    const painted = async () => {
      const box = await row.locator("td").nth(1).boundingBox();
      const png = PNG.sync.read(await page.screenshot({ clip: { x: Math.round(box.x + 4), y: Math.round(box.y + 4), width: 1, height: 1 } }));
      return [...png.data.subarray(0, 3)];
    };
    expect(await painted()).toEqual(zebra);

    await host.evaluate((el) => { el.style.visibility = "hidden"; });
    await expect(row).toHaveCSS("visibility", "hidden");
    await expect.poll(painted).not.toEqual(zebra);
    await host.evaluate((el) => { el.style.visibility = ""; });
    await expect(row).toHaveCSS("visibility", "visible");
    // Every nested transition has ended, so the last picture is the lasting one.
    await expect.poll(() => host.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    expect(await painted()).toEqual(zebra);
  });
}
