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
    note: "Chromium computed styles and geometry for J3ColorField (C1 row 22, #1137 compact 24 px fields): 220 px max width, 24 px input box with 16 px preview chip and 24 × 22 px open-picker button, 24 px solid swatches with 1 px dark ring and 2 px heading selection ring, invalid active-red border with × danger alert, disabled 38% look unchanged under hover, readonly muted input, and swatchesOnly layout. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const cf = root.locator('#cf-rest [data-j3-cmp="J3ColorField"]');
    const box = cf.locator(".j3-text-field-box");
    const preview = cf.locator(".j3-color-field-preview");
    const openBtn = cf.locator("button.j3-color-field-open");
    const swatches = cf.locator('[role="radio"]');

    expect((await cf.boundingBox()).width).toBe(220);
    expect((await box.boundingBox()).height).toBe(24);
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
    expect(openRect.width).toBe(24);
    expect(openRect.height).toBe(22);
    expect(await styleOf(openBtn, ["color", "border-top-width", "background-color"])).toEqual({
      color: V138.bright,
      "border-top-width": "0px",
      "background-color": V138.clear,
    });
    // Picker trigger SVG uses v5 icon (#f4eeee) even when J3Button wraps slot content in .j3-button-label (a5.3)
    await expect(openBtn.locator("svg")).toHaveCSS("color", V138.text);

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
    variants: ["default", "opacity", "in-field", "swatches-only"],
    note: "Chromium keyboard, pointer and form journeys: Tab focus rings on input box (active red frame), open-picker button (-1 px ring), and swatch radiogroup (-3 px ring); invalid hex keeping last valid model; swatch Arrow/Home/End navigation; popover open, SV pad Arrow/Shift+Arrow and pointer drag with Escape restore, Hue and Opacity ranges producing #rrggbbaa, popover Escape focus return, real reset-button click with form- and window-level cancellation, passive checkValidity() focus preservation, swatches-only invalid submit focus routing to first visible radio, and J3Field/J3Fieldset wiring without duplicate IDs. No manual screen reader claim.",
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
    // Selected focused swatch keeps a high-contrast dark backing inside the swatch and preserves the outer heading ring
    const focusedSwatchShadow = await swatches.nth(0).evaluate((el) => getComputedStyle(el).boxShadow);
    expect(focusedSwatchShadow).toContain("inset");
    expect(focusedSwatchShadow).toContain(V138.canvas);
    expect(focusedSwatchShadow).toContain(V138.heading);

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

    // Open opacity colour picker popover via keyboard: focus lands on SV pad, then Tab walks SV -> Hue -> Opacity -> Hex
    const opOpen = root.locator("#cf-opacity button.j3-color-field-open");
    await opOpen.focus();
    await page.keyboard.press("Enter");
    const picker = root.locator("#cf-opacity .j3-color-field-picker");
    await expect(picker).toBeVisible();
    const sv = picker.locator(".j3-color-field-sv");
    const hueSlider = picker.locator('.j3-range [role="slider"]').nth(0);
    const opSlider = picker.locator('.j3-range [role="slider"]').nth(1);
    const popoverHex = picker.locator(".j3-color-field-popover-hex .j3-text-field-input");
    await expect(sv).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(hueSlider).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(opSlider).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(popoverHex).toBeFocused();

    // SV pad keyboard 1% (ArrowLeft) and 10% (Shift+ArrowLeft) emit #rrggbbaa and step saturation exactly
    await sv.focus();
    const initialSat = Number(await sv.getAttribute("aria-valuenow"));
    await page.keyboard.press("ArrowLeft");
    expect(Number(await sv.getAttribute("aria-valuenow"))).toBe(initialSat - 1);
    await page.keyboard.press("Shift+ArrowLeft");
    expect(Number(await sv.getAttribute("aria-valuenow"))).toBe(initialSat - 11);
    const afterKey = await root.locator("#cf-opacity-out").textContent();
    expect(afterKey).toMatch(/^#[0-9a-f]{8}$/);

    // SV pad pointer drag (down -> move -> Escape) tracks pointermove and restores pre-drag colour without closing popover
    const svBox = await sv.boundingBox();
    await page.mouse.move(svBox.x + svBox.width * 0.25, svBox.y + svBox.height * 0.75);
    await page.mouse.down();
    const afterDown = await root.locator("#cf-opacity-out").textContent();
    expect(afterDown).not.toBe(afterKey);
    await page.mouse.move(svBox.x + svBox.width * 0.85, svBox.y + svBox.height * 0.2);
    const afterMove = await root.locator("#cf-opacity-out").textContent();
    expect(afterMove).not.toBe(afterDown);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expect(root.locator("#cf-opacity-out")).toHaveText(afterKey);
    await expect(picker).toBeVisible();

    // Drag (down -> move -> up) commits the moved position
    await page.mouse.move(svBox.x + svBox.width * 0.3, svBox.y + svBox.height * 0.65);
    await page.mouse.down();
    const afterDownCommit = await root.locator("#cf-opacity-out").textContent();
    await page.mouse.move(svBox.x + svBox.width * 0.75, svBox.y + svBox.height * 0.25);
    const afterMoveCommit = await root.locator("#cf-opacity-out").textContent();
    expect(afterMoveCommit).not.toBe(afterDownCommit);
    await page.mouse.up();
    await expect(root.locator("#cf-opacity-out")).toHaveText(afterMoveCommit);

    // Hue and Opacity sliders inside popover adjust the colour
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

    // Native form submission and constraint validation in normal mode and swatchesOnly mode
    const formInput = root.locator("#cf-form .j3-text-field-input");
    await formInput.fill("#123");
    await root.locator("#cf-form-submit").click();
    await expect(root.locator("#cf-form-out")).toHaveText("");
    await formInput.fill("#82d9a0");
    await root.locator("#cf-form-submit").click();
    await expect(root.locator("#cf-form-out")).toHaveText("#82d9a0");

    // Real click on native <button type="reset"> honours both form- and window-level preventDefault() (a6.1)
    await page.evaluate(() => {
      const form = document.getElementById("cf-form");
      const stopForm = (e) => e.preventDefault();
      form.__j3StopForm = stopForm;
      form.addEventListener("reset", stopForm);
    });
    await root.locator("#cf-form-reset").click();
    await expect(formInput).toHaveValue("#82d9a0");
    await page.evaluate(() => {
      const form = document.getElementById("cf-form");
      form.removeEventListener("reset", form.__j3StopForm);
      const stopWin = (e) => e.preventDefault();
      window.__j3StopWin = stopWin;
      window.addEventListener("reset", stopWin);
    });
    await root.locator("#cf-form-reset").click();
    await expect(formInput).toHaveValue("#82d9a0");
    await page.evaluate(() => {
      window.removeEventListener("reset", window.__j3StopWin);
    });
    await root.locator("#cf-form-reset").click();
    await expect(formInput).toHaveValue("#f73f35");
    await root.locator("#cf-form-submit").click();
    await expect(root.locator("#cf-form-out")).toHaveText("#f73f35");

    // Swatches-only form: unset required model starts with no radio checked, passive checkValidity preserves focus, and invalid submit focuses a visible radio
    const swFormRadios = root.locator('#cf-swatches-form [role="radio"]');
    for (let i = 0; i < 6; i++) {
      await expect(swFormRadios.nth(i)).toHaveAttribute("aria-checked", "false");
    }
    await root.locator("#before-cf").focus();
    const passiveValid = await page.evaluate(() => document.getElementById("cf-swatches-form").checkValidity());
    expect(passiveValid).toBe(false);
    await expect(root.locator("#before-cf")).toBeFocused();
    await root.locator("#cf-swatches-form-submit").click();
    await expect(root.locator("#cf-swatches-form-out")).toHaveText("");
    await expect(swFormRadios.nth(0)).toBeFocused();
    await swFormRadios.nth(1).click();
    await root.locator("#cf-swatches-form-submit").click();
    await expect(root.locator("#cf-swatches-form-out")).toHaveText("#ffa2a7");

    // Forced-colors mode: focused AND selected swatch (#82d9a0 at index 2) outline matches system Highlight (not theme red)
    await page.emulateMedia({ forcedColors: "active" });
    const systemHighlight = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.outline = "1px solid Highlight";
      document.body.appendChild(probe);
      const color = getComputedStyle(probe).outlineColor;
      probe.remove();
      return color;
    });
    await root.locator("#before-cf").focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(swatches.nth(2)).toBeFocused();
    await expect(swatches.nth(2)).toHaveAttribute("aria-checked", "true");
    await expect
      .poll(() => styleOf(swatches.nth(2), ["outline-width", "outline-style", "outline-color", "outline-offset"]))
      .toEqual({
        "outline-width": "1px",
        "outline-style": "solid",
        "outline-color": systemHighlight,
        "outline-offset": "-3px",
      });
    expect(systemHighlight).not.toBe(V138.focus);
    await page.emulateMedia({ forcedColors: "none" });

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

