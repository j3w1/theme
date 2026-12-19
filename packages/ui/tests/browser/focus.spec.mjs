import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";
import { focusRings } from "../../src/metadata/focus.ts";

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/focus.ts").then(() => undefined));
  const root = page.locator("#focus-rings");
  await expect(root.locator('[data-c0="J3Button"] button')).toBeVisible();
  // Settle the virtual list's first measure and the thumbnail's image.
  await page.waitForTimeout(150);
  return root;
};

/** The part inside a component's box; the selector may name the component's own root element. */
const partOf = (root, name, selector) => root.locator(`[data-c0="${name}"] ${selector}`).first();

/** The ring a part draws, as the browser computes it. */
const ringOf = locator => locator.evaluate(el => {
  const style = getComputedStyle(el);
  return { visible: el.matches(":focus-visible"), style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor, offset: style.outlineOffset };
});

const focusRed = page => page.evaluate(() => {
  const probe = document.body.appendChild(document.createElement("i"));
  probe.style.color = "var(--color-v5-focus)";
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
});

/** Tabs from the start of the page until the part has focus; fails if it never gets there. */
const tabTo = async (page, part) => {
  await page.evaluate(() => { document.activeElement?.blur(); window.getSelection()?.removeAllRanges(); });
  await page.locator("body").focus();
  for (let step = 0; step < 40; step += 1) {
    await page.keyboard.press("Tab");
    if (await part.evaluate(el => el === document.activeElement)) return;
  }
  throw new Error("Tab never reached the part");
};

const tabbable = 'button:not(:disabled), a[href], input:not(:disabled), select, textarea, [tabindex]:not([tabindex="-1"])';

test("Every C0 component draws the focus ring its table entry gives, on keyboard focus only", verification({
  component: "c0", category: "keyboard",
  states: ["focus-visible"], variants: ["default"],
  note: "Chromium: one instance of each of the 13 C0 components. A component with no table parts contains no tab stop of its own. Each part with an offset is reached by Tab and computes a 1 px solid v5 focus red outline at exactly that offset (v1.38's values: the scroll area viewport -3 px, the thumbnail 2 px), and a mouse press on it leaves no ring. The popover's default trigger computes the same ring as a standalone J3Button. The popover's panel, focused on opening when it has no control of its own, computes no outline. Not Firefox or WebKit.",
}), async ({ page }) => {
  const root = await fixture(page);
  const red = await focusRed(page);
  const names = await root.locator("[data-c0]").evaluateAll(boxes => boxes.map(box => box.dataset.c0));
  expect(names.filter(name => name !== "J3Button").sort()).toEqual(Object.keys(focusRings).sort());
  for (const [name, parts] of Object.entries(focusRings)) {
    if (!parts.length) {
      expect(await root.locator(`[data-c0="${name}"]`).locator(tabbable).count(), `${name} adds no tab stop`).toBe(0);
      continue;
    }
    for (const { selector, ring } of parts) {
      const part = partOf(root, name, selector);
      if (ring === null) continue;
      if (typeof ring === "string") {
        const reference = root.locator(`[data-c0="${ring}"] button`);
        await tabTo(page, reference);
        const expected = await ringOf(reference);
        await tabTo(page, part);
        expect(await ringOf(part), `${name}: ${selector}`).toEqual(expected);
        continue;
      }
      await tabTo(page, part);
      expect(await ringOf(part), `${name}: ${selector}`).toEqual({ visible: true, style: "solid", width: "1px", color: red, offset: `${ring.offset}px` });
      await page.evaluate(() => document.activeElement?.blur());
      await part.click();
      const mouse = await ringOf(part);
      expect(mouse.visible, `${name}: no ring after a mouse press`).toBe(false);
      expect(mouse.style, `${name}: no ring after a mouse press`).toBe("none");
    }
  }
  // The popover's panel is a programmatic focus target: opening by keyboard focuses it, and it shows no ring.
  const trigger = partOf(root, "J3Popover", ".j3-popover-trigger > .j3-button");
  await tabTo(page, trigger);
  await page.keyboard.press("Enter");
  const panel = partOf(root, "J3Popover", ".j3-popover-panel");
  await expect(panel).toBeFocused();
  expect((await ringOf(panel)).style).toBe("none");
});
