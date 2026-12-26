import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  canvas: "rgb(0, 0, 0)",
  line: "rgb(72, 43, 43)",
  control: "rgb(200, 26, 26)",
  hover: "rgb(13, 7, 7)",
  text: "rgb(233, 148, 153)",
  subtle: "rgb(189, 120, 125)",
  explorerSelected: "rgb(74, 16, 16)",
  explorerSelectedBorder: "rgb(178, 58, 50)",
  heading: "rgb(244, 238, 238)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/file-browser.ts").then(() => undefined));
  const root = page.locator("#file-browser-fixture");
  await expect(root.locator("#fb-explorer")).toBeVisible();
  return root;
};

test("J3FileBrowser matches D-079/D-080 explorer roles, keyboard navigation, sorting, resizing, and container breakpoints", verification({
  component: "j3filebrowser",
  category: "keyboard",
  states: ["selected-row", "empty-folder", "explorer", "medium-container", "narrow-container"],
  variants: ["classic", "explorer"],
  note: "Chromium computed styles and behaviour for classic Selected row and Empty folder states, Explorer D-079/D-080 roles, v1.38's pane headings, captions, places and wrapping file rows (A336), ArrowDown/Enter/Backspace keyboard journeys, sortable columnheaders, tab close + active-tab recovery, pointer/keyboard column resize with Escape cancel, D-050 focus ring, and independent <= 720 px and <= 480 px container queries.",
}), async ({ page }) => {
  const root = await fixture(page);

  // Classic Selected row state.
  const classic = root.locator("#fb-classic");
  await expect(classic).toHaveCSS("border-top-color", V5.line);
  await expect(classic).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(classic.locator("> .j3-files")).toHaveCSS("background-color", V5.canvas);
  await expect(classic.locator(".j3-files-footer")).toHaveText("2 items · 1 selected");

  // Classic Empty folder state.
  const empty = root.locator("#fb-empty");
  await expect(empty.locator('[data-j3-cmp="J3EmptyState"]')).toBeVisible();
  await expect(empty).toContainText("Folder is empty");
  await expect(empty.locator(".j3-files-footer")).toHaveText("0 items");

  // Explorer tokens.
  const explorer = root.locator("#fb-explorer");
  await expect(explorer).toHaveCSS("border-top-color", V5.control);
  await expect(explorer).toHaveCSS("background-color", V5.canvas);

  const currentPlace = explorer.locator('.j3-ex-place[aria-current="page"]');
  await expect(currentPlace).toHaveCSS("background-color", V5.hover);
  await expect(currentPlace).toHaveCSS("color", V5.heading);
  await expect(currentPlace).toHaveCSS("font-weight", "700");
  await expect(currentPlace).toHaveCSS("padding-left", "16px");

  // #1051: path parents rest in rose; only the current folder is near-white; parent turns near-white on hover and press.
  const parentCrumb = explorer.locator('.j3-ex-crumb-btn:not([aria-current="location"])').first();
  const currentCrumb = explorer.locator('.j3-ex-crumb-btn[aria-current="location"]');
  await expect(parentCrumb).toHaveCSS("color", V5.text);
  await expect(currentCrumb).toHaveCSS("color", V5.heading);
  if (await page.evaluate(() => matchMedia("(hover: hover)").matches)) {
    await parentCrumb.hover();
    await expect(parentCrumb).toHaveCSS("color", V5.heading);
    await page.mouse.move(0, 0);
    await expect(parentCrumb).toHaveCSS("color", V5.text);
  }
  // Active press with pointer away (works on both hover and non-hover viewports without emitting a click).
  await parentCrumb.focus();
  await page.keyboard.down("Space");
  await expect(parentCrumb).toHaveCSS("color", V5.heading);
  await page.keyboard.press("Escape");
  await page.keyboard.up("Space");
  await parentCrumb.evaluate((el) => el.blur());
  await expect(parentCrumb).toHaveCSS("color", V5.text);

  // v1.38's pane headings and captions, and file rows that grow with wrapped text (A336).
  const level = explorer.locator(".j3-ex-tree-level");
  await expect(level).toHaveCSS("font-size", "12px");
  await expect(level).toHaveCSS("color", V5.text);
  const caption = explorer.locator(".j3-ex-caption").first();
  await expect(caption).toHaveCSS("font-size", "10px");
  await expect(caption).toHaveCSS("line-height", "14px");
  await expect(caption).toHaveCSS("letter-spacing", "1px");
  await expect(caption).toHaveCSS("margin-top", "16px");
  await expect(caption).toHaveCSS("color", V5.subtle);
  const group = explorer.locator(".j3-ex-group").first();
  await expect(group).toHaveCSS("font-weight", "700");
  await expect(group).toHaveCSS("color", V5.text);
  await expect(explorer.locator(".j3-ex-pane .j3-scroll-area-content")).toHaveCSS("row-gap", "4px");
  // Short text in every cell keeps one line at any project width; a long name, date or type then grows the row, a size does not.
  const heights = await explorer.locator(".j3-ex-row").first().evaluate((row) => {
    const cells = [row.querySelector(".j3-ex-cell-name > span"), ...[...row.children].slice(1)];
    const before = cells.map((cell) => cell.textContent);
    for (const cell of cells) cell.textContent = "a";
    const height = () => row.getBoundingClientRect().height;
    const one = height();
    const long = cells.map((cell) => {
      const shown = getComputedStyle(cell).display !== "none";
      cell.textContent = "a long value ".repeat(24);
      const grown = height();
      cell.textContent = "a";
      return shown ? grown : null;
    });
    cells.forEach((cell, index) => { cell.textContent = before[index]; });
    return { one, long };
  });
  expect(heights.one).toBe(26);
  const [longName, longDate, longType, longSize] = heights.long;
  expect(longName).toBeGreaterThan(41);
  expect(longDate).toBeGreaterThan(41);
  if (longType !== null) expect(longType).toBeGreaterThan(41);
  expect(longSize).toBe(26);

  const selectedRow = explorer.locator('.j3-ex-row[aria-selected="true"]');
  await expect(selectedRow).toHaveCSS("background-color", V5.explorerSelected);
  await expect(selectedRow).toHaveCSS("border-top-color", V5.explorerSelectedBorder);
  await expect(selectedRow).toHaveCSS("color", V5.heading);

  // Sortable column header toggling updates aria-sort.
  const nameHeader = explorer.locator('[role="columnheader"]').first();
  await expect(nameHeader).toHaveAttribute("aria-sort", "none");
  await nameHeader.locator(".j3-ex-sort").click();
  await expect(nameHeader).toHaveAttribute("aria-sort", "ascending");
  await nameHeader.locator(".j3-ex-sort").click();
  await expect(nameHeader).toHaveAttribute("aria-sort", "descending");
  // Restore default sort by Date.
  await explorer.locator('[role="columnheader"]').nth(1).locator(".j3-ex-sort").click();

  // Keyboard row navigation + Enter open + Backspace Up + visible D-050 focus ring.
  const firstRow = explorer.locator(".j3-ex-row").first();
  await firstRow.focus();
  await page.keyboard.press("ArrowDown");
  const secondRow = explorer.locator(".j3-ex-row").nth(1);
  await expect(secondRow).toBeFocused();
  await expect(secondRow).toHaveCSS("outline-style", "solid");
  await expect(secondRow).toHaveCSS("outline-width", "1px");
  await expect(secondRow).toHaveCSS("outline-color", "rgb(229, 57, 53)");
  await page.keyboard.press("Enter");
  await expect(secondRow).toHaveAttribute("aria-selected", "true");
  await expect(root.locator("#fb-open-log")).toContainText("Shipment photos");
  await page.keyboard.press("Backspace");
  await expect(root.locator("#fb-nav-log")).toHaveText('["Up"]');

  // Tab close emits close-tab and recovers active tab.
  const tabButtons = explorer.locator('[role="tab"]');
  await expect(tabButtons).toHaveCount(2);
  await tabButtons.nth(1).click();
  await expect(tabButtons.nth(1)).toHaveAttribute("aria-selected", "true");
  await explorer.locator(".j3-ex-close").nth(1).click();
  await expect(tabButtons).toHaveCount(1);
  await expect(tabButtons.first()).toHaveAttribute("aria-selected", "true");

  // Column resize and <= 720 px medium breakpoint apply on desktop viewports where the explorer exceeds 480 px.
  if ((page.viewportSize()?.width ?? 0) >= 720) {
    const sep0 = explorer.locator('[role="separator"].j3-ex-resize').first();
    const sort0 = explorer.locator(".j3-ex-sort").first();
    // The default columns show every heading in full.
    expect(await explorer.locator(".j3-ex-sort > .j3-ex-ellipsis").evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent))).toEqual([]);
    const sepBox = await sep0.boundingBox();
    const sortBox = await sort0.boundingBox();
    expect(sepBox).not.toBeNull();
    expect(sortBox).not.toBeNull();
    // 24x24 target size and zero overlap with the sort button.
    expect(sepBox.width).toBeGreaterThanOrEqual(24);
    expect(sepBox.height).toBeGreaterThanOrEqual(24);
    expect(sepBox.x).toBeGreaterThanOrEqual(sortBox.x + sortBox.width - 0.5);

    const initialDateWidth = Number(await sep0.getAttribute("aria-valuenow"));
    await sep0.focus();
    await page.keyboard.press("ArrowRight");
    expect(Number(await sep0.getAttribute("aria-valuenow"))).toBeLessThan(initialDateWidth);
    await page.keyboard.press("Home");
    expect(Number(await sep0.getAttribute("aria-valuenow"))).toBe(initialDateWidth);

    await page.mouse.move(sepBox.x + sepBox.width / 2, sepBox.y + sepBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(sepBox.x + sepBox.width / 2 + 24, sepBox.y + sepBox.height / 2);
    expect(Number(await sep0.getAttribute("aria-valuenow"))).toBeLessThan(initialDateWidth);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    expect(Number(await sep0.getAttribute("aria-valuenow"))).toBe(initialDateWidth);

    // RTL resize grip sits on the visual left (inline-end) of the column header and ArrowRight grows Date.
    const rtlExplorer = root.locator("#fb-explorer-rtl");
    const rtlSep0 = rtlExplorer.locator('[role="separator"].j3-ex-resize').first();
    const rtlSort0 = rtlExplorer.locator(".j3-ex-sort").first();
    const rtlSepBox = await rtlSep0.boundingBox();
    const rtlSortBox = await rtlSort0.boundingBox();
    expect(rtlSepBox.x + rtlSepBox.width).toBeLessThanOrEqual(rtlSortBox.x + 0.5);
    const rtlBefore = Number(await rtlSep0.getAttribute("aria-valuenow"));
    await rtlSep0.focus();
    await page.keyboard.press("ArrowRight");
    expect(Number(await rtlSep0.getAttribute("aria-valuenow"))).toBeGreaterThan(rtlBefore);

    // Medium container (640 px, <= 720 px) hides Navigation pane while keeping Type column visible.
    const medium = root.locator("#fb-explorer-medium");
    await expect(medium.locator(".j3-ex-pane")).toBeHidden();
    await expect(medium.locator(".j3-ex-head > :nth-child(3)")).toBeVisible();
  }

  // Empty Explorer folder reports consistent aria-rowcount=2.
  const emptyExplorer = root.locator("#fb-explorer-empty");
  await expect(emptyExplorer.locator('[role="grid"]')).toHaveAttribute("aria-rowcount", "2");
  await expect(emptyExplorer).toContainText("Folder is empty");

  // Narrow container (460 px, <= 480 px) hides Navigation pane, Type column, and resize handles, and sets aria-colcount=3 with exact column indices/spans.
  const narrow = root.locator("#fb-explorer-narrow");
  await expect(narrow.locator(".j3-ex-pane")).toBeHidden();
  await expect(narrow.locator(".j3-ex-head > :nth-child(3)")).toBeHidden();
  await expect(narrow.locator(".j3-ex-resize").first()).toBeHidden();
  await expect(narrow.locator('[role="grid"]')).toHaveAttribute("aria-colcount", "3");
  await expect(narrow.locator('.j3-ex-group-row [role="rowheader"]').first()).toHaveAttribute("aria-colspan", "3");
  await expect(narrow.locator(".j3-ex-head > :nth-child(1)")).toHaveAttribute("aria-colindex", "1");
  await expect(narrow.locator(".j3-ex-head > :nth-child(2)")).toHaveAttribute("aria-colindex", "2");
  await expect(narrow.locator(".j3-ex-head > :nth-child(4)")).toHaveAttribute("aria-colindex", "3");
  // The tab's close button ends 6 px before the tab's edge (html:2439); a group's triangle is the tree's 8 x 10 px one,
  // red and turned down while open, grey and pointing right while closed (html:365, A510).
  const tab = await explorer.locator(".j3-ex-tab-item").first().evaluate((el) => {
    const edge = el.getBoundingClientRect().right - Number.parseFloat(getComputedStyle(el).borderRightWidth);
    return edge - el.querySelector(".j3-ex-close").getBoundingClientRect().right;
  });
  expect(tab).toBeCloseTo(6, 1);
  const dateGroup = explorer.locator(".j3-ex-group").first();
  const triangle = dateGroup.locator(".j3-ex-triangle");
  await expect(dateGroup).toHaveAttribute("aria-expanded", "true");
  await expect(triangle).toHaveCSS("transform", "matrix(0, 1, -1, 0, 0, 0)");
  await expect(triangle).toHaveCSS("background-color", "rgb(229, 57, 53)");
  await expect(triangle).toHaveCSS("width", "8px");
  await expect(triangle).toHaveCSS("height", "10px");
  await dateGroup.click();
  await expect(dateGroup).toHaveAttribute("aria-expanded", "false");
  await expect(triangle).toHaveCSS("transform", "none");
  await expect(triangle).toHaveCSS("background-color", "rgb(212, 134, 139)");
  await dateGroup.click();
  await expect(dateGroup).toHaveAttribute("aria-expanded", "true");
  // Every heading starts 8 px in (html:2485), and at normal text the date's label and arrow are whole and clear of Size (A507).
  await expect(explorer.locator(".j3-ex-sort").first()).toHaveCSS("padding-left", "8px");
  const heading = await narrow.locator(".j3-ex-head > :nth-child(2) .j3-ex-sort").evaluate((sort) => {
    const label = sort.querySelector(".j3-ex-ellipsis");
    const size = sort.closest(".j3-ex-head").querySelector(":scope > :nth-child(4) .j3-ex-ellipsis").getBoundingClientRect();
    const [box, text, arrow] = [sort, label, sort.querySelector(".j3-ex-sort-mark")].map((el) => el.getBoundingClientRect());
    return {
      start: text.x - box.x, gap: arrow.x - text.right, arrow: arrow.width, whole: label.scrollWidth <= label.clientWidth,
      overflow: getComputedStyle(sort).overflowX, beforeSize: size.x - arrow.right,
    };
  });
  expect(heading.start).toBeCloseTo(8, 1);
  expect(heading.gap).toBeCloseTo(4, 1);
  expect(heading).toMatchObject({ arrow: 10, whole: true, overflow: "visible" });
  expect(heading.beforeSize).toBeGreaterThan(0);
  // Date sort button and ellipsis label stay clipped inside the Date column without overlapping Size, including at 200% text scale.
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  const dateHeaderBox = await narrow.locator(".j3-ex-head > :nth-child(2)").boundingBox();
  const dateSortBox = await narrow.locator(".j3-ex-head > :nth-child(2) .j3-ex-sort").boundingBox();
  const dateLabelBox = await narrow.locator(".j3-ex-head > :nth-child(2) .j3-ex-ellipsis").boundingBox();
  const sizeSortBox = await narrow.locator(".j3-ex-head > :nth-child(4) .j3-ex-sort").boundingBox();
  const dateLabelOverflow = await narrow.locator(".j3-ex-head > :nth-child(2) .j3-ex-ellipsis").evaluate((el) => {
    const cs = getComputedStyle(el);
    return { overflow: cs.overflow, textOverflow: cs.textOverflow };
  });
  expect(dateLabelOverflow.overflow).toBe("hidden");
  expect(dateLabelOverflow.textOverflow).toBe("ellipsis");
  expect(dateSortBox.x + dateSortBox.width).toBeLessThanOrEqual(sizeSortBox.x + 1);
  expect(dateLabelBox.x + dateLabelBox.width).toBeLessThanOrEqual(dateHeaderBox.x + dateHeaderBox.width + 1);
  await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
});

