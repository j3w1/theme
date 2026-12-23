// The parity tool's opt-in first-line hover point, with the real mouse (#593, Analyst A213).
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";
import { drive } from "../../../../scripts/tooling/parity.mjs";

// The link starts 120 px into line 1 and ends early on line 2, so the middle of its whole box lies between the lines.
// The spacer and the forced break keep it on two lines whatever font the machine has.
const WRAPPED = `<p style="margin:40px;font:16px/40px monospace"><span style="display:inline-block;width:120px"></span><a id="link" href="#x">release notes<br>page</a> now.</p>`;
const matches = (page, pseudo) => page.locator("#link").evaluate((link, pseudo) => link.matches(pseudo), pseudo);
// The link's drawn line boxes; the forced break itself is an empty one.
const lines = page => page.locator("#link").evaluate(link => [...link.getClientRects()].filter(({ width }) => width > 0).map(({ x, y, width, height }) => ({ x, y, width, height })));

test("the first-line point reaches a wrapped link that its box centre misses", verification({
  component: "j3link", category: "structure", states: ["hover", "pressed"], variants: ["wrapped"],
  note: "Chromium: scripts/tooling/parity.mjs drives a plain link that wraps over two lines, with and without hoverPoint. The J3Link captures themselves are the hosted parity run's.",
}), async ({ page }) => {
  await page.setContent(WRAPPED);
  const [first, ...rest] = await lines(page);
  expect(rest).toHaveLength(1);

  expect(await drive(page, "#link", "hover")).toBeNull();
  expect(await matches(page, ":hover")).toBe(false);

  const point = await drive(page, "#link", "hover", ":scope", "first-line");
  expect(await matches(page, ":hover")).toBe(true);
  expect(point.x).toBeCloseTo(first.x + first.width / 2, 1);
  expect(point.y).toBeCloseTo(first.y + first.height / 2, 1);

  await page.mouse.move(0, 0);
  expect(await matches(page, ":hover")).toBe(false);
  expect(await drive(page, "#link", "pressed", ":scope", "first-line")).toEqual(point);
  expect(await matches(page, ":active")).toBe(true);
  await page.mouse.up();
});

test("an element with no line box fails with a clear message", verification({
  component: "j3link", category: "structure", states: ["hover"], variants: ["empty", "hidden"],
  note: "Chromium: scripts/tooling/parity.mjs with hoverPoint on a link without text and on a link that is not displayed.",
}), async ({ page }) => {
  for (const link of [`<a id="link" href="#x" style="display:block;width:40px;height:20px"> </a>`, `<a id="link" href="#x" style="display:none">Hidden</a>`]) {
    await page.setContent(link);
    await expect(drive(page, "#link", "hover", ":scope", "first-line")).rejects.toThrow(/hoverPoint "first-line": :scope draws no line box/);
  }
});
