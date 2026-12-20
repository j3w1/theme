import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";
import { focusRings } from "../../src/metadata/focus.ts";

// spec focus.ring: one indicator, 1 px #e53935 (v1.38 --active), pinned here so a changed token fails.
const FOCUS_RED = "rgb(229, 57, 53)";
// Where a ring named after another component is measured: that component's own focusable part.
const REFERENCES = { J3Button: '[data-c0="J3Button"] button', J3ScrollArea: '[data-c0="J3ScrollArea"] .j3-scroll-area-viewport' };

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/focus.ts").then(() => undefined));
  const root = page.locator("#focus-rings");
  await expect(root.locator('[data-c0="J3Button"] button')).toBeVisible();
  // The scroll area and the virtual list become tab stops once they have measured content that scrolls.
  for (const name of ["J3ScrollArea", "J3VirtualList"]) {
    await expect(root.locator(`[data-c0="${name}"] .j3-scroll-area-viewport`)).toHaveAttribute("tabindex", "0");
  }
  return root;
};

const partOf = (root, name, selector) => root.locator(`[data-c0="${name}"] ${selector}`).first();

const ringOf = locator => locator.evaluate(el => {
  const style = getComputedStyle(el);
  return { visible: el.matches(":focus-visible"), style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor, offset: style.outlineOffset };
});

/** Names the focused element: its C0 box and the table selector it matches, or "unlisted" with its tag and classes. */
const focusedName = page => page.evaluate(rings => {
  const el = document.activeElement;
  const box = el?.closest("[data-c0]");
  if (!box) return el === document.body || !el ? "body" : `outside ${el.tagName.toLowerCase()}`;
  const name = box.dataset.c0;
  const listed = (rings[name] ?? []).find(({ selector }) => [...box.querySelectorAll(selector)].includes(el));
  return listed ? `${name} ${listed.selector}` : `${name} unlisted ${el.tagName.toLowerCase()}.${[...el.classList].join(".")}`;
}, focusRings);

/** The listed parts that take Tab and are rendered now, in document order, named as focusedName names them. */
const expectedStops = page => page.evaluate(({ rings, references }) => {
  const found = [];
  for (const box of document.querySelectorAll("#focus-rings [data-c0]")) {
    const name = box.dataset.c0;
    if (name === "J3Button") { found.push([box.querySelector("button"), "J3Button reference"]); continue; }
    for (const { selector, ring } of rings[name]) {
      if (ring === null) continue;
      for (const el of box.querySelectorAll(selector)) if (el.checkVisibility()) found.push([el, `${name} ${selector}`]);
    }
  }
  void references;
  return found.sort(([a], [b]) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1)).map(([, label]) => label);
}, { rings: focusRings, references: REFERENCES });

/** Moves the sequential focus starting point to the top of the page. Blurring alone leaves it at the last focused
    element, so the next Tab would continue from there. */
const fromStart = page => page.evaluate(() => {
  const anchor = document.body.insertBefore(document.createElement("span"), document.body.firstChild);
  anchor.tabIndex = -1;
  anchor.focus();
  anchor.remove();
});

/** Tabs from the start of the page to the end, naming every stop. */
const walk = async page => {
  await fromStart(page);
  const stops = [];
  for (let step = 0; step < 60; step += 1) {
    await page.keyboard.press("Tab");
    const name = await focusedName(page);
    if (name === "body" || stops.includes(name)) break;
    stops.push(name);
  }
  return stops.map(name => (name === "J3Button unlisted button.j3-button.j3-button--secondary" ? "J3Button reference" : name));
};

const tabTo = async (page, part) => {
  await fromStart(page);
  for (let step = 0; step < 60; step += 1) {
    await page.keyboard.press("Tab");
    if (await part.evaluate(el => el === document.activeElement)) return;
  }
  throw new Error("Tab never reached the part");
};

/** A field's frame: the box its part names turns v5 active red on focus, and neither the box nor the part draws an outline. */
const frameOf = (part, selector) => part.evaluate((el, selector) => {
  const frame = el.closest(selector);
  return { border: getComputedStyle(frame).borderTopColor, frame: getComputedStyle(frame).outlineStyle, part: getComputedStyle(el).outlineStyle };
}, selector);

const expectRing = async (part, ring, references, label) => {
  if (ring && typeof ring === "object" && "frame" in ring) {
    // The frame's colour eases in over v5.motion-fast, so it is read once it settles.
    await expect.poll(() => frameOf(part, ring.frame), { message: label }).toEqual({ border: FOCUS_RED, frame: "none", part: "none" });
    return;
  }
  const expected = typeof ring === "string" ? references[ring]
    : { visible: true, style: "solid", width: "1px", color: FOCUS_RED, offset: `${ring.offset}px` };
  expect(await ringOf(part), label).toEqual(expected);
};

const expectNoMouseRing = async (page, part, label) => {
  await page.evaluate(() => document.activeElement?.blur());
  await part.click();
  const mouse = await ringOf(part);
  expect(mouse.visible, `${label}: no ring after a mouse press`).toBe(false);
  expect(mouse.style, `${label}: no ring after a mouse press`).toBe("none");
};

