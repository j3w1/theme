import { rgbCssToHex } from "../../../../scripts/lib/color.mjs";
import { contrastHex } from "../../../../scripts/lib/contrast.mjs";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's final computed values for J3Button, measured in Chromium on design/docs-site-v1.38.html (#j3button) with
// v1.38's own markup (button.btn.<level> > span.label) rendered outside the docs-page containers (A15): the same in
// body and in main. They are pinned here so a changed token or rule fails.
const C = {
  bright: "rgb(255, 162, 167)", heading: "rgb(244, 238, 238)", rose: "rgb(233, 148, 153)", hint: "rgb(176, 111, 115)",
  danger: "rgb(240, 113, 120)", active: "rgb(229, 57, 53)", primary: "rgb(125, 19, 16)", primaryHover: "rgb(145, 20, 16)",
  line: "rgb(72, 43, 43)", canvas: "rgb(0, 0, 0)", hover: "rgb(13, 7, 7)", select: "rgb(66, 15, 12)",
  disabledBorder: "rgb(42, 26, 26)", none: "rgba(0, 0, 0, 0)",
};
const FONT = '"Hack Nerd Font", "Hack Nerd Font Mono", "J3 CJK", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "HarmonyOS Sans SC", "Noto Sans CJK SC", "Source Han Sans SC", monospace';
const V138 = {
  primary: {
    rest: { color: C.bright, bg: C.primary, border: C.active, weight: "700", icon: C.heading },
    hover: { color: C.bright, bg: C.primaryHover, border: C.active },
    keyPressed: C.primary, focus: { offset: "1px", border: C.none },
    disabled: C.hint, arc: C.heading, busy: C.none, busyHover: C.primary, only: { box: 36, icon: 20, color: C.bright },
  },
  secondary: {
    rest: { color: C.bright, bg: C.canvas, border: C.line, weight: "400", icon: C.heading },
    hover: { color: C.bright, bg: C.hover, border: C.line },
    keyPressed: C.canvas, focus: { offset: "2px", border: C.line },
    disabled: C.bright, arc: C.active, busy: C.bright, busyHover: C.hover, only: { box: 32, icon: 18, color: C.bright },
  },
  tertiary: {
    rest: { color: C.bright, bg: C.none, border: C.none, weight: "400", icon: C.heading },
    hover: { color: C.bright, bg: C.hover, border: C.none },
    keyPressed: C.select, focus: { offset: "2px", border: C.none },
    disabled: C.rose, arc: C.bright, busy: C.bright, busyHover: C.hover, only: { box: 32, icon: 18, color: C.rose },
  },
  danger: {
    rest: { color: C.danger, bg: C.none, border: C.active, weight: "700", icon: C.danger },
    hover: { color: C.heading, bg: C.hover, border: C.active },
    keyPressed: C.select, focus: { offset: "2px", border: C.active },
    disabled: C.danger, arc: C.danger, busy: C.danger, busyHover: C.hover, only: { box: 32, icon: 18, color: C.danger },
  },
};
const LEVELS = Object.keys(V138);

const fixture = async (page, { loading = false } = {}) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/button.ts").then(() => undefined));
  const root = page.locator("#buttons");
  await expect(root.locator("#primary-rest")).toBeVisible();
  if (loading) {
    await page.evaluate(() => { window.buttonState.loading = true; });
    await expect(root.locator("#danger-loading")).toHaveAttribute("aria-busy", "true");
  }
  await page.mouse.move(0, 0);
  return root;
};

const clicks = (page, id) => page.evaluate(id => window.buttonState.clicks[id] ?? 0, id);
const rect = locator => locator.evaluate(el => el.getBoundingClientRect().toJSON());
/** Waits for the element's colour transitions, so a value that must stay unchanged is not read before a change shows. */
const settled = locator => locator.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));

const expectLook = async (button, { color, bg, border }, label) => {
  await expect(button, `${label}: label colour`).toHaveCSS("color", color);
  await expect(button, `${label}: fill`).toHaveCSS("background-color", bg);
  for (const side of ["top", "right", "bottom", "left"]) await expect(button, `${label}: ${side} frame`).toHaveCSS(`border-${side}-color`, border);
};

/** Moves the sequential focus starting point to just before the element. */
const focusBefore = (page, locator) => locator.evaluate(el => {
  const anchor = el.parentElement.insertBefore(document.createElement("span"), el);
  anchor.tabIndex = -1;
  anchor.focus();
  anchor.remove();
});

