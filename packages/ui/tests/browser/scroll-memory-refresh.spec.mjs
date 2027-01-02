import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// Refreshing an open pane keeps the saved place when refreshing is set, without breaking any #1034 finding (c1, c2).
const RETRY_MS = 120;
const RETRIED = 240;
// The panes have a fixed size, so the narrow project would repeat the same cases.
test.skip(({ viewport }) => viewport.width < 600, "same layout as desktop");
const PANES = { j3scrollarea: id => `#${id} > .j3-scroll-area-viewport`, j3panel: id => `#${id} .j3-panel-body`, j3sidebarnav: id => `#${id}` };

for (const [component, selector] of Object.entries(PANES)) {
  const about = (states, note) => verification({
    component, category: "structure", states, variants: ["scroll-key"], note: `Chromium, real layout and history (#1034): ${note}. Firefox, WebKit and touch hardware not run.`,
  });
  const open = async (page, query = "") => {
    await page.addInitScript((ms) => { window.__J3_SCROLL_RETRY_MS__ = ms; }, RETRY_MS);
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
      shows: async (to, id = "a") => {
        await expect.poll(() => it.top(id)).toBe(to);
        await page.waitForTimeout(200);
        expect([await it.top(id), await it.saved(id)]).toEqual([to, to]);
        expect(await it.anchor()).toBe("");
      },
      refresh: (wait, rows = 60) => page.evaluate(async ([wait, rows]) => {
        window.shortPane.refreshing = true;
        window.shortPane.rows = 0;
        if (wait) await new Promise(done => setTimeout(done, wait));
        else await Promise.resolve();
        window.shortPane.rows = rows;
        window.shortPane.refreshing = false;
      }, [wait, rows]),
      back: async (hash = "") => {
        await page.goBack();
        await expect.poll(() => new URL(page.url()).hash).toBe(hash);
      },
    };
    return it;
  };

  test(`${component}: refreshing keeps the saved place across quick and slow empties`, about(["restore", "refresh"], "#1034 c1 (a1.5): settled at 500, refreshing=true with rows emptied and refilled after 0, 2, 8, 16, 24, 60, 300 and 1800 ms, rows before refreshing=false, hidden refresh, unflushed scroll, and default off"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    for (const wait of [0, 2, 8, 16, 24, 60, 300]) {
      await it.refresh(wait, 60);
      await it.shows(500);
    }
    // Slow refresh past the 1.5 s opening-retry window.
    await it.refresh(RETRIED, 60);
    await it.shows(500);
    // Rows arrive before refreshing flips back to false.
    await page.evaluate(async () => {
      window.shortPane.refreshing = true;
      window.shortPane.rows = 0;
      await new Promise(done => setTimeout(done, 40));
      window.shortPane.rows = 60;
      await new Promise(done => setTimeout(done, 80));
      window.shortPane.refreshing = false;
    });
    await it.shows(500);
    // Unflushed scroll in the same task as refreshing=true is preserved.
    await it.pane().evaluate(async (el) => {
      el.scrollTop = 420;
      window.shortPane.refreshing = true;
      window.shortPane.rows = 0;
      await new Promise(done => setTimeout(done, 24));
      window.shortPane.rows = 60;
      window.shortPane.refreshing = false;
    });
    await it.shows(420);
    // Refresh while hidden restores once shown.
    await it.scroll(500);
    await it.set({ shown: false });
    await page.waitForTimeout(60);
    await it.refresh(24, 60);
    await page.waitForTimeout(60);
    await it.set({ shown: true });
    await it.shows(500);
    // Without refreshing (default false), emptying and refilling keeps the browser clamp (5.0.0 behaviour).
    await page.evaluate(async () => {
      window.shortPane.rows = 0;
      await new Promise(done => setTimeout(done, 60));
      window.shortPane.rows = 60;
    });
    await it.shows(0);
  });

  test(`${component}: a refresh that returns fewer rows ends its wait cleanly, and an opening wait continues`, about(["restore", "refresh", "short"], "#1034 c1: shorter refreshed content moves to the new end without leaving an open-ended wait; an existing #1028 opening wait is unaffected by refreshing"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.refresh(24, 10);
    await page.waitForTimeout(200);
    const end = await it.top();
    expect(end).toBeGreaterThan(0);
    expect(end).toBeLessThan(200);
    expect(await it.saved()).toBe(500);
    expect(await it.anchor()).toBe("");
    // Later content growth does not pull the pane back once the refresh ended.
    await it.set({ rows: 60 });
    await page.waitForTimeout(200);
    expect(await it.top()).toBe(end);
    // An opening wait from #1028 survives a refreshing toggle and still restores when enough rows arrive.
    await it.scroll(500);
    await it.set({ mounted: false, rows: 10 });
    await expect(it.pane()).toHaveCount(0);
    await it.set({ mounted: true });
    await page.waitForTimeout(RETRIED);
    await it.refresh(24, 10);
    await page.waitForTimeout(100);
    expect(await it.saved()).toBe(500);
    await it.set({ rows: 60 });
    await it.shows(500);
  });

  test(`${component}: a reader scroll during refreshing cancels the refresh wait`, about(["restore", "refresh", "wheel"], "#1034 c2: reader wheel while refreshing=true replaces the saved place"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.set({ refreshing: true });
    await it.pane().hover();
    await page.mouse.wheel(0, -100);
    await expect.poll(it.top).toBe(400);
    await expect.poll(it.saved).toBe(400);
    await it.set({ refreshing: false });
    await it.shows(400);
  });

  test(`${component}: mounting with refreshing=true while empty or hidden restores when content arrives or shows`, about(["restore", "refresh", "mount"], "#1034 review a1.1: mounted (or panel body replaced) with refreshing=true while rows=0 or shown=false activates wait(true) immediately and restores when rows arrive or pane shows while refreshing stays true"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    // Mounted empty with refreshing=true: rows arrive while refreshing stays true.
    await it.set({ mounted: false, rows: 0, refreshing: true });
    await expect(it.pane()).toHaveCount(0);
    await it.set({ mounted: true });
    await page.waitForTimeout(100);
    await it.set({ rows: 60 });
    await expect.poll(it.top).toBe(500);
    expect(await it.saved()).toBe(500);
    await it.set({ refreshing: false });
    await it.shows(500);
    // Mounted hidden with refreshing=true: shown while refreshing stays true.
    await it.set({ mounted: false, shown: false, refreshing: true, rows: 60 });
    await expect(it.pane()).toHaveCount(0);
    await it.set({ mounted: true });
    await page.waitForTimeout(100);
    await it.set({ shown: true });
    await expect.poll(it.top).toBe(500);
    expect(await it.saved()).toBe(500);
    await it.set({ refreshing: false });
    await it.shows(500);
    if (component === "j3panel") {
      // Replacing the scrolling element (height toggled off and back on) with refreshing=true and rows=0.
      await it.set({ pane: false, rows: 0, refreshing: true });
      await expect(it.pane()).toHaveCount(0);
      await it.set({ pane: true });
      await page.waitForTimeout(100);
      await it.set({ rows: 60 });
      await expect.poll(it.top).toBe(500);
      expect(await it.saved()).toBe(500);
      await it.set({ refreshing: false });
      await it.shows(500);
    }
  });

  test(`${component}: reader wheel up right after a mutation during refreshing cancels the wait and keeps the new place`, about(["restore", "refresh", "wheel"], "#1034 review a1.2: a removedNodes mutation sets less=2 and schedules retry, then wheel cancels retry before rAF; upward wheel scrolls must not be swallowed or snapped back when refreshing ends"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.set({ refreshing: true });
    // Mutate (removedNodes -> less = 2 + again()), flush Vue + MutationObserver microtasks, then dispatch wheel before rAF so input() calls cancel().
    await it.pane().evaluate(async (el) => {
      window.shortPane.rows = 59;
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      el.dispatchEvent(new WheelEvent("wheel", { deltaY: -100, bubbles: true }));
    });
    await it.pane().hover();
    await page.mouse.wheel(0, -100);
    await expect.poll(it.top).toBe(400);
    await expect.poll(it.saved).toBe(400);
    await it.set({ refreshing: false });
    await it.shows(400);
  });

  test(`${component}: switching scrollKey or traversing Back while refreshing=true keeps the refresh hold`, about(["restore", "refresh", "key", "traversal"], "#1034 review a2.1: non-mount entry.state loads (scrollKey change and Back traversal) re-arm the refresh hold while refreshing stays true"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    await it.set({ keyA: "alt" });
    await expect.poll(it.top).toBe(0);
    await it.pane().evaluate((el) => { el.scrollTop = 300; });
    await expect.poll(() => it.saved("alt")).toBe(300);
    await it.set({ keyA: "a" });
    await it.shows(500);
    // Switch scrollKey to "alt" while turning refreshing on; prior rows stay rendered briefly before clearing.
    await it.set({ keyA: "alt", refreshing: true });
    await expect.poll(it.top).toBe(300);
    await page.waitForTimeout(80);
    await it.set({ rows: 0 });
    await page.waitForTimeout(40);
    await it.set({ rows: 60, refreshing: false });
    await expect.poll(it.top).toBe(300);
    await page.waitForTimeout(200);
    expect([await it.top(), await it.saved("alt")]).toEqual([300, 300]);
    expect(await it.anchor()).toBe("");
    // Back traversal on a persistent pane while refreshing=true keeps the refresh hold across an empty/refill.
    await it.set({ keyA: "a" });
    await it.shows(500);
    await page.evaluate(() => history.pushState({}, "", "#next"));
    await page.waitForTimeout(100);
    await it.scroll(200);
    await it.set({ refreshing: true });
    await it.back();
    await expect.poll(it.top).toBe(500);
    await page.waitForTimeout(80);
    await it.set({ rows: 0 });
    await page.waitForTimeout(40);
    await it.set({ rows: 60, refreshing: false });
    await it.shows(500);
  });

  test(`${component}: KeepAlive reactivation or DOM reorder with refreshing=true preserves the saved place`, about(["restore", "refresh", "keep-alive", "reorder"], "#1034 review a2.2: KeepAlive reactivation in the same update as refreshing=true and keyed DOM reorder with refreshing=true do not overwrite the saved place with 0"), async ({ page }) => {
    const ka = await open(page, "&keepalive");
    await ka.scroll(500);
    await ka.set({ active: false });
    await expect(ka.pane()).toHaveCount(0);
    // Reactivate and set refreshing=true in one synchronous update before onActivated runs.
    await page.evaluate(() => {
      window.shortPane.active = true;
      window.shortPane.refreshing = true;
    });
    await expect.poll(ka.top).toBe(500);
    await page.waitForTimeout(60);
    await ka.set({ rows: 0 });
    await page.waitForTimeout(40);
    await ka.set({ rows: 60, refreshing: false });
    await ka.shows(500);
    // Keyed DOM reorder in the same synchronous update as refreshing=true does not mistake reset-to-zero for a reader scroll.
    const it = await open(page);
    await it.scroll(500);
    await page.evaluate(async () => {
      window.shortPane.order = ["b", "a"];
      window.shortPane.refreshing = true;
      await Promise.resolve();
      window.shortPane.rows = 0;
      await new Promise(done => setTimeout(done, 40));
      window.shortPane.rows = 60;
      window.shortPane.refreshing = false;
    });
    await it.shows(500);
  });

  test(`${component}: starting refreshing from a scroll listener keeps the new place across empty and refill`, about(["restore", "refresh", "scroll-listener"], "#1034 review a3.1 and a4.1: setting refreshing=true inside a scroll event listener keeps the refresh hold after post-flush watch(entry.state), including later-tick empty, same-tick empty, and first scroll after replaceState or pushState"), async ({ page }) => {
    const it = await open(page);
    await it.scroll(500);
    // Scroll event handler turns refreshing on; rows empty on a later tick after flush completes.
    await it.pane().evaluate(async (el) => {
      await new Promise((done) => {
        el.addEventListener("scroll", () => {
          window.shortPane.refreshing = true;
          done();
        }, { once: true });
        el.scrollTop = 420;
      });
      await new Promise(done => setTimeout(done, 40));
      window.shortPane.rows = 0;
      await new Promise(done => setTimeout(done, 40));
      window.shortPane.rows = 60;
      window.shortPane.refreshing = false;
    });
    await it.shows(420);
    // Scroll event handler turns refreshing on and empties rows in the same tick; full refill restores, shorter refill ends cleanly.
    await it.pane().evaluate(async (el) => {
      await new Promise((done) => {
        el.addEventListener("scroll", () => {
          window.shortPane.refreshing = true;
          window.shortPane.rows = 0;
          done();
        }, { once: true });
        el.scrollTop = 360;
      });
      await new Promise(done => setTimeout(done, 40));
      window.shortPane.rows = 60;
      window.shortPane.refreshing = false;
    });
    await it.shows(360);
    await it.pane().evaluate(async (el) => {
      await new Promise((done) => {
        el.addEventListener("scroll", () => {
          window.shortPane.refreshing = true;
          window.shortPane.rows = 0;
          done();
        }, { once: true });
        el.scrollTop = 320;
      });
      await new Promise(done => setTimeout(done, 40));
      window.shortPane.rows = 10;
      window.shortPane.refreshing = false;
    });
    await page.waitForTimeout(200);
    const end = await it.top();
    expect(end).toBeGreaterThan(0);
    expect(end).toBeLessThan(200);
    expect(await it.saved()).toBe(320);
    expect(await it.anchor()).toBe("");
    await it.set({ rows: 60 });
    await page.waitForTimeout(200);
    expect(await it.top()).toBe(end);
    // Review a4.1: first scroll listener refresh after replaceState to a new URL keeps the new place.
    await it.pane().evaluate(async (el) => {
      history.replaceState(history.state, "", "#filtered");
      await new Promise((done) => {
        el.addEventListener("scroll", () => {
          window.shortPane.refreshing = true;
          done();
        }, { once: true });
        el.scrollTop = 440;
      });
      await new Promise(done => setTimeout(done, 40));
      window.shortPane.rows = 0;
      await new Promise(done => setTimeout(done, 40));
      window.shortPane.rows = 60;
      window.shortPane.refreshing = false;
    });
    await it.shows(440);
    // Review a4.1: first scroll listener refresh after pushState while a persistent pane is at 0 keeps the new place.
    const pushed = await open(page);
    await pushed.pane().evaluate(async (el) => {
      history.pushState({}, "", "#pushed");
      await new Promise((done) => {
        el.addEventListener("scroll", () => {
          window.shortPane.refreshing = true;
          done();
        }, { once: true });
        el.scrollTop = 380;
      });
      await new Promise(done => setTimeout(done, 40));
      window.shortPane.rows = 0;
      await new Promise(done => setTimeout(done, 40));
      window.shortPane.rows = 60;
      window.shortPane.refreshing = false;
    });
    await pushed.shows(380);
  });

  test(`${component}: a script jump to the top together with emptied rows stays at the top`, about(["restore", "script-scroll"], "#1034 review 1 finding 1: el.scrollTop = 0 and rows = [] in one task, then rows refilled after 0, 8, 24 and 60 ms"), async ({ page }) => {
    for (const delay of [0, 8, 24, 60]) {
      const it = await open(page);
      await it.scroll(500);
      await it.pane().evaluate(async (el, delay) => {
        el.scrollTop = 0;
        window.shortPane.rows = 0;
        if (delay) await new Promise(done => setTimeout(done, delay));
        else await Promise.resolve();
        window.shortPane.rows = 60;
      }, delay);
      await it.shows(0);
    }
  });

  test(`${component}: closing a section with a held press saves the new end and stays there after Back and reopen`, about(["restore", "press", "collapse"], "#1034 review 1 finding 2: a 150 ms press on a real disclosure/group button clamps the pane, saves the new end, then pushState, Back and reopen stay at the new end"), async ({ page }) => {
    const query = component === "j3sidebarnav" ? "&groups" : "&toggle";
    const it = await open(page, query);
    await it.scroll(500);
    const trigger = component === "j3sidebarnav"
      ? page.locator("#a .j3-sidebar-nav-title").nth(1)
      : page.locator("#a .collapse-toggle");
    await expect(trigger).toBeVisible();
    const box = await trigger.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(150);
    await page.mouse.up();
    await page.waitForTimeout(250);
    const end = await it.top();
    expect(end).toBeGreaterThan(100);
    expect(end).toBeLessThan(480);
    expect(await it.saved()).toBe(end);
    // Follow a link (pushState), come Back, and reopen the section: the pane stays at end and does not jump to 500.
    await page.evaluate(() => history.pushState({}, "", "#next"));
    await page.waitForTimeout(100);
    await it.back();
    await page.waitForTimeout(200);
    await trigger.click();
    await page.waitForTimeout(300);
    expect([await it.top(), await it.saved()]).toEqual([end, end]);
  });

  test(`${component}: replacing the address in the same entry cancels a refresh and stays at the top`, about(["restore", "refresh", "replace-state"], "#1034 review 2 finding 5: history.replaceState to another address on the same entry without refreshing, and before/during refreshing within 1.5 s"), async ({ page }) => {
    for (const mode of ["plain", "replace-before", "replace-during"]) {
      const it = await open(page);
      await it.scroll(500);
      await page.evaluate(async (mode) => {
        if (mode === "plain") {
          history.replaceState(history.state, "", "#other");
          window.shortPane.rows = 0;
          await new Promise(done => setTimeout(done, 24));
          window.shortPane.rows = 60;
        } else if (mode === "replace-before") {
          history.replaceState({ app: 1 }, "", "#other");
          window.shortPane.refreshing = true;
          window.shortPane.rows = 0;
          await new Promise(done => setTimeout(done, 24));
          window.shortPane.rows = 60;
          window.shortPane.refreshing = false;
        } else {
          window.shortPane.refreshing = true;
          window.shortPane.rows = 0;
          await new Promise(done => setTimeout(done, 24));
          history.replaceState(history.state, "", "#other");
          window.shortPane.rows = 60;
          window.shortPane.refreshing = false;
        }
      }, mode);
      await page.waitForTimeout(250);
      expect(await it.top()).toBe(0);
      expect(await it.anchor()).toBe("");
    }
  });

  test(`${component}: a new page cancels a refresh and stays at the top, with and without the Navigation API`, about(["restore", "refresh", "push", "no-navigation-api"], "#1034 review 1 finding 3 and review 2 finding 2: push before and after emptying, both without refreshing and during refreshing, with and without Navigation API"), async ({ page }) => {
    for (const withNav of [true, false]) {
      const ctx = withNav ? page : await page.context().newPage();
      if (!withNav) await ctx.addInitScript(() => Object.defineProperty(window, "navigation", { configurable: true, value: undefined }));
      try {
        for (const useRefresh of [false, true]) for (const pushAfter of [false, true]) {
          const it = await open(ctx);
          await it.scroll(500);
          await ctx.evaluate(async ([useRefresh, pushAfter]) => {
            if (!pushAfter) history.pushState({}, "", "#next");
            if (useRefresh) window.shortPane.refreshing = true;
            window.shortPane.rows = 0;
            await new Promise(done => setTimeout(done, 40));
            if (pushAfter) history.pushState({}, "", "#next");
            window.shortPane.rows = 60;
            window.shortPane.refreshing = false;
          }, [useRefresh, pushAfter]);
          await ctx.waitForTimeout(250);
          expect(await it.top()).toBe(0);
          expect(await it.anchor()).toBe("");
        }
      } finally {
        if (!withNav) await ctx.close();
      }
    }
  });

  if (component === "j3scrollarea") {
    test("j3scrollarea: toTop() during refreshing cancels the refresh wait, and both-axis refresh keeps both axes", about(["restore", "refresh", "to-top", "both"], "#1034 review 2 finding 1 and c1: toTop() and toTop('smooth') during refreshing stay at 0; both-axis refresh keeps top and left"), async ({ page }) => {
      for (const behavior of [undefined, "smooth"]) {
        const it = await open(page);
        await it.scroll(500);
        await page.evaluate(async (behavior) => {
          window.shortPane.refreshing = true;
          window.shortPane.rows = 0;
          await new Promise(done => setTimeout(done, 24));
          window.shortAreas.a.toTop(behavior);
          window.shortPane.rows = 60;
          window.shortPane.refreshing = false;
        }, behavior);
        await it.shows(0);
      }
      // Both-axis refresh keeps vertical and horizontal places.
      const it = await open(page, "&both");
      const left = () => it.pane().evaluate(el => Math.round(el.scrollLeft));
      const savedLeft = () => page.evaluate(() => history.state?.["j3:scroll:a"]?.left);
      await it.scroll(500);
      await it.pane().evaluate(el => { el.scrollLeft = 400; });
      await expect.poll(savedLeft).toBe(400);
      await page.evaluate(async () => {
        window.shortPane.refreshing = true;
        window.shortPane.rows = 0;
        window.shortPane.wide = false;
        await new Promise(done => setTimeout(done, 24));
        window.shortPane.rows = 60;
        window.shortPane.wide = true;
        window.shortPane.refreshing = false;
      });
      await it.shows(500);
      await expect.poll(left).toBe(400);
      expect(await savedLeft()).toBe(400);
      // Review a4.2: same-tick toTop("smooth") + refreshing=true in either order on a both-axis pane keeps top=0 and left=400.
      for (const refreshFirst of [false, true]) {
        await it.scroll(500);
        await it.pane().evaluate(el => { el.scrollLeft = 400; });
        await expect.poll(savedLeft).toBe(400);
        await page.evaluate(async (refreshFirst) => {
          if (refreshFirst) {
            window.shortPane.refreshing = true;
            window.shortAreas.a.toTop("smooth");
          } else {
            window.shortAreas.a.toTop("smooth");
            window.shortPane.refreshing = true;
          }
          await new Promise(done => setTimeout(done, 40));
          window.shortPane.rows = 0;
          window.shortPane.wide = false;
          await new Promise(done => setTimeout(done, 40));
          window.shortPane.rows = 60;
          window.shortPane.wide = true;
          window.shortPane.refreshing = false;
        }, refreshFirst);
        await it.shows(0);
        await expect.poll(left).toBe(400);
        expect(await savedLeft()).toBe(400);
      }
      // Same-tick empty + shorter narrow refill after toTop("smooth") + refreshing=true ends its wait cleanly.
      await it.scroll(500);
      await it.pane().evaluate(el => { el.scrollLeft = 400; });
      await expect.poll(savedLeft).toBe(400);
      await page.evaluate(async () => {
        window.shortAreas.a.toTop("smooth");
        window.shortPane.refreshing = true;
        window.shortPane.rows = 0;
        window.shortPane.wide = false;
        await new Promise(done => setTimeout(done, 40));
        window.shortPane.rows = 10;
        window.shortPane.refreshing = false;
      });
      await page.waitForTimeout(200);
      expect(await it.top()).toBe(0);
      const endLeft = await left();
      expect(endLeft).toBeGreaterThan(0);
      expect(endLeft).toBeLessThan(200);
      expect(await savedLeft()).toBe(400);
      expect(await it.anchor()).toBe("");
      await it.set({ rows: 60, wide: true });
      await page.waitForTimeout(200);
      expect(await left()).toBe(endLeft);
      // Review a5.1: narrow both-axis refresh ending while toTop("smooth") is still gliding defers completion with hold=2 and restores left=400 once the glide ends.
      await it.set({ rows: 120, wide: true });
      await it.scroll(1200);
      await it.pane().evaluate(el => { el.scrollLeft = 400; });
      await expect.poll(savedLeft).toBe(400);
      await page.evaluate(async () => {
        window.shortAreas.a.toTop("smooth");
        window.shortPane.refreshing = true;
        window.shortPane.wide = false;
        await new Promise(done => setTimeout(done, 32));
        window.shortPane.wide = true;
        window.shortPane.refreshing = false;
      });
      await it.shows(0);
      await expect.poll(left).toBe(400);
      expect(await savedLeft()).toBe(400);
      // Review a5.1: reader input interrupting a deferred hold=2 glide clears wait(false) so overflow-anchor does not dangle and later widening does not snap back.
      await it.scroll(1200);
      await it.pane().evaluate(el => { el.scrollLeft = 400; });
      await expect.poll(left).toBe(400);
      await expect.poll(savedLeft).toBe(400);
      const box = await it.pane().boundingBox();
      expect(box).not.toBeNull();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.evaluate(async () => {
        window.shortAreas.a.toTop("smooth");
        window.shortPane.refreshing = true;
        window.shortPane.wide = false;
        await new Promise(done => setTimeout(done, 24));
        window.shortPane.refreshing = false;
        await new Promise(done => setTimeout(done, 16));
      });
      expect(await it.top()).toBeGreaterThan(0);
      expect(await it.anchor()).toBe("none");
      await page.mouse.down();
      await page.mouse.up();
      await expect.poll(() => it.anchor()).toBe("");
      await it.set({ wide: true });
      await page.waitForTimeout(200);
      expect(await left()).toBeLessThan(200);
      // Review a6.1: hiding a pane mid-glide during hold=1 or hold=2 does not leak opening=true / wait(true) after a narrow refresh finishes.
      for (const hideWhileRefreshing of [false, true]) {
        const hid = await open(page, "&both");
        const hLeft = () => hid.pane().evaluate(el => Math.round(el.scrollLeft));
        const hSavedLeft = () => page.evaluate(() => history.state?.["j3:scroll:a"]?.left);
        await hid.set({ rows: 120, wide: true, shown: true });
        await hid.scroll(1200);
        await hid.pane().evaluate(el => { el.scrollLeft = 400; });
        await expect.poll(hLeft).toBe(400);
        await expect.poll(hSavedLeft).toBe(400);
        const beforeHide = await page.evaluate(async (hideWhileRefreshing) => {
          window.shortAreas.a.toTop("smooth");
          window.shortPane.refreshing = true;
          window.shortPane.wide = false;
          await new Promise(done => setTimeout(done, 24));
          const el = document.querySelector("#a > .j3-scroll-area-viewport");
          const snap = () => ({ top: Math.round(el.scrollTop), left: Math.round(el.scrollLeft), anchor: el.style.getPropertyValue("overflow-anchor"), saved: history.state?.["j3:scroll:a"] });
          if (hideWhileRefreshing) {
            const s = snap();
            window.shortPane.shown = false;
            await new Promise(done => setTimeout(done, 32));
            window.shortPane.refreshing = false;
            return s;
          }
          window.shortPane.refreshing = false;
          await new Promise(done => setTimeout(done, 16));
          const s = snap();
          window.shortPane.shown = false;
          return s;
        }, hideWhileRefreshing);
        await page.waitForTimeout(60);
        const whileHiddenAnchor = await hid.anchor();
        await hid.set({ shown: true });
        await expect.poll(() => hid.anchor()).toBe("");
        const afterShow = {
          hideWhileRefreshing,
          beforeHide,
          whileHiddenAnchor,
          top: await hid.top(),
          left: await hLeft(),
          saved: await hid.saved(),
          savedLeft: await hSavedLeft(),
        };
        expect(beforeHide.top, JSON.stringify(afterShow)).toBeGreaterThan(0);
        expect(beforeHide.anchor, JSON.stringify(afterShow)).toBe("none");
        expect(afterShow.whileHiddenAnchor, JSON.stringify(afterShow)).toBe("none");
        expect(afterShow.top, JSON.stringify(afterShow)).toBe(0);
        expect(afterShow.saved, JSON.stringify(afterShow)).toBe(0);
        expect(afterShow.savedLeft, JSON.stringify(afterShow)).toBe(400);
        expect(afterShow.left, JSON.stringify(afterShow)).toBeGreaterThan(0);
        expect(afterShow.left, JSON.stringify(afterShow)).toBeLessThan(200);
        await hid.set({ wide: true });
        await page.waitForTimeout(200);
        expect(await hLeft()).toBe(afterShow.left);
      }
      // Review a7.1: starting refreshing while a both-axis J3ScrollArea is already hidden (gutters unmounted) keeps the saved place when reshown short/narrow during hold=1 or hold=2.
      for (const finishWhileHidden of [false, true]) {
        const hid = await open(page, "&both");
        const hLeft = () => hid.pane().evaluate(el => Math.round(el.scrollLeft));
        const hSavedLeft = () => page.evaluate(() => history.state?.["j3:scroll:a"]?.left);
        await hid.set({ rows: 120, wide: true, shown: true });
        await hid.scroll(500);
        await hid.pane().evaluate(el => { el.scrollLeft = 400; });
        await expect.poll(hLeft).toBe(400);
        await expect.poll(hSavedLeft).toBe(400);
        await hid.set({ shown: false });
        await page.waitForTimeout(60);
        await hid.set({ refreshing: true, rows: 10, wide: false });
        await page.waitForTimeout(60);
        if (finishWhileHidden) {
          await hid.set({ refreshing: false });
          await page.waitForTimeout(60);
        }
        expect(await hid.anchor()).toBe("none");
        await hid.set({ shown: true });
        if (finishWhileHidden) {
          await expect.poll(() => hid.anchor()).toBe("");
          const clampedTop = await hid.top();
          const clampedLeft = await hLeft();
          expect(await hid.saved()).toBe(500);
          expect(await hSavedLeft()).toBe(400);
          expect(clampedTop).toBeGreaterThan(0);
          expect(clampedTop).toBeLessThan(200);
          expect(clampedLeft).toBeGreaterThan(0);
          expect(clampedLeft).toBeLessThan(200);
          await hid.set({ rows: 120, wide: true });
          await page.waitForTimeout(200);
          expect(await hid.top()).toBe(clampedTop);
          expect(await hLeft()).toBe(clampedLeft);
        } else {
          await page.waitForTimeout(100);
          expect(await hid.saved()).toBe(500);
          expect(await hSavedLeft()).toBe(400);
          expect(await hid.anchor()).toBe("none");
          await hid.set({ rows: 120, wide: true, refreshing: false });
          await hid.shows(500);
          await expect.poll(hLeft).toBe(400);
          expect(await hSavedLeft()).toBe(400);
        }
      }
      // Review a8.1: hiding a vertical J3ScrollArea with wrapping rows keeps its 12 px gutter mounted (#1048/#1049), so reshowing short wrapping rows mid-refresh preserves saved 500 during hold=1 and hold=2.
      for (const finishWhileHidden of [false, true]) {
        const hid = await open(page, "&wrap");
        await hid.set({ rows: 30, shown: true });
        await hid.scroll(500);
        await hid.set({ shown: false });
        await page.waitForTimeout(60);
        await hid.set({ refreshing: true, rows: 10 });
        await page.waitForTimeout(60);
        if (finishWhileHidden) {
          await hid.set({ refreshing: false });
          await page.waitForTimeout(60);
        }
        expect(await hid.anchor()).toBe("none");
        await hid.set({ shown: true });
        if (finishWhileHidden) {
          await expect.poll(() => hid.anchor()).toBe("");
          const clampedTop = await hid.top();
          expect(await hid.saved()).toBe(500);
          expect(clampedTop).toBeGreaterThan(200);
          expect(clampedTop).toBeLessThan(400);
          await hid.set({ rows: 30 });
          await page.waitForTimeout(200);
          expect(await hid.top()).toBe(clampedTop);
        } else {
          await page.waitForTimeout(100);
          expect(await hid.saved()).toBe(500);
          expect(await hid.anchor()).toBe("none");
          await hid.set({ rows: 30, refreshing: false });
          await hid.shows(500);
        }
      }
      // Review a9.1 (a7.1): both-axis J3ScrollArea gaining a second overflowing axis while hidden mounts the new gutter on reshow without clobbering saved scroll or hold.
      for (const finishWhileHidden of [false, true]) {
        // Vertical-only overflow -> gains horizontal overflow while hidden (mounts horizontal gutter on reshow).
        const vToBoth = await open(page, "&both");
        await vToBoth.set({ rows: 30, wide: 200, shown: true });
        await expect(page.locator("#a > .j3-scroll-area-gutter:not(.j3-scroll-area-gutter--across)")).toHaveCount(1);
        await expect(page.locator("#a > .j3-scroll-area-gutter--across")).toHaveCount(0);
        await vToBoth.scroll(500);
        await vToBoth.set({ shown: false });
        await page.waitForTimeout(60);
        await vToBoth.set({ refreshing: true, rows: 10, wide: true });
        await page.waitForTimeout(60);
        if (finishWhileHidden) {
          await vToBoth.set({ refreshing: false });
          await page.waitForTimeout(60);
        }
        expect(await vToBoth.anchor()).toBe("none");
        await vToBoth.set({ shown: true });
        await expect(page.locator("#a > .j3-scroll-area-gutter--across")).toHaveCount(1);
        if (finishWhileHidden) {
          await expect.poll(() => vToBoth.anchor()).toBe("");
          const clampedTop = await vToBoth.top();
          expect(await vToBoth.saved()).toBe(500);
          expect(clampedTop).toBeGreaterThan(0);
          expect(clampedTop).toBeLessThan(200);
          await vToBoth.set({ rows: 30 });
          await page.waitForTimeout(200);
          expect(await vToBoth.top()).toBe(clampedTop);
        } else {
          await page.waitForTimeout(100);
          expect(await vToBoth.saved()).toBe(500);
          expect(await vToBoth.anchor()).toBe("none");
          await vToBoth.set({ rows: 30, refreshing: false });
          await vToBoth.shows(500);
        }
        // Horizontal-only overflow -> gains vertical overflow while hidden (mounts vertical gutter on reshow).
        const hToBoth = await open(page, "&both");
        const hLeft = () => hToBoth.pane().evaluate(el => Math.round(el.scrollLeft));
        const hSavedLeft = () => page.evaluate(() => history.state?.["j3:scroll:a"]?.left);
        await hToBoth.set({ rows: 4, wide: true, shown: true });
        await expect(page.locator("#a > .j3-scroll-area-gutter--across")).toHaveCount(1);
        await expect(page.locator("#a > .j3-scroll-area-gutter:not(.j3-scroll-area-gutter--across)")).toHaveCount(0);
        await hToBoth.pane().evaluate(el => { el.scrollLeft = 400; });
        await expect.poll(hLeft).toBe(400);
        await expect.poll(hSavedLeft).toBe(400);
        await hToBoth.set({ shown: false });
        await page.waitForTimeout(60);
        await hToBoth.set({ refreshing: true, rows: 30, wide: false });
        await page.waitForTimeout(60);
        if (finishWhileHidden) {
          await hToBoth.set({ refreshing: false });
          await page.waitForTimeout(60);
        }
        expect(await hToBoth.anchor()).toBe("none");
        await hToBoth.set({ shown: true });
        await expect(page.locator("#a > .j3-scroll-area-gutter:not(.j3-scroll-area-gutter--across)")).toHaveCount(1);
        if (finishWhileHidden) {
          await expect.poll(() => hToBoth.anchor()).toBe("");
          const clampedLeft = await hLeft();
          expect(await hSavedLeft()).toBe(400);
          expect(clampedLeft).toBeGreaterThan(0);
          expect(clampedLeft).toBeLessThan(200);
          await hToBoth.set({ wide: true });
          await page.waitForTimeout(200);
          expect(await hLeft()).toBe(clampedLeft);
        } else {
          await page.waitForTimeout(100);
          expect(await hSavedLeft()).toBe(400);
          expect(await hToBoth.anchor()).toBe("none");
          await hToBoth.set({ wide: true, refreshing: false });
          await expect.poll(hLeft).toBe(400);
          expect(await hSavedLeft()).toBe(400);
          await expect.poll(() => hToBoth.anchor()).toBe("");
        }
      }
      // Review a10.1: visible both-axis J3ScrollArea already observed at 1 gutter keeps saved scroll when adding rows and narrowing width via style mounts the second gutter without el in pass-1 ResizeObserver entries.
      const vis = await open(page, "&both");
      const vLeft = () => vis.pane().evaluate(el => Math.round(el.scrollLeft));
      const vSavedLeft = () => page.evaluate(() => history.state?.["j3:scroll:a"]?.left);
      await vis.set({ rows: 4, wide: true, shown: true });
      await expect(page.locator("#a > .j3-scroll-area-gutter--across")).toHaveCount(1);
      await expect(page.locator("#a > .j3-scroll-area-gutter:not(.j3-scroll-area-gutter--across)")).toHaveCount(0);
      await vis.pane().evaluate(el => { el.scrollLeft = 400; });
      await expect.poll(vLeft).toBe(400);
      await expect.poll(vSavedLeft).toBe(400);
      await vis.set({ refreshing: true });
      await page.waitForTimeout(60);
      await vis.set({ rows: 30, wide: false });
      await expect(page.locator("#a > .j3-scroll-area-gutter:not(.j3-scroll-area-gutter--across)")).toHaveCount(1);
      await page.waitForTimeout(100);
      expect(await vSavedLeft()).toBe(400);
      expect(await vis.anchor()).toBe("none");
      await vis.set({ wide: true, refreshing: false });
      await expect.poll(vLeft).toBe(400);
      expect(await vSavedLeft()).toBe(400);
      await expect.poll(() => vis.anchor()).toBe("");
    });
  }

  if (component === "j3panel") {
    test("j3panel: waiting on a large pane observes only newly added direct children", about(["restore", "late", "performance"], "#1034 review 1 finding 9: streaming 5 rows into a waiting 500-row J3Panel calls ResizeObserver.observe once per added row, not per existing child"), async ({ page }) => {
      const it = await open(page);
      await it.set({ rows: 500 });
      await it.scroll(5000);
      await it.set({ mounted: false, rows: 100 });
      await expect(it.pane()).toHaveCount(0);
      await it.set({ mounted: true });
      await page.waitForTimeout(RETRIED);
      const calls = await page.evaluate(async () => {
        const panel = document.querySelector("#a .j3-panel-body");
        let count = 0;
        const orig = ResizeObserver.prototype.observe;
        ResizeObserver.prototype.observe = function (...args) {
          if (panel?.contains(args[0])) count += 1;
          return orig.apply(this, args);
        };
        try {
          for (let i = 1; i <= 5; i++) {
            window.shortPane.rows = 100 + i;
            await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
          }
          return count;
        } finally {
          ResizeObserver.prototype.observe = orig;
        }
      });
      // Five single-row additions into a 100-row waiting panel must observe only the 5 added rows (memory + overlay, not 500+ re-observes).
      expect(calls).toBeLessThanOrEqual(10);
    });
  }
}
