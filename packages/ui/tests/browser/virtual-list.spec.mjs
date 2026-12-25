import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const ROW = 26;
const OVERSCAN = 4;
const VIEW = 260 - 2; // the 260 px list less its 1 px frame above and below (A308)

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/virtual-list.ts").then(() => undefined));
  const root = page.locator("#virtual-lists");
  await expect(root.locator("#long [role=listitem]").first()).toBeVisible();
  return root;
};

const list = (root, id) => {
  const node = root.locator("#" + id);
  return { node, view: node.locator(".j3-scroll-area-viewport"), rows: node.locator("[role=listitem]"), spacer: node.locator("[role=list]") };
};

const resolved = (locator, name, property = "color") => locator.evaluate((el, [name, property]) => {
  const probe = el.ownerDocument.body.appendChild(document.createElement("i"));
  probe.style.setProperty(property, `var(${name})`);
  const value = getComputedStyle(probe).getPropertyValue(property);
  probe.remove();
  return value;
}, [name, property]);

/** Every drawn row: its index, its offset from the spacer top, its height, and the visible window it belongs to. */
const layout = view => view.evaluate(el => {
  const spacer = el.querySelector("[role=list]");
  const top = spacer.getBoundingClientRect().top;
  const rows = [...spacer.querySelectorAll("[role=listitem]")].map(row => {
    const box = row.getBoundingClientRect();
    return { index: Number(row.getAttribute("aria-posinset")) - 1, setsize: row.getAttribute("aria-setsize"), offset: box.top - top, height: box.height, text: row.textContent };
  });
  return { rows, scrollTop: el.scrollTop, viewport: el.clientHeight, total: spacer.getBoundingClientRect().height };
});

const expectAligned = ({ rows, scrollTop, viewport }) => {
  expect(rows.length).toBeGreaterThan(0);
  expect(rows.length).toBeLessThanOrEqual(Math.ceil(viewport / ROW) + 1 + 2 * OVERSCAN);
  for (const row of rows) {
    expect(row.offset).toBeCloseTo(row.index * ROW, 1);
    expect(row.height).toBeCloseTo(ROW, 1);
    expect(row.setsize).toBe("10000");
    expect(row.text).toBe("Row " + (row.index + 1));
  }
  const first = Math.floor(scrollTop / ROW);
  const last = Math.min(9999, Math.ceil((scrollTop + viewport) / ROW) - 1);
  const drawn = rows.map(row => row.index);
  for (let i = first; i <= last; i++) expect(drawn).toContain(i);
};