test("J3Button at rest matches v1.38 for every level: 24 px box, 8 px sides, 11.5 px labels, frame, fill and icon", verification({
  component: "j3button", category: "appearance",
  states: ["default"], variants: ["primary", "secondary", "tertiary", "danger", "icon", "icon-only"],
  note: "Chromium computed style and layout against v1.38's computed values (docs-site-v1.38.html, measured outside the docs-page containers): label colour, fill, 1 px frame, weight, 24 px height, 8 px side padding, 11.5 px mono labels on a 22 px line, square corners, pointer cursor, no ring at rest, 100 ms colour transitions; a 16 px J3Icon at the 8 px icon gap in the v5 icon colour (danger keeps its label colour); icon-only 32 px squares with 18 px icons, primary 36 px with 20 px. The button stands alone, not beside other controls. Not Firefox or WebKit; no pixel diff (the parity tool does that).",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const level of LEVELS) {
    const { rest, only } = V138[level];
    const button = root.locator(`#${level}-rest`);
    await expectLook(button, rest, `${level} rest`);
    const css = await button.evaluate(el => {
      const s = getComputedStyle(el);
      return { borderWidth: s.borderTopWidth, borderStyle: s.borderTopStyle, height: s.height, paddingLeft: s.paddingLeft, paddingRight: s.paddingRight,
        fontSize: s.fontSize, fontWeight: s.fontWeight, lineHeight: s.lineHeight, fontFamily: s.fontFamily, radius: s.borderRadius, cursor: s.cursor,
        outline: s.outlineStyle, opacity: s.opacity, gap: s.columnGap, transition: s.transitionProperty, duration: s.transitionDuration };
    });
    expect(css, `${level} rest`).toEqual({ borderWidth: "1px", borderStyle: "solid", height: "24px", paddingLeft: "8px", paddingRight: "8px",
      fontSize: "11.5px", fontWeight: rest.weight, lineHeight: "22px", fontFamily: FONT, radius: "0px", cursor: "pointer",
      outline: "none", opacity: "1", gap: "8px", transition: "background-color, border-color, color", duration: "0.1s, 0.1s, 0.1s" });

    const labelled = root.locator(`#${level}-icon`);
    const icon = labelled.locator(".j3-icon");
    await expect(icon).toHaveCSS("color", rest.icon);
    await expect(icon.locator("svg")).toHaveAttribute("stroke-width", "1.8");
    const [box, glyph] = [await rect(labelled), await rect(icon)];
    expect({ width: glyph.width, height: glyph.height, left: glyph.left - box.left, top: glyph.top - box.top }, `${level} icon`)
      .toEqual({ width: 16, height: 16, left: 9, top: 4 });

    const square = root.locator(`#${level}-only`);
    await expect(square).toHaveCSS("color", only.color);
    const [outer, inner] = [await rect(square), await rect(square.locator(".j3-icon"))];
    const offset = (only.box - only.icon) / 2;
    expect({ width: outer.width, height: outer.height, icon: inner.width, left: inner.left - outer.left, top: inner.top - outer.top }, `${level} icon-only`)
      .toEqual({ width: only.box, height: only.box, icon: only.icon, left: offset, top: offset });
    await expect(square.locator(".j3-icon")).toHaveCSS("color", rest.icon);
  }
});

test("J3Button hover and press match v1.38: a mouse press keeps the hover look, a Space press without a pointer fills tertiary and danger", verification({
  component: "j3button", category: "appearance",
  states: ["hover", "pressed"], variants: ["primary", "secondary", "tertiary", "danger"],
  note: "Chromium (hover: hover) with a real mouse: hover fills (primary #911410, the others the v5 hover fill; danger's label turns heading), the same look while the mouse button is held, and with the pointer away a held Space fills tertiary and danger with the v5 select fill and leaves primary and secondary as at rest; the press activates once on release. A disabled button keeps its whole disabled look under the pointer (spec button.states, A18 B2): an allowed parity difference from v1.38's cascade, which turns disabled secondary and danger labels rose. Touch presses are not exercised. Not Firefox or WebKit.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const level of LEVELS) {
    const { hover, keyPressed, rest, disabled } = V138[level];
    const button = root.locator(`#${level}-rest`);
    await button.hover();
    await expectLook(button, hover, `${level} hover`);
    const box = await rect(button);
    await page.mouse.down();
    expect(await button.evaluate(el => el.matches(":active"))).toBe(true);
    await expectLook(button, hover, `${level} pressed by the mouse`);
    await page.mouse.up();
    expect(await clicks(page, `${level}-rest`)).toBe(1);
    expect(await rect(button), `${level}: a press does not move the button`).toEqual(box);

    await page.mouse.move(0, 0);
    await focusBefore(page, button);
    await page.keyboard.press("Tab");
    await expect(button).toBeFocused();
    await page.keyboard.down("Space");
    expect(await button.evaluate(el => el.matches(":active:not(:hover)"))).toBe(true);
    await settled(button);
    await expect(button, `${level} pressed by Space`).toHaveCSS("background-color", keyPressed);
    await expect(button, `${level} pressed by Space`).toHaveCSS("color", rest.color);
    await page.keyboard.up("Space");
    expect(await clicks(page, `${level}-rest`)).toBe(2);
    expect(await rect(button), `${level}: Space does not move the button`).toEqual(box);

    const off = root.locator(`#${level}-disabled`);
    await off.hover({ force: true });
    await settled(off);
    await expect(off, `${level} disabled under the pointer`).toHaveCSS("color", disabled);
    await expect(off, `${level} disabled under the pointer`).toHaveCSS("background-color", C.none);
    await page.mouse.move(0, 0);
  }
});

