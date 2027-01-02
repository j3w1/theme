import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// A saved place is shown as soon as the pane has room for it, also later than 1.5 s after opening (#1028, Analyst A247).
// Uses shortened retry window (D-107) with one real-clock 1500 ms smoke test below.
const RETRY_MS = 250;
const DURING = 40;
const RETRIED = 350;
// The panes have a fixed size, so the narrow project would repeat the same cases.
test.skip(({ viewport }) => viewport.width < 600, "same layout as desktop");
const PANES = { j3scrollarea: id => `#${id} > .j3-scroll-area-viewport`, j3panel: id => `#${id} .j3-panel-body`, j3sidebarnav: id => `#${id}` };

for (const [component, selector] of Object.entries(PANES)) {
  const about = (states, note) => verification({
    component, category: "structure", states, variants: ["scroll-key"], note: `Chromium, real layout and history (#1028): ${note}. Firefox, WebKit and touch hardware not run.`,
  });
  const open = async (page, query = "", { realClock = false } = {}) => {
    if (!realClock) await page.addInitScript((ms) => { window.__J3_SCROLL_RETRY_MS__ = ms; }, RETRY_MS);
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

  test(`${component}: content that arrives late brings the pane to its place`, about(["restore", "late"], "saved 500, reopened with ten rows, more too few and then enough rows after the retries"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    const end = await it.reopenShort();
    // Not enough room yet: the pane is not pulled along.
    await it.set({ rows: 14 });
    await page.waitForTimeout(200);
    expect([await it.top(), await it.saved()]).toEqual([end, 500]);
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

  test(`${component}: content that comes and goes while the pane waits doesn't end the wait`, about(["restore", "late", "refresh"], "ten rows, such as placeholders, emptied and filled again after 0, 8, 24, 60 and 300 ms, then taken away before all rows"), async ({ page }) => {
    const it = await open(page);
    const refresh = (rows, wait) => page.evaluate(async ([rows, wait]) => {
      window.shortPane.rows = 0;
      await new Promise(done => setTimeout(done, wait));
      window.shortPane.rows = rows;
    }, [rows, wait]);
    await it.scroll(500);
    await it.reopenShort();
    for (const wait of [0, 8, 24, 60, 300]) {
      await refresh(10, wait);
      await page.waitForTimeout(100);
      expect(await it.saved()).toBe(500);
    }
    await refresh(60, 100);
    await it.shows(500);
  });

  test(`${component}: what the reader closes or opens in the pane doesn't move it later`, about(["restore", "late", "press"], "reviews a1 finding 2 and a2 finding 3: a press held for 250 ms that takes rows away in a pane at its place, and one that adds rows in a pane that waits"), async ({ page }) => {
    const it = await open(page);
    const press = async (rows) => {
      await it.pane().evaluate((el, rows) => el.addEventListener("click", () => { window.shortPane.rows = rows; }, { once: true }), rows);
      await it.pane().hover();
      await page.mouse.down();
      await page.waitForTimeout(250);
      await page.mouse.up();
      await page.waitForTimeout(300);
    };
    await it.scroll(500);
    await press(12);
    const end = await it.top();
    expect(end).toBeLessThan(200);
    expect(await it.saved()).toBe(end);
    // The next visit doesn't wait for 500 either.
    await it.set({ mounted: false });
    await it.set({ mounted: true });
    await page.waitForTimeout(RETRIED);
    await it.set({ rows: 60 });
    await page.waitForTimeout(300);
    expect([await it.top(), await it.saved()]).toEqual([end, end]);
    await it.scroll(500);
    const short = await it.reopenShort();
    await press(60);
    expect([await it.top(), await it.saved()]).toEqual([short, short]);
    expect(await it.anchor()).toBe("");
  });

  test(`${component}: a press that hides a waiting pane keeps its place`, about(["restore", "late", "press", "hidden"], "a click in the pane that hides it, then all rows, then shown"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.reopenShort();
    await it.pane().evaluate(el => el.addEventListener("click", () => { window.shortPane.shown = false; }, { once: true }));
    await it.pane().click();
    await page.waitForTimeout(200);
    expect(await it.saved()).toBe(500);
    await it.set({ rows: 60 });
    await it.set({ shown: true });
    await it.shows(500);
  });

  test(`${component}: without the Navigation API a place stays on its own page`, about(["restore", "late", "push", "no-navigation-api"], "reviews a1 finding 3 and a2 finding 2: the rows go after a push, before a push, and a push while the pane waits, during and after the retries; then all rows"), async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(window, "navigation", { configurable: true, value: undefined }));
    for (const before of [false, true]) {
      const it = await open(page);
      await it.scroll(500);
      const push = () => page.evaluate(() => history.pushState({}, "", "#next"));
      if (!before) await push();
      await it.set({ rows: 0 });
      await page.waitForTimeout(60);
      if (before) await push();
      const start = await it.top();
      expect(start).toBeLessThan(100);
      await it.set({ rows: 60 });
      await page.waitForTimeout(300);
      expect(await it.top()).toBe(start);
    }
    for (const wait of [DURING, RETRIED]) {
      const it = await open(page);
      await it.scroll(500);
      await it.set({ mounted: false, rows: 10 });
      await it.set({ mounted: true });
      await page.waitForTimeout(wait);
      const end = await it.top();
      await page.evaluate(() => history.pushState({}, "", "#third"));
      await it.set({ rows: 60 });
      await page.waitForTimeout(300);
      expect(await it.top()).toBe(end);
    }
  });

  test(`${component}: the wait leaves the app's own style, and ends without a key`, about(["restore", "late", "key"], "the scrollKey taken away while the pane waits; an inline overflow-anchor the app sets before the wait, and one it sets during it"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.reopenShort();
    expect(await it.anchor()).toBe("none");
    await it.set({ keyed: false });
    await expect.poll(it.anchor).toBe("");
    await it.set({ keyed: true, rows: 60 });
    await it.shows(500);
    const style = value => it.pane().evaluate((el, value) => el.style.setProperty("overflow-anchor", value), value);
    for (const during of [false, true]) {
      await style(during ? "" : "auto");
      await page.evaluate(() => history.pushState({}, "", "#next"));
      await page.waitForTimeout(100);
      await it.set({ rows: 10 });
      await it.back();
      await expect.poll(it.anchor).toBe("none");
      if (during) await style("auto");
      await it.set({ rows: 60 });
      await expect.poll(() => it.top()).toBe(500);
      await page.waitForTimeout(300);
      expect(await it.anchor()).toBe("auto");
    }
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

  test(`${component}: content that changes while a waiting pane is hidden keeps its place`, about(["restore", "late", "hidden", "refresh"], "review a3 finding 1: hidden during and after the retries, ten rows taken away and put back, shown, closed while short, then all rows"), async ({ page }) => {
    for (const wait of [DURING, RETRIED]) {
      const it = await open(page);
      await it.scroll(500);
      await it.set({ mounted: false, rows: 10 });
      await it.set({ mounted: true });
      await page.waitForTimeout(wait);
      await it.set({ shown: false });
      await page.waitForTimeout(100);
      await it.set({ rows: 0 });
      await page.waitForTimeout(100);
      await it.set({ rows: 10 });
      await page.waitForTimeout(RETRIED);
      await it.set({ shown: true });
      await page.waitForTimeout(200);
      expect(await it.saved()).toBe(500);
      await it.set({ mounted: false });
      await expect(it.pane()).toHaveCount(0);
      expect(await it.saved()).toBe(500);
      await it.set({ mounted: true, rows: 60 });
      await it.shows(500);
    }
  });

  test(`${component}: a pane whose rows come and go while it is not rendered keeps its place`, about(["restore", "late", "hidden", "content-visibility"], "review a4 finding 1: content-visibility: hidden around the pane, as in a closed details, which still has its box; opened with ten rows, more rows in steps, closed or shown before all rows"), async ({ page }) => {
    const skip = value => page.evaluate(value => { document.getElementById("short").style.contentVisibility = value; }, value);
    for (const reopen of [true, false]) {
      const it = await open(page);
      await it.scroll(500);
      await it.set({ mounted: false, rows: 10 });
      await skip("hidden");
      await it.set({ mounted: true });
      for (const rows of [12, 10, 0, 12]) {
        await page.waitForTimeout(100);
        await it.set({ rows });
      }
      await page.waitForTimeout(RETRIED);
      expect(await it.saved()).toBe(500);
      if (reopen) {
        await it.set({ mounted: false });
        await expect(it.pane()).toHaveCount(0);
        await it.set({ mounted: true });
        await page.waitForTimeout(100);
      }
      await skip("");
      await page.waitForTimeout(100);
      expect(await it.saved()).toBe(500);
      await it.set({ rows: 60 });
      await it.shows(500);
    }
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
    for (const saved of [true, false]) for (const wait of [DURING, RETRIED]) {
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

  test(`${component}: a place is not kept for another address the app puts in this entry`, about(["restore", "close", "app-state"], "review a1 finding 5: history.replaceState with a new address and without the pane's field, then closed and opened"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await page.evaluate(() => history.replaceState({ app: 1 }, "", "#other"));
    await it.set({ mounted: false });
    await expect(it.pane()).toHaveCount(0);
    await it.set({ mounted: true });
    await page.waitForTimeout(300);
    expect(await it.top()).toBe(0);
  });

  test(`${component}: a pane inside a real closed details keeps its place`, about(["restore", "late", "hidden", "details"], "#1034 review a5 notes 3 and 6: real closed <details> (and flex child without explicit height where applicable), opened short, rows stepped while closed, then opened and filled"), async ({ page }) => {
    const queries = component === "j3panel" ? ["&details"] : ["&details", "&details&flex"];
    for (const query of queries) {
      const it = await open(page, query);
      await it.scroll(500);
      await it.set({ mounted: false, rows: 10 });
      await expect(it.pane()).toHaveCount(0);
      await it.set({ open: false, mounted: true });
      for (const rows of [12, 10, 0, 12]) {
        await page.waitForTimeout(100);
        await it.set({ rows });
      }
      await page.waitForTimeout(RETRIED);
      expect(await it.saved()).toBe(500);
      await it.set({ open: true });
      await page.waitForTimeout(100);
      expect(await it.saved()).toBe(500);
      await it.set({ rows: 60 });
      await it.shows(500);
    }
  });

  test(`${component}: a scroll in the task that shows a pane whose content changed while hidden counts`, about(["restore", "late", "hidden", "scroll"], "#1034 review a5 notes 2 and 6: hidden waiting pane has rows removed and added, then shown and scrolled in one frame"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.reopenShort();
    await it.set({ shown: false });
    await page.waitForTimeout(100);
    await it.pane().evaluate(async (el) => {
      window.shortPane.rows = 0;
      await Promise.resolve();
      window.shortPane.rows = 14;
      window.shortPane.shown = true;
      await Promise.resolve();
      await Promise.resolve();
      el.scrollTop = 80;
    });
    await expect.poll(it.saved).toBe(80);
    await it.set({ rows: 60 });
    await it.shows(80);
  });

  test(`${component}: hiding or showing in the same frame as a shrink keeps the place`, about(["restore", "late", "hidden", "refresh"], "#1034 review a5 note 2: waiting pane shrinks and hides/shows in the same frame, and a scroll event delivered after hiding"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.reopenShort();
    await page.evaluate(async () => {
      window.shortPane.rows = 0;
      await Promise.resolve();
      window.shortPane.shown = false;
      await Promise.resolve();
      window.shortPane.rows = 10;
      window.shortPane.shown = true;
    });
    await page.waitForTimeout(200);
    expect(await it.saved()).toBe(500);
    // Scroll event delivered after hiding: scrolled and hidden in one task, before the event fires.
    await it.set({ rows: 60 });
    await it.shows(500);
    await it.pane().evaluate((el) => {
      el.scrollTop = 100;
      window.shortPane.shown = false;
    });
    await page.waitForTimeout(200);
    expect(await it.saved()).toBe(500);
    await it.set({ shown: true });
    await page.waitForTimeout(100);
    expect(await it.saved()).toBe(500);
  });

  if (component === "j3sidebarnav") continue;
  test(`${component}: the wait goes on in a new scrolling element`, about(["restore", "late", "replaced"], "#584 a3 finding 5 and #1034 review a5 notes 1 and 6: the element or its memory taken away and back while waiting, both visible and hidden"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.reopenShort();
    await it.set({ pane: false });
    await it.set({ pane: true });
    await page.waitForTimeout(RETRIED);
    await it.set({ rows: 60 });
    await it.shows(500);
    // Replaced while hidden, then shown and filled; on J3Panel (a brand-new element), the old reached offset is reset.
    const end = await it.reopenShort();
    await it.set({ shown: false });
    await page.waitForTimeout(100);
    await it.set({ pane: false });
    await it.set({ pane: true });
    await page.waitForTimeout(RETRIED);
    await it.set({ shown: true, rows: 60 });
    await it.shows(500);
    if (component === "j3panel") {
      await it.reopenShort();
      await it.set({ shown: false });
      await page.waitForTimeout(100);
      await it.set({ pane: false });
      await it.set({ pane: true });
      await page.waitForTimeout(RETRIED);
      await it.set({ shown: true });
      await it.pane().evaluate((el, to) => { el.scrollTop = to; }, end);
      await expect.poll(it.saved).toBe(end);
      await it.set({ rows: 60 });
      await it.shows(end);
    }
  });

  if (component === "j3scrollarea") {
    test("j3scrollarea: toTop() stays at the top when new content comes", about(["restore", "late", "to-top"], "reviews a1 finding 1 and a2 finding 1: called before the rows go, after they went, smoothly with and without rows that go, and in an area that still waits"), async ({ page }) => {
      const top = (behavior) => page.evaluate(behavior => window.shortAreas.a.toTop(behavior), behavior);
      for (const order of ["before", "after", "smooth", "smooth alone", "waiting"]) {
        const it = await open(page);
        await it.scroll(500);
        if (order === "waiting") {
          await it.reopenShort();
          await it.set({ rows: 0 });
          await page.waitForTimeout(100);
          await top();
        } else if (order === "smooth alone") {
          await top("smooth");
          await it.shows(0);
        } else if (order === "after") {
          await it.set({ rows: 0 });
          await top();
        } else {
          await page.evaluate((behavior) => {
            window.shortAreas.a.toTop(behavior);
            window.shortPane.rows = 0;
          }, order === "smooth" ? "smooth" : undefined);
        }
        await page.waitForTimeout(100);
        await it.set({ rows: 60 });
        await it.shows(0);
      }
    });

    test("j3scrollarea: hiding during a smooth toTop() finishes at the top and does not swallow later scrolls", about(["restore", "hidden", "to-top"], "#1034 review a5 note 4: smooth toTop() interrupted by hiding in the same task and one frame later, then shown and scrolled"), async ({ page }) => {
      for (const delayFrame of [false, true]) {
        const it = await open(page);
        await it.scroll(500);
        await page.evaluate((delayFrame) => {
          window.shortAreas.a.toTop("smooth");
          if (delayFrame) requestAnimationFrame(() => { window.shortPane.shown = false; });
          else window.shortPane.shown = false;
        }, delayFrame);
        await page.waitForTimeout(250);
        await it.set({ shown: true });
        await it.shows(0);
        await it.scroll(200);
        expect(await it.saved()).toBe(200);
      }
    });

    test("j3scrollarea: toTop() in a both-axis area keeps smooth scrolling while sideways waits and preserves sideways when hidden", about(["restore", "both", "hidden", "to-top"], "#1034 review a5 note 5: smooth toTop() while narrow stays smooth and restores sideways when wide; toTop() while hidden keeps sideways"), async ({ page }) => {
      const it = await open(page, "&both", { realClock: true });
      const left = () => it.pane().evaluate(el => Math.round(el.scrollLeft));
      const savedLeft = () => page.evaluate(() => history.state?.["j3:scroll:a"]?.left);
      await it.scroll(500);
      await it.pane().evaluate(el => { el.scrollLeft = 400; });
      await expect.poll(savedLeft).toBe(400);
      // Narrow: vertical reaches 500 while sideways waits for 400. Smooth toTop() must not snap immediately.
      await it.set({ mounted: false, wide: false });
      await expect(it.pane()).toHaveCount(0);
      await it.set({ mounted: true });
      await expect.poll(it.top).toBe(500);
      const afterStart = await page.evaluate(() => {
        window.shortAreas.a.toTop("smooth");
        return new Promise(resolve => requestAnimationFrame(() => resolve(Math.round(document.querySelector("#a > .j3-scroll-area-viewport").scrollTop))));
      });
      expect(afterStart).toBeGreaterThan(0);
      await expect.poll(it.top).toBe(0);
      await it.set({ wide: true });
      await expect.poll(left).toBe(400);
      expect([await it.top(), await it.saved(), await savedLeft()]).toEqual([0, 0, 400]);
      // Hidden both-axis area: toTop() keeps the saved sideways place.
      await it.scroll(500);
      await it.set({ shown: false });
      await page.waitForTimeout(100);
      await page.evaluate(() => window.shortAreas.a.toTop());
      await page.waitForTimeout(100);
      await it.set({ shown: true });
      await expect.poll(it.top).toBe(0);
      await expect.poll(left).toBe(400);
      expect([await it.saved(), await savedLeft()]).toEqual([0, 400]);
    });

    test("j3scrollarea: narrower content leaves a scroll the other way alone", about(["restore", "both"], "review a1 finding 1: scrolled down in the task that makes the rows narrow, then wide again"), async ({ page }) => {
      const it = await open(page, "&both");
      await it.scroll(300);
      await it.pane().evaluate(el => { el.scrollLeft = 200; });
      await expect.poll(() => page.evaluate(() => history.state?.["j3:scroll:a"]?.left)).toBe(200);
      await it.pane().evaluate(el => {
        el.scrollTop = 500;
        window.shortPane.wide = false;
      });
      await it.shows(500);
      await it.set({ wide: true });
      await it.shows(500);
    });

    test("j3scrollarea: hiding via v-show keeps gutters mounted and preserves scroll position across both, horizontal and wrapping vertical areas (#1048)", about(["restore", "hidden", "both", "horizontal", "wrap"], "#1048: both-axes scrolled to end (52, 72), horizontal scrolled to end (60), and wrapping vertical scrolled to end (280) and during late-content wait (saved 500) all keep gutters mounted while v-show is false and preserve exact scroll and history state on reshow"), async ({ page }) => {
      const frames = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      const gutters = () => page.locator("#a > .j3-scroll-area-gutter");
      const savedPos = () => page.evaluate(() => history.state?.["j3:scroll:a"]);

      // 1. Two-axis (both) 240x200 with 300x240 content: maxTop = 52, maxLeft = 72 with both 12 px gutters mounted.
      const bothArea = await open(page, "&both");
      await bothArea.set({ rows: 10, wide: false });
      await expect(gutters()).toHaveCount(2);
      await bothArea.pane().evaluate(el => { el.scrollTop = 52; el.scrollLeft = 72; });
      await expect.poll(savedPos).toEqual({ top: 52, left: 72 });
      await bothArea.set({ shown: false });
      await frames();
      await expect(gutters()).toHaveCount(2);
      await bothArea.set({ shown: true });
      await frames();
      await page.waitForTimeout(200);
      expect(await bothArea.pane().evaluate(el => ({ top: Math.round(el.scrollTop), left: Math.round(el.scrollLeft) }))).toEqual({ top: 52, left: 72 });
      expect(await savedPos()).toEqual({ top: 52, left: 72 });

      // 2. Horizontal 240x200 with 300 px wide content: maxLeft = 60, gutter stays mounted while hidden.
      const horizArea = await open(page, "&horizontal");
      await horizArea.set({ rows: 1, wide: false });
      await expect(gutters()).toHaveCount(1);
      await horizArea.pane().evaluate(el => { el.scrollLeft = 60; });
      await expect.poll(savedPos).toEqual({ top: 0, left: 60 });
      await horizArea.set({ shown: false });
      await frames();
      await expect(gutters()).toHaveCount(1);
      await horizArea.set({ shown: true });
      await frames();
      await page.waitForTimeout(200);
      expect(await horizArea.pane().evaluate(el => Math.round(el.scrollLeft))).toBe(60);
      expect(await savedPos()).toEqual({ top: 0, left: 60 });

      // 3. Vertical wrapping rows: 240 px gutterless wraps to 1 line (maxTop = 40); 228 px with 12 px gutter wraps to 2 lines (maxTop = 280).
      const wrapArea = await open(page, "&wrap");
      await wrapArea.set({ rows: 10 });
      await expect(gutters()).toHaveCount(1);
      await wrapArea.scroll(280);
      await wrapArea.set({ shown: false });
      await frames();
      await expect(gutters()).toHaveCount(1);
      await wrapArea.set({ shown: true });
      await frames();
      await page.waitForTimeout(200);
      expect([await wrapArea.top(), await wrapArea.saved()]).toEqual([280, 280]);

      // 4. Vertical wrapping rows during #1028 late-content wait: saved 500, reopened short (10 rows, end 280), hide/show via v-show must not clamp to 40 or cancel the wait.
      await wrapArea.set({ rows: 60 });
      await wrapArea.scroll(500);
      await wrapArea.set({ mounted: false, rows: 10 });
      await expect(wrapArea.pane()).toHaveCount(0);
      await wrapArea.set({ mounted: true });
      await page.waitForTimeout(RETRIED);
      expect([await wrapArea.top(), await wrapArea.saved()]).toEqual([280, 500]);
      await wrapArea.set({ shown: false });
      await frames();
      await expect(gutters()).toHaveCount(1);
      await wrapArea.set({ shown: true });
      await frames();
      await page.waitForTimeout(200);
      expect([await wrapArea.top(), await wrapArea.saved()]).toEqual([280, 500]);
      await wrapArea.set({ rows: 60 });
      await wrapArea.shows(500);
    });
  }

  if (component === "j3scrollarea") {
    test("j3scrollarea: production default 1500 ms real-clock retry window settles after 1700 ms (D-107)", about(["restore", "late", "real-clock"], "real-clock smoke proof without __J3_SCROLL_RETRY_MS__ override"), async ({ page }) => {
      const it = await open(page, "", { realClock: true });
      expect(await page.evaluate(() => window.__J3_SCROLL_RETRY_MS__)).toBeUndefined();
      await it.scroll(500);
      await it.set({ mounted: false, rows: 14 });
      await it.set({ mounted: true });
      await page.waitForTimeout(1700);
      expect(await it.top()).toBeLessThan(200);
      await it.set({ rows: 60 });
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