test("J3FileBrowser has zero horizontal overflow at 1440 px and 412 px and hydrates SSR cleanly", verification({
  component: "j3filebrowser",
  category: "reflow",
  states: ["desktop-1440", "mobile-412", "ssr-hydrate"],
  variants: ["classic", "explorer"],
  note: "Chromium 1440 px and 412 px reflow with zero horizontal overflow, plus SSR hydration with zero console/page errors or warnings.",
}), async ({ browser }) => {
  for (const width of [1440, 412]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    try {
      await fixture(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `zero horizontal overflow at ${width} px`).toBeLessThanOrEqual(0);
    } finally {
      await context.close();
    }
  }

  const ssrContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const ssrPage = await ssrContext.newPage();
  const issues = [];
  ssrPage.on("pageerror", (error) => issues.push(error.message));
  ssrPage.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") issues.push(`${msg.type()}: ${msg.text()}`);
  });
  try {
    await ssrPage.goto("/tests/browser/harness.html");
    await ssrPage.evaluate(() => import("/tests/browser/file-browser-ssr.ts").then(() => undefined));
    const pre = await ssrPage.evaluate(() => window.ssrHtml);
    expect(pre).toContain("j3-files-shell");
    expect(pre).toContain("j3-explorer");
    await ssrPage.evaluate(() => window.hydrate());
    expect(await ssrPage.evaluate(() => window.ssrHydrated)).toBe(true);
    expect(issues).toEqual([]);
  } finally {
    await ssrContext.close();
  }
});