test("J3Button keyboard focus draws v1.38's ring: 1 px solid #e53935 at 2 px, a primary at 1 px with its frame cleared; never after a mouse press", verification({
  component: "j3button", category: "keyboard",
  states: ["focus-visible"], variants: ["primary", "secondary", "tertiary", "danger"],
  note: "Chromium: Tab to each level computes a 1 px solid rgb(229, 57, 53) outline at 2 px (primary 1 px, its frame transparent while the ring shows, as v1.38 theme.css:1512), the frame otherwise unchanged; while Space is held with no pointer the ring stays, outside and clear of the pressed fill (danger and tertiary take the v5 select fill), with at least 3:1 contrast against the surface it is drawn on (the fixture's painted v5 canvas, required to be opaque); Enter activates once without moving the button; a mouse press focuses with no ring; under forced colours every level keeps a 1 px solid Highlight ring (not CanvasText) on :focus-visible at its own offset (2 px, primary 1 px), and the shipped forced-colours rule that sets Highlight applies to it (Chromium forces a focused outline to Highlight on its own, so the computed colour alone cannot show that rule). Not Firefox or WebKit; no screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const ring = locator => locator.evaluate(el => {
    const s = getComputedStyle(el);
    return { visible: el.matches(":focus-visible"), style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
  });
  for (const level of LEVELS) {
    const { focus, rest } = V138[level];
    const button = root.locator(`#${level}-rest`);
    await focusBefore(page, button);
    await page.keyboard.press("Tab");
    await expect(button).toBeFocused();
    await settled(button);
    expect(await ring(button), `${level} ring`).toEqual({ visible: true, style: "solid", width: "1px", color: C.active, offset: focus.offset });
    await expect(button, `${level} frame while focused`).toHaveCSS("border-top-color", focus.border);
    await expect(button).toHaveCSS("background-color", rest.bg);

    // The ring while pressed: Space held with no pointer keeps it. A14 draws it outside the button, clear of the pressed
    // fill, so its contrast is against the surface it is drawn on: the first opaque background behind the button.
    const box = await rect(button);
    await page.keyboard.down("Space");
    await settled(button);
    const pressed = await ring(button);
    expect(pressed, `${level} ring while Space is held`).toEqual({ visible: true, style: "solid", width: "1px", color: C.active, offset: focus.offset });
    const fill = await button.evaluate(el => getComputedStyle(el).backgroundColor);
    expect(fill, `${level} pressed fill`).toBe(V138[level].keyPressed);
    expect(parseFloat(pressed.offset), `${level}: the ring clears the pressed fill`).toBeGreaterThanOrEqual(1);
    // The fixture paints its own v5 canvas surface, so the ring is compared with a painted colour, never an assumed one.
    // Opaque means alpha 1: an rgb() value, or rgba() with alpha 1 (a test for a trailing ", 0)" would also skip black).
    const surface = await button.evaluate(el => {
      for (let node = el.parentElement; node; node = node.parentElement) {
        const bg = getComputedStyle(node).backgroundColor;
        const alpha = bg.startsWith("rgba(") ? Number(bg.slice(5, -1).split(",")[3]) : 1;
        if (alpha === 1) return bg;
      }
      return null;
    });
    expect(surface, `${level}: an opaque surface is painted behind the button`).toBe(C.canvas);
    expect(contrastHex(rgbCssToHex(pressed.color), rgbCssToHex(surface)), `${level} ring contrast on ${surface} while pressed`).toBeGreaterThanOrEqual(3);
    await page.keyboard.up("Space");
    const before = await clicks(page, `${level}-rest`);
    await page.keyboard.press("Enter");
    expect(await clicks(page, `${level}-rest`), `${level}: Enter activates once`).toBe(before + 1);
    expect(await rect(button), `${level}: activation does not move the button`).toEqual(box);

    await page.evaluate(() => document.activeElement?.blur());
    await button.click();
    await expect(button).toBeFocused();
    const mouse = await ring(button);
    expect(mouse.visible, `${level}: no ring after a mouse press`).toBe(false);
    expect(mouse.style, `${level}: no ring after a mouse press`).toBe("none");
    await page.mouse.move(0, 0);
  }

  await page.emulateMedia({ forcedColors: "active" });
  const [highlight, canvasText] = await page.evaluate(() => ["Highlight", "CanvasText"].map(keyword => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.color = keyword;
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }));
  expect(highlight, "Highlight differs from CanvasText").not.toBe(canvasText);
  for (const level of LEVELS) {
    const button = root.locator(`#${level}-rest`);
    await focusBefore(page, button);
    await page.keyboard.press("Tab");
    expect((await ring(button)).color, `${level} forced-colours ring`).toBe(highlight);
    await settled(button);
    expect(await ring(button), `${level} forced-colours ring`).toEqual({
      visible: true, style: "solid", width: "1px", color: highlight, offset: V138[level].focus.offset,
    });
    // Chromium itself forces a focused element's outline colour to Highlight, so the computed colour cannot show the
    // kit's own forced-colours rule; read the shipped rule that applies to this focused button instead.
    const rules = await button.evaluate(el => {
      const found = [];
      const walk = (list, forced) => {
        for (const rule of list) {
          const inForced = forced || (rule instanceof CSSMediaRule && /forced-colors:\s*active/.test(rule.conditionText));
          if (rule instanceof CSSStyleRule && inForced && el.matches(rule.selectorText)) found.push(rule.style.getPropertyValue("outline-color"));
          if (rule.cssRules) walk(rule.cssRules, inForced);
        }
      };
      for (const sheet of document.styleSheets) walk(sheet.cssRules, false);
      return found;
    });
    expect(rules, `${level}: a forced-colours rule draws the focused ring in Highlight`).toContain("highlight");
  }
});

