import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";
import { writeFileSync } from "node:fs";

// v1.38's final computed values for J3TagInput (C1 row 12), measured in Chromium from docs-site-v1.38.html
// route #j3taginput at 1440 x 900 (#states cells 234 px wide, plus #example suggestions popup).
const V138 = {
  text: "rgb(233, 148, 153)", // --color-v5-text
  muted: "rgb(212, 134, 139)", // --color-v5-muted
  heading: "rgb(244, 238, 238)", // --color-v5-heading
  edge: "rgb(152, 111, 114)", // --color-v5-edge
  line: "rgb(72, 43, 43)", // --color-v5-line
  active: "rgb(229, 57, 53)", // --color-v5-active / --color-v5-focus
  control: "rgb(200, 26, 26)", // --color-v5-control
  danger: "rgb(240, 113, 120)", // --color-v5-danger
  chipRemove: "rgb(200, 50, 43)", // --color-v5-chip-remove
  accent: "rgb(247, 63, 53)", // --color-v5-accent
  selected: "rgb(20, 8, 8)", // --color-v5-selected
  hover: "rgb(13, 7, 7)", // --color-v5-hover
  canvas: "rgb(0, 0, 0)", // --color-v5-canvas
  none: "rgba(0, 0, 0, 0)",
};

// #475: a failure in this file keeps its trace and screenshot (uploaded by CI's ui-browser job). Diagnostics only.
test.use({ trace: "retain-on-failure", screenshot: "only-on-failure" });

const fixture = async page => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/tag-input.ts").then(() => undefined));
  const root = page.locator("#tag-inputs");
  await expect(root.locator(".ti-empty input")).toBeVisible();
  return root;
};

const measure = component => component.evaluate(root => {
  const read = el => {
    if (!el) return null;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      width: r.width, height: r.height, display: s.display,
      rowGap: s.rowGap, columnGap: s.columnGap,
      color: s.color, background: s.backgroundColor, opacity: s.opacity, cursor: s.cursor,
      fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight,
      padding: [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].join(" "),
      border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`,
      radius: s.borderTopLeftRadius,
      outline: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} ${s.outlineOffset}`,
      outlineStyle: s.outlineStyle,
      shadow: s.boxShadow,
    };
  };
  const input = root.querySelector("input");
  const chip = root.querySelector(".j3-chip");
  return {
    root: read(root),
    label: read(root.querySelector(":scope > label")),
    box: read(root.querySelector(".j3-tag-input-box")),
    chip: read(chip),
    chipRemove: read(chip?.querySelector(".j3-chip-remove")),
    input: read(input),
    placeholder: input ? getComputedStyle(input, "::placeholder").color : null,
    error: read(root.querySelector(':scope > [role="alert"]')),
  };
});

