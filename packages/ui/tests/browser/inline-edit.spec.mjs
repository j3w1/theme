import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's final computed values for J3InlineEdit (C1 row 13), measured in Chromium from docs-site-v1.38.html
// route #j3inlineedit at 1440 x 900 (#states Read & Disabled, live click-to-edit without and with origin).
const V138 = {
  bright: "rgb(255, 162, 167)", // --color-v5-bright
  heading: "rgb(244, 238, 238)", // --color-v5-heading
  text: "rgb(233, 148, 153)", // --color-v5-text
  muted: "rgb(212, 134, 139)", // --color-v5-muted
  line: "rgb(72, 43, 43)", // --color-v5-line
  edge: "rgb(152, 111, 114)", // --color-v5-edge
  active: "rgb(229, 57, 53)", // --color-v5-active / --color-v5-focus
  primary: "rgb(125, 19, 16)", // --color-action-primary-bg
  danger: "rgb(240, 113, 120)", // --color-v5-danger
  disabledBorder: "rgb(42, 26, 26)", // --color-v5-disabled-border
  hover: "rgb(13, 7, 7)", // --color-v5-hover
  canvas: "rgb(0, 0, 0)", // --color-v5-canvas
  none: "rgba(0, 0, 0, 0)",
};

const fixture = async page => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/inline-edit.ts").then(() => undefined));
  const root = page.locator("#inline-edits");
  await expect(root.locator(".ie-read button")).toBeVisible();
  return root;
};