test("J3Button disabled matches v1.38: 38 % opacity, #2a1a1a frame, no fill, not-allowed cursor, no activation", verification({
  component: "j3button", category: "appearance",
  states: ["disabled"], variants: ["primary", "secondary", "tertiary", "danger"],
  note: "Chromium computed style: opacity 0.38, 1 px rgb(42, 26, 26) frame, transparent fill, v1.38's label colour per level (primary the v5 hint colour, tertiary rose), the icon in the label colour, not-allowed cursor; a forced click emits nothing. Not Firefox or WebKit.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const level of LEVELS) {
    const button = root.locator(`#${level}-disabled`);
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await expectLook(button, { color: V138[level].disabled, bg: C.none, border: C.disabledBorder }, `${level} disabled`);
    await expect(button).toHaveCSS("opacity", "0.38");
    await expect(button).toHaveCSS("cursor", "not-allowed");
    await expect(button.locator(".j3-icon")).toHaveCSS("color", V138[level].disabled);
    await button.click({ force: true });
    expect(await clicks(page, `${level}-disabled`)).toBe(0);
  }
});

test("J3Button loading keeps its width, hides its label and turns one 12 px arc in the middle; it keeps focus and never activates", verification({
  component: "j3button", category: "appearance",
  states: ["loading"], variants: ["primary", "secondary", "tertiary", "danger"],
  note: "Chromium: turning loading on leaves the button's box unchanged; aria-busy and aria-disabled are true and the native button stays enabled and focusable; the label text is hidden by a transparent fill while the button keeps v1.38's label colour (primary's transparent); one 12 x 12 svg arc sits centred (6 px from the top of the 24 px box), coloured per level as v1.38 (primary heading, secondary #e53935, tertiary bright, danger), turning once per 650 ms, linear, forever, and still under reduced motion; progress cursor; under the pointer non-primary levels take the v5 hover fill and primary keeps its fill, as v1.38; mouse, Enter and Space emit nothing. Not Firefox or WebKit; no screen reader announcement claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const before = {};
  for (const level of LEVELS) before[level] = await rect(root.locator(`#${level}-loading`));
  await page.evaluate(() => { window.buttonState.loading = true; });
  for (const level of LEVELS) {
    const button = root.locator(`#${level}-loading`);
    await expect(button).toHaveAttribute("aria-busy", "true");
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await expect(button).toHaveJSProperty("disabled", false);
    expect(await rect(button), `${level}: the same box while loading`).toEqual(before[level]);
    await expect(button).toHaveCSS("color", V138[level].busy);
    await expect(button).toHaveCSS("-webkit-text-fill-color", C.none);
    await expect(button).toHaveCSS("cursor", "progress");
    const arc = button.locator("svg.j3-button-arc");
    await expect(arc).toHaveCount(1);
    await expect(arc).toHaveCSS("color", V138[level].arc);
    expect(await arc.evaluate(el => { const s = getComputedStyle(el); return [s.animationName, s.animationDuration, s.animationTimingFunction, s.animationIterationCount]; }))
      .toEqual(["j3-button-turn", "0.65s", "linear", "infinite"]);
    await expect(button).toHaveCSS("background-color", V138[level].rest.bg);
    await button.hover();
    await settled(button);
    await expect(button, `${level} loading under the pointer`).toHaveCSS("background-color", V138[level].busyHover);
    // A real mouse press at its centre: Playwright's click() would wait for an aria-disabled button to be enabled.
    const box = await rect(button);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    expect(await clicks(page, `${level}-loading`)).toBe(0);
    await page.mouse.move(0, 0);
    await expect(button).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    expect(await clicks(page, `${level}-loading`)).toBe(0);
    await expect(button).toBeFocused();
  }

  // Reduced motion stops the arc, so its exact box can be read.
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const level of LEVELS) {
    const button = root.locator(`#${level}-loading`);
    const arc = button.locator("svg.j3-button-arc");
    await expect(arc).toHaveCSS("animation-name", "none");
    const [outer, inner] = [await rect(button), await rect(arc)];
    expect({ width: inner.width, height: inner.height, left: inner.left - outer.left, top: inner.top - outer.top }, `${level} arc`)
      .toEqual({ width: 12, height: 12, left: (outer.width - 12) / 2, top: 6 });
  }
});

