import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const PANES = { j3scrollarea: ["area", "#area > .j3-scroll-area-viewport"], j3panel: ["panel", "#panel .j3-panel-body"], j3sidebarnav: ["nav", "#nav"] };

for (const [component, [key, selector]] of Object.entries(PANES)) {
  const about = (states, note) => verification({
    component, category: "structure", states, variants: ["scroll-key"], note: `Chromium, real layout and history (#582, review a1): ${note}. Firefox, WebKit and touch hardware not run.`,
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

  test(`${component}: hiding a short pane keeps its place, and showing it later still restores it`, about(["restore", "short", "hidden"], "v-show off and on while short, then growth"), async ({ page }) => {
    const { top, saved, set, scroll } = await open(page);
    await scroll(500);
    await set({ rows: 10 });
    await expect.poll(top).toBeLessThan(200);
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

  test(`${component}: a quick refresh of the content keeps the place`, about(["restore", "short"], "content emptied and refilled after 2 to 60 ms, 24 times"), async ({ page }) => {
    const { top, saved, scroll } = await open(page);
    await scroll(500);
    const lost = await page.evaluate(async selector => {
      const pause = ms => new Promise(done => setTimeout(done, ms));
      const lost = [];
      for (let i = 0; i < 24; i++) {
        const gap = [2, 8, 16, 60][i % 4];
        await pause(i * 3);
        window.shortPane.rows = 0;
        await pause(gap);
        window.shortPane.rows = 60;
        await pause(120);
        const now = document.querySelector(selector).scrollTop;
        if (now !== 500) lost.push([gap, now]);
      }
      return lost;
    }, selector);
    expect(lost).toEqual([]);
    expect(await top()).toBe(500);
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
    const { pane, top, saved, set, scroll } = await open(page);
    await scroll(500);
    await set({ rows: 12 });
    await expect.poll(top).toBeLessThan(400);
    const end = await top();
    await pane.hover();
    await page.mouse.wheel(0, -40);
    await expect.poll(top).toBe(end - 40);
    await set({ rows: 60 });
    await wait(page, 200);
    expect(await top()).toBe(end - 40);
    expect(await saved()).toBe(end - 40);
    await scroll(500);
    await set({ rows: 12 });
    await expect.poll(top).toBe(end);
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

test("a smooth scroll started by script arrives, and is remembered", verification({
  component: "j3scrollarea", category: "structure", states: ["smooth"], variants: ["scroll-key"],
  note: "Chromium (#582, review a1): saving a position no longer writes it back over a running smooth scroll.",
}), async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/scroll-memory-short.ts").then(() => undefined));
  const pane = page.locator(PANES.j3scrollarea[1]);
  await pane.evaluate(el => el.scrollTo({ top: 900, behavior: "smooth" }));
  await expect.poll(() => pane.evaluate(el => el.scrollTop)).toBe(900);
  await expect.poll(() => page.evaluate(() => history.state?.["j3:scroll:area"]?.top)).toBe(900);
});
