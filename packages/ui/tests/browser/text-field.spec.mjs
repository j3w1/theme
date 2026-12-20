import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's final computed values for J3TextField and J3Textarea, measured in Chromium (Playwright's bundled build) from
// design/docs-site-v1.38.html at 1440 x 900, routes #j3textfield and #j3textarea: each state specimen of the States card
// with getComputedStyle and getBoundingClientRect. Hover and focus are real input on the Default specimen (a pointer
// move, Shift+Tab then Tab, and a mouse press), never the held .hold-hover and .hold-focus copies (A15). No rule scoped
// to the docs-page containers reaches the text field's parts; the one that reaches the textarea's
// (.state-render .bare-label > label, which hides its label) is page layout and is not compared. The clear × values come
// from the J3TextField inside #j3datepicker's "a date chosen" specimen, the only clearable text field the States cards
// draw. Pinned here, so a changed token or rule fails.
const V138 = {
  text: "rgb(233, 148, 153)", // v5 text: the root's own colour
  muted: "rgb(212, 134, 139)", // v5 muted: the text field's label, a read-only value, the placeholder
  bright: "rgb(255, 162, 167)", // v5 bright: the textarea's label
  heading: "rgb(244, 238, 238)", // v5 heading: the value, the arc, the clear glyph
  edge: "rgb(152, 111, 114)", // v5 edge: the frame at rest
  control: "rgb(200, 26, 26)", // v5 control: the text field's frame under the pointer
  active: "rgb(229, 57, 53)", // v5 active: the frame on focus and while invalid; the clear ×'s ring (v5 focus)
  danger: "rgb(240, 113, 120)", // v5 danger: the error line
  disabledBorder: "rgb(42, 26, 26)", // v5 disabled border: a disabled text field's frame
  canvas: "rgb(0, 0, 0)", // v5 canvas: the fill
  hover: "rgb(13, 7, 7)", // v5 hover: the clear ×'s fill under the pointer
  none: "rgba(0, 0, 0, 0)",
};

// Under reduced motion the 100 ms colour transitions are off, so each read is the settled value.
const fixture = async page => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/text-field.ts").then(() => undefined));
  const root = page.locator("#text-fields");
  await expect(root.locator(".tf-rest input")).toBeVisible();
  return root;
};

/** A colour token resolved the way the browser computes a colour. */
const colour = (root, name) => root.evaluate((el, name) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.color = `var(${name})`;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, name);

/** The computed values the tests compare, for the component's root and its parts. */
const measure = component => component.evaluate(root => {
  const read = el => {
    if (!el) return null;
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    return {
      width: box.width, height: box.height, display: style.display, gap: style.rowGap, align: style.alignItems,
      color: style.color, background: style.backgroundColor, opacity: style.opacity, cursor: style.cursor,
      fontSize: style.fontSize, lineHeight: style.lineHeight, fontWeight: style.fontWeight, numeric: style.fontVariantNumeric,
      padding: [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].join(" "),
      margin: [style.marginTop, style.marginRight, style.marginBottom, style.marginLeft].join(" "),
      border: `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`,
      borders: [style.borderTopColor, style.borderRightColor, style.borderBottomColor, style.borderLeftColor],
      radius: style.borderTopLeftRadius, outline: style.outlineStyle, outlineColor: style.outlineColor, outlineWidth: style.outlineWidth,
      outlineOffset: style.outlineOffset, shadow: style.boxShadow, resize: style.resize,
    };
  };
  const control = root.querySelector("input, textarea");
  return {
    root: read(root),
    label: read(root.querySelector(":scope > label")),
    box: read(root.querySelector(":scope > div")),
    control: read(control),
    placeholder: control ? getComputedStyle(control, "::placeholder").color : null,
    error: read(root.querySelector(":scope > [role='alert']")),
    busy: read(root.querySelector("[role='status']")),
    clear: read(root.querySelector("button")),
    glyph: read(root.querySelector("button svg")),
  };
});

const away = page => page.mouse.move(0, 0);
const centre = async locator => {
  const box = await locator.boundingBox();
  return [box.x + box.width / 2, box.y + box.height / 2];
};

