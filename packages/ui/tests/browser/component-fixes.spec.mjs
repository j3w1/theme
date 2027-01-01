import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

test.use({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/component-fixes.ts").then(() => undefined));
  expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
});

const textScales = [16, 32];
const scaleText = (page, size) => page.evaluate(size => {
  document.documentElement.style.fontSize = `${size}px`;
}, size);
const verify = (component, category, states, variants, note) => verification({
  component, category, states, variants, note: `Chromium at 412 CSS px, coarse pointer, 16 px and 32 px root fonts (rem scaling). ${note}`,
});

test("stacked headers contain long labels, with sorting and inline filtering available", verify(
  "j3table", "structure", ["default", "sorted", "filtered"], ["stack"], "Checks DOM geometry and control behavior.",
), async ({ page }) => {
  const example = page.locator("#stack-table");
  const headers = example.locator("thead tr:first-child > th");
  const sortHeader = example.locator(".j3-data-table thead th").filter({ has: page.getByRole("button", { name: /^Order/ }) });
  const sort = sortHeader.getByRole("button");
  const filter = example.getByRole("textbox", { name: "Filter order" });
  const dataRows = example.locator(".j3-data-table tbody:not(.j3-table-column-set) > tr");
  for (const size of textScales) {
    await scaleText(page, size);
    expect(await sortHeader.evaluate(cell => cell.getBoundingClientRect().width)).toBeGreaterThan(40);
    expect(await headers.evaluateAll(cells => cells.every(cell => {
      const range = document.createRange();
      range.selectNodeContents(cell.querySelector(".j3-button-label") ?? cell);
      const frame = cell.getBoundingClientRect();
      return getComputedStyle(cell).position !== "sticky" && Array.from(range.getClientRects()).every(
        text => text.left >= frame.left && text.right <= frame.right && text.bottom <= frame.bottom,
      );
    }))).toBe(true);

    const expectedDirection = size === 16 ? "ascending" : "descending";
    await sort.click();
    await expect(sortHeader).toHaveAttribute("aria-sort", expectedDirection);
    await expect(dataRows.first()).toContainText(size === 16 ? "A12" : "B15");
    await filter.fill("B15");
    await expect(dataRows).toHaveCount(1);
    await expect(dataRows.first()).toContainText("Lima");
    await filter.fill("");
    await expect(dataRows).toHaveCount(2);
  }
});

test("count pills grow with the text and the unread dot keeps its size", verify(
  "j3chatrow", "appearance", ["unread"], ["count", "dot"], "Checks numeral bounds and dot dimensions.",
), async ({ page }) => {
  const badges = page.locator("#unread-badges");
  for (const size of textScales) {
    await scaleText(page, size);
    const counts = badges.locator(".j3-chat-row-count:not(.j3-chat-row-count--dot)");
    await expect(counts).toHaveText(["2", "12"]);
    expect(await counts.evaluateAll(pills => pills.every(pill => {
      const range = document.createRange();
      range.selectNodeContents(pill);
      const box = pill.getBoundingClientRect();
      const ink = range.getBoundingClientRect();
      return (parseFloat(getComputedStyle(pill).fontSize) < 20 ? box.height === 20 : box.height >= 39)
        && ink.top >= box.top && ink.bottom <= box.bottom;
    }))).toBe(true);
    const dot = await badges.locator(".j3-chat-row-count--dot").boundingBox();
    expect(dot).toMatchObject({ width: 10, height: 10 });
  }
});

test("plain inputs and clearable fields with add-ons accommodate doubled text", verify(
  "j3textfield", "appearance", ["default", "filled"], ["plain", "clearable"], "Checks control and add-on geometry with descender text.",
), async ({ page }) => {
  const fields = page.locator("#text-inputs");
  for (const size of textScales) {
    await scaleText(page, size);
    const inputs = fields.getByRole("textbox");
    await expect(inputs).toHaveCount(2);
    await expect(inputs.first()).toHaveValue("g j p q y");
    await expect(inputs.last()).toHaveValue("g j p q y");
    expect(await fields.locator(".j3-text-field-box").evaluateAll((boxes, size) => boxes.every((box, index) => {
      const input = box.querySelector("input");
      const inputHeight = input.getBoundingClientRect().height;
      const boxHeight = box.getBoundingClientRect().height;
      return boxHeight >= inputHeight + 2 &&
        (size === 16 ? boxHeight === (index === 0 ? 24 : 34) && inputHeight === 22
          : inputHeight > parseFloat(getComputedStyle(input).fontSize)) &&
        Array.from(box.querySelectorAll(".j3-text-field-addon")).every(addon =>
          addon.getBoundingClientRect().height >= parseFloat(getComputedStyle(addon).lineHeight),
        );
    }), size)).toBe(true);
    await expect(fields.getByRole("button", { name: "Clear Clearable field" })).toBeVisible();
  }
});

