import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38 final cascade values for J3RangeSlider (C1 row 24, A15 / A14 / A16 / A18 B2).
const V138 = {
  text: "rgb(233, 148, 153)", // --color-v5-text
  heading: "rgb(244, 238, 238)", // --color-v5-heading
  bright: "rgb(255, 162, 167)", // --color-v5-bright
  control: "rgb(200, 26, 26)", // --color-v5-control
  active: "rgb(229, 57, 53)", // --color-v5-active
  accent: "rgb(247, 63, 53)", // --color-v5-accent
  focus: "rgb(229, 57, 53)", // --color-v5-focus
  canvas: "rgb(0, 0, 0)", // --color-v5-canvas
  none: "rgba(0, 0, 0, 0)",
};

const mountFixture = async (page) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/range-slider.ts").then(() => undefined));
  const root = page.locator("#range-sliders");
  await expect(root.locator('.rs-default [role="slider"]').first()).toBeVisible();
  return root;
};

const measureSlider = (locator) =>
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
        zIndex: s.zIndex,
        focusVisible: pseudo ? false : node.matches(":focus-visible"),
      };
    };
    const track = el.querySelector(".j3-range-slider-track");
    const [minThumb, maxThumb] = el.querySelectorAll('[role="slider"]');
    return {
      root: read(el),
      label: read(el.querySelector(".j3-range-slider-name")),
      track: read(track),
      rail: read(track, "::before"),
      fill: read(el.querySelector(".j3-range-slider-fill")),
      minThumb: read(minThumb),
      maxThumb: read(maxThumb),
      output: read(el.querySelector("output")),
    };
  });