test("J3FileBrowser explorer keeps v1.38's date and size widths on phones and room for the name at 200% text", verification({
  component: "j3filebrowser",
  category: "reflow",
  states: ["explorer", "narrow-container"],
  variants: ["explorer"],
  note: "Chromium used grid tracks at 412 and 360 px viewports: date 114 px and size 72 px at normal text; at 200% root text the name keeps at least 96 px and no cell passes the row's edge (A337).",
}), async ({ page }) => {
  const root = await fixture(page);
  const row = root.locator("#fb-explorer .j3-ex-row").first();
  const measure = () => row.evaluate((el) => ({
    columns: getComputedStyle(el).gridTemplateColumns.split(" ").map(parseFloat),
    overflow: el.scrollWidth - el.clientWidth,
    past: Math.max(...[...el.children].map((cell) => cell.getBoundingClientRect().right)) - el.getBoundingClientRect().right,
  }));
  for (const width of [412, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
    const normal = await measure();
    expect(normal.columns, `${width} px tracks`).toHaveLength(3);
    expect(normal.columns[0], `${width} px name`).toBeGreaterThanOrEqual(96);
    expect(normal.columns[1], `${width} px date`).toBeCloseTo(114, 1);
    expect(normal.columns[2], `${width} px size`).toBeCloseTo(72, 1);

    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    const scaled = await measure();
    expect(scaled.columns[0], `${width} px name at 200%`).toBeGreaterThanOrEqual(96);
    expect(scaled.overflow, `${width} px row overflow at 200%`).toBeLessThanOrEqual(0);
    expect(scaled.past, `${width} px cells past the row at 200%`).toBeLessThanOrEqual(0);
  }
});

test("J3FileBrowser: the tablist owns only tabs and the grid only rows, and arrow keys still move between tabs", verification({
  component: "j3filebrowser", category: "axe", states: ["explorer"], variants: ["explorer"],
  note: "axe-core rules for owned roles on the explorer, its rows forced to scroll.",
}), async ({ page }) => {
  const root = await fixture(page);
  const explorer = root.locator("#fb-explorer");
  const rows = explorer.locator(".j3-ex-rows > .j3-scroll-area-viewport");
  await expect(rows).toHaveAttribute("role", "rowgroup");
  await rows.evaluate((el) => { el.closest(".j3-ex-rows").style.height = "60px"; });
  await expect(rows).toHaveAttribute("tabindex", "0");
  const scan = await new AxeBuilder({ page }).include("#fb-explorer")
    .withRules(["aria-required-children", "aria-required-parent", "aria-valid-attr-value"]).analyze();
  expect(scan.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join()}`)).toEqual([]);
  const tabs = explorer.getByRole("tab");
  await tabs.first().focus();
  await page.keyboard.press("End");
  await expect(tabs.last()).toBeFocused();
});
