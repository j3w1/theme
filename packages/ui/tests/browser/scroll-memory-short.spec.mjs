import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// A pane that opens too short for its stored place (#582, Analyst A235). The retries end after 1.5 s.
const RETRIED = 1700;
// The panes have a fixed size, so the narrow project would repeat the same cases.
test.skip(({ viewport }) => viewport.width < 600, "same layout as desktop");
const PANES = { j3scrollarea: id => `#${id} > .j3-scroll-area-viewport`, j3panel: id => `#${id} .j3-panel-body`, j3sidebarnav: id => `#${id}` };

for (const [component, selector] of Object.entries(PANES)) {
  const about = (states, note) => verification({
    component, category: "structure", states, variants: ["scroll-key"], note: `Chromium, real layout and history (#582): ${note}. Firefox, WebKit and touch hardware not run.`,
  });
  const open = async page => {
    await page.goto(`/tests/browser/harness.html?pane=${component}`);
    await page.evaluate(() => import("/tests/browser/scroll-memory-short.ts").then(() => undefined));
    const pane = (id = "a") => page.locator(selector(id));
    const it = {
      pane,
      top: id => pane(id).evaluate(el => Math.round(el.scrollTop)),
      saved: (id = "a") => page.evaluate(id => history.state?.["j3:scroll:" + id]?.top, id),
      set: change => page.evaluate(change => { Object.assign(window.shortPane, change); }, change),
      scroll: async (to, id = "a") => {
        await pane(id).evaluate((el, to) => { el.scrollTop = to; }, to);
        await expect.poll(() => it.saved(id)).toBe(to);
      },
      /** Closes the panes and opens them again with that many rows. */
      reopen: async rows => {
        await it.set({ mounted: false, rows });
        await expect(pane()).toHaveCount(0);
        await it.set({ mounted: true });
        await expect(pane()).toBeVisible();
      },
      reopenShort: async () => {
        await it.reopen(10);
        await page.waitForTimeout(RETRIED);
        const end = await it.top();
        expect(end).toBeGreaterThan(0);
        expect(end).toBeLessThan(200);
        expect(await it.saved()).toBe(500);
        return end;
      },
      push: () => page.evaluate(() => history.pushState({}, "", "#next")),
      back: async () => {
        await page.goBack();
        await expect.poll(() => new URL(page.url()).hash).toBe("");
        await page.waitForTimeout(100);
      },
    };
    return it;
  };

  test(`${component}: a pane that opened too short keeps its place through Forward and Back`, about(["restore", "short", "traversal"], "saved 500, reopened short, a new entry and Back, then opened with all rows"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.reopenShort();
    await it.push();
    await it.back();
    await page.goForward();
    await expect.poll(() => new URL(page.url()).hash).toBe("#next");
    await it.back();
    expect(await it.saved()).toBe(500);
    await it.reopen(60);
    await expect.poll(it.top).toBe(500);
    expect(await it.saved()).toBe(500);
  });

  test(`${component}: the reader's scroll in a short pane replaces the place`, about(["restore", "short", "wheel"], "a wheel in the short pane, then a new entry and Back"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    const end = await it.reopenShort();
    await it.pane().hover();
    await page.mouse.wheel(0, -20);
    await expect.poll(it.top).toBe(end - 20);
    await expect.poll(it.saved).toBe(end - 20);
    await it.push();
    await it.back();
    await it.reopen(60);
    await expect.poll(it.top).toBe(end - 20);
  });

  test(`${component}: hiding or reordering short panes keeps their places`, about(["restore", "short", "hidden", "reorder"], "v-show off and on, then a keyed swap, then all rows"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.scroll(300, "b");
    await it.reopenShort();
    await it.set({ shown: false });
    await page.waitForTimeout(200);
    await it.set({ shown: true });
    await it.set({ order: ["b", "a"] });
    await it.set({ rows: 60 });
    await page.waitForTimeout(300);
    expect([await it.saved(), await it.saved("b")]).toEqual([500, 300]);
  });

  test(`${component}: a scroll made while showing a hidden pane counts`, about(["restore", "hidden", "traversal"], "Back while hidden, then shown and scrolled together"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.push();
    await it.scroll(300);
    await it.set({ shown: false });
    await it.back();
    await page.waitForTimeout(RETRIED);
    await it.set({ shown: true });
    await it.pane().evaluate(el => { el.scrollTop = 100; });
    await expect.poll(it.saved).toBe(100);
    expect(await it.top()).toBe(100);
  });

  test(`${component}: a short pane that loses its scrollKey stays where it is`, about(["short", "no-key"], "the key is removed, then all rows arrive"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    const end = await it.reopenShort();
    await it.set({ keyed: false });
    await it.set({ rows: 60 });
    await page.waitForTimeout(300);
    expect(await it.top()).toBe(end);
  });
}