test("J3Button keyboard journey: Tab reaches every enabled button in order, skips disabled ones, keeps busy ones; Enter and Space activate", verification({
  component: "j3button", category: "keyboard",
  states: ["default", "focus-visible", "disabled", "loading"], variants: ["primary", "secondary", "tertiary", "danger", "icon-only"],
  note: "Chromium: from a plain button before the fixture, Tab stops at each level's rest, icon, icon-only and busy buttons in document order and never at a disabled one, then leaves; Enter activates once on press and Space once on release without moving the button; a busy button takes focus but Enter and Space do nothing. Not Firefox or WebKit; no screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page, { loading: true });
  await page.locator("#before").focus();
  const stops = [];
  for (let step = 0; step < 30; step += 1) {
    await page.keyboard.press("Tab");
    const id = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
    stops.push(id);
    if (id === "after") break;
  }
  expect(stops).toEqual([...LEVELS.flatMap(level => [`${level}-rest`, `${level}-icon`, `${level}-only`, `${level}-loading`]), "after"]);

  for (const level of LEVELS) {
    const button = root.locator(`#${level}-icon`);
    await focusBefore(page, button);
    await page.keyboard.press("Tab");
    await expect(button).toBeFocused();
    const box = await rect(button);
    await page.keyboard.press("Enter");
    expect(await clicks(page, `${level}-icon`)).toBe(1);
    await page.keyboard.down("Space");
    expect(await clicks(page, `${level}-icon`), "Space acts on release").toBe(1);
    await page.keyboard.up("Space");
    expect(await clicks(page, `${level}-icon`)).toBe(2);
    expect(await rect(button)).toEqual(box);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    expect(await clicks(page, `${level}-only`)).toBe(2);
    await page.keyboard.press("Tab");
    await expect(root.locator(`#${level}-loading`)).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    expect(await clicks(page, `${level}-loading`)).toBe(0);
  }
});

// The row look (A18 B1): v1.38's in-action-row values, measured on the same page with a peer beside the button.
const rows = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/button-row.ts").then(() => undefined));
  const root = page.locator("#rows");
  await expect(root.locator("#row-secondary")).toHaveAttribute("data-j3-in-row", "");
  await page.mouse.move(0, 0);
  return root;
};

test("J3Button sharing a line with other controls takes v1.38's row look: rose labels, heading on hover, focus and press, icons in the label colour", verification({
  component: "j3button", category: "appearance",
  states: ["default", "hover", "focus-visible", "pressed"], variants: ["primary", "secondary", "tertiary", "danger", "row"],
  note: "Chromium: inside a J3Cluster, secondary and tertiary labels are rose rgb(233, 148, 153), heading rgb(244, 238, 238) under the pointer, on keyboard focus and while Space is held; primary and danger labels keep their standalone colours; every icon in the row takes its label colour (v1.38 theme.css 3077-3083). A button alone keeps the bright label and the heading icon. Not Firefox or WebKit.",
}), async ({ page }) => {
  const root = await rows(page);
  const expected = {
    "row-secondary": { rest: C.rose, active: C.heading },
    "row-tertiary": { rest: C.rose, active: C.heading },
    "row-primary": { rest: C.bright, active: C.bright },
    "row-danger": { rest: C.danger, active: C.heading },
  };
  for (const [id, { rest, active }] of Object.entries(expected)) {
    const button = root.locator(`#${id}`);
    await expect(button).toHaveAttribute("data-j3-in-row", "");
    await expect(button, `${id} at rest`).toHaveCSS("color", rest);
    await expect(button.locator(".j3-icon"), `${id} icon`).toHaveCSS("color", rest);
    await button.hover();
    await settled(button);
    await expect(button, `${id} under the pointer`).toHaveCSS("color", active);
    await expect(button.locator(".j3-icon"), `${id} icon under the pointer`).toHaveCSS("color", active);
    await page.mouse.move(0, 0);
    await expect(button, `${id} at rest again`).toHaveCSS("color", rest);
    await focusBefore(page, button);
    await page.keyboard.press("Tab");
    await expect(button).toBeFocused();
    await settled(button);
    await expect(button, `${id} on keyboard focus`).toHaveCSS("color", id === "row-danger" ? C.danger : active);
    await page.keyboard.down("Space");
    await settled(button);
    await expect(button, `${id} while Space is held`).toHaveCSS("color", id === "row-danger" ? C.danger : active);
    await page.keyboard.up("Space");
    await page.evaluate(() => document.activeElement?.blur());
  }
  const alone = root.locator("#alone-button");
  await expect(alone).not.toHaveAttribute("data-j3-in-row");
  await expect(alone).toHaveCSS("color", C.bright);
  await expect(alone.locator(".j3-icon")).toHaveCSS("color", C.heading);
});

