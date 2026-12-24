import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const PLACES = {
  j3buttongroup: { scroller: "#group-long .j3-button-group", last: ".j3-button" },
  j3jsonviewer: { scroller: "#json-long .j3-json-viewer", last: ".j3-json-line" },
  j3chart: { scroller: "#chart .j3-plot-table-wrap", last: "tbody tr" },
};
const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/kit-scroll-bars.ts").then(() => undefined));
  const root = page.locator("#kit-scroll-bars");
  await root.locator("#chart button.j3-plot-toggle").click();
  await expect(root.locator(".j3-plot-table-wrap")).toBeVisible();
  return root;
};
const rect = locator => locator.evaluate(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, bottom: r.bottom, right: r.right }; });

for (const [component, { scroller, last }] of Object.entries(PLACES)) {
  test(`${component} scrolls sideways with the kit bar, which covers no content`, verification({
    component, category: "structure", states: ["overflow", "hover", "dragging"], variants: ["v-j3-scroll"],
    note: "Chromium with a real mouse: the native bar is hidden, the horizontal gutter lies below the last row, and dragging its thumb scrolls the element.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const view = root.locator(scroller);
    const gutter = root.locator(`${scroller} + .j3-scroll-overlay > .j3-scroll-area-gutter--across`);
    await expect(gutter).toHaveCount(1);
    expect(await view.evaluate(el => getComputedStyle(el).scrollbarWidth)).toBe("none");
    await view.scrollIntoViewIfNeeded();
    const box = await rect(view);
    await page.mouse.move(box.x + 30, box.y + 10);
    await expect(gutter).toHaveClass(/j3-scroll-area-gutter--shown/);
    await view.evaluate(el => { el.scrollTop = el.scrollHeight; });
    await expect.poll(async () => (await rect(gutter)).y - (await rect(view.locator(last).last())).bottom).toBeGreaterThanOrEqual(-0.5);
    const thumb = await rect(gutter.locator(".j3-scroll-area-thumb"));
    await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + thumb.height / 2);
    await page.mouse.down();
    await page.mouse.move(thumb.x + thumb.width / 2 + 30, thumb.y + thumb.height / 2, { steps: 4 });
    await page.mouse.up();
    expect(await view.evaluate(el => el.scrollLeft)).toBeGreaterThan(10);
  });

  test(`${component} keeps the system bar and no extra room in forced colours`, verification({
    component, category: "appearance", states: ["forced-colors"], variants: ["v-j3-scroll"],
    note: "Chromium forced-colours emulation: the browser's own bar is back, the kit gutter is not drawn and its room is gone.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const view = root.locator(scroller);
    const pad = () => view.evaluate(el => parseFloat(getComputedStyle(el).paddingBottom));
    await expect.poll(pad).toBeGreaterThanOrEqual(12);
    const before = await pad();
    await page.emulateMedia({ forcedColors: "active" });
    expect(await view.evaluate(el => getComputedStyle(el).scrollbarWidth)).toBe("auto");
    await expect(root.locator(`${scroller} + .j3-scroll-overlay > .j3-scroll-area-gutter--across`)).toBeHidden();
    expect(before - await pad()).toBe(12);
  });
}

test("the table view's vertical bar stands beside the numbers, and its keys scroll", verification({
  component: "j3chart", category: "keyboard", states: ["overflow", "focus-visible"], variants: ["v-j3-scroll"],
  note: "Chromium: scrolled to the end, the table ends before the vertical gutter; Tab reaches the region, the bar shows and ArrowDown scrolls it.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { scroller } = PLACES.j3chart;
  const view = root.locator(scroller);
  const gutter = root.locator(`${scroller} + .j3-scroll-overlay > .j3-scroll-area-gutter:not(.j3-scroll-area-gutter--across)`);
  await expect(gutter).toHaveCount(1);
  await expect(view).toHaveAttribute("tabindex", "0");
  await root.locator("#chart button.j3-plot-toggle").focus();
  await page.keyboard.press("Tab");
  await expect(view).toBeFocused();
  await expect(gutter).toHaveClass(/j3-scroll-area-gutter--shown/);
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => view.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await view.evaluate(el => { el.scrollLeft = el.scrollWidth; });
  await expect.poll(async () => (await rect(gutter)).x - (await rect(view.locator("table"))).right).toBeGreaterThanOrEqual(-0.5);
});

test("a long button group shows the bar on Tab, and a press low on a button reaches the button", verification({
  component: "j3buttongroup", category: "keyboard", states: ["overflow", "focus-visible", "hover"], variants: ["v-j3-scroll"],
  note: "Chromium: the bottom pixel row of a button takes the press while the bar is shown; Tab to the last button scrolls it into view; a short group keeps its height.",
}), async ({ page }) => {
  const root = await fixture(page);
  const view = root.locator(PLACES.j3buttongroup.scroller);
  const gutter = root.locator(`${PLACES.j3buttongroup.scroller} + .j3-scroll-overlay > .j3-scroll-area-gutter--across`);
  await expect(gutter).toHaveCount(1);
  const button = await rect(view.locator(".j3-button").first());
  await page.mouse.move(button.x + 10, button.y + 4);
  await expect(gutter).toHaveClass(/j3-scroll-area-gutter--shown/);
  await page.mouse.click(button.x + 10, button.bottom - 1);
  expect(await page.evaluate(() => window.kitPresses)).toEqual(["Review"]);
  await page.mouse.move(0, 0);
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  await expect(view.locator(".j3-button").last()).toBeFocused();
  await expect(gutter).toHaveClass(/j3-scroll-area-gutter--shown/);
  await expect.poll(() => view.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  expect((await rect(root.locator("#group-short .j3-button-group"))).height).toBe(24);
  await expect(root.locator("#group-short .j3-scroll-area-gutter")).toHaveCount(0);
});

test("the JSON viewer shows the bar on keyboard focus and scrolls to its Copy button", verification({
  component: "j3jsonviewer", category: "keyboard", states: ["overflow", "focus-visible"], variants: ["v-j3-scroll"],
  note: "Chromium: Tab to the tree shows the bar; the next Tab reaches Copy $ and scrolls it into view; a short tree has no bar and no extra room.",
}), async ({ page }) => {
  const root = await fixture(page);
  const view = root.locator(PLACES.j3jsonviewer.scroller);
  await root.locator("#group-short .j3-button").last().focus();
  await page.keyboard.press("Tab");
  await expect(view.locator('[role="treeitem"]').first()).toBeFocused();
  await expect(root.locator(`${PLACES.j3jsonviewer.scroller} + .j3-scroll-overlay > .j3-scroll-area-gutter--across`)).toHaveClass(/j3-scroll-area-gutter--shown/);
  await page.keyboard.press("Tab");
  await expect(view.locator(".j3-json-all button")).toBeFocused();
  await expect.poll(() => view.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  await expect(root.locator("#json-short .j3-scroll-area-gutter")).toHaveCount(0);
  expect(await root.locator("#json-short .j3-json-viewer").evaluate(el => getComputedStyle(el).paddingBottom)).toBe("8px");
});

test("an amount wider than its place scrolls under a thin browser bar in the bar's colour", verification({
  component: "j3money", category: "keyboard", states: ["overflow", "forced-colors"], variants: ["native-bar"],
  note: "Chromium: no kit bar is added; wheel and arrow keys scroll the amount; the line is no taller than with the default bar; forced colours bring the default bar back.",
}), async ({ page }) => {
  const root = await fixture(page);
  const view = root.locator("#money .j3-money-val");
  await view.scrollIntoViewIfNeeded();
  expect(await view.evaluate(el => el.scrollWidth - el.clientWidth)).toBeGreaterThan(20);
  await expect(root.locator("#money .j3-scroll-overlay")).toHaveCount(0);
  const bar = () => view.evaluate(el => { const s = getComputedStyle(el); return [s.scrollbarWidth, s.scrollbarColor]; });
  const [width, color] = await bar();
  expect(width).toBe("thin");
  expect(color).toBe(await view.evaluate(el => {
    const probe = el.ownerDocument.createElement("i");
    probe.style.scrollbarColor = "var(--color-v5-thumb-indicator) transparent";
    el.parentElement.append(probe);
    const value = getComputedStyle(probe).scrollbarColor;
    probe.remove();
    return value;
  }));
  const [thin, normal] = await view.evaluate(el => {
    const height = () => el.getBoundingClientRect().height;
    const now = height();
    el.style.scrollbarWidth = "auto";
    const before = height();
    el.style.scrollbarWidth = "";
    return [now, before];
  });
  expect(thin).toBeLessThanOrEqual(normal);
  const left = () => view.evaluate(el => el.scrollLeft);
  const box = await rect(view);
  await page.mouse.move(box.x + 20, box.y + 6);
  await page.mouse.wheel(30, 0);
  await expect.poll(left).toBeGreaterThan(0);
  await view.evaluate(el => { el.scrollLeft = 0; });
  await root.locator("#json-short button").last().focus();
  await page.keyboard.press("Tab");
  await expect(view).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(left).toBeGreaterThan(0);
  await page.emulateMedia({ forcedColors: "active" });
  expect(await bar()).toEqual(["auto", "auto"]);
});

test.describe("touch", () => {
  test.use({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });

  test("the JSON viewer's arrows have a 24 px touch target in unchanged 22 px rows", verification({
    component: "j3jsonviewer", category: "structure", states: ["rest", "collapsed"], variants: ["coarse-pointer"],
    note: "Chromium touch emulation: the target is 24 by 24 px, covers the row's indent and no text, a tap in the indent closes the branch, and row and arrow keep their size.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const row = root.locator('#json-short [role="treeitem"][aria-level="2"]').first();
    const toggle = row.locator(".j3-json-toggle");
    await row.scrollIntoViewIfNeeded();
    expect(await toggle.evaluate(el => { const s = getComputedStyle(el, "::before"); return [parseFloat(s.width), parseFloat(s.height)]; })).toEqual([24, 24]);
    const [line, arrow, key] = [await rect(row), await rect(toggle), await rect(row.locator(".j3-json-key"))];
    expect([line.height, arrow.width]).toEqual([22, 16]);
    const hit = (x, y) => page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.className ?? "", [x, y]);
    const middle = arrow.y + arrow.height / 2;
    expect(await hit(arrow.x - 7, middle)).toContain("j3-json-toggle");
    expect(await hit(key.x + 1, middle)).toContain("j3-json-key");
    await expect(row).toHaveAttribute("aria-expanded", "true");
    await page.touchscreen.tap(arrow.x - 6, middle);
    await expect(row).toHaveAttribute("aria-expanded", "false");
  });

  test("a long button group keeps its height on touch", verification({
    component: "j3buttongroup", category: "structure", states: ["overflow"], variants: ["coarse-pointer", "v-j3-scroll"],
    note: "Chromium touch emulation: the bar is an indicator over the buttons that takes no press, so no room is added below them.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const { scroller } = PLACES.j3buttongroup;
    const gutter = root.locator(`${scroller} + .j3-scroll-overlay > .j3-scroll-area-gutter--across`);
    await expect(gutter).toHaveCount(1);
    expect(await root.locator(scroller).evaluate(el => getComputedStyle(el).paddingBottom)).toBe("0px");
    expect(await gutter.evaluate(el => getComputedStyle(el).pointerEvents)).toBe("none");
  });
});
