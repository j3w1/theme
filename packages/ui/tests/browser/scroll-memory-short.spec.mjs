import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const PANES = { j3scrollarea: ["area", "#area > .j3-scroll-area-viewport"], j3panel: ["panel", "#panel .j3-panel-body"], j3sidebarnav: ["nav", "#nav"] };

for (const [component, [key, selector]] of Object.entries(PANES)) {
  const about = (states, note) => verification({
    component, category: "structure", states, variants: ["scroll-key"], note: `Chromium, real layout and history (#582): ${note}. Firefox, WebKit and touch hardware not run.`,
  });
  const open = async page => {
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/scroll-memory-short.ts").then(() => undefined));
    const pane = page.locator(selector);
    const top = () => pane.evaluate(el => Math.round(el.scrollTop));
    return {
      pane, top,
      saved: () => page.evaluate(key => history.state?.["j3:scroll:" + key]?.top, key),
      set: change => page.evaluate(change => { Object.assign(window.shortPane, change); }, change),
      scroll: async to => {
        await pane.evaluate((el, to) => { el.scrollTop = to; }, to);
        await expect.poll(() => page.evaluate(key => history.state?.["j3:scroll:" + key]?.top, key)).toBe(to);
      },
    };
  };
  const wait = (page, ms) => page.waitForTimeout(ms);
  /** Saves 500, then opens the pane again while it has only a few rows. */
  const reopenShort = async ({ page, top, saved, set, scroll }, rows) => {
    await scroll(500);
    await set({ mounted: false, rows });
    await set({ mounted: true });
    await expect.poll(top).toBeLessThan(200);
    await wait(page, 100);
    expect(await saved()).toBe(500);
  };

  test(`${component}: a pane that opens too short keeps its place through Forward and Back, and shows it when it grows`, about(["restore", "short", "traversal"], "growth after the 1.5 s of retries"), async ({ page }) => {
    const it = await open(page);
    await reopenShort({ page, ...it }, 10);
    await page.evaluate(() => history.pushState({}, "", "#next"));
    await wait(page, 100);
    await page.goBack();
    await wait(page, 1700);
    expect(await it.saved()).toBe(500);
    await it.set({ rows: 60 });
    await expect.poll(it.top).toBe(500);
    expect(await it.saved()).toBe(500);
    // The wait is over: the pane follows the reader again, and nothing stays on it.
    await it.scroll(420);
    await it.set({ rows: 70 });
    await wait(page, 200);
    expect(await it.top()).toBe(420);
    expect(await it.pane.evaluate(el => el.style.overflowAnchor)).toBe("");
  });

  test(`${component}: without a scrollKey a shrink, hiding and showing work as the browser does them`, about(["no-key"], "review a2: nothing is remembered, so nothing is written back"), async ({ page }) => {
    const { pane, top, set } = await open(page);
    await set({ keyed: false });
    await pane.evaluate(el => { el.scrollTop = 1000; });
    await wait(page, 100);
    await set({ rows: 40 });
    await wait(page, 300);
    expect(await top()).toBe(await pane.evaluate(el => el.scrollHeight - el.clientHeight));
    await pane.evaluate(el => { el.scrollTop = 500; });
    await wait(page, 100);
    await set({ shown: false });
    await wait(page, 100);
    await set({ shown: true });
    await wait(page, 300);
    expect(await top()).toBe(500);
  });

  test(`${component}: hiding a short pane keeps its place, and showing it later still restores it`, about(["restore", "short", "hidden"], "v-show off and on while short, then growth"), async ({ page }) => {
    const it = await open(page);
    const { top, saved, set } = it;
    await reopenShort({ page, ...it }, 10);
    for (const shown of [false, true]) {
      await set({ shown });
      await wait(page, 300);
      expect(await saved()).toBe(500);
    }
    await wait(page, 1600);
    await set({ rows: 60 });
    await expect.poll(top).toBe(500);
    expect(await saved()).toBe(500);
  });

  test(`${component}: Back while the pane is hidden shows the older entry's place`, about(["restore", "hidden", "traversal"], "shown again after the 1.5 s of retries"), async ({ page }) => {
    const { top, saved, set, scroll } = await open(page);
    await scroll(500);
    await page.evaluate(() => history.pushState({}, "", "#next"));
    await scroll(300);
    await set({ shown: false });
    await wait(page, 100);
    await page.goBack();
    await wait(page, 1700);
    await set({ shown: true });
    await expect.poll(top).toBe(500);
    await wait(page, 200);
    expect(await saved()).toBe(500);
  });

  test(`${component}: a wheel that moves only the page does not end the wait`, about(["restore", "short", "wheel"], "the pane cannot scroll while the wheel turns over it"), async ({ page }) => {
    const { pane, top, set, scroll } = await open(page);
    await scroll(500);
    await set({ mounted: false, rows: 1 });
    await set({ mounted: true });
    await expect.poll(top).toBe(0);
    await pane.hover();
    await page.mouse.wheel(0, 40);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await set({ rows: 60 });
    await expect.poll(top).toBe(500);
  });

  test(`${component}: the reader's scroll in a short pane replaces the place, also when the pane then grows`, about(["restore", "short", "wheel", "keyboard"], "a wheel, then a script scroll in the same task as the growth"), async ({ page }) => {
    const it = await open(page);
    const { pane, top, saved, set } = it;
    await reopenShort({ page, ...it }, 12);
    const end = await top();
    await pane.hover();
    await page.mouse.wheel(0, -40);
    await expect.poll(top).toBe(end - 40);
    await set({ rows: 60 });
    await wait(page, 200);
    expect(await top()).toBe(end - 40);
    expect(await saved()).toBe(end - 40);
    await reopenShort({ page, ...it }, 12);
    await pane.evaluate(el => { el.scrollTop = 30; window.shortPane.rows = 60; });
    await wait(page, 200);
    expect(await top()).toBe(30);
    expect(await saved()).toBe(30);
  });

  if (component === "j3sidebarnav") continue;
  test(`${component}: rows that load above a section do not move the place`, about(["restore", "short", "late"], "the browser's scroll anchoring would follow the section"), async ({ page }) => {
    for (const late of [600, 1800]) {
      const { top, saved, set, scroll } = await open(page);
      await set({ section: 400 });
      await scroll(600);
      await set({ mounted: false, rows: 0 });
      await set({ mounted: true });
      await wait(page, late);
      expect(await saved()).toBe(600);
      await set({ rows: 60 });
      await expect.poll(top).toBe(600);
      expect(await saved()).toBe(600);
    }
  });
}

