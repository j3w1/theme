import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  canvas: "rgb(0, 0, 0)",
  hover: "rgb(13, 7, 7)",
  line: "rgb(72, 43, 43)",
  edge: "rgb(152, 111, 114)",
  control: "rgb(200, 26, 26)",
  active: "rgb(229, 57, 53)",
  focus: "rgb(229, 57, 53)",
  text: "rgb(233, 148, 153)",
  muted: "rgb(212, 134, 139)",
  bright: "rgb(255, 162, 167)",
  heading: "rgb(244, 238, 238)",
  danger: "rgb(240, 113, 120)",
  disabledBorder: "rgb(42, 26, 26)",
  clear: "rgba(0, 0, 0, 0)",
};

const fixture = async (page) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/color-field.ts").then(() => undefined));
  const root = page.locator("#color-fields");
  await expect(root.locator("#cf-rest .j3-text-field-input")).toBeVisible();
  return root;
};

const styleOf = (locator, props) =>
  locator.evaluate((el, props) => {
    const s = getComputedStyle(el);
    return Object.fromEntries(props.map((p) => [p, s.getPropertyValue(p)]));
  }, props);

test(
  "J3ColorField Default, Invalid hex, Disabled (38%), Readonly and Swatches-only match v1.38 computed styles",
  verification({
    component: "j3colorfield",
    category: "appearance",
    states: ["rest", "hover", "invalid", "disabled", "readonly"],
    variants: ["default", "swatches-only"],
    note: "Chromium computed styles and geometry for J3ColorField (C1 row 22) matching v1.38 final cascade: 220 px max width, 34 px input box with 16 px preview chip and 32 px open-picker button, 24 px solid swatches with 1 px dark ring and 2 px heading selection ring, invalid active-red border with × danger alert, disabled 38% look unchanged under hover, readonly muted input, and swatchesOnly layout. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const cf = root.locator('#cf-rest [data-j3-cmp="J3ColorField"]');
    const box = cf.locator(".j3-text-field-box");
    const preview = cf.locator(".j3-color-field-preview");
    const openBtn = cf.locator("button.j3-color-field-open");
    const swatches = cf.locator('[role="radio"]');

    expect((await cf.boundingBox()).width).toBe(220);
    expect((await box.boundingBox()).height).toBe(34);
    expect(await styleOf(box, ["border-top-width", "border-top-color", "background-color", "line-height"])).toEqual({
      "border-top-width": "1px",
      "border-top-color": V138.edge,
      "background-color": V138.canvas,
      "line-height": "18px",
    });

    const previewRect = await preview.boundingBox();
    expect(previewRect.width).toBe(16);
    expect(previewRect.height).toBe(16);
    expect(await styleOf(preview, ["background-color", "box-shadow"])).toEqual({
      "background-color": "rgb(247, 63, 53)",
      "box-shadow": "none",
    });

    const openRect = await openBtn.boundingBox();
    expect(openRect.width).toBe(32);
    expect(openRect.height).toBe(32);
    expect(await styleOf(openBtn, ["color", "border-top-width", "background-color"])).toEqual({
      color: V138.bright,
      "border-top-width": "0px",
      "background-color": V138.clear,
    });

    // Hover on box turns border control-red; hover on open button lifts to v5 hover.
    await cf.locator(".j3-text-field-input").hover();
    await expect(box).toHaveCSS("border-top-color", V138.control);
    await openBtn.hover();
    await expect(openBtn).toHaveCSS("background-color", V138.hover);
    await page.mouse.move(0, 0);

    // Selected swatch has 24x24 size and 2 px solid heading ring at 2 px offset; dark swatch has 1 px line shadow.
    await expect(swatches).toHaveCount(6);
    const checkedRect = await swatches.nth(0).boundingBox();
    expect(checkedRect.width).toBe(24);
    expect(checkedRect.height).toBe(24);
    expect(await styleOf(swatches.nth(0), ["outline-width", "outline-style", "outline-color", "outline-offset"])).toEqual({
      "outline-width": "2px",
      "outline-style": "solid",
      "outline-color": V138.heading,
      "outline-offset": "2px",
    });
    expect(await styleOf(swatches.nth(5), ["box-shadow", "background-color", "color"])).toEqual({
      "box-shadow": `${V138.line} 0px 0px 0px 1px`,
      "background-color": V138.canvas,
      color: "rgb(255, 255, 255)",
    });

    // Invalid hex state: active-red border, dark ring on fallback #000000 preview, × danger alert line.
    const invalid = root.locator('#cf-invalid [data-j3-cmp="J3ColorField"]');
    await expect(invalid.locator(".j3-text-field-box")).toHaveCSS("border-top-color", V138.active);
    await expect(invalid.locator(".j3-color-field-preview")).toHaveCSS("box-shadow", `${V138.line} 0px 0px 0px 1px`);
    await expect(invalid.locator('[role="alert"]')).toHaveText("× Enter #rrggbb or #rrggbbaa.");
    await expect(invalid.locator('[role="alert"]')).toHaveCSS("color", V138.danger);

    // Disabled state: 38% opacity on box and swatches, borderless box, disabled-border open button, unchanged under hover.
    const disabled = root.locator('#cf-disabled [data-j3-cmp="J3ColorField"]');
    const dBox = disabled.locator(".j3-text-field-box");
    const dOpen = disabled.locator("button.j3-color-field-open");
    const dSwatch = disabled.locator('[role="radio"]').nth(0);
    const dBoxBefore = await styleOf(dBox, ["opacity", "border-top-width", "background-color"]);
    expect(dBoxBefore).toEqual({ opacity: "0.38", "border-top-width": "0px", "background-color": V138.canvas });
    expect(await styleOf(dOpen, ["opacity", "border-top-width", "border-top-color", "color"])).toEqual({
      opacity: "0.38",
      "border-top-width": "1px",
      "border-top-color": V138.disabledBorder,
      color: V138.text,
    });
    expect(await styleOf(dSwatch, ["opacity"])).toEqual({ opacity: "0.38" });
    await dBox.hover({ force: true });
    expect(await styleOf(dBox, ["opacity", "border-top-width", "background-color"])).toEqual(dBoxBefore);

    // Readonly keeps muted text in input and disables open button.
    const readonly = root.locator('#cf-readonly [data-j3-cmp="J3ColorField"]');
    await expect(readonly.locator(".j3-text-field-input")).toHaveCSS("color", V138.muted);
    await expect(readonly.locator("button.j3-color-field-open")).toBeDisabled();

    // Swatches-only omits text field and renders only the radiogroup.
    const swatchesOnly = root.locator('#cf-swatches-only [data-j3-cmp="J3ColorField"]');
    await expect(swatchesOnly.locator(".j3-text-field")).toHaveCount(0);
    await expect(swatchesOnly.locator('[role="radio"]')).toHaveCount(6);
  },
);

test(
  "J3ColorField keyboard journeys: hex typing, swatch radiogroup arrows/Home/End, popover SV/Hue/Opacity, Escape drag restore and focus return",
  verification({
    component: "j3colorfield",
    category: "keyboard",
    states: ["focus-visible", "open", "invalid", "dragging"],
    variants: ["default", "opacity", "in-field"],
    note: "Chromium keyboard and pointer journeys: Tab focus rings on input box (active red frame), open-picker button (-1 px ring), and swatch radiogroup (-3 px ring); invalid hex keeping last valid model; swatch Arrow/Home/End navigation; popover open, SV pad Arrow/Shift+Arrow and pointer drag with Escape restore, Hue and Opacity ranges producing #rrggbbaa, popover Escape focus return, and J3Field/J3Fieldset wiring without duplicate IDs. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const input = root.locator("#cf-rest .j3-text-field-input");
    const box = root.locator("#cf-rest .j3-text-field-box");
    const openBtn = root.locator("#cf-rest button.j3-color-field-open");
    const swatches = root.locator('#cf-rest [role="radio"]');

    // Tab order & focus indicators: input (red frame), openBtn (-1 px focus ring), swatch (-3 px focus ring).
    await root.locator("#before-cf").focus();
    await page.keyboard.press("Tab");
    await expect(input).toBeFocused();
    await expect(box).toHaveCSS("border-top-color", V138.active);

    await page.keyboard.press("Tab");
    await expect(openBtn).toBeFocused();
    expect(await styleOf(openBtn, ["outline-width", "outline-style", "outline-color", "outline-offset"])).toEqual({
      "outline-width": "1px",
      "outline-style": "solid",
      "outline-color": V138.focus,
      "outline-offset": "-1px",
    });

    await page.keyboard.press("Tab");
    await expect(swatches.nth(0)).toBeFocused();
    await expect.poll(() => styleOf(swatches.nth(0), ["outline-width", "outline-style", "outline-color", "outline-offset"])).toEqual({
      "outline-width": "1px",
      "outline-style": "solid",
      "outline-color": V138.focus,
      "outline-offset": "-3px",
    });

    // Swatch radiogroup ArrowRight, End, Home
    await page.keyboard.press("ArrowRight");
    await expect(swatches.nth(1)).toBeFocused();
    await expect(root.locator("#cf-rest-out")).toHaveText("#ffa2a7");
    await page.keyboard.press("End");
    await expect(swatches.nth(5)).toBeFocused();
    await expect(root.locator("#cf-rest-out")).toHaveText("#000000");
    await page.keyboard.press("Home");
    await expect(swatches.nth(0)).toBeFocused();
    await expect(root.locator("#cf-rest-out")).toHaveText("#f73f35");

    // Typing invalid hex keeps invalid text in input and preserves last valid model
    await input.fill("#123");
    await expect(input).toHaveValue("#123");
    await expect(root.locator("#cf-rest-out")).toHaveText("#f73f35");
    await expect(root.locator('#cf-rest [role="alert"]')).toHaveText("× Enter #rrggbb or #rrggbbaa.");
    await input.fill("#82d9a0");
    await expect(root.locator("#cf-rest-out")).toHaveText("#82d9a0");
    await expect(root.locator('#cf-rest [role="alert"]')).toHaveCount(0);

    // Open opacity colour picker popover via keyboard
    const opOpen = root.locator("#cf-opacity button.j3-color-field-open");
    await opOpen.focus();
    await page.keyboard.press("Enter");
    const picker = root.locator("#cf-opacity .j3-color-field-picker");
    await expect(picker).toBeVisible();

    // SV pad keyboard Shift+ArrowLeft emits #rrggbbaa
    const sv = picker.locator(".j3-color-field-sv");
    await sv.focus();
    await page.keyboard.press("Shift+ArrowLeft");
    const afterKey = await root.locator("#cf-opacity-out").textContent();
    expect(afterKey).toMatch(/^#[0-9a-f]{8}$/);

    // SV pad pointer drag + Escape restores pre-drag colour without closing popover
    const svBox = await sv.boundingBox();
    await page.mouse.move(svBox.x + svBox.width * 0.25, svBox.y + svBox.height * 0.75);
    await page.mouse.down();
    const duringDrag = await root.locator("#cf-opacity-out").textContent();
    expect(duringDrag).not.toBe(afterKey);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expect(root.locator("#cf-opacity-out")).toHaveText(afterKey);
    await expect(picker).toBeVisible();

    // Drag and commit on mouseup
    await page.mouse.move(svBox.x + svBox.width * 0.5, svBox.y + svBox.height * 0.5);
    await page.mouse.down();
    await page.mouse.up();
    const afterCommit = await root.locator("#cf-opacity-out").textContent();
    expect(afterCommit).not.toBe(afterKey);

    // Hue and Opacity sliders inside popover adjust the colour
    const hueSlider = picker.locator('.j3-range [role="slider"]').nth(0);
    const opSlider = picker.locator('.j3-range [role="slider"]').nth(1);
    await hueSlider.focus();
    await page.keyboard.press("Shift+ArrowRight");
    await opSlider.focus();
    await page.keyboard.press("Shift+ArrowLeft");
    const afterSliders = await root.locator("#cf-opacity-out").textContent();
    expect(afterSliders).toMatch(/^#[0-9a-f]{6}e6$/);

    // Escape closes popover and returns focus to open-picker button
    await page.keyboard.press("Escape");
    await expect(picker).toBeHidden();
    await expect(opOpen).toBeFocused();

    // J3Field wiring: clicking J3Field label focuses outer hex input; opening popover keeps IDs unique
    await root.locator("#cf-field label.j3-field-label").click();
    const fieldInput = root.locator("#cf-field .j3-color-field-field .j3-text-field-input");
    await expect(fieldInput).toBeFocused();
    await root.locator("#cf-field button.j3-color-field-open").click();
    await expect(root.locator("#cf-field .j3-color-field-picker")).toBeVisible();
    const dupes = await page.evaluate(() => {
      const ids = [...document.querySelectorAll("#cf-field [id]")].map((el) => el.id);
      return ids.length - new Set(ids).size;
    });
    expect(dupes).toBe(0);
    await page.keyboard.press("Escape");

    // Disabled J3Fieldset disables all controls
    await expect(root.locator("#cf-fieldset .j3-text-field-input")).toBeDisabled();
    await expect(root.locator("#cf-fieldset button.j3-color-field-open")).toBeDisabled();
    await expect(root.locator('#cf-fieldset [role="radio"]').first()).toBeDisabled();
  },
);

test(
  "J3ColorField passes axe-core and reflows at 412 px and 200% text scale",
  verification({
    component: "j3colorfield",
    category: "axe",
    states: ["rest", "invalid", "disabled", "readonly", "open"],
    variants: ["default", "opacity", "swatches-only", "in-field", "412px", "text-scale-2x"],
    note: "Automated Chromium axe-core scan across all J3ColorField states including open popover, plus 412 px viewport reflow and 200% root text scaling with zero horizontal overflow. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const axeClosed = await new AxeBuilder({ page }).include("#color-fields").analyze();
    expect(axeClosed.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.html) }))).toEqual([]);

    await root.locator("#cf-rest button.j3-color-field-open").click();
    await expect(root.locator("#cf-rest .j3-color-field-picker")).toBeVisible();
    const axeOpen = await new AxeBuilder({ page }).include("#color-fields").analyze();
    expect(axeOpen.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.html) }))).toEqual([]);
    await page.keyboard.press("Escape");

    await page.setViewportSize({ width: 412, height: 800 });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "32px";
    });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const swatchBox = await root.locator('#cf-rest [role="radio"]').first().boundingBox();
    expect(swatchBox.width).toBe(24);
    expect(swatchBox.height).toBe(24);
  },
);