test("J3Button row detection: a row container even when it wraps, buttons side by side; not a button alone on its line or stacked; it follows peers leaving", verification({
  component: "j3button", category: "rendering",
  states: ["default"], variants: ["row", "standalone"],
  note: "Chromium: every button in a J3Cluster is in a row, also when the cluster wraps onto three lines in a 70 px box, one button on each; a tertiary J3Button beside an inline link in a plain block is in a row; a button alone in its box, two buttons stacked in a grid and a button whose only neighbour in a J3Cluster is a J3NumberField are standalone; when the only peer in a cluster is removed, the remaining button turns standalone again (the row's MutationObserver). Not Firefox or WebKit.",
}), async ({ page }) => {
  const root = await rows(page);
  const tops = await root.locator("#row-wrap button").evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().top));
  expect(new Set(tops).size, "the cluster wraps onto three lines").toBe(3);
  for (const id of ["wrap-first", "wrap-second", "wrap-third", "inline-first", "shrinks-stays", "shrinks-goes"]) {
    await expect(root.locator(`#${id}`), `${id} is in a row`).toHaveAttribute("data-j3-in-row", "");
  }
  for (const id of ["alone-button", "beside-field", "stacked-first", "stacked-second"]) {
    await expect(root.locator(`#${id}`), `${id} is standalone`).not.toHaveAttribute("data-j3-in-row");
  }
  await expect(root.locator("#stacked-first")).toHaveCSS("color", C.bright);
  await page.evaluate(() => { window.rowState.peer = false; });
  await expect(root.locator("#shrinks-goes")).toHaveCount(0);
  await expect(root.locator("#shrinks-stays")).not.toHaveAttribute("data-j3-in-row");
  await settled(root.locator("#shrinks-stays"));
  await expect(root.locator("#shrinks-stays")).toHaveCSS("color", C.bright);
});

test("A server-rendered row hydrates without a mismatch and takes the row look in place, with no layout shift", verification({
  component: "j3button", category: "rendering",
  states: ["default"], variants: ["row", "ssr"],
  note: "Chromium: renderToString output for a J3Cluster of two J3Buttons carries no row attribute; createSSRApp hydrates it with no hydration warning; after mounting the buttons take the row look (rose labels) and their boxes are exactly where the server markup put them. Not Firefox or WebKit.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", message => { if (message.type() === "warning" || message.type() === "error") warnings.push(message.text()); });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/button-ssr.ts").then(() => undefined));
  await page.waitForFunction(() => window.rowHydrated === true);
  expect(await page.evaluate(() => window.rowServerHtml)).not.toContain("data-j3-in-row");
  for (const id of ["#ssr-first", "#ssr-second"]) {
    await expect(page.locator(id)).toHaveAttribute("data-j3-in-row", "");
    await expect(page.locator(id)).toHaveCSS("color", C.rose);
  }
  const after = await page.locator("#rows-ssr button").evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().toJSON()));
  expect(after).toEqual(await page.evaluate(() => window.rowBefore));
  expect(warnings.filter(text => /hydrat|mismatch/i.test(text))).toEqual([]);
});

// Busy (loading) under real input, measured on v1.38 with real input: its Busy row (#examples, a cluster, so every
// button there has the row look) and clones of those buttons standing alone. Each entry is [label colour, fill, top
// frame, arc colour] and, while keyboard focus shows, the ring offset; mouse is a held mouse button, space a held Space
// with the pointer away. A busy button keeps its level's look: the row look, the Space fill and the tertiary arc,
// which is drawn in the label colour.
const BUSY = {
  alone: {
    primary: { rest: [C.none, C.primary, C.active, C.heading], hover: [C.none, C.primary, C.active, C.heading], mouse: [C.none, C.primary, C.active, C.heading], focus: [C.none, C.primary, C.none, C.heading, "1px"], space: [C.none, C.primary, C.none, C.heading, "1px"] },
    secondary: { rest: [C.bright, C.canvas, C.line, C.active], hover: [C.bright, C.hover, C.line, C.active], mouse: [C.bright, C.hover, C.line, C.active], focus: [C.bright, C.canvas, C.line, C.active, "2px"], space: [C.bright, C.canvas, C.line, C.active, "2px"] },
    tertiary: { rest: [C.bright, C.none, C.none, C.bright], hover: [C.bright, C.hover, C.none, C.bright], mouse: [C.bright, C.hover, C.none, C.bright], focus: [C.bright, C.none, C.none, C.bright, "2px"], space: [C.bright, C.select, C.none, C.bright, "2px"] },
    danger: { rest: [C.danger, C.none, C.active, C.danger], hover: [C.danger, C.hover, C.active, C.danger], mouse: [C.danger, C.hover, C.active, C.danger], focus: [C.danger, C.none, C.active, C.danger, "2px"], space: [C.danger, C.select, C.active, C.danger, "2px"] },
  },
  row: {
    primary: { rest: [C.none, C.primary, C.active, C.heading], hover: [C.none, C.primary, C.active, C.heading], mouse: [C.none, C.primary, C.active, C.heading], focus: [C.none, C.primary, C.none, C.heading, "1px"], space: [C.none, C.primary, C.none, C.heading, "1px"] },
    secondary: { rest: [C.rose, C.canvas, C.line, C.active], hover: [C.heading, C.hover, C.line, C.active], mouse: [C.heading, C.hover, C.line, C.active], focus: [C.heading, C.canvas, C.line, C.active, "2px"], space: [C.heading, C.canvas, C.line, C.active, "2px"] },
    tertiary: { rest: [C.rose, C.none, C.none, C.rose], hover: [C.heading, C.hover, C.none, C.heading], mouse: [C.heading, C.hover, C.none, C.heading], focus: [C.heading, C.none, C.none, C.heading, "2px"], space: [C.heading, C.select, C.none, C.heading, "2px"] },
    danger: { rest: [C.danger, C.none, C.active, C.danger], hover: [C.danger, C.hover, C.active, C.danger], mouse: [C.danger, C.hover, C.active, C.danger], focus: [C.danger, C.none, C.active, C.danger, "2px"], space: [C.danger, C.select, C.active, C.danger, "2px"] },
  },
};
const REACHED = { rest: [false, false, false], hover: [true, false, false], mouse: [true, false, true], focus: [false, true, false], space: [false, true, true] };