const readBox = locator => locator.evaluate(el => {
  const s = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return {
    x: r.x, y: r.y, width: r.width, height: r.height, display: s.display,
    rowGap: s.rowGap, columnGap: s.columnGap,
    color: s.color, background: s.backgroundColor, opacity: s.opacity, cursor: s.cursor,
    fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight,
    padding: [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].join(" "),
    border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`,
    radius: s.borderTopLeftRadius,
    outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, outlineColor: s.outlineColor, outlineOffset: s.outlineOffset,
    shadow: s.boxShadow,
  };
});

test("J3InlineEdit Read, Hover, Focus, Editing, Origin, Invalid and Disabled match v1.38 computed styles", verification({
  component: "j3inlineedit", category: "appearance",
  states: ["read", "hover", "focus-visible", "editing", "invalid", "disabled", "readonly"], variants: ["default", "origin"],
  note: "Chromium computed styles and layout of every inventory state (C1 row 13) against measured v1.38 values under reduced motion, including read trigger hover/focus, editing grid with Save (primary) and Cancel (secondary), origin chip and invalid/disabled states. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);

  // Read state (rest)
  const readRoot = await readBox(root.locator(".ie-read"));
  const readTrigger = await readBox(root.locator(".ie-read .j3-inline-edit-trigger"));
  expect(readRoot).toMatchObject({
    height: 26, display: "flex", columnGap: "8px", padding: "0px 6px 0px 6px",
    border: `1px solid ${V138.none}`, color: V138.heading, background: V138.none,
    fontSize: "12px", lineHeight: "18px", shadow: "none",
  });
  expect(readTrigger).toMatchObject({
    height: 24, padding: "0px 8px 0px 8px", border: `1px solid ${V138.none}`,
    color: V138.bright, background: V138.none, fontSize: "11.5px", cursor: "pointer",
  });

  // Read hover: v5 hover fill and v5 line border (wait for CSS color transition to settle before reading computed box)
  const readBtn = root.locator(".ie-read .j3-inline-edit-trigger");
  await readBtn.hover();
  await expect(readBtn).toHaveCSS("background-color", V138.hover);
  await expect(readBtn).toHaveCSS("border-top-color", V138.line);
  const readHover = await readBox(readBtn);
  expect(readHover).toMatchObject({ color: V138.bright, background: V138.hover, border: `1px solid ${V138.line}` });

  // Disabled state (38%): keeps look under pointer (A18 B2)
  const disBtn = root.locator(".ie-disabled .j3-inline-edit-trigger");
  const disRest = await readBox(disBtn);
  expect(disRest).toMatchObject({
    height: 24, opacity: "0.38", cursor: "not-allowed", color: V138.heading,
    background: V138.none, border: `1px solid ${V138.disabledBorder}`,
  });
  await disBtn.hover({ force: true });
  const disHover = await readBox(disBtn);
  expect(disHover).toMatchObject({ opacity: "0.38", color: V138.heading, background: V138.none, border: `1px solid ${V138.disabledBorder}` });

  // Read-only cannot enter edit mode
  await expect(root.locator(".ie-readonly .j3-inline-edit-trigger")).toBeDisabled();

  // Editing state without origin: desktop puts 24 px input + Save + Cancel on row 2; <= 380 px wraps Save/Cancel to row 4
  const narrow = (page.viewportSize()?.width ?? 1280) <= 380;
  const editEl = root.locator(".ie-editing");
  const editRoot = await readBox(editEl);
  const editLabel = await readBox(editEl.locator(".j3-text-field-label"));
  const editBox = await readBox(editEl.locator(".j3-text-field-box"));
  const editSave = await readBox(editEl.locator(".j3-inline-edit-save"));
  const editCancel = await readBox(editEl.locator(".j3-inline-edit-cancel"));
  expect(editRoot).toMatchObject({ width: 234, height: narrow ? 72 : 48, display: "grid", rowGap: "0px", columnGap: "8px" });
  expect(editLabel).toMatchObject({ height: 18, color: V138.muted, fontSize: "11.5px", lineHeight: "18px" });
  expect(editBox).toMatchObject({ height: 24, border: `1px solid ${V138.edge}`, background: V138.canvas });
  expect(editSave).toMatchObject({ height: 24, background: V138.primary, border: `1px solid ${V138.active}`, color: V138.bright, fontWeight: "700" });
  expect(editCancel).toMatchObject({ height: 24, background: V138.canvas, border: `1px solid ${V138.line}`, color: V138.bright });
  if (narrow) {
    expect(editBox.width).toBe(220);
    expect(editSave.y).toBeGreaterThan(editBox.y);
    expect(editCancel.y).toBe(editSave.y);
  } else {
    expect(editSave.y).toBe(editBox.y);
    expect(editCancel.y).toBe(editBox.y);
    expect(Math.round(editSave.x - (editBox.x + editBox.width))).toBe(8);
  }
  expect(Math.round(editCancel.x - (editSave.x + editSave.width))).toBe(8);

  // Invalid editing state: red border + danger error line below
  const invEl = root.locator(".ie-invalid");
  expect(await readBox(invEl.locator(".j3-text-field-box"))).toMatchObject({ border: `1px solid ${V138.active}` });
  expect(await readBox(invEl.locator('[role="alert"]'))).toMatchObject({ color: V138.danger });

  // Origin chip in read & edit modes: 24 px tall aligned on the row (or row 1 above input <= 380 px)
  const origChipRead = await readBox(root.locator(".ie-origin-read .j3-inline-edit-origin"));
  expect(origChipRead).toMatchObject({ height: 24, border: `1px solid ${V138.line}`, background: V138.canvas, color: V138.text });
  const origEdit = root.locator(".ie-origin-edit");
  const origChipEdit = await readBox(origEdit.locator(".j3-inline-edit-origin"));
  const origBoxEdit = await readBox(origEdit.locator(".j3-text-field-box"));
  expect(origChipEdit.height).toBe(24);
  if (narrow) {
    expect(origChipEdit.y).toBeLessThan(origBoxEdit.y);
  } else {
    expect(origChipEdit.y).toBe(origBoxEdit.y);
  }
});

test("J3InlineEdit keyboard journey: Tab ring vs mouse press, Enter saves, Escape restores, blur keeps editing, validation and J3Field wiring", verification({
  component: "j3inlineedit", category: "keyboard",
  states: ["read", "editing", "focus-visible", "invalid", "disabled"], variants: ["default", "in-field"],
  note: "Chromium keyboard journey verifying read-trigger 1 px focus ring at 2 px offset (keyboard only), Enter to open/save, Escape to cancel/restore focus, blur preserving edit mode for Save/Cancel, required/maxLength validation, and J3Field/J3Fieldset wiring. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const live = root.locator(".j-live");
  const liveOut = root.locator("#live-value");
  const liveEvents = root.locator("#live-events");

  // Tab from Before lands on read trigger with J3Button's 1 px focus ring at 2 px offset
  await root.locator("#before").focus();
  await page.keyboard.press("Tab");
  const trigger = live.locator(".j3-inline-edit-trigger");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveCSS("outline-style", "solid");
  await expect(trigger).toHaveCSS("outline-width", "1px");
  await expect(trigger).toHaveCSS("outline-color", V138.active);
  await expect(trigger).toHaveCSS("outline-offset", "2px");

  // Enter opens edit mode and focuses input (box turns active red, no input outline)
  await page.keyboard.press("Enter");
  const input = live.locator("input");
  const box = live.locator(".j3-text-field-box");
  await expect(input).toBeFocused();
  await expect(box).toHaveCSS("border-top-color", V138.active);
  await expect(input).toHaveCSS("outline-style", "none");

  // Tab to Save button (blurring input keeps edit mode open!)
  await input.fill("Draft");
  await page.keyboard.press("Tab");
  await expect(live.locator(".j3-inline-edit-save")).toBeFocused();
  await expect(input).toBeVisible();

  // Return to input, Escape cancels and restores focus to trigger without changing value
  await input.focus();
  await page.keyboard.press("Escape");
  await expect(liveOut).toHaveText("Release");
  await expect(liveEvents).toHaveText("cancel");
  await expect(live.locator(".j3-inline-edit-trigger")).toBeFocused();

  // Pointer press on read trigger draws no keyboard focus ring, then click enters edit mode
  await root.locator("#before").click();
  const triggerBox = await live.locator(".j3-inline-edit-trigger").boundingBox();
  await page.mouse.move(triggerBox.x + triggerBox.width / 2, triggerBox.y + triggerBox.height / 2);
  await page.mouse.down();
  await expect(live.locator(".j3-inline-edit-trigger")).toHaveCSS("outline-style", "none");
  await page.mouse.up();
  await expect(live.locator("input")).toBeFocused();
  await live.locator("input").fill("v5.0.0");
  await page.keyboard.press("Enter");
  await expect(liveOut).toHaveText("v5.0.0");
  await expect(liveEvents).toHaveText("cancel|save:v5.0.0");
  await expect(live.locator(".j3-inline-edit-trigger")).toBeFocused();

  // Validation: required and maxLength keep edit mode open and disable Save
  const val = root.locator(".j-validated");
  await val.locator(".j3-inline-edit-trigger").click();
  await val.locator("input").fill("123456789");
  await expect(val.locator('[role="alert"]')).toHaveText("× Use at most 8 characters.");
  await expect(val.locator(".j3-inline-edit-save")).toBeDisabled();
  await page.keyboard.press("Enter");
  await expect(val.locator("input")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(val.locator("input")).toBeHidden();

  // J3Field wiring and disabled J3Fieldset
  const inField = root.locator(".j-in-field");
  await inField.locator(".j3-inline-edit-trigger").click();
  await expect(inField.locator("label")).toHaveCount(0);
  await expect(inField.locator("input")).toHaveAttribute("required", "");
  await page.keyboard.press("Escape");
  await expect(root.locator(".j-disabled .j3-inline-edit-trigger")).toBeDisabled();
  await expect(root.locator(".j-in-fieldset .j3-inline-edit-trigger")).toBeDisabled();
});
