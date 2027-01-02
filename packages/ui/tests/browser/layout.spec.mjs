import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/layout.ts").then(() => undefined));
  return page.locator("#layouts");
};

const token = (locator, name) => locator.evaluate((el, name) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.width = `var(${name})`;
  const value = getComputedStyle(probe).width;
  probe.remove();
  return value;
}, name);

const boxes = locator => locator.evaluateAll(nodes => nodes.map(node => {
  const { x, y, width, height } = node.getBoundingClientRect();
  return { x, y, width, height };
}));

const noOverflow = async layout => {
  expect(await layout.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
};

const usesGap = async (root, ids) => {
  const gap = await token(root, "--v5-size-gap");
  expect(gap).toBe("8px");
  for (const id of ids) {
    const layout = root.locator("#" + id);
    await expect(layout).toHaveCSS("row-gap", gap);
    await expect(layout).toHaveCSS("column-gap", gap);
    await noOverflow(layout);
  }
};

test("stack places children in one column with the v5 gap or an explicit gap and padding", verification({
  component: "j3stack", category: "reflow",
  states: ["default", "explicit-gap", "padding"], variants: ["default"],
  note: "Chromium computed layout at desktop 1280 px and narrow 360 px. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await usesGap(root, ["stack"]);
  const stack = await boxes(root.locator("#stack > div"));
  expect(stack[1].y - (stack[0].y + stack[0].height)).toBeCloseTo(8, 0);
  expect(stack[1].x).toBe(stack[0].x);
  const custom = root.locator("#stack-gap");
  await expect(custom).toHaveCSS("row-gap", "4px");
  await expect(custom).toHaveCSS("padding-top", "12px");
});

test("cluster keeps source order in a row and wraps only when the width runs out", verification({
  component: "j3cluster", category: "reflow",
  states: ["default", "wrap"], variants: ["default"],
  note: "Chromium computed layout: one row at desktop 1280 px, several rows at narrow 360 px. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await usesGap(root, ["cluster"]);
  const cluster = root.locator("#cluster");
  await expect(cluster).toHaveCSS("display", "flex");
  await expect(cluster).toHaveCSS("flex-wrap", "wrap");
  const items = await boxes(root.locator("#cluster > span"));
  expect(items[1].x).toBeGreaterThan(items[0].x);
  const rows = new Set(items.map(item => Math.round(item.y)));
  expect(rows.size > 1).toBe(page.viewportSize().width < 600);
});

test("cluster with wrap=false keeps all items on one row", verification({
  component: "j3cluster", category: "reflow",
  states: ["nowrap"], variants: ["default"],
  note: "Chromium computed layout at desktop 1280 px and narrow 360 px: flex-wrap is nowrap and every item stays on one row. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const cluster = root.locator("#cluster-nowrap");
  await expect(cluster).toHaveCSS("display", "flex");
  await expect(cluster).toHaveCSS("flex-wrap", "nowrap");
  const items = await boxes(root.locator("#cluster-nowrap > span"));
  const rows = new Set(items.map(item => Math.round(item.y)));
  expect(rows.size).toBe(1);
});

test("grid makes equal columns from the default count or a minimum width", verification({
  component: "j3grid", category: "reflow",
  states: ["default", "min-width"], variants: ["default"],
  note: "Chromium computed layout at desktop 1280 px and narrow 360 px. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await usesGap(root, ["grid", "grid-min"]);
  const grid = await boxes(root.locator("#grid > p"));
  expect(grid[0].y).toBe(grid[1].y);
  expect(Math.abs(grid[0].width - grid[1].width)).toBeLessThan(1);
  expect(grid[2].x).toBe(grid[0].x);
  const fitted = await boxes(root.locator("#grid-min > p"));
  const perRow = fitted.filter(cell => cell.y === fitted[0].y).length;
  const available = await root.locator("#grid-min").evaluate(el => el.clientWidth);
  expect(perRow).toBe(Math.max(1, Math.floor((available + 8) / (160 + 8))));
  for (const cell of fitted) expect(cell.width).toBeGreaterThanOrEqual(Math.min(160, available) - 0.5);
});

// One test per component, so each one's evidence names its own selection and structure coverage.
for (const [component, id, chrome] of [["j3stack", "stack", "chrome"], ["j3cluster", "cluster", "chrome-cluster"], ["j3grid", "grid", "chrome-grid"]]) {
  test(`${component} follows content selection, keeps editable fields selectable and adds no role or tab stop`, verification({
    component, category: "appearance",
    states: ["content", "chrome"], variants: ["default"],
    note: "Chromium computed user-select on the layout root, on chrome text and on an input in a chrome layout, and the absence of role and tabindex. No manual keyboard or screen reader claim.",
  }), async ({ page }) => {
    const root = await fixture(page);
    await expect(root.locator("#" + id)).toHaveCSS("user-select", "text");
    const locked = root.locator("#" + chrome);
    await expect(locked).toHaveCSS("user-select", "none");
    await expect(locked.getByText("Chrome label")).toHaveCSS("user-select", "none");
    await expect(locked.locator("input")).toHaveCSS("user-select", "text");
    for (const layout of [root.locator("#" + id), locked]) {
      await expect(layout).not.toHaveAttribute("role");
      await expect(layout).not.toHaveAttribute("tabindex");
    }
  });
}