test("J3RangeSlider Rest and Disabled match v1.38 computed styles and keep disabled look under pointer", verification({
  component: "j3rangeslider",
  category: "appearance",
  states: ["rest", "disabled"],
  variants: ["default"],
  note: "Chromium computed style and geometry checks for J3RangeSlider (C1 row 24) under reduced motion, including A18 B2 disabled hover stability. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await mountFixture(page);
  const rest = await measureSlider(root.locator(".rs-default"));
  expect(rest.root).toMatchObject({
    height: 24,
    display: "inline-flex",
    gap: "8px",
    color: V138.text,
    background: V138.none,
    opacity: "1",
    fontSize: "12px",
    lineHeight: "18px",
  });
  expect(rest.track).toMatchObject({ width: 148, height: 24, cursor: "pointer", touchAction: "pan-y pinch-zoom" });
  expect(rest.rail).toMatchObject({
    height: 6,
    background: V138.canvas,
    border: `1px solid ${V138.control}`,
    radius: "3px",
  });
  expect(rest.fill).toMatchObject({ height: 4, background: V138.control, radius: "2px" });
  for (const thumb of [rest.minThumb, rest.maxThumb]) {
    expect(thumb).toMatchObject({
      width: 14,
      height: 14,
      background: V138.bright,
      border: `1px solid ${V138.active}`,
      radius: "50%",
      cursor: "pointer",
      outlineStyle: "none",
    });
  }
  expect(rest.output).toMatchObject({
    color: V138.heading,
    fontSize: "12px",
    lineHeight: "18px",
    numeric: "tabular-nums",
  });

  const disabledLoc = root.locator(".rs-disabled");
  const disabled = await measureSlider(disabledLoc);
  expect(disabled.root).toMatchObject({ opacity: "0.38", cursor: "not-allowed", background: V138.none });
  expect(disabled.fill).toMatchObject({ background: V138.accent });
  for (const thumb of [disabled.minThumb, disabled.maxThumb]) {
    expect(thumb).toMatchObject({
      opacity: "1",
      background: V138.bright,
      border: `1px solid ${V138.heading}`,
      cursor: "not-allowed",
    });
  }

  // A18 B2: disabled keeps its look under the pointer.
  await disabledLoc.locator(".j3-range-slider-track").hover({ force: true });
  const disabledHover = await measureSlider(disabledLoc);
  expect(disabledHover.root.opacity).toBe("0.38");
  expect(disabledHover.fill.background).toBe(V138.accent);
  expect(disabledHover.minThumb.border).toBe(`1px solid ${V138.heading}`);
});

test("J3RangeSlider dual-handle Tab ring, non-crossing bounds, pointer drag with Escape cancel, and J3Field accessible names", verification({
  component: "j3rangeslider",
  category: "keyboard",
  states: ["focus-visible", "focus", "dragging"],
  variants: ["default", "in-field"],
  note: "Chromium verifies both handles take Tab with 1 px solid focus rings at 1 px offset (no mouse ring), handles meet without crossing, track click moves the nearer handle, Escape restores pre-drag interval, and J3Field names both handles. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await mountFixture(page);
  const low = root.locator(".rs-default .j3-range-slider-thumb--min");
  const high = root.locator(".rs-default .j3-range-slider-thumb--max");
  const output = root.locator(".rs-default output");

  await expect(low).toHaveAccessibleName("Reply delay (s) minimum");
  await expect(high).toHaveAccessibleName("Reply delay (s) maximum");

  // Tab visits lower handle, then upper handle, each with 1 px solid v5 focus ring at 1 px offset.
  await root.locator(".tab-anchor").focus();
  await page.keyboard.press("Tab");
  await expect(low).toBeFocused();
  await expect(low).toHaveCSS("border-top-color", V138.none);
  let state = await measureSlider(root.locator(".rs-default"));
  expect(state.minThumb).toMatchObject({
    focusVisible: true,
    outlineStyle: "solid",
    outlineWidth: "1px",
    outlineColor: V138.focus,
    outlineOffset: "1px",
    border: `1px solid ${V138.none}`,
    zIndex: "3",
  });
  expect(state.maxThumb.zIndex).toBe("2");

  // End on lower handle meets upper handle at 45 without crossing.
  await page.keyboard.press("End");
  await expect(low).toHaveAttribute("aria-valuenow", "45");
  await expect(output).toHaveText("45–45");
  await page.keyboard.press("ArrowRight");
  await expect(low).toHaveAttribute("aria-valuenow", "45");

  // Tab moves to upper handle; PageUp moves it to 55.
  await page.keyboard.press("Tab");
  await expect(high).toBeFocused();
  state = await measureSlider(root.locator(".rs-default"));
  expect(state.maxThumb).toMatchObject({
    focusVisible: true,
    outlineStyle: "solid",
    outlineWidth: "1px",
    outlineColor: V138.focus,
    outlineOffset: "1px",
    zIndex: "3",
  });
  expect(state.minThumb.zIndex).toBe("2");
  await page.keyboard.press("PageUp");
  await expect(high).toHaveAttribute("aria-valuenow", "55");
  await expect(output).toHaveText("45–55");

  // Direct mouse click on a thumb focuses it with pointer modality (no :focus-visible ring).
  await page.evaluate(() => document.activeElement?.blur());
  await high.click();
  await expect(high).toBeFocused();
  const thumbClickState = await measureSlider(root.locator(".rs-default"));
  expect(thumbClickState.maxThumb.focusVisible).toBe(false);
  expect(thumbClickState.maxThumb.outlineStyle).toBe("none");

  // Pointer drag on stepped slider [20, 80]: click near upper handle (70%) moves high, no ring, Escape restores [20, 80].
  const track = root.locator(".rs-stepped .j3-range-slider-track");
  const steppedOutput = root.locator(".rs-stepped output");
  const box = await track.boundingBox();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2);
  await page.mouse.down();
  await expect(steppedOutput).toHaveText("20–70 s");
  await expect(root.locator(".rs-stepped .j3-range-slider-thumb--max")).toBeFocused();
  const mouseState = await measureSlider(root.locator(".rs-stepped"));
  expect(mouseState.maxThumb.outlineStyle).toBe("none");

  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(steppedOutput).toHaveText("20–80 s");

  // Drag lower handle toward 35 and commit on mouseup.
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.35, box.y + box.height / 2);
  await page.mouse.up();
  await expect(steppedOutput).toHaveText("35–80 s");

  // J3Field accessible names combine field label + minimum/maximum, exposes required via description (no aria-required), and clicking label focuses low handle.
  const fieldLoc = root.locator(".rs-field");
  await expect(fieldLoc.locator(".j3-range-slider-name")).toHaveCount(0);
  await expect(fieldLoc.locator(".j3-range-slider-thumb--min")).toHaveAccessibleName("Working window minimum");
  await expect(fieldLoc.locator(".j3-range-slider-thumb--max")).toHaveAccessibleName("Working window maximum");
  await expect(fieldLoc.locator(".j3-range-slider-thumb--min")).not.toHaveAttribute("aria-required");
  await expect(fieldLoc.locator(".j3-range-slider-thumb--max")).not.toHaveAttribute("aria-required");
  await expect(fieldLoc.locator(".j3-range-slider-thumb--min")).toHaveAccessibleDescription("Bounds in seconds. Required");
  await expect(fieldLoc.locator(".j3-range-slider-thumb--max")).toHaveAccessibleDescription("Bounds in seconds. Required");
  await fieldLoc.locator("label").click();
  await expect(fieldLoc.locator(".j3-range-slider-thumb--min")).toBeFocused();
});

test("J3RangeSlider reflows cleanly in a flush 320 px viewport at 200% text with zero endpoint thumb overhang (a4.4)", verification({
  component: "j3rangeslider", category: "reflow",
  states: ["rest"], variants: ["reflow-320-200pct"],
  note: "Chromium at 320 px viewport and 200% root font size: verifies grouped interval readouts (1,000,000–2,000,000 kg) wrap inside the flush 320 px host and 14 px handles at 0% and 100% stay inside [0, 320] with zero horizontal overflow. No manual screen reader claim.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const root = await mountFixture(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
    const sec = document.getElementById("range-sliders");
    if (sec) { sec.style.width = "320px"; sec.style.padding = "0"; }
  });
  const check = await root.locator(".rs-reflow-host").evaluate(host => {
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
