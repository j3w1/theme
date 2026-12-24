import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// Places the scroll memory used to miss (#583), on the panes of scroll-memory-short.ts.
// The panes have a fixed size, so the narrow project would repeat the same cases.
test.skip(({ viewport }) => viewport.width < 600, "same layout as desktop");
const PANES = { j3scrollarea: "#a > .j3-scroll-area-viewport", j3panel: "#a .j3-panel-body", j3sidebarnav: "#a" };

for (const [component, selector] of Object.entries(PANES)) {
  const about = (states, note) => verification({
    component, category: "structure", states, variants: ["scroll-key"], note: `Chromium, real layout and history (#583): ${note}. Firefox, WebKit and touch hardware not run.`,
  });
  const open = async (page, { query = "", legacy = false } = {}) => {
    if (legacy) await page.addInitScript(() => Object.defineProperty(window, "navigation", { configurable: true, value: undefined }));
    await page.goto(`/tests/browser/harness.html?pane=${component}${query}`);
    const load = () => page.evaluate(() => import("/tests/browser/scroll-memory-short.ts").then(() => undefined));
    await load();
    const pane = page.locator(selector);
    const it = {
      pane,
      top: () => pane.evaluate(el => Math.round(el.scrollTop)),
      left: () => pane.evaluate(el => Math.round(el.scrollLeft)),
      saved: () => page.evaluate(() => history.state?.["j3:scroll:a"]?.top),
      set: change => page.evaluate(change => { Object.assign(window.shortPane, change); }, change),
      scroll: async to => {
        await pane.evaluate((el, to) => { el.scrollTop = to; }, to);
        await expect.poll(it.saved).toBe(to);
      },
      close: async () => {
        await it.set({ mounted: false });
        await expect(pane).toHaveCount(0);
      },
      open: async () => {
        await it.set({ mounted: true });
        await expect(pane).toBeVisible();
        await page.waitForTimeout(200);
      },
      push: (hash = "#next") => page.evaluate(hash => history.pushState({}, "", hash), hash),
      go: async (delta, hash) => {
        await page.evaluate(delta => history.go(delta), delta);
        await expect.poll(() => new URL(page.url()).hash).toBe(hash);
        await page.waitForTimeout(200);
      },
      reload: async () => {
        await page.reload();
        await load();
        await expect(pane).toBeVisible();
        await page.waitForTimeout(200);
      },
    };
    return it;
  };

  test(`${component}: a scroll in the last frame before the pane closes is kept`, about(["restore", "close"], "scrolled and closed in one task, before the scroll event; also when the app pushes a page in the same task"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(300);
    const scrollAndClose = (to, push) => it.pane.evaluate(async (el, [to, push]) => {
      el.scrollTop = to;
      if (push) history.pushState({}, "", "#next");
      window.shortPane.mounted = false;
    }, [to, push]);
    await scrollAndClose(420, false);
    await expect(it.pane).toHaveCount(0);
    await it.open();
    expect(await it.top()).toBe(420);
    await scrollAndClose(500, true);
    await expect(it.pane).toHaveCount(0);
    await it.open();
    expect(await it.top()).toBe(0);
    await it.close();
    await it.go(-1, "");
    await it.open();
    expect(await it.top()).toBe(500);
  });

  test(`${component}: a pane that closes hidden keeps its place`, about(["restore", "close", "hidden"], "v-show off, then closed: a hidden pane reads 0"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(300);
    await it.set({ shown: false });
    await page.waitForTimeout(100);
    await it.close();
    await it.set({ shown: true });
    await it.open();
    expect(await it.top()).toBe(300);
  });

  test(`${component}: a pane the browser put back at its start as it moved keeps its place`, about(["restore", "close", "reorder"], "a keyed swap, then closed; and a swap, then a new page and Back"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(300);
    await it.set({ order: ["b", "a"] });
    await page.waitForTimeout(200);
    await it.set({ order: ["a", "b"] });
    await page.waitForTimeout(200);
    await it.close();
    await it.open();
    expect(await it.top()).toBe(300);
    await it.set({ order: ["b", "a"] });
    await page.waitForTimeout(200);
    await it.push();
    await it.go(-1, "");
    expect(await it.top()).toBe(300);
    expect(await it.saved()).toBe(300);
  });

  test(`${component}: a page the reader never scrolled reopens where the pane was shown`, about(["restore", "close", "push"], "pushed with the pane open, closed and opened, then a reload"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(300);
    await it.push();
    await page.waitForTimeout(100);
    await it.close();
    await it.open();
    expect(await it.top()).toBe(300);
    await it.reload();
    expect(await it.top()).toBe(300);
  });

  test(`${component}: a pane that closes with the page change leaves no place on the new page`, about(["close", "push"], "pushed and closed in one task, as a router does"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(300);
    await page.evaluate(() => {
      history.pushState({}, "", "#next");
      window.shortPane.mounted = false;
    });
    await expect(it.pane).toHaveCount(0);
    await it.open();
    expect(await it.top()).toBe(0);
  });

  test(`${component}: a page that copies the whole state opens at its own place`, about(["restore", "push", "copied-state"], "history.state copied into a new page while the pane is closed, before and after a reload"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(300);
    await it.close();
    await page.evaluate(() => history.pushState({ ...history.state, app: 1 }, "", "#copy"));
    await it.open();
    expect(await it.top()).toBe(0);
    await it.reload();
    expect(await it.top()).toBe(0);
    await it.scroll(120);
    expect(await page.evaluate(() => history.state.app)).toBe(1);
    await it.reload();
    expect(await it.top()).toBe(120);
    await it.close();
    await it.go(-1, "");
    await it.open();
    expect(await it.top()).toBe(300);
  });

  test(`${component}: without the Navigation API, Forward finds the place of a page that was not scrolled`, about(["restore", "traversal", "no-navigation-api"], "window.navigation removed; the pane closes in the app's own popstate listener, as with a route that resolves at once"), async ({ page }) => {
    const it = await open(page, { legacy: true });
    await it.scroll(300);
    await it.push();
    await page.evaluate(() => window.addEventListener("popstate", () => { window.shortPane.mounted = false; }, { once: true }));
    await it.go(-1, "");
    await expect(it.pane).toHaveCount(0);
    await it.open();
    expect(await it.top()).toBe(300);
    await it.scroll(80);
    await it.go(1, "#next");
    expect(await it.top()).toBe(300);
    await it.go(-1, "");
    expect(await it.top()).toBe(80);
  });

  test(`${component}: without the Navigation API, two pages with one address and state keep their own places`, about(["restore", "traversal", "no-navigation-api"], "window.navigation removed; pushState(null) at the same address, each page scrolled"), async ({ page }) => {
    const it = await open(page, { legacy: true });
    await it.scroll(300);
    await page.evaluate(() => {
      history.pushState(null, "");
      window.wentTo = 0;
      window.addEventListener("popstate", () => { window.wentTo += 1; });
    });
    await it.scroll(100);
    const go = async (delta, n) => {
      await page.evaluate(delta => history.go(delta), delta);
      await expect.poll(() => page.evaluate(() => window.wentTo)).toBe(n);
      await page.waitForTimeout(200);
      return it.top();
    };
    expect([await go(-1, 1), await go(1, 2), await go(-1, 3)]).toEqual([300, 100, 300]);
  });

  if (component !== "j3scrollarea") continue;
  for (const [name, short, moved] of [["sideways", "left", "top"], ["vertical", "top", "left"]]) {
    test(`j3scrollarea: a scroll on a new page never takes the ${name} place of the page before it`, about(["restore", "short", "traversal"], `#584 a5.1: opened too small for the ${name} place, a new page, a scroll the other way, room again, another page and Back`), async ({ page }) => {
      const it = await open(page, { query: "&both" });
      const small = short === "left" ? { wide: false } : { rows: 10 };
      await it.pane.evaluate(el => { el.scrollLeft = 400; });
      await it.scroll(500);
      await it.close();
      await it.set(small);
      await it.open();
      await page.waitForTimeout(1700);
      const end = await it[short]();
      expect(end).toBeLessThan(200);
      // The push and the scroll share a task, so nothing was stored for the new page before.
      await it.pane.evaluate((el, moved) => {
        history.pushState({}, "", "#next");
        el[moved === "top" ? "scrollTop" : "scrollLeft"] = 200;
      }, moved);
      await expect.poll(() => page.evaluate(moved => history.state?.["j3:scroll:a"]?.[moved], moved)).toBe(200);
      await it.set({ wide: true, rows: 60 });
      await page.waitForTimeout(100);
      await it.push("#third");
      await it.go(-1, "#next");
      expect([await it[short](), await it[moved]()]).toEqual([end, 200]);
      await it.go(-1, "");
      expect([await it.left(), await it.top()]).toEqual([400, 500]);
    });
  }
}
