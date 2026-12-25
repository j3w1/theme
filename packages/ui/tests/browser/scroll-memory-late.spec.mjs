import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// A saved place is shown as soon as the pane has room for it, also later than 1.5 s after opening (#1028, Analyst A247).
const RETRIED = 1700;
// The panes have a fixed size, so the narrow project would repeat the same cases.
test.skip(({ viewport }) => viewport.width < 600, "same layout as desktop");
const PANES = { j3scrollarea: id => `#${id} > .j3-scroll-area-viewport`, j3panel: id => `#${id} .j3-panel-body`, j3sidebarnav: id => `#${id}` };

for (const [component, selector] of Object.entries(PANES)) {
  const about = (states, note) => verification({
    component, category: "structure", states, variants: ["scroll-key"], note: `Chromium, real layout and history (#1028): ${note}. Firefox, WebKit and touch hardware not run.`,
  });
  const open = async (page, query = "") => {
    await page.goto(`/tests/browser/harness.html?pane=${component}${query}`);
    await page.evaluate(() => import("/tests/browser/scroll-memory-short.ts").then(() => undefined));
    const pane = (id = "a") => page.locator(selector(id));
    const it = {
      pane,
      top: (id = "a") => pane(id).evaluate(el => Math.round(el.scrollTop)),
      anchor: () => pane().evaluate(el => el.style.getPropertyValue("overflow-anchor")),
      saved: (id = "a") => page.evaluate(id => history.state?.["j3:scroll:" + id]?.top, id),
      set: change => page.evaluate(change => { Object.assign(window.shortPane, change); }, change),
      scroll: async (to, id = "a") => {
        await pane(id).evaluate((el, to) => { el.scrollTop = to; }, to);
        await expect.poll(() => it.saved(id)).toBe(to);
      },
      /** Closes the panes and opens them with ten rows, until the retries are over. */
      reopenShort: async () => {
        await it.set({ mounted: false, rows: 10 });
        await expect(pane()).toHaveCount(0);
        await it.set({ mounted: true });
        await page.waitForTimeout(RETRIED);
        const end = await it.top();
        expect(end).toBeGreaterThan(0);
        expect(end).toBeLessThan(200);
        return end;
      },
      /** The place is shown and still saved, and the pane is left as it was found. */
      shows: async (to, id = "a") => {
        await expect.poll(() => it.top(id)).toBe(to);
        await page.waitForTimeout(200);
        expect([await it.top(id), await it.saved(id)]).toEqual([to, to]);
        expect(await it.anchor()).toBe("");
      },
      back: async (hash = "") => {
        await page.goBack();
        await expect.poll(() => new URL(page.url()).hash).toBe(hash);
      },
    };
    return it;
  };

  test(`${component}: content that arrives late brings the pane to its place`, about(["restore", "late"], "saved 500, reopened with ten rows, more rows in two steps after the retries"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    const end = await it.reopenShort();
    await it.set({ rows: 14 });
    await expect.poll(it.top).toBeGreaterThan(end);
    expect(await it.saved()).toBe(500);
    await it.set({ rows: 60 });
    await it.shows(500);
  });

  test(`${component}: a wheel that can't scroll the pane doesn't end the wait, one that can does`, about(["restore", "late", "wheel"], "#584 a1.4: a wheel down at the pane's end, then rows; and a wheel up, then rows"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.reopenShort();
    await it.pane().hover();
    await page.mouse.wheel(0, 40);
    await page.waitForTimeout(200);
    await it.set({ rows: 60 });
    await it.shows(500);
    const end = await it.reopenShort();
    await it.pane().hover();
    await page.mouse.wheel(0, -20);
    await expect.poll(it.saved).toBe(end - 20);
    await it.set({ rows: 60 });
    await it.shows(end - 20);
  });

  test(`${component}: a quick refresh of the content keeps the place`, about(["restore", "refresh"], "#584 a1.5: emptied and filled again after 0, 8, 24, 60 and 300 ms, in a pane that shows its place and in one that waits for it"), async ({ page }) => {
    const it = await open(page);
    const refresh = (rows, wait) => page.evaluate(async ([rows, wait]) => {
      window.shortPane.rows = 0;
      await new Promise(done => setTimeout(done, wait));
      window.shortPane.rows = rows;
    }, [rows, wait]);
    await it.scroll(500);
    for (const wait of [0, 8, 24, 60, 300]) {
      await refresh(60, wait);
      await it.shows(500);
    }
    await it.reopenShort();
    for (const wait of [0, 8, 24, 60]) {
      await refresh(10, wait);
      await page.waitForTimeout(100);
      expect(await it.saved()).toBe(500);
    }
    await it.set({ rows: 60 });
    await it.shows(500);
  });

  test(`${component}: the reader's input ends the wait after the content shrank`, about(["restore", "refresh", "wheel"], "rows removed under the reader, a press in the pane, then rows again: the pane stays"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.set({ rows: 12 });
    await expect.poll(it.top).toBeLessThan(500);
    const end = await it.top();
    await it.pane().dispatchEvent("pointerdown");
    await it.set({ rows: 60 });
    await page.waitForTimeout(300);
    expect(await it.top()).toBe(end);
    expect(await it.anchor()).toBe("");
    // It is the place now, so the next visit doesn't jump to 500 either.
    expect(await it.saved()).toBe(end);
    await it.set({ rows: 12, mounted: false });
    await it.set({ mounted: true });
    await page.waitForTimeout(300);
    await it.set({ rows: 60 });
    await page.waitForTimeout(300);
    expect([await it.top(), await it.saved()]).toEqual([end, end]);
  });

  test(`${component}: content that shrank for good leaves the pane where it is`, about(["restore", "refresh"], "review a1 finding 2: rows removed, no input, the rows back after 1.7 s"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.set({ rows: 12 });
    await page.waitForTimeout(300);
    expect(await it.saved()).toBe(500);
    await page.waitForTimeout(RETRIED);
    const end = await it.top();
    expect(end).toBeLessThan(200);
    expect(await it.saved()).toBe(end);
    await it.set({ rows: 60 });
    await it.shows(end);
  });

  test(`${component}: a long press that closes something in the pane counts as the reader's`, about(["restore", "refresh", "press"], "review a1 finding 2: held for 250 ms, the rows go at its click"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.pane().evaluate(el => el.addEventListener("click", () => { window.shortPane.rows = 12; }, { once: true }));
    await it.pane().hover();
    await page.mouse.down();
    await page.waitForTimeout(250);
    await page.mouse.up();
    await page.waitForTimeout(300);
    const end = await it.top();
    expect(end).toBeLessThan(200);
    expect(await it.saved()).toBe(end);
  });

  test(`${component}: a wheel turn after the content shrank scrolls the pane`, about(["restore", "refresh", "wheel"], "review a1: the turn that ends the wait is not stopped"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.set({ rows: 14 });
    await expect.poll(it.top).toBeLessThan(500);
    const end = await it.top();
    await it.pane().hover();
    await page.mouse.wheel(0, -40);
    await expect.poll(it.top).toBe(end - 40);
    await it.set({ rows: 60 });
    await it.shows(end - 40);
  });

  test(`${component}: without the Navigation API a place stays on its own page`, about(["restore", "late", "refresh", "push", "no-navigation-api"], "review a1 finding 3: a push, then the rows go and come back; and a push while the pane waits"), async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(window, "navigation", { configurable: true, value: undefined }));
    const it = await open(page);
    await it.scroll(500);
    await page.evaluate(() => history.pushState({}, "", "#next"));
    await it.set({ rows: 0 });
    await page.waitForTimeout(100);
    const start = await it.top();
    expect(start).toBeLessThan(100);
    await it.set({ rows: 60 });
    await page.waitForTimeout(300);
    expect(await it.top()).toBe(start);
    await it.back();
    await it.shows(500);
    const end = await it.reopenShort();
    await page.evaluate(() => history.pushState({}, "", "#third"));
    await it.set({ rows: 60 });
    await page.waitForTimeout(300);
    expect(await it.top()).toBe(end);
  });

  test(`${component}: the wait leaves the app's own style, and ends without a key`, about(["restore", "late", "key"], "an inline overflow-anchor from the app; then the scrollKey is taken away while the pane waits"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.reopenShort();
    expect(await it.anchor()).toBe("none");
    await it.set({ keyed: false });
    await expect.poll(it.anchor).toBe("");
    await it.set({ keyed: true });
    await it.set({ rows: 60 });
    await it.scroll(500);
    await it.shows(500);
    const style = value => it.pane().evaluate((el, value) => el.style.setProperty("overflow-anchor", value), value);
    await style("auto");
    await it.set({ rows: 0 });
    await expect.poll(it.anchor).toBe("none");
    await it.set({ rows: 60 });
    await expect.poll(() => it.top()).toBe(500);
    await expect.poll(it.anchor).toBe("auto");
    // One the app sets while the pane waits stays too, instead of the empty one from before.
    await style("");
    await it.set({ rows: 0 });
    await expect.poll(it.anchor).toBe("none");
    await style("auto");
    await it.set({ rows: 60 });
    await expect.poll(() => it.top()).toBe(500);
    await page.waitForTimeout(300);
    expect(await it.anchor()).toBe("auto");
  });

  test(`${component}: a scroll one pixel up from the end counts`, about(["restore", "short"], "a script or a dragged scroll bar, without input in the pane"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    const end = await it.reopenShort();
    await page.waitForTimeout(200);
    // The kit settles a pane that rests this close to its end at the end itself. That is the reader's place, not 500.
    await it.pane().evaluate((el, to) => { el.scrollTop = to; }, end - 1);
    await expect.poll(it.saved).toBe(end);
    await it.set({ rows: 60 });
    await it.shows(end);
  });

  test(`${component}: hiding and reordering don't end the wait`, about(["restore", "late", "hidden", "reorder"], "#584 a3 findings 1 and 2: both after the retries, then all rows"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.scroll(300, "b");
    await it.reopenShort();
    await it.set({ shown: false });
    await page.waitForTimeout(200);
    expect(await it.saved()).toBe(500);
    await it.set({ shown: true });
    await it.set({ order: ["b", "a"] });
    await page.waitForTimeout(200);
    await it.set({ rows: 60 });
    await it.shows(500);
    await it.shows(300, "b");
  });

  test(`${component}: a pane that is on a new page when its content arrives stays`, about(["restore", "late", "push"], "a push while the pane waits, then all rows, then Back"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    const end = await it.reopenShort();
    await page.evaluate(() => history.pushState({}, "", "#next"));
    await page.waitForTimeout(100);
    expect(await it.anchor()).toBe("");
    await it.set({ rows: 60 });
    await page.waitForTimeout(300);
    expect(await it.top()).toBe(end);
    await it.back();
    await it.shows(500);
  });

  test(`${component}: content that grows before a new page opens brings the pane to its place first`, about(["restore", "late", "push", "traversal"], "the other order of scroll-memory-short's page reached with the pane open: all rows, then two new pages and Back"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.reopenShort();
    await it.set({ rows: 60 });
    await it.shows(500);
    await page.evaluate(() => history.pushState({}, "", "#next"));
    await page.waitForTimeout(100);
    await page.evaluate(() => history.pushState({}, "", "#third"));
    await it.back("#next");
    await it.shows(500);
    await it.back();
    await it.shows(500);
  });

  test(`${component}: Back while hidden shows a place at the top`, about(["restore", "hidden", "traversal"], "#584 a3 finding 7: a saved top, and an entry that was never scrolled, shown after 0.1 and 1.7 s"), async ({ page }) => {
    for (const saved of [true, false]) for (const wait of [100, RETRIED]) {
      const it = await open(page);
      if (saved) {
        await it.scroll(500);
        await it.scroll(0);
      }
      await page.evaluate(() => history.pushState({}, "", "#next"));
      await it.scroll(300);
      await it.set({ shown: false });
      await it.back();
      await page.waitForTimeout(wait);
      await it.set({ shown: true });
      await expect.poll(it.top).toBe(0);
      await page.waitForTimeout(200);
      expect(await it.top()).toBe(0);
    }
  });

  test(`${component}: a pane keeps its place when the app replaces the page's state`, about(["restore", "close", "app-state"], "history.replaceState without the pane's field, then closed and opened"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await page.evaluate(() => history.replaceState({ app: 1 }, ""));
    await it.set({ mounted: false });
    await expect(it.pane()).toHaveCount(0);
    await it.set({ mounted: true });
    await it.shows(500);
    expect(await page.evaluate(() => history.state.app)).toBe(1);
  });

  if (component === "j3sidebarnav") continue;
  test(`${component}: the wait goes on in a new scrolling element`, about(["restore", "late", "replaced"], "#584 a3 finding 5: the element or its memory taken away and back while waiting"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.reopenShort();
    await it.set({ pane: false });
    await it.set({ pane: true });
    await page.waitForTimeout(RETRIED);
    await it.set({ rows: 60 });
    await it.shows(500);
  });

  if (component === "j3scrollarea") {
    test("j3scrollarea: toTop() before new content stays at the top", about(["restore", "refresh", "to-top"], "review a1 finding 1: toTop, the rows gone in the same task, then new rows"), async ({ page }) => {
      const it = await open(page);
      await it.scroll(500);
      await page.evaluate(() => {
        window.shortAreas.a.toTop();
        window.shortPane.rows = 0;
      });
      await page.waitForTimeout(100);
      await it.set({ rows: 60 });
      await it.shows(0);
    });

    test("j3scrollarea: narrower content keeps a scroll the other way", about(["restore", "refresh", "both"], "review a1 finding 1: scrolled down in the task that makes the rows narrow, then wide again"), async ({ page }) => {
      const it = await open(page, "&both");
      const left = () => it.pane().evaluate(el => Math.round(el.scrollLeft));
      await it.scroll(300);
      await it.pane().evaluate(el => { el.scrollLeft = 200; });
      await expect.poll(() => page.evaluate(() => history.state?.["j3:scroll:a"]?.left)).toBe(200);
      await it.pane().evaluate(el => {
        el.scrollTop = 500;
        window.shortPane.wide = false;
      });
      await page.waitForTimeout(100);
      expect(await it.top()).toBe(500);
      await it.set({ wide: true });
      await expect.poll(left).toBe(200);
      await it.shows(500);
    });
  }

  if (component !== "j3panel") continue;
  test("j3panel: plain text that grows brings the pane to its place", about(["restore", "late", "text"], "#584 a3 finding 6: one text node changed in place"), async ({ page }) => {
    const it = await open(page);
    await it.set({ text: true });
    await it.scroll(500);
    await it.set({ mounted: false, rows: 14 });
    await it.set({ mounted: true });
    await page.waitForTimeout(RETRIED);
    expect(await it.top()).toBeLessThan(200);
    await it.set({ rows: 60 });
    await it.shows(500);
  });
}