const load = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/scroll-memory-short.ts").then(() => undefined));
  const saved = key => page.evaluate(key => history.state?.["j3:scroll:" + key]?.top, key);
  const scroll = async (key, to) => {
    await page.locator(`#${key} .j3-panel-body`).evaluate((el, to) => { el.scrollTop = to; }, to);
    await expect.poll(() => saved(key)).toBe(to);
  };
  return { saved, scroll, top: key => page.locator(`#${key} .j3-panel-body`).evaluate(el => el.scrollTop), set: change => page.evaluate(change => { Object.assign(window.shortPane, change); }, change) };
};
const panel = (states, note) => verification({ component: "j3panel", category: "structure", states, variants: ["scroll-key"], note: `Chromium (#582, review a2): ${note}. Firefox and WebKit not run.` });

test("Back inside a closed details shows the older place on opening, and the reader's scroll then counts", panel(["restore", "hidden", "traversal"], "content-visibility hides the pane, opened after the 1.5 s of retries"), async ({ page }) => {
  const { saved, scroll, top, set } = await load(page);
  await scroll("inside", 500);
  await page.evaluate(() => history.pushState({}, "", "#next"));
  await scroll("inside", 300);
  await set({ open: false });
  await page.goBack();
  await page.waitForTimeout(1700);
  await set({ open: true });
  await expect.poll(() => top("inside")).toBe(500);
  await scroll("inside", 900);
  await set({ rows: 61 });
  await page.waitForTimeout(200);
  expect(await top("inside")).toBe(900);
  expect(await saved("inside")).toBe(900);
});

test("a keyed reorder keeps the stored place when a size or a row changes afterwards", panel(["restore", "reorder"], "the browser resets the moved pane to 0 without a scroll event"), async ({ page }) => {
  const { saved, scroll, set } = await load(page);
  await scroll("a", 500);
  await scroll("b", 300);
  await set({ order: ["b", "a"] });
  await page.waitForTimeout(100);
  await set({ rows: 61 });
  await page.setViewportSize({ width: 900, height: 700 });
  await page.waitForTimeout(300);
  expect([await saved("a"), await saved("b")]).toEqual([500, 300]);
});
