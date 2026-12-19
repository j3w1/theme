import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/scroll-directive.ts").then(() => undefined));
  const root = page.locator("#scroll-directive");
  await expect(root.locator("#log + .j3-scroll-overlay .j3-scroll-area-thumb")).toHaveCount(1);
  return root;
};
const rect = locator => locator.evaluate(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });

test("v-j3-scroll draws the j3w1 bar over its element without a wrapper or any layout change", verification({
  component: "j3scrollarea", category: "structure",
  states: ["rest"], variants: ["v-j3-scroll"],
  note: "Chromium: a bordered, padded overflow auto box with the directive beside an identical box without it, in a flex row with a gap. The overlay is the element's next sibling, placed over its padding box; the element and its neighbour keep the same geometry as the control row.",
}), async ({ page }) => {
  const root = await fixture(page);
  const log = root.locator("#log");
  const plain = root.locator("#plain");
  expect(await log.evaluate(el => [el.parentElement.id, el.nextElementSibling.className, el.classList.contains("j3-scroll")]))
    .toEqual(["log-row", "j3-scroll-overlay", true]);
  expect(await log.evaluate(el => getComputedStyle(el).scrollbarWidth)).toBe("none");
  expect(await plain.evaluate(el => getComputedStyle(el).scrollbarWidth)).toBe("auto");
  const [a, b] = [await rect(log), await rect(plain)];
  expect({ x: a.x, width: a.width, height: a.height }).toEqual({ x: b.x, width: b.width, height: b.height });
  expect((await rect(root.locator("#log-after"))).x).toBe((await rect(root.locator("#plain-after"))).x);
  for (const id of ["log", "odd"]) {
    const gutter = await rect(root.locator(`#${id} + .j3-scroll-overlay > .j3-scroll-area-gutter`));
    const inner = await root.locator("#" + id).evaluate(el => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      const b = side => parseFloat(s.getPropertyValue(`border-${side}-width`));
      return { top: r.top + b("top"), right: r.right - b("right"), bottom: r.bottom - b("bottom") };
    });
    expect({ top: gutter.y, right: gutter.x + gutter.width, bottom: gutter.y + gutter.height }).toEqual(inner);
  }
  expect(await root.locator("#log + .j3-scroll-overlay > .j3-scroll-area-gutter").count()).toBe(1);
  expect(await root.locator("#wide + .j3-scroll-overlay > .j3-scroll-area-gutter--across").count()).toBe(1);
  expect(await root.locator("#wide + .j3-scroll-overlay > .j3-scroll-area-gutter").count()).toBe(1);
  expect(await root.locator("#short + .j3-scroll-overlay > .j3-scroll-area-gutter").count()).toBe(0);
});

test("the directive's bar shows on hover and scrolls its element by drag, page and wheel, like J3ScrollArea", verification({
  component: "j3scrollarea", category: "keyboard",
  states: ["hover", "expanded", "dragging"], variants: ["v-j3-scroll"],
  note: "Chromium with a real mouse: hover over the element shows the indicator, the gutter widens, dragging the thumb, pressing the gutter below it and a wheel on the gutter each scroll the element itself.",
}), async ({ page }) => {
  const root = await fixture(page);
  const log = root.locator("#log");
  const gutter = root.locator("#log + .j3-scroll-overlay > .j3-scroll-area-gutter");
  const box = await rect(log);
  await page.mouse.move(box.x + 50, box.y + 50);
  await expect(gutter).toHaveClass(/j3-scroll-area-gutter--shown/);
  const g = await rect(gutter);
  await page.mouse.move(g.x + g.width / 2, g.y + 20);
  await expect(gutter).toHaveClass(/j3-scroll-area-gutter--expanded/);
  const thumb = await rect(gutter.locator(".j3-scroll-area-thumb"));
  await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + 5);
  await page.mouse.down();
  await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + 45, { steps: 4 });
  await page.mouse.up();
  const dragged = await log.evaluate(el => el.scrollTop);
  expect(dragged).toBeGreaterThan(100);
  await page.mouse.click(g.x + g.width / 2, g.y + g.height - 15);
  const paged = await log.evaluate(el => el.scrollTop);
  expect(paged).toBeGreaterThan(dragged);
  await log.evaluate(el => (el.scrollTop = 0));
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await page.mouse.wheel(0, 120);
  await expect.poll(() => log.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await page.mouse.move(box.x + box.width + 300, box.y + 50);
  await expect(gutter).not.toHaveClass(/j3-scroll-area-gutter--shown/, { timeout: 3000 });
});

test("unmounting the element removes the overlay and nothing is left behind", verification({
  component: "j3scrollarea", category: "structure",
  states: ["unmounted"], variants: ["v-j3-scroll"],
  note: "Chromium: the element is removed by a reactive toggle; its overlay host goes with it.",
}), async ({ page }) => {
  const root = await fixture(page);
  await page.evaluate(() => (window.directiveShown.value = false));
  await expect(root.locator("#log")).toHaveCount(0);
  await expect(root.locator("#log-row > .j3-scroll-overlay")).toHaveCount(0);
  expect(await root.locator("#log-row").evaluate(el => [...el.children].map(c => c.id))).toEqual(["log-after"]);
});

test("forced colours keep the system bar on the directive's element and draw no overlay", verification({
  component: "j3scrollarea", category: "appearance",
  states: ["forced-colors"], variants: ["v-j3-scroll"],
  note: "Chromium forced-colors emulation; the native bar itself cannot be measured headless, so the check is its computed scrollbar-width and the hidden gutters.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const root = await fixture(page);
  expect(await root.locator("#log").evaluate(el => getComputedStyle(el).scrollbarWidth)).toBe("auto");
  await expect(root.locator("#log + .j3-scroll-overlay > .j3-scroll-area-gutter")).toBeHidden();
});
