import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// Playwright launches Chromium with --disable-ipc-flooding-protection, which
// hides the browser's limit on history calls (200 in 10 s). This file runs
// with the real limit, so scroll memory is tested as readers meet it. Each
// history call is also counted against the budget the docs state (at most 80
// writes in any 30 s, under Safari's 100), which no Chromium limit enforces.
test.use({ launchOptions: { ignoreDefaultArgs: ["--disable-ipc-flooding-protection"] } });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const replace = history.replaceState.bind(history);
    window.writes = [];
    history.replaceState = (...args) => {
      window.writes.push(performance.now());
      return replace(...args);
    };
  });
});
/** The most history writes the page made in any 30 s. */
const busiest = page => page.evaluate(() => Math.max(0, ...window.writes.map(t => window.writes.filter(u => u >= t && u < t + 30000).length)));

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/scroll-area.ts").then(() => undefined));
  return page.locator("#scroll-areas");
};
const scrollTop = view => view.evaluate(el => el.scrollTop);

test("a long wheel scroll never freezes the area or drops the app's own navigation", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "rate-limit"], variants: ["default"],
  note: "Chromium with its default IPC flooding protection: 300 wheel steps over a 2000-row area, then history.pushState.",
}), async ({ page }) => {
  const root = await fixture(page);
  const node = root.locator("#long");
  const view = node.locator("> .j3-scroll-area-viewport");
  await node.hover({ position: { x: 40, y: 40 } });
  let last = 0;
  for (let i = 1; i <= 300; i++) {
    await page.mouse.wheel(0, 20);
    if (i % 50 === 0) {
      await expect.poll(() => scrollTop(view)).toBeGreaterThan(last);
      last = await scrollTop(view);
    }
  }
  await expect.poll(() => scrollTop(view)).toBeGreaterThanOrEqual(5900);
  const final = await scrollTop(view);
  await expect.poll(() => page.evaluate(() => history.state?.["j3:scroll:Log#0"]?.top)).toBe(final);
  await page.evaluate(() => history.pushState({}, "", "#after-scroll"));
  expect(await page.evaluate(() => location.hash)).toBe("#after-scroll");
  expect(await scrollTop(view)).toBe(final);
  expect(await busiest(page)).toBeLessThanOrEqual(80);
});

test("holding an arrow key never exceeds the write budget or drops the app's own navigation", verification({
  component: "j3scrollarea", category: "keyboard",
  states: ["restore", "rate-limit"], variants: ["default"],
  note: "Chromium with its default IPC flooding protection: the focused viewport of a 2000-row area gets ArrowDown every 33 ms for 6 s (each key press flushes the pending write when the budget allows), then history.pushState; the stored position catches up once the budget refills.",
}), async ({ page }) => {
  const root = await fixture(page);
  const view = root.locator("#long > .j3-scroll-area-viewport");
  await view.focus();
  const started = Date.now();
  while (Date.now() - started < 6000) {
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(33);
  }
  // Key scrolling is smooth: read the position once the last step has settled.
  let final = -1;
  await expect.poll(async () => {
    const was = final;
    final = await scrollTop(view);
    return final === was;
  }, { intervals: [250] }).toBe(true);
  expect(final).toBeGreaterThan(3000);
  expect(await busiest(page)).toBeLessThanOrEqual(80);
  await page.evaluate(() => history.pushState({}, "", "#after-keys"));
  expect(await page.evaluate(() => location.hash)).toBe("#after-keys");
  await page.evaluate(() => history.back());
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("");
  await expect.poll(() => page.evaluate(() => history.state?.["j3:scroll:Log#0"]?.top), { timeout: 15000 }).toBe(final);
});

test("a position still waiting for the budget when the reader reloads is written as the page leaves", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "rate-limit", "reload"], variants: ["default"],
  note: "Chromium with the page clock paused: a wheel burst over the 2000-row area spends the scroll budget, so the last position waits for a refill that cannot come; the page reloads and restores it (Chromium keeps a write made in beforeunload across a reload, not one made in pagehide).",
}), async ({ page }) => {
  // The page clock stands still, so no refill can write the last position before the reload.
  await page.clock.install();
  const root = await fixture(page);
  await page.clock.pauseAt(Date.now() + 60000);
  const node = root.locator("#long");
  const view = node.locator("> .j3-scroll-area-viewport");
  await node.hover({ position: { x: 40, y: 40 } });
  for (let i = 1; i <= 300; i++) await page.mouse.wheel(0, 20);
  let final = -1;
  await expect.poll(async () => {
    const was = final;
    final = await scrollTop(view);
    return final === was;
  }, { intervals: [100] }).toBe(true);
  // The last position is still waiting for the budget.
  expect(await page.evaluate(() => history.state?.["j3:scroll:Log#0"]?.top)).not.toBe(final);
  await page.reload();
  const again = await fixture(page);
  await expect.poll(() => scrollTop(again.locator("#long > .j3-scroll-area-viewport"))).toBe(final);
});