test(
  "J3ColorField open picker (A97 tool limit #451) matches measured v1.38 computed styles; swatchesOnly uses measured roles only (A47.2)",
  verification({
    component: "j3colorfield",
    category: "appearance",
    states: ["open", "rest"],
    variants: ["default", "opacity", "swatches-only"],
    note: "Analyst A97: (1) Open picker popover (SV pad, thumb, hint, Hue, Opacity, picker Hex) is reported apart as 'not compared yet: tool limit (#451)' and verified against values measured in Chromium (1440x900, getComputedStyle + getBoundingClientRect) on pinned docs-site-v1.38.html (sha256 84219155..., #j3colorfield, lines 748, 1237, 1404-1407, 1555-1557, 4841) after clicking .j3-open-picker; #451 reruns it. (2) swatchesOnly and closed-field #rrggbbaa output have 'no v1.38 reference' (A47.2, inventory C1 row 22 and exports/ui/contracts/j3colorfield.json) and reuse only approved v5 roles and sizes measured on #j3colorfield. No manual screen reader claim.",
  }),
  async ({ page }, testInfo) => {
    const root = await fixture(page);

    // Open #cf-opacity (initial #f73f35, matching v1.38 Default state whose opened picker renders SV, hint, Hue, Opacity (%) and Hex).
    await root.locator("#cf-opacity button.j3-color-field-open").click();
    const panel = root.locator("#cf-opacity .j3-popover-panel");
    const picker = panel.locator(".j3-color-field-picker");
    await expect(picker).toBeVisible();

    // v1.38 .j3-fly.j3-pop-body:has(.j3-color-picker) (line 1555; measured in Chromium on #j3colorfield)
    expect((await panel.boundingBox()).width).toBe(272);
    expect(
      await styleOf(panel, [
        "padding-top",
        "padding-right",
        "padding-bottom",
        "padding-left",
        "background-color",
        "border-top-width",
        "border-top-color",
        "border-radius",
        "box-shadow",
      ]),
    ).toEqual({
      "padding-top": "12px",
      "padding-right": "12px",
      "padding-bottom": "12px",
      "padding-left": "12px",
      "background-color": V138.canvas,
      "border-top-width": "1px",
      "border-top-color": V138.control,
      "border-radius": "0px",
      "box-shadow": "none",
    });

    // v1.38 .j3-color-picker (lines 1404, 1556; measured in Chromium on #j3colorfield)
    expect(await styleOf(picker, ["display", "row-gap", "padding-top", "font-size"])).toEqual({
      display: "grid",
      "row-gap": "8px",
      "padding-top": "0px",
      "font-size": "12px",
    });

    // v1.38 .j3-sv (lines 1405, 4841; measured in Chromium on #j3colorfield for #f73f35)
    const sv = picker.locator(".j3-color-field-sv");
    expect((await sv.boundingBox()).height).toBe(120);
    expect(await styleOf(sv, ["height", "cursor", "touch-action", "background-image", "background-color"])).toEqual({
      height: "120px",
      cursor: "crosshair",
      "touch-action": "none",
      "background-image":
        "linear-gradient(rgba(0, 0, 0, 0), rgb(0, 0, 0)), linear-gradient(90deg, rgb(255, 255, 255), rgba(0, 0, 0, 0))",
      "background-color": "rgb(255, 13, 0)",
    });

    // v1.38 .j3-sv i thumb (lines 1406, 1557; measured in Chromium on #j3colorfield)
    const thumb = sv.locator(".j3-color-field-sv-thumb");
    const thumbRect = await thumb.boundingBox();
    expect(thumbRect.width).toBe(10);
    expect(thumbRect.height).toBe(10);
    expect(
      await styleOf(thumb, ["border-radius", "border-top-width", "border-top-color", "outline-width", "outline-color"]),
    ).toEqual({
      "border-radius": "50%",
      "border-top-width": "2px",
      "border-top-color": "rgb(255, 255, 255)",
      "outline-width": "1px",
      "outline-color": V138.canvas,
    });

    // v1.38 <small> SV hint (measured in Chromium on #j3colorfield open picker)
    const hint = picker.locator(".j3-color-field-hint");
    await expect(hint).toHaveText("← → Saturation · ↑ ↓ Value");
    expect(await styleOf(hint, ["font-size", "line-height", "color"])).toEqual({
      "font-size": "11px",
      "line-height": "16px",
      color: V138.text,
    });

    // v1.38 .j3-color-picker .j3-range (line 1407; both Hue and Opacity (%) rendered in v1.38 open picker;
    // at <= 400 px viewports j3range.css enables flex-wrap so "Hue" stays 24 px while "Opacity (%)" wraps to 46 px)
    const ranges = picker.locator(".j3-range");
    await expect(ranges).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      expect((await ranges.nth(i).locator(".j3-range-track").boundingBox()).height).toBe(24);
      const expectedHeight = testInfo.project.name === "narrow" && i === 1 ? 46 : 24;
      expect((await ranges.nth(i).boundingBox()).height).toBe(expectedHeight);
      expect(await styleOf(ranges.nth(i), ["font-size", "line-height", "color"])).toEqual({
        "font-size": "12px",
        "line-height": "18px",
        color: V138.text,
      });
    }

    // v1.38 .j3-color .field .input-box inside open picker (lines 748, 1237; measured unfocused rest border)
    const hexBox = picker.locator(".j3-color-field-popover-hex .j3-text-field-box");
    expect((await hexBox.boundingBox()).height).toBe(22);
    expect(
      await styleOf(hexBox, [
        "height",
        "padding-left",
        "padding-right",
        "border-top-width",
        "border-top-color",
        "background-color",
        "line-height",
      ]),
    ).toEqual({
      height: "22px",
      "padding-left": "6px",
      "padding-right": "6px",
      "border-top-width": "1px",
      "border-top-color": V138.edge,
      "background-color": V138.canvas,
      "line-height": "18px",
    });
    await page.keyboard.press("Escape");

    // swatchesOnly (A47.2: no v1.38 reference on #j3colorfield; inventory C1 row 22 and exports/ui/contracts/j3colorfield.json):
    // reuses only the approved v5 roles and sizes measured on #j3colorfield (24 px swatches, 8 px gap, 2 px heading ring, 1 px line dark ring).
    const swGroup = root.locator('#cf-swatches-only [role="radiogroup"]');
    expect(await styleOf(swGroup, ["display", "flex-wrap", "row-gap", "column-gap"])).toEqual({
      display: "flex",
      "flex-wrap": "wrap",
      "row-gap": "8px",
      "column-gap": "8px",
    });
    const swChecked = root.locator('#cf-swatches-only [role="radio"]').nth(3);
    const swDark = root.locator('#cf-swatches-only [role="radio"]').nth(5);
    expect(await swChecked.boundingBox()).toMatchObject({ width: 24, height: 24 });
    expect(await styleOf(swChecked, ["outline-width", "outline-style", "outline-color", "outline-offset"])).toEqual({
      "outline-width": "2px",
      "outline-style": "solid",
      "outline-color": V138.heading,
      "outline-offset": "2px",
    });
    expect(await styleOf(swDark, ["box-shadow"])).toEqual({
      "box-shadow": `${V138.line} 0px 0px 0px 1px`,
    });
  },
);
