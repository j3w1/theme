import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";
import { focusRings } from "../../src/metadata/focus.ts";

// spec focus.ring: one indicator, 1 px #e53935 (v1.38 --active), pinned here so a changed token fails.
const FOCUS_RED = "rgb(229, 57, 53)";
// A ring on a red fill is v5 heading (#766).
const HEADING = "rgb(244, 238, 238)";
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
    for (const { selector, ring, tabStop } of rings[name]) {
      if (ring === null || tabStop === false) continue;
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

/** Tabs from the start of the page to the end once, recording every stop name, its computed ring (or settled field
    frame for frame entries), and any reference ring matched along the way (linear in the number of stops). */
const walkWithRings = async (page, maxSteps = 60) => {
  await fromStart(page);
  const stops = [];
  const ringsByStop = new Map();
  const framesByStop = new Map();
  const references = {};
  for (let step = 0; step < maxSteps; step += 1) {
    await page.keyboard.press("Tab");
    const hit = await page.evaluate(({ rings, refSelectors }) => {
      const el = document.activeElement;
      const box = el?.closest("[data-c0]");
      let name;
      let frameSelector = null;
      if (!box) {
        name = el === document.body || !el ? "body" : `outside ${el.tagName.toLowerCase()}`;
      } else {
        const c0 = box.dataset.c0;
        const listed = (rings[c0] ?? []).find(({ selector }) => [...box.querySelectorAll(selector)].includes(el));
        name = listed ? `${c0} ${listed.selector}` : `${c0} unlisted ${el.tagName.toLowerCase()}.${[...el.classList].join(".")}`;
        if (listed?.ring && typeof listed.ring === "object" && "frame" in listed.ring) {
          frameSelector = listed.ring.frame;
        }
      }
      const style = el ? getComputedStyle(el) : null;
      const ring = el
        ? { visible: el.matches(":focus-visible"), style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor, offset: style.outlineOffset }
        : null;
      const matchedRefs = [];
      for (const [refName, selector] of Object.entries(refSelectors)) {
        if (el && document.querySelector(selector) === el) matchedRefs.push(refName);
      }
      return { name, ring, frameSelector, matchedRefs };
    }, { rings: focusRings, refSelectors: REFERENCES });
    if (hit.name === "body" || stops.includes(hit.name)) break;
    stops.push(hit.name);
    ringsByStop.set(hit.name, hit.ring);
    if (hit.frameSelector) {
      await expect.poll(() => frameOf(page.locator(":focus"), hit.frameSelector), { message: `${hit.name} frame on Tab` }).toEqual({
        border: FOCUS_RED, width: "1px", style: "solid", frame: "none", part: "none",
      });
      framesByStop.set(hit.name, true);
    }
    for (const refName of hit.matchedRefs) {
      if (!(refName in references)) references[refName] = hit.ring;
    }
  }
  return { stops, ringsByStop, framesByStop, references };
};

const tabTo = async (page, part, maxSteps = 60) => {
  await fromStart(page);
  for (let step = 0; step < maxSteps; step += 1) {
    await page.keyboard.press("Tab");
    if (await part.evaluate(el => el === document.activeElement)) return;
  }
  throw new Error("Tab never reached the part");
};

/** A field's frame: the box its part names turns v5 active red on focus, and neither the box nor the part draws an outline. */
const frameOf = (part, selector) => part.evaluate((el, selector) => {
  const style = getComputedStyle(el.closest(selector));
  return {
    border: style.borderTopColor, width: style.borderWidth, style: style.borderStyle,
    frame: style.outlineStyle, part: getComputedStyle(el).outlineStyle,
  };
}, selector);

const isFrame = ring => ring !== null && typeof ring === "object" && "frame" in ring;

const expectedRing = (ring, references) => (
  typeof ring === "string" ? references[ring]
    : { visible: true, style: "solid", width: "1px", color: ring.ink === "heading" ? HEADING : FOCUS_RED, offset: `${ring.offset}px` }
);

const expectRing = async (part, ring, references, label) => {
  if (isFrame(ring)) {
    // The frame's colour eases in over v5.motion-fast, so it is read once it settles.
    await expect.poll(() => frameOf(part, ring.frame), { message: label }).toEqual({
      border: FOCUS_RED, width: "1px", style: "solid", frame: "none", part: "none",
    });
    return;
  }
  expect(await ringOf(part), label).toEqual(expectedRing(ring, references));
};

const expectNoMouseRing = async (page, part, label) => {
  await page.evaluate(() => document.activeElement?.blur());
  await part.click();
  const mouse = await ringOf(part);
  expect(mouse.visible, `${label}: no ring after a mouse press`).toBe(false);
  expect(mouse.style, `${label}: no ring after a mouse press`).toBe("none");
};

// The focus table is checked by several short tests, because one long walk ran into its limit on hosted CI (#554).
// Each starts from a fresh page. Together they cover every entry of focusRings.
const NOTE = "Chromium covers one instance of each focus table entry; Firefox and WebKit are outside this test.";
const focusTest = (title, { states, variants, note }, body) =>
  test(title, verification({ component: "c0", category: "keyboard", states, variants, note: `${note} ${NOTE}` }), body);

/** Which parts are rendered while closed, decided before any press, since pressing the trigger opens the panel. */
const splitParts = async (root, include = () => true) => {
  const closed = [];
  const open = [];
  for (const [name, parts] of Object.entries(focusRings)) {
    for (const { selector, ring, tabStop, coarse } of parts) {
      if (coarse) {
        await expect(partOf(root, name, selector), `${name}: ${selector} is hidden on fine pointer`).toBeHidden();
        continue;
      }
      // Only query visibility for parts this case will exercise. The Tab
      // walk still checks the complete inventory, including all open parts.
      if (!include(name)) continue;
      (await partOf(root, name, selector).isVisible() ? closed : open).push({ name, selector, ring, tabStop });
    }
  }
  return { closed, open };
};

const stepsFor = async page => Math.max(60, (await expectedStops(page)).length + 16);

/** The rings that table entries name by component, each reached by Tab. */
const referenceRings = async (page, root, maxSteps) => {
  const references = {};
  for (const [name, selector] of Object.entries(REFERENCES)) {
    const part = root.locator(selector).first();
    await tabTo(page, part, maxSteps);
    references[name] = await ringOf(part);
  }
  return references;
};

focusTest("Focus table: Tab reaches exactly the listed stops and draws each listed ring or frame", {
  states: ["focus-visible", "blur"], variants: ["default"],
  note: "Tab reaches exactly the listed stops. Outline entries match the 1 px solid #e53935 ring (#f4eeee where the table lists heading) at their listed offset or the named component's ring. Frame entries turn the frame solid red (#e53935, 1 px) on Tab and clear on blur, with no outline on the frame or the control.",
}, async ({ page }) => {
  const root = await fixture(page);
  const names = await root.locator("[data-c0]").evaluateAll(boxes => boxes.map(box => box.dataset.c0));
  expect(names.sort()).toEqual(Object.keys(focusRings).sort());

  const { closed, open } = await splitParts(root);

  // Closed: walk the Tab order once forward, checking the exact stop list, reference rings, and every closed part's ring.
  const expected = await expectedStops(page);
  const maxSteps = Math.max(60, expected.length + 16);
  const { stops, ringsByStop, framesByStop, references } = await walkWithRings(page, maxSteps);
  expect(stops).toEqual(expected);
  for (const name of Object.keys(REFERENCES)) {
    expect(references[name], `reference ring ${name} must be reached in the Tab walk`).toBeDefined();
  }
  expect(references.J3ScrollArea).toEqual({ visible: true, style: "solid", width: "1px", color: FOCUS_RED, offset: "-3px" });

  for (const { name, selector, ring, tabStop } of closed) {
    if (ring === null || tabStop === false) continue;
    if (isFrame(ring)) {
      // walkWithRings already saw the frame settle red on Tab.
      expect(framesByStop.get(`${name} ${selector}`), `${name}: ${selector} reached by Tab`).toBe(true);
    } else {
      expect(ringsByStop.get(`${name} ${selector}`), `${name}: ${selector}`).toEqual(expectedRing(ring, references));
    }
  }
  // Tab has moved on from every field, so each frame it turned red must be clear again.
  await page.evaluate(() => document.activeElement?.blur());
  for (const { name, selector, ring } of closed) {
    if (!isFrame(ring)) continue;
    await expect.poll(() => frameOf(partOf(root, name, selector), ring.frame).then(({ border }) => border), { message: `${name}: ${selector} frame clears after Tab moves on` }).not.toBe(FOCUS_RED);
  }
  expect(closed.filter(({ ring }) => ring === null), "every programmatic target is checked while open").toEqual([]);
  expect(open.map(({ name, selector }) => `${name} ${selector}`)).toEqual([
    "J3Popover .j3-popover-panel",
    "J3Popover .j3-popover-panel .j3-scroll-area-viewport",
    "J3ColorField .j3-color-field-sv",
    "J3CommandPalette button.j3-command-palette-close",
    "J3CommandPalette input.j3-command-palette-input",
    "J3CommandPalette button.j3-command-palette-clear",
    "J3CommandPalette .j3-command-palette-body > .j3-scroll-area-viewport",
    "J3CommandPalette .j3-command-palette-scroll > .j3-scroll-area-viewport",
    'J3Menu [role="menuitem"]',
    "J3Dialog button.j3-dialog-close",
    "J3Dialog .j3-dialog-body > .j3-scroll-area-viewport",
    "J3Drawer button.j3-dialog-close",
    "J3Drawer .j3-dialog-body > .j3-scroll-area-viewport",
    "J3ConfirmDialog button.j3-dialog-close",
    "J3ConfirmDialog .j3-dialog-body > .j3-scroll-area-viewport",
    "J3ConfirmDialog .j3-dialog-footer > button.j3-button--secondary",
    "J3ConfirmDialog .j3-dialog-footer > button.j3-button--danger",
    // Opened and checked in hovercard.spec.mjs: Close is drawn only on the phone sheet.
    "J3HoverCard button.j3-hovercard-close",
    "J3HoverCard .j3-hovercard-scroll > .j3-scroll-area-viewport",
    "J3ShortcutsDialog button.j3-dialog-close",
    "J3ShortcutsDialog .j3-dialog-body > .j3-scroll-area-viewport",
  ]);
});

// Every closed part belongs to exactly one group, by its component's place in the table.
const MOUSE_GROUPS = 4;
for (let group = 0; group < MOUSE_GROUPS; group += 1) {
  focusTest(`Focus table: a mouse press leaves no ring and restores field frames (components ${group + 1} of ${MOUSE_GROUPS})`, {
    states: ["focus", "blur"], variants: ["default"],
    note: "A mouse press leaves outline entries without a ring. For frame entries, the red clears on blur, and a mouse click focuses the control and restores the same frame.",
  }, async ({ page }) => {
    const root = await fixture(page);
    const names = Object.keys(focusRings);
    const { closed: parts } = await splitParts(root, name => names.indexOf(name) % MOUSE_GROUPS === group);
    expect(parts.length).toBeGreaterThan(0);
    for (const { name, selector, ring, tabStop } of parts) {
      if (ring === null) continue;
      const part = partOf(root, name, selector);
      if (tabStop === false) {
        await expect(part).toHaveAttribute("tabindex", "-1");
        await expectNoMouseRing(page, part, name);
        continue;
      }
      if (isFrame(ring)) {
        // Focus turns the frame red; blur clears it; mouse focus restores it.
        // The last press may have left the pointer on this field, and a hovered search field is red too.
        await page.mouse.move(0, 0);
        await part.focus();
        await expectRing(part, ring, {}, `${name}: ${selector} on focus`);
        await page.evaluate(() => document.activeElement?.blur());
        await expect.poll(() => frameOf(part, ring.frame).then(({ border }) => border), { message: `${name}: ${selector} frame clears on blur` }).not.toBe(FOCUS_RED);
        await part.click();
        await expect(part).toBeFocused();
        await expectRing(part, ring, {}, `${name}: ${selector} after a mouse press`);
      } else {
        await expectNoMouseRing(page, part, name);
      }
      await page.keyboard.press("Escape");
    }
    await expect(partOf(root, "J3Popover", ".j3-popover-panel")).toBeHidden();
  });
}

/** Opens a fresh page for one component's open parts. */
const openParts = async (page, name) => {
  const root = await fixture(page);
  const { open } = await splitParts(root, component => component === name);
  const maxSteps = await stepsFor(page);
  const references = await referenceRings(page, root, maxSteps);
  return { root, maxSteps, references, parts: open };
};

focusTest("Focus table: J3Popover open parts", {
  states: ["focus-visible", "focus"], variants: ["open"],
  note: "Opening the popover by keyboard focuses its panel, then Tab reaches its listed open parts. A mouse press leaves them without a ring. Programmatic targets draw no outline.",
}, async ({ page }) => {
  const { root, maxSteps, references, parts: openPopover } = await openParts(page, "J3Popover");
  // Open: keyboard opening focuses the popover panel; Tab inside it stops at exactly the listed open parts, in order.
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
});

focusTest("Focus table: J3CommandPalette open parts", {
  states: ["focus-visible", "focus"], variants: ["open"],
  note: "The input takes initial focus and marks its search box. Tab cycles through every listed part. A mouse press on group chrome leaves no ring.",
}, async ({ page }) => {
  const { root, references, parts: openPalette } = await openParts(page, "J3CommandPalette");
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

});

focusTest("Focus table: J3ColorField open parts", {
  states: ["focus-visible"], variants: ["open"],
  note: "Enter on the open-picker button focuses the SV plane with its inset ring.",
}, async ({ page }) => {
  const { root, maxSteps, references } = await openParts(page, "J3ColorField");
  // Open J3ColorField picker: Enter on the open-picker button focuses the SV plane with its -1 px focus ring,
  // and clicking it with the mouse shows no ring.
  const cfTrigger = partOf(root, "J3ColorField", "button.j3-color-field-open");
  await tabTo(page, cfTrigger, maxSteps);
  await page.keyboard.press("Enter");
  const cfSv = partOf(root, "J3ColorField", ".j3-color-field-sv");
  await expect(cfSv).toBeVisible();
  await expect(cfSv).toBeFocused();
  await expectRing(cfSv, { offset: -1 }, references, "J3ColorField: .j3-color-field-sv on keyboard open");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(cfSv).toBeFocused();
  await expectRing(cfSv, { offset: -1 }, references, "J3ColorField: .j3-color-field-sv on Tab");
  await page.keyboard.press("Escape");
  await expect(cfSv).toBeHidden();
});

focusTest("Focus table: J3Menu open parts", {
  states: ["focus-visible", "focus"], variants: ["open"],
  note: "Keyboard opening focuses the first item with its inset ring; a mouse open leaves no ring.",
}, async ({ page }) => {
  const { root, maxSteps, references, parts: openMenu } = await openParts(page, "J3Menu");
  // C2 open check (J3Menu): keyboard opening focuses the first menuitem with the -1 px inset ring; a mouse open leaves no ring.
  const menuTrigger = partOf(root, "J3Menu", ".j3-popover-trigger > .j3-button");
  await tabTo(page, menuTrigger, maxSteps);
  await page.keyboard.press("Enter");
  const menuItem = partOf(root, "J3Menu", '[role="menuitem"]');
  await expect(menuItem).toBeFocused();
  await expectRing(menuItem, openMenu[0].ring, references, 'J3Menu: [role="menuitem"]');
  await page.keyboard.press("Escape");
  await expect(menuItem).toBeHidden();
  await page.evaluate(() => document.activeElement?.blur());
  await menuTrigger.click();
  await expect(menuItem).toBeFocused();
  const menuMouse = await ringOf(menuItem);
  expect(menuMouse.visible, "J3Menu: no ring after a mouse press").toBe(false);
  expect(menuMouse.style, "J3Menu: no ring after a mouse press").toBe("none");
  await page.keyboard.press("Escape");
  await expect(menuItem).toBeHidden();
});

// Close (J3Button ring) and the scrolling body viewport (J3ScrollArea ring).
for (const [cmpName, setter] of [["J3Dialog", "__setFocusDialogOpen"], ["J3Drawer", "__setFocusDrawerOpen"], ["J3ShortcutsDialog", "__setFocusShortcutsOpen"]]) {
  focusTest(`Focus table: ${cmpName} open parts`, {
    states: ["focus-visible"], variants: ["open"],
    note: "Close takes initial focus; Tab cycles through the body viewport and Close with their listed rings.",
  }, async ({ page }) => {
    const { root, references, parts: entries } = await openParts(page, cmpName);
    await page.evaluate((fn) => window[fn](true), setter);
    const closeBtn = partOf(root, cmpName, "button.j3-dialog-close");
    const viewport = partOf(root, cmpName, ".j3-dialog-body > .j3-scroll-area-viewport");
    await expect(closeBtn).toBeVisible();
    await expect(viewport).toHaveAttribute("tabindex", "0");
    await expect(closeBtn).toBeFocused();
    const cycle = [
      entries.find(({ selector }) => selector === ".j3-dialog-body > .j3-scroll-area-viewport"),
      entries.find(({ selector }) => selector === "button.j3-dialog-close"),
    ];
    for (const entry of cycle) {
      expect(entry, `every ${cmpName} open part is listed in focusRings`).toBeDefined();
      await page.keyboard.press("Tab");
      expect(await focusedName(page)).toBe(`${cmpName} ${entry.selector}`);
      await expectRing(partOf(root, cmpName, entry.selector), entry.ring, references, `${cmpName}: ${entry.selector}`);
    }
    await page.keyboard.press("Escape");
    await expect(closeBtn).toBeHidden();
  });
}

focusTest("Focus table: J3ConfirmDialog open parts", {
  states: ["focus-visible"], variants: ["open"],
  note: "The safe action takes initial focus; Tab cycles through the danger confirm, Close, the body viewport and the safe action with their listed rings.",
}, async ({ page }) => {
  const { root, references, parts: openConfirmDialog } = await openParts(page, "J3ConfirmDialog");
  await page.evaluate(() => window.__setFocusConfirmDialogOpen(true));
  const safeAction = partOf(root, "J3ConfirmDialog", ".j3-dialog-footer > button.j3-button--secondary");
  await expect(safeAction).toBeFocused();
  const [confirmClose, confirmBody, confirmSafe, confirmDanger] = openConfirmDialog;
  for (const entry of [confirmDanger, confirmClose, confirmBody, confirmSafe]) {
    expect(entry, "every J3ConfirmDialog open part is listed in focusRings").toBeDefined();
    await page.keyboard.press("Tab");
    expect(await focusedName(page)).toBe(`J3ConfirmDialog ${entry.selector}`);
    await expectRing(partOf(root, "J3ConfirmDialog", entry.selector), entry.ring, references, `J3ConfirmDialog: ${entry.selector}`);
  }
  await page.keyboard.press("Escape");
  await expect(safeAction).toBeHidden();
});

test("Coarse-pointer focus table parts draw their listed ring on keyboard focus only", verification({
  component: "c0", category: "keyboard",
  states: ["focus-visible"], variants: ["coarse-pointer"],
  note: "Chromium coarse-pointer context (hasTouch: true): verifies every coarse-only focus part (e.g. .j3-row-more on J3ListRow and J3ActivityRow) is rendered, draws its listed J3Button focus ring on Tab, and draws no ring after pointer click.",
}), async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 412, height: 900 } });
  const page = await context.newPage();
  try {
    const root = await fixture(page);
    const maxSteps = Math.max(120, (await expectedStops(page)).length + 16);
    const reference = page.locator(REFERENCES.J3Button).first();
    await tabTo(page, reference, maxSteps);
    const references = { J3Button: await ringOf(reference) };

    const coarseParts = Object.entries(focusRings).flatMap(([name, parts]) =>
      parts.filter(part => part.coarse).map(part => ({ name, ...part })),
    );
    expect(coarseParts.length).toBeGreaterThan(0);

    for (const { name, selector, ring } of coarseParts) {
      const part = partOf(root, name, selector);
      await expect(part, `${name}: ${selector} visible on coarse pointer`).toBeVisible();
      await tabTo(page, part, maxSteps);
      await expectRing(part, ring, references, `${name}: ${selector}`);
      await expectNoMouseRing(page, part, name);
    }
  } finally {
    await context.close();
  }
});