test("empty chart and operations plot use the same neutral wording", verify(
  "j3chart", "appearance", ["empty"], ["chart", "operations plot"], "Checks the complete rendered empty text in both plot paths.",
), async ({ page }) => {
  const states = page.locator("#empty-charts .j3-empty-state");
  for (const size of textScales) {
    await scaleText(page, size);
    await expect(states).toHaveText(["No observations", "No observations"]);
  }
});

test("row numbers can stay on with the toolbar switch hidden", verify(
  "j3datatable", "structure", ["default", "numbered"], ["switch visible", "switch hidden"], "Checks toolbar, row numbers, and the actions slot.",
), async ({ page }) => {
  const example = page.locator("#number-options");
  const defaultTable = example.locator(".default-numbers");
  const hidden = example.locator(".hidden-numbers");
  for (const size of textScales) {
    await scaleText(page, size);
    const toggle = defaultTable.getByRole("switch", { name: "Show numbers" });
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(defaultTable.getByRole("columnheader", { name: "#", exact: true })).toHaveCount(size === 16 ? 1 : 0);
    await expect(hidden.getByRole("columnheader", { name: "#", exact: true })).toBeVisible();
    await expect(hidden.locator(".j3-data-table-toolbar")).toHaveCount(0);
    await expect(example.locator(".other-actions").getByRole("button", { name: "Export" })).toBeVisible();
  }
});

test("edge-label pill contains measured text after the viewport text scale changes", verify(
  "j3graph", "appearance", ["default"], ["automatic layout"], "Compares SVG geometry in local coordinates and checks that growth is reversible.",
), async ({ page }) => {
  const label = page.locator("#graph-label .j3-graph-edge-label").first();
  const pillWidth = () => label.locator("rect").evaluate(rect => rect.getBBox().width);
  const containsText = () => label.evaluate(group => {
    const rect = group.querySelector("rect").getBBox();
    const ink = group.querySelector("text").getBBox();
    return ink.width > 0 && ink.x >= rect.x && ink.y >= rect.y
      && ink.x + ink.width <= rect.x + rect.width && ink.y + ink.height <= rect.y + rect.height;
  });
  await expect(label).toContainText("Review needed");
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await scaleText(page, textScales[0]);
  await expect.poll(containsText).toBe(true);
  const normal = await pillWidth();
  await scaleText(page, textScales[1]);
  await expect.poll(pillWidth).toBeGreaterThan(normal);
  await expect.poll(containsText).toBe(true);
  await scaleText(page, textScales[0]);
  await expect.poll(pillWidth).toBe(normal);
});

test("waiting and blocked have distinct words and glyphs, and custom labels stay", verify(
  "j3status", "appearance", ["waiting", "blocked"], ["default", "custom label"], "Checks words and glyph shapes without depending on colour alone.",
), async ({ page }) => {
  const statuses = page.locator("#workflow-status .j3-status");
  for (const size of textScales) {
    await scaleText(page, size);
    await expect(statuses).toHaveText(["Waiting", "Blocked", "Awaiting reply"]);
    const glyphs = await statuses.locator("svg path").evaluateAll(paths => paths.map(path => path.getAttribute("d")));
    expect(glyphs[0]).not.toBe(glyphs[1]);
    expect(glyphs[0]).toBe(glyphs[2]);
  }
});

test("standalone TextField and Textarea labels both take the bright role", verify(
  "j3textarea", "appearance", ["default"], ["standalone labels"], "Checks label colour on both components against the resolved role.",
), async ({ page }) => {
  const labels = page.locator("#field-labels label");
  for (const size of textScales) {
    await scaleText(page, size);
    await expect(labels).toHaveText(["Order", "Notes"]);
    expect(await labels.evaluateAll(items => {
      const swatch = document.createElement("span");
      swatch.style.color = "var(--color-v5-bright)";
      items[0].parentElement.append(swatch);
      const bright = getComputedStyle(swatch).color;
      swatch.remove();
      return items.every(label => getComputedStyle(label).color === bright);
    })).toBe(true);
  }
});