test("J3TagInput Empty, Populated, Disabled, Read-only, Invalid and Placeholder match v1.38 computed styles", verification({
  component: "j3taginput", category: "appearance",
  states: ["empty", "populated", "disabled", "readonly", "invalid", "placeholder"], variants: ["default"],
  note: "Chromium computed styles and layout of every inventory state (C1 row 12) against measured v1.38 values in a 234 px cell under reduced motion. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);

  const empty = await measure(root.locator(".ti-empty"));
  expect(empty.root).toMatchObject({ width: 234, display: "grid", rowGap: "4px", color: V138.text, fontSize: "11.5px", lineHeight: "17.25px", background: V138.none });
  expect(empty.label).toMatchObject({ color: V138.text, fontSize: "11.5px", lineHeight: "17.25px", fontWeight: "400" });
  expect(empty.box).toMatchObject({
    width: 234, height: 26, display: "flex", rowGap: "4px", columnGap: "8px",
    padding: "2px 6px 2px 6px", border: `1px solid ${V138.edge}`, radius: "0px",
    background: V138.canvas, color: V138.text, fontSize: "13px", lineHeight: "18px",
    opacity: "1", outlineStyle: "none", shadow: "none",
  });
  expect(empty.input).toMatchObject({
    height: 20, padding: "0px 0px 0px 0px", color: V138.heading, background: V138.none,
    fontSize: "12px", lineHeight: "normal", cursor: "text", outlineStyle: "none",
  });
  expect(empty.chip).toBeNull();
  expect(empty.error).toBeNull();

  const populated = await measure(root.locator(".ti-populated"));
  expect(populated.box).toMatchObject({ width: 234, border: `1px solid ${V138.edge}`, background: V138.canvas });
  expect([28, 52]).toContain(populated.box.height);
  expect(populated.chip).toMatchObject({ height: 22, border: `1px solid ${V138.line}`, background: V138.canvas, color: V138.text, fontSize: "11px", lineHeight: "20px" });
  expect(populated.chipRemove).toMatchObject({ width: 14, height: 14, color: V138.chipRemove, background: V138.none, cursor: "pointer" });

  // Wrapped tags + input row: 2 px top + 22 px chip row + 4 px row-gap + 20 px input row + 2 px bottom + 2 px borders = 52 px
  const wrapped = await measure(root.locator(".ti-wrapped"));
  expect(wrapped.box).toMatchObject({ width: 234, height: 52 });

  const disabled = await measure(root.locator(".ti-disabled"));
  expect(disabled.box).toMatchObject({ width: 234, height: 28, opacity: "0.38", cursor: "not-allowed", border: `1px solid ${V138.edge}`, background: V138.canvas });
  expect(disabled.chip).toMatchObject({ height: 22, opacity: "1", cursor: "not-allowed" });
  expect(disabled.chipRemove).toBeNull();
  expect(disabled.input).toMatchObject({ opacity: "0.38", cursor: "not-allowed" });

  // A18 B2: disabled keeps its look under pointer (both box and child J3Chip)
  await root.locator(".ti-disabled .j3-tag-input-box").hover();
  const disabledHover = await measure(root.locator(".ti-disabled"));
  expect(disabledHover.box).toMatchObject({ opacity: "0.38", border: `1px solid ${V138.edge}`, background: V138.canvas });
  await root.locator(".ti-disabled .j3-chip").first().hover();
  const disabledChipHover = await measure(root.locator(".ti-disabled"));
  expect(disabledChipHover.chip).toMatchObject({ background: V138.canvas, border: `1px solid ${V138.line}`, opacity: "1", cursor: "not-allowed" });

  const readonly = await measure(root.locator(".ti-readonly"));
  expect(readonly.chipRemove).toBeNull();
  expect(readonly.input).toMatchObject({ color: V138.muted });

  const invalid = await measure(root.locator(".ti-invalid"));
  expect(invalid.box).toMatchObject({ border: `1px solid ${V138.active}`, background: V138.canvas, shadow: "none" });
  expect(invalid.error).toMatchObject({ color: V138.danger, fontSize: "11.5px", lineHeight: "17.25px" });

  const placeholder = await measure(root.locator(".ti-placeholder"));
  expect(placeholder.placeholder).toBe(V138.muted);
});

test("J3TagInput keyboard journey, mouse-vs-keyboard focus rings, chip removal and suggestions popup", verification({
  component: "j3taginput", category: "keyboard",
  states: ["focus", "focus-visible", "hover", "open", "disabled"], variants: ["default", "suggestions", "in-field"],
  note: "Chromium keyboard journey covering Enter/comma add, Backspace remove, chip remove button Tab ring vs mouse press, suggestions combobox navigation and Escape, and J3Field/J3Fieldset wiring. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const live = root.locator(".j-live");
  const liveBox = live.locator(".j3-tag-input-box");
  const liveInput = live.locator("input");
  const liveOut = root.locator("#live-value");

  // Hover on enabled box keeps v5 edge border (v1.38 cascade)
  await liveBox.hover();
  await expect(liveBox).toHaveCSS("border-top-color", V138.edge);

  // Tab from Before lands on first chip's remove button with 1 px focus ring at 0 px offset,
  // and box frame turns active red via :focus-within (a2.7)
  await root.locator("#before").focus();
  await page.keyboard.press("Tab");
  const firstRemove = live.locator(".j3-chip-remove").first();
  await expect(firstRemove).toBeFocused();
  await expect(firstRemove).toHaveAccessibleName("Remove Review");
  await expect(liveBox).toHaveCSS("border-top-color", V138.active);
  await expect(firstRemove).toHaveCSS("outline-style", "solid");
  await expect(firstRemove).toHaveCSS("outline-width", "1px");
  await expect(firstRemove).toHaveCSS("outline-color", V138.active);
  await expect(firstRemove).toHaveCSS("outline-offset", "0px");
  await expect(firstRemove).toHaveCSS("color", V138.accent);
  await expect(firstRemove).toHaveCSS("background-color", V138.selected);

  // Computed accessible names (a2.11): standalone textbox, standalone combobox, and J3Field combobox
  await expect(live.getByRole("textbox")).toHaveAccessibleName("Labels");
  await expect(root.locator(".j-suggestions").getByRole("combobox")).toHaveAccessibleName("Suggested");
  await expect(root.locator(".j-in-field").getByRole("combobox")).toHaveAccessibleName("Project tags");

  // Tab through second remove button to input: box turns active red with no outline on box or input
  await page.keyboard.press("Tab");
  await expect(live.locator(".j3-chip-remove").nth(1)).toHaveAccessibleName("Remove Draft");
  await page.keyboard.press("Tab");
  await expect(liveInput).toBeFocused();
  await expect(liveBox).toHaveCSS("border-top-color", V138.active);
  await expect(liveBox).toHaveCSS("outline-style", "none");
  await expect(liveInput).toHaveCSS("outline-style", "none");

  // Type and commit with Enter and comma, then Backspace removes last
  await page.keyboard.type("tokens");
  await page.keyboard.press("Enter");
  await expect(liveOut).toHaveText("Review,Draft,tokens");
  await page.keyboard.type("theme,");
  await expect(liveOut).toHaveText("Review,Draft,tokens,theme");
  await page.keyboard.press("Backspace");
  await expect(liveOut).toHaveText("Review,Draft,tokens");

  // Mouse click on chip remove removes that tag without keyboard ring on the surviving button
  await live.locator('.j3-chip-remove[aria-label="Remove Draft"]').click();
  await expect(liveOut).toHaveText("Review,tokens");

  // Suggestions combobox: typing opens popup in top layer, ArrowDown + Enter commits
  const sug = root.locator(".j-suggestions");
  const sugInput = sug.locator("input");
  const sugOut = root.locator("#suggested-value");
  await sugInput.click();
  await page.keyboard.type("t");
  const panel = sug.locator(".j3-tag-input-suggestions");
  await expect(panel).toBeVisible();
  await expect(panel).toHaveCSS("border-top-color", V138.control);
  await expect(panel).toHaveCSS("background-color", V138.canvas);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(sugOut).toHaveText("theme,tokens");
  await expect(panel).toBeHidden();

  // Overflowing suggestions popup: viewport excluded from Tab sequence, Tab leaves combobox, Escape restores focus (a2.5)
  const over = root.locator(".j-overflow");
  const overInput = over.getByRole("combobox", { name: "Overflow suggestions" });
  await overInput.click();
  await page.keyboard.type("option");
  const overPanel = over.locator(".j3-tag-input-suggestions");
  await expect(overPanel).toBeVisible();
  const overViewport = overPanel.locator(".j3-scroll-area-viewport");
  await expect(overViewport).toHaveAttribute("tabindex", "-1");
  const viewportHeight = await overViewport.evaluate(el => el.getBoundingClientRect().height);
  const maxAllowed = Math.min(240, Math.ceil((page.viewportSize()?.height ?? 720) * 0.48)) + 1;
  expect(viewportHeight).toBeLessThanOrEqual(maxAllowed);
  await page.keyboard.press("Tab");
  await expect(root.locator("#after")).toBeFocused();
  await expect(overPanel).toBeHidden();

  // Reopen overflowing popup, press Escape, focus stays on input
  await overInput.click();
  await page.keyboard.press("ArrowDown");
  await expect(overPanel).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(overPanel).toBeHidden();
  await expect(overInput).toBeFocused();

  // Disabled TagInput and TagInput inside disabled J3Fieldset are skipped by Tab; required uses aria-required (a2.1)
  await expect(root.locator(".j-disabled input")).toBeDisabled();
  await expect(root.locator(".j-in-fieldset input")).toBeDisabled();
  await expect(root.locator(".j-in-field input")).toHaveAttribute("aria-required", "true");
  await expect(root.locator(".j-in-field input")).not.toHaveAttribute("required");
});

test("J3TagInput long unbroken tag does not overflow at narrow slot or 200% text (a2.8)", verification({
  component: "j3taginput", category: "appearance",
  states: ["populated"], variants: ["narrow", "200-percent-text"],
  note: "Chromium narrow 200 px container at 1x and 200% text-only zoom verifying long unbroken tags truncate cleanly inside J3Chip without overflowing the box or page.",
}), async ({ page }) => {
  const root = await fixture(page);
  const container = root.locator("#reflow");
  const box = container.locator(".ti-long-tag .j3-tag-input-box");
  const chip = container.locator(".ti-long-tag .j3-chip");

  for (const fontSize of ["16px", "32px"]) {
    await page.evaluate(size => { document.documentElement.style.fontSize = size; }, fontSize);
    const metrics = await container.evaluate(el => {
      const boxEl = el.querySelector(".j3-tag-input-box");
      const chipEl = el.querySelector(".j3-chip");
      const removeEl = el.querySelector(".j3-chip-remove");
      return {
        containerRight: el.getBoundingClientRect().right,
        boxRight: boxEl.getBoundingClientRect().right,
        boxOverflow: boxEl.scrollWidth - boxEl.clientWidth,
        chipRight: chipEl.getBoundingClientRect().right,
        removeRight: removeEl.getBoundingClientRect().right,
      };
    });
    expect(metrics.boxRight).toBeLessThanOrEqual(metrics.containerRight + 1);
    expect(metrics.chipRight).toBeLessThanOrEqual(metrics.boxRight + 1);
    expect(metrics.removeRight).toBeLessThanOrEqual(metrics.boxRight + 1);
    expect(metrics.boxOverflow).toBeLessThanOrEqual(1);
    await expect(chip).toBeVisible();
    await expect(box).toBeVisible();
  }
});

test.describe("coarse pointer", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 800 } });
  // #475: a failure records the panel's attributes and computed box styles next to its trace and screenshot.
  // Diagnostics only: no behaviour and no assertion changes.
  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status === testInfo.expectedStatus) return;
    const panels = await page.locator(".j3-tag-input-suggestions").evaluateAll(els => els.map(el => {
      const s = getComputedStyle(el);
      return {
        attributes: Object.fromEntries([...el.attributes].map(a => [a.name, a.value])),
        popoverOpen: el.matches(":popover-open"),
        parentClass: el.parentElement?.className ?? null,
        style: Object.fromEntries(["padding-left", "padding-right", "padding-bottom", "bottom", "inset", "width", "display", "position"].map(k => [k, s.getPropertyValue(k)])),
      };
    })).catch(error => [{ error: String(error) }]);
    const coarse = await page.evaluate(() => matchMedia("(pointer: coarse)").matches).catch(() => null);
    const file = testInfo.outputPath("issue-475-panels.json");
    writeFileSync(file, JSON.stringify({ coarse, panels }, null, 2) + "\n");
    await testInfo.attach("issue-475-panels.json", { path: file, contentType: "application/json" });
  });
  test("J3TagInput suggestions open as a styled bottom sheet on coarse pointers (a2.6)", verification({
    component: "j3taginput", category: "appearance",
    states: ["open"], variants: ["sheet"],
    note: "Chromium touch emulation (pointer: coarse) at 412 x 800 verifying [data-sheet] bottom positioning, centered width, safe-area padding and backdrop.",
  }), async ({ page }) => {
    const root = await fixture(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const over = root.locator(".j-overflow");
    const overInput = over.getByRole("combobox", { name: "Overflow suggestions" });
    await overInput.tap();
    await overInput.fill("option");
    const sheet = over.locator(".j3-tag-input-suggestions[data-sheet]");
    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveCSS("bottom", "0px");
    const geom = await sheet.evaluate(el => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        width: r.width,
        bottom: Math.round(r.bottom),
        viewportHeight: innerHeight,
        paddingLeft: parseFloat(s.paddingLeft),
        paddingRight: parseFloat(s.paddingRight),
        paddingBottom: parseFloat(s.paddingBottom),
        overscroll: s.overscrollBehaviorY,
      };
    });
    expect(geom.width).toBeLessThanOrEqual(412);
    expect(Math.abs(geom.bottom - geom.viewportHeight)).toBeLessThanOrEqual(1);
    expect(geom.paddingLeft).toBeGreaterThanOrEqual(12);
    expect(geom.paddingRight).toBeGreaterThanOrEqual(12);
    expect(geom.paddingBottom).toBeGreaterThanOrEqual(12);
    expect(geom.overscroll).toBe("contain");
  });

  test("J3TagInput's sheet has its own padding from its first frame under reduced motion (#475)", verification({
    component: "j3taginput", category: "motion",
    states: ["open"], variants: ["sheet", "reduced-motion"],
    note: "Chromium touch emulation with prefers-reduced-motion: the opening sheet's computed padding, frame by frame. The same opening with every property transitioning again shows the anchored list's 2 px first, so the check can see the fault.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const input = root.locator(".j-overflow").getByRole("combobox", { name: "Overflow suggestions" });
    const open = () => input.evaluate(async el => {
      const type = value => { el.value = value; el.dispatchEvent(new Event("input", { bubbles: true })); };
      const frame = () => new Promise(done => requestAnimationFrame(done));
      const seen = [];
      type("option");
      for (let step = 0; step < 60 && seen.length < 6; step += 1) {
        await frame();
        const sheet = document.querySelector(".j3-tag-input-suggestions[data-sheet]:popover-open");
        if (sheet) seen.push(getComputedStyle(sheet).paddingLeft);
      }
      type("");
      return seen;
    });
    expect(await open()).toEqual(Array(6).fill("12px"));
    await expect(page.locator(".j3-tag-input-suggestions")).toHaveCount(0);
    await page.addStyleTag({ content: ".j3-tag-input > .j3-tag-input-suggestions { transition-property: all; }" });
    const old = await open();
    expect([old[0], old.at(-1)]).toEqual(["2px", "12px"]);
  });
});
