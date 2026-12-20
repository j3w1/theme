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
  await expect(root.locator('[data-c0="J3Button"] button').first()).toBeVisible();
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

/** Tabs from the start of the page to the end once, recording every stop name, its computed ring, and any
    reference ring matched along the way (linear in the number of stops). */
const walkWithRings = async (page, maxSteps = 60) => {
  await fromStart(page);
  const stops = [];
  const ringsByStop = new Map();
  const references = {};
  for (let step = 0; step < maxSteps; step += 1) {
    await page.keyboard.press("Tab");
    const hit = await page.evaluate(({ rings, refSelectors }) => {
      const el = document.activeElement;
      const box = el?.closest("[data-c0]");
      let name;
      if (!box) {
        name = el === document.body || !el ? "body" : `outside ${el.tagName.toLowerCase()}`;
      } else {
        const c0 = box.dataset.c0;
        const listed = (rings[c0] ?? []).find(({ selector }) => [...box.querySelectorAll(selector)].includes(el));
        name = listed ? `${c0} ${listed.selector}` : `${c0} unlisted ${el.tagName.toLowerCase()}.${[...el.classList].join(".")}`;
      }
      const style = el ? getComputedStyle(el) : null;
      const ring = el
        ? { visible: el.matches(":focus-visible"), style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor, offset: style.outlineOffset }
        : null;
      const matchedRefs = [];
      for (const [refName, selector] of Object.entries(refSelectors)) {
        if (el && document.querySelector(selector) === el) matchedRefs.push(refName);
      }
      return { name, ring, matchedRefs };
    }, { rings: focusRings, refSelectors: REFERENCES });
    if (hit.name === "body" || stops.includes(hit.name)) break;
    stops.push(hit.name);
    ringsByStop.set(hit.name, hit.ring);
    for (const refName of hit.matchedRefs) {
      if (!(refName in references)) references[refName] = hit.ring;
    }
  }
  return { stops, ringsByStop, references };
};

const tabTo = async (page, part, maxSteps = 60) => {
  await fromStart(page);
  for (let step = 0; step < maxSteps; step += 1) {
    await page.keyboard.press("Tab");
    if (await part.evaluate(el => el === document.activeElement)) return;
  }
  throw new Error("Tab never reached the part");
};

const expectedRing = (ring, references) => (
  typeof ring === "string" ? references[ring]
    : { visible: true, style: "solid", width: "1px", color: FOCUS_RED, offset: `${ring.offset}px` }
);