test("A busy J3Button keeps v1.38's look under hover, a mouse press, keyboard focus and Space, standalone and in a row", verification({
  component: "j3button", category: "appearance",
  states: ["loading", "hover", "focus-visible", "pressed"], variants: ["primary", "secondary", "tertiary", "danger", "row", "standalone"],
  note: "Chromium with real input (pointer move, held mouse button, Tab, Space held with the pointer away) on busy buttons standing alone and in a J3Cluster: label colour, fill, top frame, arc colour and ring match v1.38's values measured the same way (its Busy row and clones of it alone). In a row a busy secondary or tertiary label turns heading on hover, press and keyboard focus; a busy tertiary or danger held with Space takes the v5 select fill; a busy tertiary arc follows its label colour (bright alone, rose in a row, heading there on hover, focus and press); keyboard focus draws the level's ring. Touch presses are not exercised. Not Firefox or WebKit.",
}), async ({ page }) => {
  const look = button => button.evaluate(el => {
    const s = getComputedStyle(el);
    const arc = el.querySelector(":scope > .j3-button-arc");
    return {
      reached: [el.matches(":hover"), el.matches(":focus-visible"), el.matches(":active")],
      look: [s.color, s.backgroundColor, s.borderTopColor, arc && getComputedStyle(arc).color],
      ring: s.outlineStyle === "none" ? "none" : `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} ${s.outlineOffset}`,
    };
  });
  const check = async (button, expected, label) => {
    for (const [how, [color, bg, border, arc, offset]] of Object.entries(expected)) {
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.activeElement?.blur());
      if (how === "hover" || how === "mouse") await button.hover();
      if (how === "mouse") await page.mouse.down();
      if (how === "focus" || how === "space") {
        await focusBefore(page, button);
        await page.keyboard.press("Tab");
        await expect(button).toBeFocused();
      }
      if (how === "space") await page.keyboard.down("Space");
      await settled(button);
      expect(await look(button), `${label} ${how}`).toEqual({
        reached: REACHED[how], look: [color, bg, border, arc], ring: offset ? `solid 1px ${C.active} ${offset}` : "none",
      });
      if (how === "mouse") await page.mouse.up();
      if (how === "space") await page.keyboard.up("Space");
    }
  };

  const root = await fixture(page, { loading: true });
  for (const level of LEVELS) {
    const button = root.locator(`#${level}-loading`);
    await expect(button).not.toHaveAttribute("data-j3-in-row");
    await check(button, BUSY.alone[level], `${level} busy alone`);
    expect(await clicks(page, `${level}-loading`), `${level}: a busy button never activates`).toBe(0);
  }

  const row = await rows(page);
  for (const level of LEVELS) {
    const button = row.locator(`#busy-row-${level}`);
    await expect(button).toHaveAttribute("data-j3-in-row", "");
    await expect(button).toHaveAttribute("aria-busy", "true");
    await check(button, BUSY.row[level], `${level} busy in a row`);
  }
});

test("A busy J3Button keeps its accessible name, with a text label and with an element label", verification({
  component: "j3button", category: "structure",
  states: ["loading"], variants: ["secondary", "text-label", "element-label"],
  note: "Chromium: a busy J3Button whose label is a text node and one whose label is a <span> are each a button named \"Save draft\", both in Playwright's accessible-name computation and in Chromium's own accessibility tree (CDP Accessibility.getPartialAXTree); the element label is hidden as v1.38's .busy .label is, by opacity 0 while it stays visible to the accessibility tree. Not Firefox or WebKit; no screen reader announcement claim.",
}), async ({ page }) => {
  const root = await fixture(page, { loading: true });
  const cdp = await page.context().newCDPSession(page);
  const { root: documentNode } = await cdp.send("DOM.getDocument", { depth: 0 });
  for (const id of ["name-text", "name-span"]) {
    const button = root.locator(`#${id}`);
    await expect(button).toHaveAttribute("aria-busy", "true");
    await expect(button, `${id}: Playwright's accessible name`).toHaveAccessibleName("Save draft");
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: documentNode.nodeId, selector: `#${id}` });
    const { nodes } = await cdp.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
    const node = nodes.find(candidate => candidate.role?.value === "button");
    expect({ role: node?.role?.value, name: node?.name?.value }, `${id}: Chromium's accessibility tree`).toEqual({ role: "button", name: "Save draft" });
  }
  const label = root.locator("#name-span > span");
  await expect(label).toHaveCSS("opacity", "0");
  await expect(label).toHaveCSS("visibility", "visible");
});