test("J3TextField Default, Read-only, Invalid, Busy and Disabled draw v1.38's field.look at rest", verification({
  component: "j3textfield", category: "appearance",
  states: ["rest", "filled", "placeholder", "readonly", "invalid", "busy", "disabled"], variants: ["default"],
  note: "Chromium computed style and layout of each inventory state (C1 row 8) against the measured v1.38 values, in a 234 px cell like v1.38's States card at 1440 px, under reduced motion so colours are read settled and the busy arc still. Text widths depend on the installed mono face and are not compared. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const [name, value] of Object.entries({ text: "--color-v5-text", muted: "--color-v5-muted", heading: "--color-v5-heading", edge: "--color-v5-edge", control: "--color-v5-control", active: "--color-v5-active", danger: "--color-v5-danger", disabledBorder: "--color-v5-disabled-border", canvas: "--color-v5-canvas" })) {
    expect(V138[name], `${name} is ${value}`).toBe(await colour(root, value));
  }
  const rest = await measure(root.locator(".tf-rest"));
  expect(rest.root).toMatchObject({ width: 234, height: 46, display: "grid", gap: "4px", color: V138.text, fontSize: "11.5px", lineHeight: "18px", padding: "0px 0px 0px 0px", margin: "0px 0px 0px 0px", background: V138.none });
  expect(rest.label).toMatchObject({ width: 234, height: 18, display: "block", color: V138.muted, fontSize: "11.5px", lineHeight: "18px", fontWeight: "400", margin: "0px 0px 0px 0px" });
  expect(rest.box).toMatchObject({
    width: 234, height: 24, display: "flex", align: "center", gap: "8px", padding: "0px 6px 0px 8px", border: `1px solid ${V138.edge}`,
    radius: "0px", background: V138.canvas, color: V138.heading, fontSize: "12px", lineHeight: "22px", opacity: "1", outline: "none", shadow: "none",
  });
  expect(new Set(rest.box.borders)).toEqual(new Set([V138.edge]));
  expect(rest.control).toMatchObject({
    width: 218, height: 22, padding: "0px 0px 0px 0px", border: `0px none ${V138.heading}`, color: V138.heading, background: V138.none,
    fontSize: "11.5px", lineHeight: "normal", numeric: "tabular-nums", cursor: "text", outline: "none",
  });
  expect(rest.error).toBeNull();
  expect(rest.busy).toBeNull();

  const placeholder = await measure(root.locator(".tf-placeholder"));
  expect(placeholder.placeholder).toBe(V138.muted);

  const readonly = await measure(root.locator(".tf-readonly"));
  expect(readonly.box).toMatchObject({ border: `1px solid ${V138.edge}`, background: V138.canvas, height: 24 });
  expect(readonly.control).toMatchObject({ color: V138.muted, width: 218 });

  const invalid = await measure(root.locator(".tf-invalid"));
  expect(invalid.root).toMatchObject({ height: 68 });
  expect(invalid.box).toMatchObject({ border: `1px solid ${V138.active}`, background: V138.canvas, shadow: "none", height: 24 });
  expect(invalid.error).toMatchObject({ width: 234, height: 18, display: "block", color: V138.danger, fontSize: "11.5px", lineHeight: "18px", margin: "0px 0px 0px 0px" });

  const busy = await measure(root.locator(".tf-busy"));
  expect(busy.control).toMatchObject({ width: 194 });
  expect(busy.busy).toMatchObject({ width: 12, height: 12, margin: "0px 4px 0px 0px", radius: "50%", color: V138.heading });
  expect(busy.busy.borders).toEqual([V138.none, V138.heading, V138.heading, V138.heading]);
  expect(busy.busy.border).toBe(`1px solid ${V138.none}`);

  const disabled = await measure(root.locator(".tf-disabled"));
  expect(disabled.box).toMatchObject({ border: `1px solid ${V138.disabledBorder}`, background: V138.none, opacity: "0.38", cursor: "not-allowed", height: 24 });
  expect(disabled.control).toMatchObject({ cursor: "not-allowed", color: V138.heading });
  expect(disabled.label).toMatchObject({ color: V138.muted, opacity: "1" });
});

