import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// Playwright launches Chromium with --disable-ipc-flooding-protection, which
// hides the browser's limit on history calls (200 in 10 s). This file runs
// with the real limit, so scroll memory is tested as readers meet it.
test.use({ launchOptions: { ignoreDefaultArgs: ["--disable-ipc-flooding-protection"] } });

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/scroll-area.ts").then(() => undefined));
  return page.locator("#scroll-areas");
};
const scrollTop = view => view.evaluate(el => el.scrollTop);

test("a long wheel scroll never freezes the area or drops the app's own navigation", verification({
  component: "j3scrollarea", category: "keyboard-pointer",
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
});