test("An app's aria-disabled gives J3Button the disabled look and no activation, and keeps its tab stop with a full-strength ring", verification({
  component: "j3button", category: "keyboard",
  states: ["disabled", "hover", "focus-visible"], variants: ["primary", "secondary", "tertiary", "danger", "aria-disabled"],
  note: "Chromium: with aria-disabled and no disabled prop, each level computes the same label colour, frame, fill, opacity and cursor as its disabled button, at rest and under the pointer; a real mouse press, Enter and Space emit nothing; Tab reaches it, and its ring is 1 px solid rgb(229, 57, 53) on a button at opacity 1 whose content is at 0.38; under forced colours its label and frame are GrayText, as on the disabled button. Not Firefox or WebKit; no screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const level of LEVELS) {
    const button = root.locator(`#${level}-aria`);
    const look = { color: V138[level].disabled, bg: C.none, border: C.disabledBorder };
    await expect(button).toHaveJSProperty("disabled", false);
    await expectLook(button, look, `${level} aria-disabled`);
    await expect(button).toHaveCSS("opacity", "0.38");
    await expect(button).toHaveCSS("cursor", "not-allowed");
    await expect(button.locator(".j3-icon")).toHaveCSS("color", V138[level].disabled);
    await button.scrollIntoViewIfNeeded();
    const box = await rect(button);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await settled(button);
    await expectLook(button, look, `${level} aria-disabled under the pointer`);
    await page.mouse.down();
    await page.mouse.up();
    await page.mouse.move(0, 0);
    await focusBefore(page, button);
    await page.keyboard.press("Tab");
    await expect(button).toBeFocused();
    await expect(button).toHaveCSS("outline", "1px solid rgb(229, 57, 53)");
    await expect(button).toHaveCSS("opacity", "1");
    await expect(button.locator(".j3-button-label")).toHaveCSS("opacity", "0.38");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    expect(await clicks(page, `${level}-aria`)).toBe(0);
  }
  await page.evaluate(() => document.activeElement?.blur());
  await page.emulateMedia({ forcedColors: "active" });
  const grey = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.color = "GrayText";
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  });
  for (const level of LEVELS) for (const kind of ["disabled", "aria"]) {
    const button = root.locator(`#${level}-${kind}`);
    await expect(button, `${level} ${kind} forced colours`).toHaveCSS("color", grey);
    await expect(button, `${level} ${kind} forced colours`).toHaveCSS("border-top-color", grey);
  }
});

test("J3Button draws a platform mark before its label and keeps the button's own look", verification({
  component: "j3button", category: "rendering",
  states: ["default"], variants: ["mark"],
  note: "Chromium at rest: the mark, then the text, on one line inside the label; height, fill, frame and label colour equal the same button without a mark. Hover and press share that button's rules and are not repeated.",
}), async ({ page }) => {
  const root = await fixture(page);
  const [plain, marked] = [root.locator("#mark-none"), root.locator("#mark-text")];
  const label = marked.locator(".j3-button-label");
  const { mark, text } = await label.evaluate(el => {
    const range = document.createRange();
    range.selectNodeContents(el);
    range.setStartAfter(el.firstElementChild);
    return { mark: el.firstElementChild.getBoundingClientRect().toJSON(), text: range.getBoundingClientRect().toJSON() };
  });
  expect(mark.width).toBeGreaterThan(0);
  expect(mark.right).toBeLessThanOrEqual(text.left);
  expect(Math.abs((mark.top + mark.bottom) / 2 - (text.top + text.bottom) / 2)).toBeLessThanOrEqual(1);
  const look = el => { const { height, color, backgroundColor, borderTopColor, fontWeight } = getComputedStyle(el); return { height, color, backgroundColor, borderTopColor, fontWeight }; };
  expect(await marked.evaluate(look)).toEqual(await plain.evaluate(look));
  await expect(marked).toHaveAccessibleName(/Send to North$/);
});

test("A drag across a J3Button does not select its label unless selectable is set", verification({
  component: "j3button", category: "rendering",
  states: ["default"], variants: ["selectable"],
  note: "Chromium with a real mouse drag from the text before two buttons to the text after them: the selected text holds both paragraphs and the label of the button with selectable, not the label of the one at its default. Not Firefox or WebKit; no touch selection claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await root.locator("#drag").scrollIntoViewIfNeeded();
  const [from, to] = [await rect(root.locator("#drag-from")), await rect(root.locator("#drag-to"))];
  await page.mouse.move(from.x + 1, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width - 1, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  const text = await page.evaluate(() => getSelection().toString());
  expect(text).toContain("First words");
  expect(text).toContain("Last word");
  expect(text).toContain("Chosen label");
  expect(text).not.toContain("Plain label");
});