const expectRing = async (part, ring, references, label) => {
  expect(await ringOf(part), label).toEqual(expectedRing(ring, references));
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
  note: "Chromium: one instance of each component in the focus table. Tabbing the whole page stops at exactly the table's listed parts and nothing else in any of them; opening the popover by keyboard focuses its panel, and Tab inside it stops at exactly the listed open parts. Each part with an offset computes a 1 px solid #e53935 outline at exactly that offset (v1.38's values: the scroll area viewport -3 px, the thumbnail 2 px, J3Button 2 px, a primary J3Button 1 px); a part named after another component computes that component's ring; a mouse press leaves no ring; a programmatic target (tabindex -1) computes no outline. Not Firefox or WebKit.",
}), async ({ page }) => {
  const root = await fixture(page);
  const names = await root.locator("[data-c0]").evaluateAll(boxes => boxes.map(box => box.dataset.c0));
  expect(names.sort()).toEqual(Object.keys(focusRings).sort());

  // Which parts are rendered while closed is decided before any press, since pressing the trigger opens the panel.
  const closed = [];
  const open = [];
  for (const [name, parts] of Object.entries(focusRings)) {
    for (const { selector, ring } of parts) {
      (await partOf(root, name, selector).isVisible() ? closed : open).push({ name, selector, ring });
    }
  }

  // Closed: walk the Tab order once forward, checking the exact stop list, reference rings, and every closed part's ring.
  const expected = await expectedStops(page);
  const maxSteps = Math.max(60, expected.length + 16);
  const { stops, ringsByStop, references } = await walkWithRings(page, maxSteps);
  expect(stops).toEqual(expected);
  for (const name of Object.keys(REFERENCES)) {
    expect(references[name], `reference ring ${name} must be reached in the Tab walk`).toBeDefined();
  }
  expect(references.J3ScrollArea).toEqual({ visible: true, style: "solid", width: "1px", color: FOCUS_RED, offset: "-3px" });

  for (const { name, selector, ring } of closed) {
    if (ring === null) continue;
    expect(ringsByStop.get(`${name} ${selector}`), `${name}: ${selector}`).toEqual(expectedRing(ring, references));
    const part = partOf(root, name, selector);
    await expectNoMouseRing(page, part, name);
    await page.keyboard.press("Escape");
  }
  expect(closed.filter(({ ring }) => ring === null), "every programmatic target is checked while open").toEqual([]);
  await expect(partOf(root, "J3Popover", ".j3-popover-panel")).toBeHidden();

  // Open: keyboard opening focuses the popover panel; Tab inside it stops at exactly the listed open parts, in order.
  const openPopover = open.filter(({ name }) => name === "J3Popover");
  const openPalette = open.filter(({ name }) => name === "J3CommandPalette");
  const trigger = partOf(root, "J3Popover", ".j3-popover-trigger > .j3-button");
  await tabTo(page, trigger, maxSteps);
  await page.keyboard.press("Enter");
  const panel = partOf(root, "J3Popover", ".j3-popover-panel");
  await expect(panel).toBeFocused();
  await expect(partOf(root, "J3Popover", ".j3-popover-panel .j3-scroll-area-viewport")).toHaveAttribute("tabindex", "0");
  const inside = openPopover.filter(({ ring }) => ring !== null);
  for (const { name, selector, ring } of inside) {
    await page.keyboard.press("Tab");
    expect(await focusedName(page)).toBe(`${name} ${selector}`);
    await expectRing(partOf(root, name, selector), ring, references, `${name}: ${selector}`);
  }
  await page.keyboard.press("Tab");
  // The next stop is outside the popover: the reference J3Button after it, never another part of a C0 component.
  expect(await focusedName(page), "no other tab stop inside the open panel").toBe("J3Button button.j3-button:not(.j3-button--primary)");
  await page.keyboard.press("Shift+Tab");
  for (const { name, selector, ring } of openPopover) {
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
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();

  // Open J3CommandPalette: input receives initial focus (active border on its search box, no input outline),
  // typing reveals Clear while keeping overflowing results scrollable, and Tab cycles through every listed part.
  await page.evaluate(() => window.__setFocusPaletteOpen(true));
  const paletteInput = partOf(root, "J3CommandPalette", "input.j3-command-palette-input");
  await expect(paletteInput).toBeFocused();
  await page.keyboard.type("Command");
  const paletteClear = partOf(root, "J3CommandPalette", "button.j3-command-palette-clear");
  const paletteViewport = partOf(root, "J3CommandPalette", ".j3-command-palette-scroll > .j3-scroll-area-viewport");
  const paletteClose = partOf(root, "J3CommandPalette", "button.j3-command-palette-close");
  await expect(paletteClear).toBeVisible();
  await expect(paletteViewport).toHaveAttribute("tabindex", "0");

  const paletteCycle = [
    openPalette.find(({ selector }) => selector === "button.j3-command-palette-clear"),
    openPalette.find(({ selector }) => selector === ".j3-command-palette-scroll > .j3-scroll-area-viewport"),
    openPalette.find(({ selector }) => selector === "button.j3-command-palette-close"),
    openPalette.find(({ selector }) => selector === "input.j3-command-palette-input"),
  ];
  for (const entry of paletteCycle) {
    expect(entry, "every J3CommandPalette open part is listed in focusRings").toBeDefined();
    await page.keyboard.press("Tab");
    expect(await focusedName(page)).toBe(`J3CommandPalette ${entry.selector}`);
    const part = partOf(root, "J3CommandPalette", entry.selector);
    if (entry.ring && typeof entry.ring === "object" && "border" in entry.ring) {
      expect((await ringOf(part)).style, `J3CommandPalette: ${entry.selector} draws no outline`).toBe("none");
      await expect(partOf(root, "J3CommandPalette", entry.ring.target)).toHaveCSS("border-top-color", FOCUS_RED);
    } else {
      await expectRing(part, entry.ring, references, `J3CommandPalette: ${entry.selector}`);
    }
  }
  // Clicking non-interactive group chrome inside the scroll viewport focuses it without a keyboard ring.
  const groupHeader = root.locator('[data-c0="J3CommandPalette"] .j3-command-palette-group').first();
  const groupBox = await groupHeader.boundingBox();
  await page.mouse.click(groupBox.x + groupBox.width / 2, groupBox.y + groupBox.height / 2);
  await expect(paletteViewport).toBeFocused();
  const vpMouse = await ringOf(paletteViewport);
  expect(vpMouse.visible, "J3CommandPalette viewport: no ring after a mouse press").toBe(false);
  expect(vpMouse.style, "J3CommandPalette viewport: no ring after a mouse press").toBe("none");
  await page.keyboard.press("Escape");
  await expect(paletteClose).toBeHidden();

  expect(open.map(({ name, selector }) => `${name} ${selector}`)).toEqual([
    "J3Popover .j3-popover-panel",
    "J3Popover .j3-popover-panel .j3-scroll-area-viewport",
    "J3CommandPalette button.j3-command-palette-close",
    "J3CommandPalette input.j3-command-palette-input",
    "J3CommandPalette button.j3-command-palette-clear",
    "J3CommandPalette .j3-command-palette-body > .j3-scroll-area-viewport",
    "J3CommandPalette .j3-command-palette-scroll > .j3-scroll-area-viewport",
  ]);
});