test("J3TextField hover brightens the frame only where v1.38 does, and any focus turns it active red with no outline", verification({
  component: "j3textfield", category: "appearance",
  states: ["hover", "focus-visible", "focus", "readonly", "invalid", "disabled"], variants: ["default"],
  note: "Chromium, real input: a pointer move for hover, Shift+Tab then Tab for keyboard focus, a mouse press for pointer focus, and focus plus hover. v1.38 turns the frame active on any focus, keyboard or pointer, and draws no outline on the box or the input, so a mouse press shows the same frame as Tab (spec focus.ring, field.look). Read-only, invalid and disabled boxes keep their frame under the pointer (A18 B2 for disabled). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const frame = async name => (await measure(root.locator(`.${name}`))).box;
  for (const [name, rest, hovered] of [["tf-rest", V138.edge, V138.control], ["tf-readonly", V138.edge, V138.edge], ["tf-invalid", V138.active, V138.active], ["tf-disabled", V138.disabledBorder, V138.disabledBorder]]) {
    await away(page);
    expect((await frame(name)).border, `${name} at rest`).toBe(`1px solid ${rest}`);
    await page.mouse.move(...await centre(root.locator(`.${name} > div`)));
    const box = await frame(name);
    expect(box.border, `${name} under the pointer`).toBe(`1px solid ${hovered}`);
    expect(box.background, `${name} has no hover fill`).toBe(name === "tf-disabled" ? V138.none : V138.canvas);
  }
  await away(page);

  for (const name of ["tf-rest", "tf-readonly", "tf-invalid"]) {
    const input = root.locator(`.${name} input`);
    await input.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(input).toBeFocused();
    const focused = await measure(root.locator(`.${name}`));
    expect(focused.box.border, `${name} keyboard focus`).toBe(`1px solid ${V138.active}`);
    expect([focused.box.outline, focused.control.outline], `${name} draws no outline`).toEqual(["none", "none"]);
    // Focus and hover: the focus frame wins over the hover frame.
    await page.mouse.move(...await centre(root.locator(`.${name} > div`)));
    expect((await frame(name)).border, `${name} focused under the pointer`).toBe(`1px solid ${V138.active}`);
    await away(page);
    await input.blur();
  }

  // A mouse press focuses the input and shows the same frame: v1.38 has no pointer-only exception for fields.
  await root.locator(".tf-rest input").click();
  await expect(root.locator(".tf-rest input")).toBeFocused();
  const pressed = await measure(root.locator(".tf-rest"));
  expect(pressed.box.border).toBe(`1px solid ${V138.active}`);
  expect([pressed.box.outline, pressed.control.outline]).toEqual(["none", "none"]);
  await root.locator(".tf-rest input").blur();
  await away(page);
  expect((await frame("tf-rest")).border).toBe(`1px solid ${V138.edge}`);
});

test("J3TextField clearable: a 34 px box and a 32 px clear × with the hover fill and an inside ring on keyboard focus", verification({
  component: "j3textfield", category: "appearance",
  states: ["filled", "hover", "focus-visible"], variants: ["clearable"],
  note: "Chromium computed style against the J3TextField measured inside v1.38's J3DatePicker 'a date chosen' specimen (the only clearable text field the v1.38 States cards draw): box 34 px with no padding or gap, the input 8 px either side, the clear × 32 x 32 with an 18 px heading glyph, the v5 hover fill under the pointer and a 1 px focus-red ring 1 px inside on keyboard focus. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const rest = await measure(root.locator(".tf-clearable"));
  expect(rest.box).toMatchObject({ height: 34, padding: "0px 0px 0px 0px", gap: "0px", border: `1px solid ${V138.edge}` });
  expect(rest.control).toMatchObject({ padding: "0px 8px 0px 8px", height: 22 });
  expect(rest.clear).toMatchObject({ width: 32, height: 32, background: V138.none, border: `0px none ${V138.heading}`, outline: "none", cursor: "pointer" });
  expect(rest.glyph).toMatchObject({ width: 18, height: 18, color: V138.heading });
  const clear = root.locator(".tf-clearable button");
  await page.mouse.move(...await centre(clear));
  expect((await measure(root.locator(".tf-clearable"))).clear.background).toBe(V138.hover);
  await away(page);
  await root.locator(".tf-clearable input").focus();
  await page.keyboard.press("Tab");
  await expect(clear).toBeFocused();
  const ring = (await measure(root.locator(".tf-clearable"))).clear;
  expect(ring).toMatchObject({ outline: "solid", outlineWidth: "1px", outlineColor: V138.active, outlineOffset: "-1px" });
  expect(await colour(root, "--color-v5-focus")).toBe(V138.active);
  expect(await colour(root, "--color-v5-hover")).toBe(V138.hover);
});

test("J3TextField clearable: a mouse press on the clear × shows v1.38's pressed fill (#222 review a2.3)", verification({
  component: "j3textfield", category: "appearance",
  states: ["pressed"], variants: ["clearable"],
  note: "Chromium computed style while the mouse button is held on the clear ×: v1.38's final cascade (the unscoped html body :is(.input-box, …) button:not(.primary, :disabled):active rule) fills it with v5 select rgb(66, 15, 12), not the hover fill. Not Firefox or WebKit.",
}), async ({ page }) => {
  const root = await fixture(page);
  const clear = root.locator(".tf-clearable button");
  await page.mouse.move(...await centre(clear));
  await page.mouse.down();
  expect((await measure(root.locator(".tf-clearable"))).clear.background).toBe("rgb(66, 15, 12)");
  expect(await colour(root, "--color-v5-select")).toBe("rgb(66, 15, 12)");
  await page.mouse.up();
});

for (const [id, draft, edits] of [
  ["trim-lazy", " draft ", []],
  ["trim-lazy", "   ", []],
  ["trim", "   ", []],
  // Eager trim already offered the edit to the parent, which kept its empty model.
  ["declined", " draft ", ["draft"]],
]) {
  test(`J3TextField pointer Clear keeps focus and sends only the clear for a ${id} ${draft.trim() ? "draft" : "whitespace draft"}`, verification({
    component: "j3textfield", category: "enhancements",
    states: ["filled", "pressed", "focus"], variants: ["clearable", id],
    note: "Chromium mouse down and up on Clear with an initially empty model. Checks focus during the press, the parent's update events and the final input state. Touch and pen are outside this test.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const field = root.locator(`#${id}`);
    const input = field.locator("input");
    const clear = field.locator("button");
    await input.fill(draft);
    await expect(field.locator("output")).toHaveText(JSON.stringify(edits));
    await clear.scrollIntoViewIfNeeded();
    await page.mouse.move(...await centre(clear));
    await page.mouse.down();
    const focusedDuringPress = await input.evaluate(el => el === document.activeElement);
    await page.mouse.up();
    expect.soft(await field.locator("output").textContent()).toBe(JSON.stringify([...edits, ""]));
    expect.soft(focusedDuringPress).toBe(true);
    await expect(input).toBeFocused();
    await expect(input).toHaveValue("");
    await expect(clear).toHaveCount(0);
  });
}

test("Inside a J3Field the clear × is announced as Clear and the field's label (#222 review a3 A2)", verification({
  component: "j3textfield", category: "structure",
  states: ["filled"], variants: ["clearable"],
  note: "Chromium accessibility tree (getByRole name) for a clearable J3TextField inside a J3Field labelled Release name: the clear button's name is Clear Release name. No manual screen reader claim.",
}), async ({ page }) => {
  await fixture(page);
  await expect(page.getByRole("button", { name: "Clear Release name", exact: true })).toHaveCount(1);
});

test("J3Textarea Default, Read-only, Invalid and Disabled draw v1.38's field.look, and any focus turns the frame red", verification({
  component: "j3textarea", category: "appearance",
  states: ["rest", "filled", "readonly", "invalid", "disabled", "hover", "focus-visible", "focus"], variants: ["default"],
  note: "Chromium computed style and layout of each inventory state (C1 row 9) against the measured v1.38 values in a 234 px cell: three rows show exactly (62 px), hover changes nothing, keyboard and pointer focus turn the frame active with no outline. v1.38's own label is hidden on its States card by a page-scoped rule (A15), so the label's colour and line come from its unscoped cascade. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  expect(V138.bright).toBe(await colour(root, "--color-v5-bright"));
  const rest = await measure(root.locator(".ta-rest"));
  expect(rest.root).toMatchObject({ width: 234, display: "grid", gap: "4px", color: V138.text, fontSize: "11.5px", lineHeight: "17.25px" });
  expect(rest.label).toMatchObject({ height: 17.25, display: "block", color: V138.bright, fontSize: "11.5px", lineHeight: "17.25px", margin: "0px 0px 0px 0px" });
  expect(rest.box).toMatchObject({ width: 234, height: 64, display: "block", padding: "0px 0px 0px 0px", border: `1px solid ${V138.edge}`, radius: "0px", background: V138.canvas, opacity: "1", outline: "none" });
  expect(rest.control).toMatchObject({
    width: 232, height: 62, padding: "4px 16px 4px 8px", color: V138.heading, background: V138.canvas, fontSize: "12px", lineHeight: "18px",
    cursor: "text", resize: "none", outline: "none", border: `0px none ${V138.heading}`,
  });
  expect(rest.root.height).toBe(rest.label.height + 4 + 64);

  const readonly = await measure(root.locator(".ta-readonly"));
  expect(readonly.control).toMatchObject({ color: V138.muted, background: V138.none });
  expect(readonly.box).toMatchObject({ border: `1px solid ${V138.edge}`, background: V138.canvas });
  const invalid = await measure(root.locator(".ta-invalid"));
  expect(invalid.box).toMatchObject({ border: `1px solid ${V138.active}` });
  expect(invalid.error).toMatchObject({ width: 234, height: 17.25, color: V138.danger, fontSize: "11.5px", lineHeight: "17.25px" });
  expect((await measure(root.locator(".ta-placeholder"))).placeholder).toBe(V138.muted);
  const disabled = await measure(root.locator(".ta-disabled"));
  expect(disabled.box).toMatchObject({ border: `1px solid ${V138.edge}`, opacity: "0.38" });
  expect(disabled.control).toMatchObject({ cursor: "not-allowed" });

  await page.mouse.move(...await centre(root.locator(".ta-rest > div")));
  expect((await measure(root.locator(".ta-rest"))).box.border, "no hover change").toBe(`1px solid ${V138.edge}`);
  await away(page);
  const area = root.locator(".ta-rest textarea");
  await area.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(area).toBeFocused();
  let focused = await measure(root.locator(".ta-rest"));
  expect(focused.box.border).toBe(`1px solid ${V138.active}`);
  expect([focused.box.outline, focused.control.outline]).toEqual(["none", "none"]);
  await area.blur();
  await area.click();
  focused = await measure(root.locator(".ta-rest"));
  expect(focused.box.border, "a mouse press shows the same frame").toBe(`1px solid ${V138.active}`);
  expect([focused.box.outline, focused.control.outline]).toEqual(["none", "none"]);
});

test("J3Textarea shows exactly rows lines, wraps and scrolls longer text inside its presentational viewport under the kit's own bar (A83)", verification({
  component: "j3textarea", category: "rendering",
  states: ["filled", "invalid", "focus"], variants: ["overflow", "rows", "form", "caret-scroll"],
  note: "Chromium A83 contract: scroll and star266 v-j3-scroll live on the presentational .j3-textarea-viewport wrapper (no role, no tabindex) while the textarea uses field-sizing: content and overflow: hidden (no resize grip). Verifies rows sizing and scroll threshold, v-model/submit, native form submit/reset and a11y wiring on the textarea, and keyboard/caret scrolling keeping the caret visible. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const longViewport = root.locator(".ta-long .j3-textarea-viewport");
  const longArea = root.locator(".ta-long textarea");
  const facts = await longViewport.evaluate(el => {
    const area = el.querySelector("textarea");
    const box = el.closest(".j3-textarea-box");
    return {
      role: el.getAttribute("role"),
      tabindex: el.getAttribute("tabindex"),
      height: el.getBoundingClientRect().height,
      scrolls: el.scrollHeight > el.clientHeight,
      bar: getComputedStyle(el).scrollbarWidth,
      j3Scroll: el.classList.contains("j3-scroll"),
      resizeViewport: getComputedStyle(el).resize,
      overlay: Boolean(el.nextElementSibling?.matches(".j3-scroll-overlay")),
      boxHeight: box?.getBoundingClientRect().height,
      areaOverflowY: area ? getComputedStyle(area).overflowY : "",
      areaResize: area ? getComputedStyle(area).resize : "",
      areaWrap: area ? getComputedStyle(area).whiteSpace : "",
      areaTaller: area ? area.getBoundingClientRect().height > el.getBoundingClientRect().height : false,
    };
  });
  expect(facts).toEqual({
    role: null,
    tabindex: null,
    height: 62,
    scrolls: true,
    bar: "none",
    j3Scroll: true,
    resizeViewport: "none",
    overlay: true,
    boxHeight: 64,
    areaOverflowY: "hidden",
    areaResize: "none",
    areaWrap: "pre-wrap",
    areaTaller: true,
  });
  await longViewport.evaluate(el => { el.scrollTop = el.scrollHeight; });
  expect(await longViewport.evaluate(el => el.scrollTop > 0)).toBe(true);
  expect(await root.locator(".ta-long [tabindex]").count()).toBe(0);

  // (1) rows sizing, no scroll until > rows lines, v-model and Ctrl+Enter submit unchanged.
  const rowsViewport = root.locator(".ta-a83-rows .j3-textarea-viewport");
  const rowsArea = root.locator(".ta-a83-rows textarea");
  expect(await rowsViewport.evaluate(el => ({ h: el.getBoundingClientRect().height, scrolls: el.scrollHeight > el.clientHeight }))).toEqual({ h: 62, scrolls: false });
  await root.locator("#ta-a83-rows-5").click();
  await expect.poll(() => rowsViewport.evaluate(el => ({ h: el.getBoundingClientRect().height, scrolls: el.scrollHeight > el.clientHeight }))).toEqual({ h: 98, scrolls: false });
  await rowsArea.focus();
  await page.keyboard.press("End");
  await page.keyboard.press("Control+Enter");
  await expect(root.locator("#ta-a83-submitted")).toHaveText("Line 1\nLine 2");

  // (2) accessible name, description, aria-invalid, name, form submit and reset stay on <textarea>.
  const formArea = page.getByRole("textbox", { name: "Form notes" });
  await expect(formArea).toHaveAccessibleDescription("Summary required.");
  await expect(formArea).toHaveAttribute("aria-invalid", "true");
  await expect(formArea).toHaveAttribute("name", "release_notes");
  await formArea.fill("Ship A83");
  await root.locator("#ta-a83-submit").click();
  await expect(root.locator("#ta-a83-formdata")).toHaveText("Ship A83");
  await root.locator("#ta-a83-reset").click();
  await expect(formArea).toHaveValue("");

  // (3) keyboard typing past rows and ArrowUp/ArrowDown caret movement scroll the viewport to keep the caret visible.
  const caretViewport = root.locator(".ta-a83-caret .j3-textarea-viewport");
  const caretArea = root.locator(".ta-a83-caret textarea");
  await caretViewport.evaluate(el => { el.scrollTop = 0; });
  await caretArea.focus();
  await caretArea.evaluate(el => { el.setSelectionRange(0, 0); });
  for (let i = 0; i < 11; i += 1) await page.keyboard.press("ArrowDown");
  await expect.poll(() => caretViewport.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Row 13");
  const afterType = await caretViewport.evaluate(el => ({
    scrollTop: el.scrollTop,
    clientHeight: el.clientHeight,
    scrollHeight: el.scrollHeight,
    padBottom: parseFloat(getComputedStyle(el.querySelector("textarea")).paddingBottom),
  }));
  // Caret is on the last line (above textarea's 4 px bottom padding); verify the last line sits inside the visible viewport.
  expect(afterType.scrollTop + afterType.clientHeight).toBeGreaterThanOrEqual(afterType.scrollHeight - afterType.padBottom - 1);
  for (let i = 0; i < 13; i += 1) await page.keyboard.press("ArrowUp");
  // Caret is back on line 1; Chromium reveals the caret box (top of line 1 sits below padding-top + half-leading).
  await expect.poll(() => caretViewport.evaluate(el => {
    const area = el.querySelector("textarea");
    const style = getComputedStyle(area);
    const padTop = parseFloat(style.paddingTop);
    const halfLeading = Math.max(0, (parseFloat(style.lineHeight) - parseFloat(style.fontSize)) / 2);
    return el.scrollTop <= padTop + halfLeading + 1 && area.selectionStart <= 6;
  })).toBe(true);
});

test("Keyboard journey: Tab in and out, typing, Shift+Tab, a disabled field skipped, a read-only field focusable", verification({
  component: "j3textfield", category: "keyboard",
  states: ["focus-visible", "readonly", "disabled", "filled"], variants: ["default", "clearable", "textarea", "in-field", "fieldset-disabled"],
  note: "Chromium keyboard from a button before the fields to a button after them: the inputs, the clear × after its input, the textarea, and the inputs inside J3Field, in source order; a disabled field and a field in a disabled J3Fieldset are skipped. Typing reaches v-model; Enter in the textarea adds a line and Control+Enter submits; Enter on the clear × empties its field and returns focus to the input. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const journey = root.locator("#journey");
  const active = () => page.evaluate(() => {
    const el = document.activeElement;
    if (!el) return "";
    if (el.id === "before" || el.id === "after") return el.id;
    const owner = el.closest(".j3-text-field, .j3-textarea");
    const name = [...(owner?.classList ?? [])].find(item => item.startsWith("j-")) ?? "?";
    return el.matches("button") ? `${name} clear` : name;
  });
  await journey.locator("#before").focus();
  const forward = [];
  for (let step = 0; step < 8; step += 1) {
    await page.keyboard.press("Tab");
    forward.push(await active());
  }
  expect(forward).toEqual(["j-typed", "j-readonly", "j-clearable", "j-clearable clear", "j-notes", "j-tag", "j-summary", "after"]);
  const backward = [];
  for (let step = 0; step < 8; step += 1) {
    await page.keyboard.press("Shift+Tab");
    backward.push(await active());
  }
  expect(backward).toEqual(["j-summary", "j-tag", "j-notes", "j-clearable clear", "j-clearable", "j-readonly", "j-typed", "before"]);
  await expect(journey.locator(".j-disabled input")).toBeDisabled();
  await expect(journey.locator(".j-archived input")).toBeDisabled();

  await page.keyboard.press("Tab");
  await page.keyboard.type("theme-ui");
  await expect(journey.locator("#typed-value")).toHaveText("theme-ui");
  // Read-only takes focus and keeps its value.
  await page.keyboard.press("Tab");
  await expect(journey.locator(".j-readonly input")).toBeFocused();
  await page.keyboard.type("x");
  await expect(journey.locator(".j-readonly input")).toHaveValue("theme");
  // Enter on the clear × empties the field and returns focus to its input; the × then leaves the tab order.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(journey.locator(".j-clearable input")).toHaveValue("");
  await expect(journey.locator(".j-clearable input")).toBeFocused();
  await expect(journey.locator(".j-clearable button")).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(journey.locator(".j-notes textarea")).toBeFocused();
  await page.keyboard.type("One");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Two");
  await expect(journey.locator("#notes-value")).toHaveText("One\nTwo");
  await page.keyboard.press("Control+Enter");
  await expect(journey.locator("#submitted")).toHaveText("One\nTwo");
  await expect(journey.locator("#notes-value")).toHaveText("One\nTwo");
});

test("Inside J3Field the input and the textarea take the field's name and description; alone they take their own", verification({
  component: "j3textfield", category: "structure",
  states: ["rest", "invalid", "disabled", "readonly"], variants: ["in-field", "standalone", "textarea"],
  note: "Chromium accessibility tree through Playwright's accessible name and description: inside J3Field the field's label names the control and its help or error describes it, with one label; alone, the component's own label and error do; the × is hidden, so the description is the message alone. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const tag = page.getByRole("textbox", { name: "Release tag" });
  await expect(tag).toHaveAccessibleDescription("Pushed with the release.");
  await expect(tag).toHaveJSProperty("required", true);
  await expect(tag).toHaveValue("v5.0.0");
  await expect(root.locator(".j-tag label")).toHaveCount(0);
  const summary = page.getByRole("textbox", { name: "Release summary" });
  await expect(summary).toHaveAccessibleDescription("Summary required.");
  await expect(summary).toHaveAttribute("aria-invalid", "true");
  await expect(summary).toHaveJSProperty("tagName", "TEXTAREA");
  const archived = page.getByRole("textbox", { name: "Old tag" });
  await expect(archived).toBeDisabled();

  const invalid = root.locator(".tf-invalid input");
  await expect(invalid).toHaveAccessibleName("Repository");
  await expect(invalid).toHaveAccessibleDescription("Lowercase letters only.");
  await expect(invalid).toHaveAttribute("aria-invalid", "true");
  await expect(root.locator(".tf-invalid [role='alert']")).toHaveText("× Lowercase letters only.");
  await expect(root.locator(".tf-readonly input")).toHaveAccessibleName("Repository");
  await expect(root.locator(".tf-readonly input")).toHaveAttribute("readonly", "");
  await expect(root.locator(".tf-busy > div")).toHaveAttribute("aria-busy", "true");
  await expect(root.locator(".tf-busy").getByRole("status", { name: "Checking" })).toBeAttached();
  await expect(root.locator(".tf-clearable").getByRole("button", { name: "Clear Repository" })).toBeVisible();
  const notes = root.locator(".ta-invalid textarea");
  await expect(notes).toHaveAccessibleName("Notes");
  await expect(notes).toHaveAccessibleDescription("Summary required.");
  await expect(root.locator(".ta-disabled textarea")).toBeDisabled();
});