test("Every component in the focus table draws the ring its table entry gives, on keyboard focus only", verification({
  component: "c0", category: "keyboard",
  states: ["focus-visible"], variants: ["default", "open"],
  note: "Chromium: one instance of each component in the focus table. Tabbing the whole page stops at exactly the table's listed parts and nothing else in any of them; opening the popover by keyboard focuses its panel, and Tab inside it stops at exactly the listed open parts. Each part with an offset computes a 1 px solid #e53935 outline at exactly that offset (v1.38's values: the scroll area viewport -3 px, the thumbnail 2 px); a part named after another component computes that component's ring; a mouse press leaves no ring; a programmatic target (tabindex -1) computes no outline. Not Firefox or WebKit.",
}), async ({ page }) => {
  const root = await fixture(page);
  const names = await root.locator("[data-c0]").evaluateAll(boxes => boxes.map(box => box.dataset.c0));
  expect(names.filter(name => name !== "J3Button").sort()).toEqual(Object.keys(focusRings).sort());

  // The reference rings other parts are compared with.
  const references = {};
  for (const [name, selector] of Object.entries(REFERENCES)) {
    const reference = page.locator(selector).first();
    await tabTo(page, reference);
    references[name] = await ringOf(reference);
  }
  expect(references.J3ScrollArea).toEqual({ visible: true, style: "solid", width: "1px", color: FOCUS_RED, offset: "-3px" });

  // Closed: the page's tab stops are exactly the listed parts that are rendered.
  expect(await walk(page)).toEqual(await expectedStops(page));
  // Which parts are rendered while closed is decided before any press, since pressing the trigger opens the panel.
  const closed = [];
  const open = [];
  for (const [name, parts] of Object.entries(focusRings)) {
    for (const { selector, ring } of parts) {
      (await partOf(root, name, selector).isVisible() ? closed : open).push({ name, selector, ring });
    }
  }
  for (const { name, selector, ring } of closed) {
    if (ring === null) continue;
    const part = partOf(root, name, selector);
    await tabTo(page, part);
    await expectRing(part, ring, references, `${name}: ${selector}`);
    // A field shows its frame however focus arrives (spec focus.ring); every other part shows no ring after a mouse press.
    if (typeof ring === "object" && "frame" in ring) {
      await page.evaluate(() => document.activeElement?.blur());
      // The frame must clear when focus leaves, or a frame that is always red would pass.
      await expect.poll(() => frameOf(part, ring.frame).then(({ border }) => border), { message: `${name}: ${selector} frame clears on blur` }).not.toBe(FOCUS_RED);
      await part.click();
      await expectRing(part, ring, references, `${name}: ${selector} after a mouse press`);
    } else await expectNoMouseRing(page, part, name);
    await page.keyboard.press("Escape");
  }
  expect(closed.filter(({ ring }) => ring === null), "every programmatic target is checked while open").toEqual([]);
  await expect(partOf(root, "J3Popover", ".j3-popover-panel")).toBeHidden();

  // Open: keyboard opening focuses the panel; Tab inside it stops at exactly the listed open parts, in order.
  const trigger = partOf(root, "J3Popover", ".j3-popover-trigger > .j3-button");
  await tabTo(page, trigger);
  await page.keyboard.press("Enter");
  const panel = partOf(root, "J3Popover", ".j3-popover-panel");
  await expect(panel).toBeFocused();
  await expect(partOf(root, "J3Popover", ".j3-popover-panel .j3-scroll-area-viewport")).toHaveAttribute("tabindex", "0");
  const inside = open.filter(({ ring }) => ring !== null);
  for (const { name, selector, ring } of inside) {
    await page.keyboard.press("Tab");
    expect(await focusedName(page)).toBe(`${name} ${selector}`);
    await expectRing(partOf(root, name, selector), ring, references, `${name}: ${selector}`);
  }
  await page.keyboard.press("Tab");
  // The next stop is outside the popover: the reference J3Button after it, never another part of a C0 component.
  expect(await focusedName(page), "no other tab stop inside the open panel").toBe("J3Button unlisted button.j3-button.j3-button--secondary");
  await page.keyboard.press("Shift+Tab");
  for (const { name, selector, ring } of open) {
    const part = partOf(root, name, selector);
    await expect(part).toBeVisible();
    if (ring === null) {
      await part.evaluate(el => el.focus());
      await expect(part).toBeFocused();
      expect((await ringOf(part)).style, `${name}: ${selector} is a programmatic target`).toBe("none");
    } else {
      // Blurring would close the popover, so focus moves to the panel first, then the mouse presses the part.
      await panel.evaluate(el => el.focus());
      const box = await part.boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await expect(part).toBeFocused();
      const mouse = await ringOf(part);
      expect(mouse.visible, `${name}: no ring after a mouse press`).toBe(false);
      expect(mouse.style, `${name}: no ring after a mouse press`).toBe("none");
    }
  }
  expect(open.map(({ selector }) => selector)).toEqual([".j3-popover-panel", ".j3-popover-panel .j3-scroll-area-viewport"]);
});