test("10,000 rows draw only the visible window plus the overscan, each at its index times the row height", verification({
  component: "j3virtuallist", category: "rendering",
  states: ["windowed-rows"], variants: ["default"],
  note: "Chromium DOM count and bounding boxes for a 260 px list of 10,000 rows at the default 26 px row height and overscan 4; no screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { view, spacer } = list(root, "long");
  const state = await layout(view);
  expect(state.viewport).toBe(VIEW);
  expect(state.total).toBe(10000 * ROW);
  expect(state.rows.length).toBeLessThanOrEqual(10 + 1 + 2 * OVERSCAN);
  expectAligned(state);
  await expect(spacer).toHaveAttribute("role", "list");
  await expect(view).toHaveAttribute("role", "region");
  await expect(view).toHaveAttribute("aria-label", "List long");
});

test("wheel scrolling keeps the drawn rows aligned and bounded", verification({
  component: "j3virtuallist", category: "reflow",
  states: ["windowed-rows", "wheel-scroll"], variants: ["default"],
  note: "Chromium mouse wheel over the list in several steps; the row offsets are measured against the spacer after each step.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { node, view } = list(root, "long");
  await node.hover({ position: { x: 60, y: 60 } });
  let previous = 0;
  for (const delta of [400, 1300, 5000]) {
    await page.mouse.wheel(0, delta);
    await expect.poll(() => view.evaluate(el => el.scrollTop)).toBeGreaterThan(previous);
    previous = await view.evaluate(el => el.scrollTop);
    await expect.poll(async () => {
      const state = await layout(view);
      return state.rows.some(row => row.index === Math.floor(state.scrollTop / ROW));
    }).toBe(true);
    expectAligned(await layout(view));
  }
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("keyboard scrolling from the single tab stop keeps rows aligned and End reaches the last row", verification({
  component: "j3virtuallist", category: "keyboard",
  states: ["windowed-rows", "keyboard-scroll"], variants: ["default"],
  note: "Chromium Tab into the scroll viewport, then PageDown, ArrowDown and End; rows add no tab stops. No screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { view, rows } = list(root, "long");
  for (let i = 0; i < 20 && !(await view.evaluate(el => el === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(view).toBeFocused();
  await expect(rows.first()).not.toHaveAttribute("tabindex");
  await page.keyboard.press("PageDown");
  await expect.poll(() => view.evaluate(el => el.scrollTop)).toBeGreaterThan(100);
  await page.keyboard.press("ArrowDown");
  await expect.poll(async () => {
    const state = await layout(view);
    return state.rows.some(row => row.index === Math.floor(state.scrollTop / ROW));
  }).toBe(true);
  expectAligned(await layout(view));
  await page.keyboard.press("End");
  await expect.poll(() => view.evaluate(el => el.scrollHeight - el.clientHeight - el.scrollTop)).toBeLessThanOrEqual(1);
  await expect(rows.last()).toHaveAttribute("aria-posinset", "10000");
  expectAligned(await layout(view));
});

test("scrollToIndex reaches the last row, clamps past the end and reports each range", verification({
  component: "j3virtuallist", category: "structure",
  states: ["windowed-rows", "scroll-to-index", "range-event"], variants: ["default"],
  note: "Chromium: the exposed scrollToIndex called on the mounted instance; range events recorded by the harness listener.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { view, rows } = list(root, "long");
  await expect.poll(() => page.evaluate(() => window.virtualRanges.long.at(-1))).toEqual({ start: 0, end: 14 });
  await page.evaluate(() => window.virtualLists.long.scrollToIndex(9999));
  await expect.poll(() => view.evaluate(el => el.scrollTop)).toBe(10000 * ROW - VIEW);
  await expect(rows.last()).toHaveAttribute("aria-posinset", "10000");
  const viewBox = await view.boundingBox();
  const lastBox = await rows.last().boundingBox();
  expect(lastBox.y + lastBox.height).toBeCloseTo(viewBox.y + viewBox.height, 0);
  await expect.poll(() => page.evaluate(() => window.virtualRanges.long.at(-1))).toEqual({ start: Math.floor((10000 * ROW - VIEW) / ROW) - OVERSCAN, end: 10000 });
  expectAligned(await layout(view));
  await page.evaluate(() => window.virtualLists.long.scrollToIndex(5000, "center"));
  await expect.poll(() => view.evaluate(el => el.scrollTop)).toBe(5000 * ROW - (VIEW - ROW) / 2);
  await page.evaluate(() => window.virtualLists.long.scrollToIndex(1e9));
  await expect.poll(() => view.evaluate(el => el.scrollTop)).toBe(10000 * ROW - VIEW);
  await page.evaluate(() => window.virtualLists.long.scrollToIndex(-10));
  await expect.poll(() => view.evaluate(el => el.scrollTop)).toBe(0);
  await expect.poll(() => page.evaluate(() => window.virtualRanges.long.at(-1))).toEqual({ start: 0, end: 14 });
  const ranges = await page.evaluate(() => window.virtualRanges.long);
  for (let i = 1; i < ranges.length; i++) expect(ranges[i]).not.toEqual(ranges[i - 1]);
});

test("an empty list shows its message and no list role", verification({
  component: "j3virtuallist", category: "structure",
  states: ["empty"], variants: ["default"],
  note: "Chromium DOM and computed colour of the default empty message.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { node, spacer, rows } = list(root, "empty");
  await expect(spacer).toHaveCount(0);
  await expect(rows).toHaveCount(0);
  const message = node.locator(".j3-virtual-list-empty");
  await expect(message).toHaveText("No items");
  await expect(message).toHaveCSS("color", await resolved(root, "--color-v5-muted"));
  await expect(message).toHaveCSS("padding-left", await resolved(root, "--v5-size-space-8", "padding-left"));
  await expect(node.locator(".j3-scroll-area-viewport")).not.toHaveAttribute("tabindex");
  expect(await page.evaluate(() => window.virtualRanges.empty)).toEqual([{ start: 0, end: 0 }]);
});

test("a 1 px track frame counts in the given height, 12 px stay free at the end, and rows have no stripes or lines (A308)", verification({
  component: "j3virtuallist", category: "appearance",
  states: ["windowed-rows", "short"], variants: ["default"],
  note: "Chromium computed frame, padding, row fill and row border of a 10,000-row list and a 3-row list against the resolved --color-v5-track, --v5-size-hair, --v5-size-gutter and --v5-size-space-8.",
}), async ({ page }) => {
  const root = await fixture(page);
  const track = await resolved(root, "--color-v5-track");
  const inset = await resolved(root, "--v5-size-space-8", "padding-left");
  for (const [id, height] of [["long", 260], ["short", 120]]) {
    const { node, view, rows } = list(root, id);
    for (const side of ["top", "right", "bottom", "left"]) {
      await expect(node).toHaveCSS(`border-${side}-width`, "1px");
      await expect(node).toHaveCSS(`border-${side}-style`, "solid");
      await expect(node).toHaveCSS(`border-${side}-color`, track);
    }
    expect(await node.evaluate(el => el.getBoundingClientRect().height)).toBe(height);
    await expect(view).toHaveCSS("padding-right", "12px");
    await expect(rows.nth(0)).toHaveCSS("padding-left", inset);
    for (const i of [0, 1, 2]) {
      await expect(rows.nth(i)).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(rows.nth(i)).toHaveCSS("border-bottom-width", "0px");
      expect(await rows.nth(i).evaluate(el => el.getBoundingClientRect().height)).toBe(26);
    }
  }
});

test("plain text starts at the top of its row, not in the middle (A353)", verification({
  component: "j3virtuallist", category: "appearance",
  states: ["windowed-rows"], variants: ["default"],
  note: "Chromium layout: with an 18 px line in a 26 px row, the text sits in a line that starts at the row's top edge, as v1.38 draws it. Centred in the row it would sit 4 px lower.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { rows } = list(root, "long");
  const at = await rows.first().evaluate(el => {
    el.style.lineHeight = "18px"; // the harness page has no line height of its own
    const range = document.createRange();
    range.selectNodeContents(el);
    const text = range.getBoundingClientRect(), row = el.getBoundingClientRect();
    return { row: row.height, top: text.top - row.top, expected: (18 - text.height) / 2 };
  });
  expect(at.row).toBe(26);
  expect(Math.abs(at.top - at.expected)).toBeLessThanOrEqual(1);
});

test("without a height prop the list stays bounded: 240 px by default, or the size its parent or flex column gives it", verification({
  component: "j3virtuallist", category: "reflow",
  states: ["windowed-rows", "unsized"], variants: ["default", "sized-parent", "parent-sized", "flex"],
  note: "Chromium: 10,000 rows with no height prop in block flow, inside a 300 px parent with no sizing of its own (keeps 240 px), inside a 300 px parent with height 100%, and as flex 1 in a 400 px column under a 40 px toolbar.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const [id, height] of [["unsized", 240], ["plain", 240], ["parented", 300], ["flexed", 360]]) {
    const { node, view, rows } = list(root, id);
    expect(await node.evaluate(el => el.getBoundingClientRect().height)).toBe(height);
    expect(await view.evaluate(el => el.clientHeight)).toBe(height - 2); // the 1 px frame above and below
    expect(await rows.count()).toBeLessThanOrEqual(Math.ceil(height / ROW) + 1 + OVERSCAN);
    await view.evaluate(el => (el.scrollTop = 26 * 5000));
    await expect.poll(() => rows.first().getAttribute("aria-posinset")).toBe(String(5000 + 1 - OVERSCAN));
    expect(await rows.count()).toBeLessThanOrEqual(Math.ceil(height / ROW) + 1 + 2 * OVERSCAN);
  }
});

test("the rows keep an 18 px line whatever line height stands around the list", verification({
  component: "j3virtuallist", category: "appearance",
  states: ["windowed-rows"], variants: ["default"],
  note: "Chromium computed line height of the first row, with the list in a parent with line-height 2 (A535).",
}), async ({ page }) => {
  const root = await fixture(page);
  const { node, rows } = list(root, "parented");
  await node.evaluate(el => { el.parentElement.style.lineHeight = "2"; });
  await expect(node.locator("xpath=..")).toHaveCSS("line-height", /^(2[0-9]|3[0-9])/);
  expect(await rows.first().evaluate(el => parseFloat(getComputedStyle(el).lineHeight))).toBeCloseTo(18, 1);
});
