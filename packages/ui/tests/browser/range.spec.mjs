import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38 final cascade values for J3Range (C1 row 23, A15 / A14 / A16 / A18 B2).
const V138 = {
  text: "rgb(233, 148, 153)", // --color-v5-text
  heading: "rgb(244, 238, 238)", // --color-v5-heading
  bright: "rgb(255, 162, 167)", // --color-v5-bright
  control: "rgb(200, 26, 26)", // --color-v5-control
  active: "rgb(229, 57, 53)", // --color-v5-active
  accent: "rgb(247, 63, 53)", // --color-v5-accent
  focus: "rgb(229, 57, 53)", // --color-v5-focus
  danger: "rgb(240, 113, 120)", // --color-v5-danger
  canvas: "rgb(0, 0, 0)", // --color-v5-canvas
  none: "rgba(0, 0, 0, 0)",
};

const mountFixture = async (page) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/range.ts").then(() => undefined));
  const root = page.locator("#ranges");
  await expect(root.locator('.rg-default [role="slider"]')).toBeVisible();
  return root;
};

const measureRange = (locator) =>
  locator.evaluate((el) => {
    const read = (node, pseudo = null) => {
      if (!node) return null;
      const s = getComputedStyle(node, pseudo);
      const r = pseudo ? null : node.getBoundingClientRect();
      return {
        width: r?.width ?? parseFloat(s.width),
        height: r?.height ?? parseFloat(s.height),
        display: s.display,
        gap: s.columnGap,
        color: s.color,
        background: s.backgroundColor,
        opacity: s.opacity,
        cursor: s.cursor,
        touchAction: s.touchAction,
        fontSize: s.fontSize,
        lineHeight: s.lineHeight,
        fontWeight: s.fontWeight,
        numeric: s.fontVariantNumeric,
        border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`,
        radius: s.borderTopLeftRadius,
        outlineStyle: s.outlineStyle,
        outlineWidth: s.outlineWidth,
        outlineColor: s.outlineColor,
        outlineOffset: s.outlineOffset,
        focusVisible: pseudo ? false : node.matches(":focus-visible"),
      };
    };
    const track = el.querySelector(".j3-range-track");
    return {
      root: read(el),
      label: read(el.querySelector(".j3-range-name")),
      track: read(track),
      rail: read(track, "::before"),
      fill: read(el.querySelector(".j3-range-fill")),
      thumb: read(el.querySelector('[role="slider"]')),
      output: read(el.querySelector("output")),
      error: read(el.querySelector('[role="alert"]')),
    };
  });

test("J3Range Default, Disabled (38%), Read-only and Invalid match v1.38 computed styles and keep disabled look under pointer", verification({
  component: "j3range",
  category: "appearance",
  states: ["rest", "disabled", "readonly", "invalid"],
  variants: ["default"],
  note: "Chromium computed style and geometry checks for J3Range (C1 row 23) under reduced motion, including A18 B2 disabled hover stability. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await mountFixture(page);
  const rest = await measureRange(root.locator(".rg-default"));
  expect(rest.root).toMatchObject({
    height: 24,
    display: "inline-flex",
    gap: "8px",
    color: V138.text,
    background: V138.none,
    opacity: "1",
    fontSize: "12px",
    lineHeight: "18px",
    fontWeight: "400",
  });
  expect(rest.track).toMatchObject({ width: 148, height: 24, cursor: "pointer", touchAction: "pan-y pinch-zoom" });
  expect(rest.rail).toMatchObject({
    height: 6,
    background: V138.canvas,
    border: `1px solid ${V138.control}`,
    radius: "3px",
  });
  expect(rest.fill).toMatchObject({ height: 4, background: V138.control, radius: "2px" });
  expect(rest.thumb).toMatchObject({
    width: 14,
    height: 14,
    background: V138.bright,
    border: `1px solid ${V138.active}`,
    radius: "50%",
    cursor: "pointer",
    outlineStyle: "none",
  });
  expect(rest.output).toMatchObject({
    color: V138.heading,
    fontSize: "12px",
    lineHeight: "18px",
    numeric: "tabular-nums",
  });

  const disabledLoc = root.locator(".rg-disabled");
  const disabled = await measureRange(disabledLoc);
  expect(disabled.root).toMatchObject({ opacity: "0.38", cursor: "not-allowed", background: V138.none });
  expect(disabled.fill).toMatchObject({ background: V138.accent });
  expect(disabled.thumb).toMatchObject({
    opacity: "1",
    background: V138.bright,
    border: `1px solid ${V138.heading}`,
    cursor: "not-allowed",
  });

  // A18 B2: disabled keeps its look under the pointer.
  await disabledLoc.locator(".j3-range-track").hover({ force: true });
  const disabledHover = await measureRange(disabledLoc);
  expect(disabledHover.root.opacity).toBe("0.38");
  expect(disabledHover.fill.background).toBe(V138.accent);
  expect(disabledHover.thumb.border).toBe(`1px solid ${V138.heading}`);

  const readonly = await measureRange(root.locator(".rg-readonly"));
  expect(readonly.track.cursor).toBe("default");
  expect(readonly.thumb.cursor).toBe("default");

  const invalid = await measureRange(root.locator(".rg-invalid"));
  expect(invalid.error).toMatchObject({ color: V138.danger, fontSize: "11.5px", lineHeight: "18px" });
});

test("J3Range keyboard focus ring vs mouse focus, keyboard steps, pointer drag with Escape cancel, and J3Field wiring", verification({
  component: "j3range",
  category: "keyboard",
  states: ["focus-visible", "focus", "dragging"],
  variants: ["default", "in-field"],
  note: "Chromium verifies 1 px solid focus ring at 1 px offset on Tab only (no mouse ring), arrow/Page/Home/End keyboard steps, pointer drag with Escape restore and commit, and J3Field label association. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await mountFixture(page);
  const slider = root.locator('.rg-default [role="slider"]');
  const output = root.locator(".rg-default output");

  // Keyboard focus via Tab shows 1 px solid v5 focus ring at 1 px offset with transparent border.
  await root.locator(".tab-anchor").focus();
  await page.keyboard.press("Tab");
  await expect(slider).toBeFocused();
  await expect(slider).toHaveCSS("border-top-color", V138.none);
  const focused = await measureRange(root.locator(".rg-default"));
  expect(focused.thumb).toMatchObject({
    focusVisible: true,
    outlineStyle: "solid",
    outlineWidth: "1px",
    outlineColor: V138.focus,
    outlineOffset: "1px",
    border: `1px solid ${V138.none}`,
  });

  // Keyboard journey: ArrowRight (+1 -> 41), PageUp (+10 -> 51), Shift+ArrowLeft (-10 -> 41), End (100), Home (0)
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuenow", "41");
  await expect(slider).toHaveAttribute("aria-valuetext", "41");
  await expect(output).toHaveText("41");

  await page.keyboard.press("PageUp");
  await expect(slider).toHaveAttribute("aria-valuenow", "51");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(slider).toHaveAttribute("aria-valuenow", "41");
  await page.keyboard.press("End");
  await expect(slider).toHaveAttribute("aria-valuenow", "100");
  await page.keyboard.press("Home");
  await expect(slider).toHaveAttribute("aria-valuenow", "0");

  // Direct mouse click on the thumb focuses it with pointer modality (no :focus-visible ring).
  await page.evaluate(() => document.activeElement?.blur());
  await slider.click();
  await expect(slider).toBeFocused();
  const thumbClickStyle = await measureRange(root.locator(".rg-default"));
  expect(thumbClickStyle.thumb.focusVisible).toBe(false);
  expect(thumbClickStyle.thumb.outlineStyle).toBe("none");

  // Mouse click on track focuses thumb with no ring and moves value.
  const track = root.locator(".rg-stepped .j3-range-track");
  const steppedSlider = root.locator('.rg-stepped [role="slider"]');
  const steppedOutput = root.locator(".rg-stepped output");
  const box = await track.boundingBox();
  await page.mouse.move(box.x + box.width * 0.75, box.y + box.height / 2);
  await page.mouse.down();
  await expect(steppedSlider).toHaveAttribute("aria-valuenow", "75");
  await expect(steppedSlider).toHaveAttribute("aria-valuetext", "75%");
  await expect(steppedOutput).toHaveText("75%");
  await expect(steppedSlider).toBeFocused();
  const mouseStyle = await measureRange(root.locator(".rg-stepped"));
  expect(mouseStyle.thumb.outlineStyle).toBe("none");

  // Escape during drag restores 50%.
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(steppedSlider).toHaveAttribute("aria-valuenow", "50");
  await expect(steppedOutput).toHaveText("50%");

  // Drag and commit on mouseup.
  await page.mouse.move(box.x + box.width * 0.25, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
  await page.mouse.up();
  await expect(steppedSlider).toHaveAttribute("aria-valuenow", "80");
  await expect(steppedOutput).toHaveText("80%");

  // J3Field label click focuses the slider handle, drops the duplicate inline label, and exposes required via description (no aria-required).
  const fieldLoc = root.locator(".rg-field");
  await expect(fieldLoc.locator(".j3-range-name")).toHaveCount(0);
  await expect(fieldLoc.locator('[role="slider"]')).not.toHaveAttribute("aria-required");
  await expect(fieldLoc.locator('[role="slider"]')).toHaveAccessibleDescription("0 to 100 %. Required");
  await fieldLoc.locator("label").click();
  await expect(fieldLoc.locator('[role="slider"]')).toBeFocused();
  await expect(fieldLoc.locator('[role="slider"]')).toHaveAttribute("aria-valuetext", "60%");
});

test("J3Range reflows cleanly in a flush 320 px viewport at 200% text with zero endpoint thumb overhang (a4.4)", verification({
  component: "j3range", category: "reflow",
  states: ["rest"], variants: ["reflow-320-200pct"],
  note: "Chromium at 320 px viewport and 200% root font size: verifies long grouped readouts wrap inside the flush 320 px host and 14 px handles at 0% and 100% stay inside [0, 320] with zero horizontal overflow. No manual screen reader claim.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const root = await mountFixture(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
    const sec = document.getElementById("ranges");
    if (sec) { sec.style.width = "320px"; sec.style.padding = "0"; }
  });
  const check = await root.locator(".rg-reflow-host").evaluate(host => {
    const hRect = host.getBoundingClientRect();
    const thumbs = [...host.querySelectorAll('[role="slider"]')].map(t => t.getBoundingClientRect());
    return {
      hostWidth: hRect.width,
      overflowX: host.scrollWidth > host.clientWidth,
      leftOverflow: thumbs.some(r => r.left < hRect.left - 0.1),
      rightOverflow: thumbs.some(r => r.right > hRect.right + 0.1),
    };
  });
  expect(check).toEqual({ hostWidth: 320, overflowX: false, leftOverflow: false, rightOverflow: false });
});
