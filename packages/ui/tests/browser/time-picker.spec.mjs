import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  canvas: "rgb(0, 0, 0)",
  raised: "rgb(0, 0, 0)",
  toggleRest: "rgb(13, 7, 7)",
  hover: "rgb(13, 7, 7)",
  selected: "rgb(20, 8, 8)",
  line: "rgb(72, 43, 43)",
  edge: "rgb(152, 111, 114)",
  control: "rgb(200, 26, 26)",
  active: "rgb(229, 57, 53)",
  focus: "rgb(229, 57, 53)",
  primary: "rgb(125, 19, 16)",
  onHover: "rgb(74, 22, 20)",
  onPress: "rgb(58, 17, 16)",
  frameHover: "rgb(107, 42, 40)",
  text: "rgb(233, 148, 153)",
  bright: "rgb(255, 162, 167)",
  heading: "rgb(244, 238, 238)",
  subtle: "rgb(166, 106, 110)",
  danger: "rgb(240, 113, 120)",
  disabledBorder: "rgb(42, 26, 26)",
  clear: "rgba(0, 0, 0, 0)",
};

const fixture = async (page) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/time-picker.ts").then(() => undefined));
  const root = page.locator("#time-pickers");
  await expect(root.locator("#tp-rest button.j3-time-picker-trigger")).toBeVisible();
  return root;
};

const styleOf = (locator, props) =>
  locator.evaluate((el, props) => {
    const s = getComputedStyle(el);
    return Object.fromEntries(props.map((p) => [p, s.getPropertyValue(p)]));
  }, props);

test(
  "J3TimePicker rest, hover, open, invalid and disabled trigger styles match v1.38 and A26",
  verification({
    component: "j3timepicker",
    category: "appearance",
    states: ["rest", "hover", "open", "invalid", "disabled"],
    variants: ["time", "duration"],
    note: "Chromium computed styles for J3TimePicker trigger across rest, hover, open (joined #c81a1a frame and 180 deg red chevron), invalid (#e53935 border + × danger alert line, no fill, as every field), and disabled (38% opacity, not-allowed cursor, no hover lift per A26). No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const trigger = root.locator("#tp-rest button.j3-time-picker-trigger");
    const val = root.locator("#tp-rest .j3-time-val");
    const chev = root.locator("#tp-rest svg.j3-time-picker-chevron");

    const rect = await trigger.boundingBox();
    expect(rect.height).toBe(24);
    expect(rect.width).toBeGreaterThanOrEqual(104);
    expect(await styleOf(trigger, ["background-color", "border-top-color", "border-top-width", "border-radius", "font-size", "cursor"])).toEqual({
      "background-color": V138.canvas,
      "border-top-color": V138.edge,
      "border-top-width": "1px",
      "border-radius": "0px",
      "font-size": "11.5px",
      cursor: "pointer",
    });
    expect(await styleOf(val, ["color", "font-variant-numeric"])).toEqual({
      color: V138.text,
      "font-variant-numeric": "tabular-nums",
    });
    expect(await styleOf(chev, ["color", "width", "height"])).toEqual({
      color: V138.text,
      width: "8px",
      height: "5px",
    });

    // Hover brightens trigger border to active and lifts background to hover (v1.38 chevron stays text/rose).
    await trigger.hover();
    await expect(trigger).toHaveCSS("border-top-color", V138.active);
    await expect(trigger).toHaveCSS("background-color", V138.hover);
    await expect(chev).toHaveCSS("color", V138.text);

    // Open: joined control-red border and 180 deg active-red chevron.
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(trigger).toHaveCSS("border-top-color", V138.control);
    await expect(chev).toHaveCSS("color", V138.active);
    await expect(chev).toHaveCSS("transform", "matrix(-1, 0, 0, -1, 0, 0)");
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    // Invalid: active-red border + aria-invalid + × danger alert line, no fill tint (rule field.look).
    const invalidTrigger = root.locator("#tp-invalid button.j3-time-picker-trigger");
    await expect(invalidTrigger).toHaveAttribute("aria-invalid", "true");
    await expect(invalidTrigger).toHaveCSS("border-top-color", V138.active);
    await expect(invalidTrigger).toHaveCSS("background-color", V138.canvas);
    const err = root.locator("#tp-invalid .j3-time-picker-error");
    await expect(err).toHaveText("× Choose a time after 09:30.");
    await expect(err).toHaveCSS("color", V138.danger);

    // Disabled (38% opacity, disabled border, not-allowed cursor, no hover lift per A26).
    const disabledTrigger = root.locator("#tp-disabled button.j3-time-picker-trigger");
    const disabledRest = await styleOf(disabledTrigger, ["opacity", "border-top-color", "background-color", "cursor"]);
    expect(disabledRest).toEqual({
      opacity: "0.38",
      "border-top-color": V138.disabledBorder,
      "background-color": V138.clear,
      cursor: "not-allowed",
    });
    await disabledTrigger.hover({ force: true });
    expect(await styleOf(disabledTrigger, ["opacity", "border-top-color", "background-color", "cursor"])).toEqual(disabledRest);
  },
);

test(
  "J3TimePicker popup opens by keyboard scrolled to selected option, supports filter/arrows/Home/End/select/Escape and keyboard day chips",
  verification({
    component: "j3timepicker",
    category: "keyboard",
    states: ["open", "selected", "filtered"],
    variants: ["time", "range"],
    note: "Chromium keyboard journey: Tab to trigger, Enter/Space open, 176 px panel and 216 px viewport layout, scroll-to-selected centering, type-to-filter jump ('10p'), ArrowDown and ArrowUp in filter, Tab to single roving option stop, ArrowDown/ArrowUp/Home/End inside listbox, Enter select and Escape focus return, plus keyboard Space/Enter toggling of range day chips. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const trigger = root.locator("#tp-rest button.j3-time-picker-trigger");
    await trigger.focus();
    await page.keyboard.press("Enter");

    const panel = root.locator("#tp-rest .j3-popover-panel");
    await expect(panel).toBeVisible();
    expect((await panel.boundingBox()).width).toBe(176);

    const viewport = root.locator("#tp-rest .j3-time-list > .j3-scroll-area-viewport");
    expect((await viewport.boundingBox()).height).toBe(216);

    // Opens scrolled so selected 14:15 option is visible and centered in viewport.
    await page.waitForFunction(() => {
      const vp = document.querySelector("#tp-rest .j3-time-list > .j3-scroll-area-viewport");
      return vp && vp.scrollTop > 100;
    });
    const selectedOpt = root.locator('#tp-rest [role="option"][aria-selected="true"]');
    const unselectedOpt = root.locator('#tp-rest [role="option"][aria-selected="false"]').first();
    await expect(selectedOpt).toHaveCSS("background-color", V138.selected);
    await expect(selectedOpt).toHaveCSS("color", V138.heading);
    await expect(selectedOpt).toHaveCSS("font-weight", "700");
    await expect(selectedOpt.locator(".j3-time-tick")).toHaveCount(0);
    const selectedLabelBox = await selectedOpt.locator(".j3-time-opt-label").boundingBox();
    const unselectedLabelBox = await unselectedOpt.locator(".j3-time-opt-label").boundingBox();
    expect(selectedLabelBox.x).toBe(unselectedLabelBox.x);

    // Roving tabindex: exactly one option holds tabindex="0" in the listbox.
    await expect(root.locator('#tp-rest [role="option"][tabindex="0"]')).toHaveCount(1);

    // Filter input takes focus automatically on open, accepts jump query "10p" -> ArrowDown -> ArrowUp -> ArrowDown -> Enter.
    const filter = root.locator("#tp-rest input.j3-time-filter");
    await expect(filter).toBeFocused();
    // The first arrow moves from the selected 14:15, not from the start of the list.
    const highlighted = root.locator("#tp-rest .j3-time-opt--hi .j3-time-opt-label");
    await expect(highlighted).toHaveCount(0);
    await page.keyboard.press("ArrowDown");
    await expect(highlighted).toHaveText("14:30");
    await page.keyboard.press("ArrowUp");
    await expect(highlighted).toHaveText("14:15");
    await filter.fill("10p");
    await expect(root.locator('#tp-rest [role="option"]')).toHaveCount(2);
    await page.keyboard.press("ArrowDown");
    await expect(root.locator('#tp-rest [role="option"]').nth(1)).toHaveClass(/j3-time-opt--hi/);
    await page.keyboard.press("ArrowUp");
    await expect(root.locator('#tp-rest [role="option"]').nth(0)).toHaveClass(/j3-time-opt--hi/);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(root.locator("#tp-rest .j3-time-val")).toHaveText("22:30");

    // Reopen via Space, Tab into the listbox's single roving option, exercise Home, ArrowDown, ArrowUp, End, and option-level Enter.
    await page.keyboard.press("Space");
    await expect(panel).toBeVisible();
    await expect(filter).toBeFocused();
    await expect(highlighted).toHaveCount(0);
    await page.keyboard.press("ArrowUp");
    await expect(highlighted).toHaveText("22:00");
    const firstOpt = root.locator('#tp-rest [role="option"]').first();
    const lastOpt = root.locator('#tp-rest [role="option"]').last();
    let landedOnOption = false;
    for (let step = 0; step < 5; step += 1) {
      await page.keyboard.press("Tab");
      if (await page.evaluate(() => document.activeElement?.getAttribute("role") === "option")) {
        landedOnOption = true;
        break;
      }
    }
    expect(landedOnOption).toBe(true);
    await page.keyboard.press("Home");
    await expect(firstOpt).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(root.locator('#tp-rest [role="option"]').nth(1)).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(firstOpt).toBeFocused();
    await page.keyboard.press("End");
    await expect(lastOpt).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(root.locator("#tp-rest .j3-time-val")).toHaveText("23:30");

    // Erasing the filter brings back the selected time, and Enter keeps it.
    await page.keyboard.press("Space");
    await expect(filter).toBeFocused();
    await filter.fill("10p");
    await expect(root.locator("#tp-rest .j3-time-opt--hi")).toHaveCount(1);
    await filter.fill("");
    await expect(root.locator("#tp-rest .j3-time-opt--hi")).toHaveCount(0);
    await expect(lastOpt).toHaveAttribute("aria-selected", "true");
    await expect(lastOpt).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(root.locator("#tp-rest .j3-time-val")).toHaveText("23:30");

    // Reopen via Space and dismiss with Escape without changing the chosen value.
    await page.keyboard.press("Space");
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(root.locator("#tp-rest .j3-time-val")).toHaveText("23:30");

    // Keyboard toggling of range day chips with Space and Enter.
    const sunChip = root.locator("#tp-range button.j3-day-chip").nth(0);
    await sunChip.focus();
    await expect(sunChip).toHaveAttribute("aria-pressed", "false");
    await page.keyboard.press("Space");
    await expect(sunChip).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Enter");
    await expect(sunChip).toHaveAttribute("aria-pressed", "false");
  },
);

test(
  "J3TimePicker range day chips use D-074 toggle-rest, D-062 chosen hover/press and live next-day caption",
  verification({
    component: "j3timepicker",
    category: "appearance",
    states: ["rest", "selected", "hover", "pressed", "disabled"],
    variants: ["range"],
    note: "Chromium computed values for the seven 32 px circular day chips in mode='range': unchosen D-074 --color-v5-toggle-rest (#0d0707), unchosen hover frame-hover/heading, chosen primary/heading, chosen hover D-062 --color-v5-on-hover, chosen press D-062 --color-v5-on-press, disabled 38% unchanged under hover, and live 'next day' caption. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const chips = root.locator("#tp-range button.j3-day-chip");
    await expect(chips).toHaveCount(7);

    // Unchosen Sunday chip: 32x32 circle, D-074 toggle-rest fill, v5 line border, v5 text rose.
    const sun = chips.nth(0);
    const sunBox = await sun.boundingBox();
    expect(sunBox.width).toBe(32);
    expect(sunBox.height).toBe(32);
    expect(await styleOf(sun, ["border-radius", "background-color", "border-top-color", "color", "font-size", "font-weight"])).toEqual({
      "border-radius": "50%",
      "background-color": V138.toggleRest,
      "border-top-color": V138.line,
      color: V138.text,
      "font-size": "12px",
      "font-weight": "700",
    });

    // Unchosen hover: frame-hover border + heading text.
    await sun.hover();
    await expect(sun).toHaveCSS("border-top-color", V138.frameHover);
    await expect(sun).toHaveCSS("color", V138.heading);

    // Chosen Monday chip: primary fill + border + heading text.
    const mon = chips.nth(1);
    await page.mouse.move(0, 0);
    expect(await styleOf(mon, ["background-color", "border-top-color", "color"])).toEqual({
      "background-color": V138.primary,
      "border-top-color": V138.primary,
      color: V138.heading,
    });

    // Chosen hover (D-062 on-hover) and press (D-062 on-press).
    await mon.hover();
    await expect(mon).toHaveCSS("background-color", V138.onHover);
    await page.mouse.down();
    await expect(mon).toHaveCSS("background-color", V138.onPress);
    await page.mouse.up();
    // Click toggled Monday off -> now aria-pressed="false".
    await expect(mon).toHaveAttribute("aria-pressed", "false");

    // Disabled day chip: 38% opacity, not-allowed cursor, unchanged under hover.
    const disabledChip = root.locator("#tp-range-disabled button.j3-day-chip").nth(5);
    const disabledBefore = await styleOf(disabledChip, ["opacity", "background-color", "border-top-color", "cursor"]);
    expect(disabledBefore.opacity).toBe("0.38");
    expect(disabledBefore.cursor).toBe("not-allowed");
    await disabledChip.hover({ force: true });
    expect(await styleOf(disabledChip, ["opacity", "background-color", "border-top-color", "cursor"])).toEqual(disabledBefore);

    // "next day" visible for 22:00 -> 07:00.
    await expect(root.locator("#tp-range .j3-next-day")).toHaveText("next day");
  },
);

test(
  "J3TimePicker keyboard focus rings (A14) appear on Tab/open and never after mouse press",
  verification({
    component: "j3timepicker",
    category: "keyboard",
    states: ["focus-visible", "hover+focus-visible"],
    variants: ["time", "range"],
    note: "Chromium real Tab focus on J3TimePicker trigger (1 px solid v5 focus red, 2 px offset, transparent border even while hovered), range day chip (1 px solid v5 focus red, 2 px offset), filter input inside keyboard-opened popup (1 px solid v5 focus red, -1 px offset, suppressed on mouse click), and option inside open popup (1 px solid v5 focus red, -1 px offset), with no ring after mouse click. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    await root.locator("#before-tp").focus();
    await page.keyboard.press("Tab");
    const trigger = root.locator("#tp-focus button.j3-time-picker-trigger");
    await expect(trigger).toBeFocused();
    expect(await styleOf(trigger, ["border-top-color", "outline-width", "outline-style", "outline-color", "outline-offset"])).toEqual({
      "border-top-color": V138.clear,
      "outline-width": "1px",
      "outline-style": "solid",
      "outline-color": V138.focus,
      "outline-offset": "2px",
    });

    // Hovering a keyboard-focused trigger keeps its border transparent (no double border with the focus ring).
    await trigger.hover();
    await expect(trigger).toHaveCSS("border-top-color", V138.clear);
    await expect(trigger).toHaveCSS("outline-color", V138.focus);
    await page.mouse.move(0, 0);

    // Keyboard-opening the popup gives the filter input a 1 px -1 px focus ring; clicking it clears the ring.
    await page.keyboard.press("Enter");
    const filter = root.locator("#tp-focus input.j3-time-filter");
    await expect(filter).toBeFocused();
    await expect(filter).toHaveCSS("outline-width", "1px");
    await expect(filter).toHaveCSS("outline-style", "solid");
    await expect(filter).toHaveCSS("outline-color", V138.focus);
    await expect(filter).toHaveCSS("outline-offset", "-1px");
    await filter.click();
    await expect(filter).toBeFocused();
    await expect(filter).toHaveCSS("outline-style", "none");

    // Tabbing from filter to an open option draws the 1 px solid v5 focus ring at -1 px offset.
    await page.keyboard.press("Tab");
    let activeRole = await page.evaluate(() => document.activeElement?.getAttribute("role"));
    if (activeRole !== "option") {
      await page.keyboard.press("Tab");
      activeRole = await page.evaluate(() => document.activeElement?.getAttribute("role"));
    }
    expect(activeRole).toBe("option");
    const focusedOpt = root.locator('#tp-focus [role="option"]:focus');
    await expect(focusedOpt).toHaveCSS("outline-width", "1px");
    await expect(focusedOpt).toHaveCSS("outline-style", "solid");
    await expect(focusedOpt).toHaveCSS("outline-color", V138.focus);
    await expect(focusedOpt).toHaveCSS("outline-offset", "-1px");
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();

    // Mouse press on day chip shows no focus ring; Tab shows 1px solid focus ring at 2px offset.
    const chip0 = root.locator("#tp-range button.j3-day-chip").nth(0);
    const chip1 = root.locator("#tp-range button.j3-day-chip").nth(1);
    await chip0.click();
    expect(await chip0.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("none");
    await page.keyboard.press("Tab");
    await expect(chip1).toBeFocused();
    expect(await styleOf(chip1, ["outline-width", "outline-style", "outline-color", "outline-offset"])).toEqual({
      "outline-width": "1px",
      "outline-style": "solid",
      "outline-color": V138.focus,
      "outline-offset": "2px",
    });
  },
);

test(
  "J3TimePicker passes axe-core, J3Field wiring, 412 px reflow and 200% text scaling",
  verification({
    component: "j3timepicker",
    category: "axe",
    states: ["rest", "invalid", "disabled", "range"],
    variants: ["default", "in-field", "in-fieldset", "412px", "text-scale-2x"],
    note: "Automated Chromium axe-core scan across all J3TimePicker states and modes, J3Field label-click focus wiring, 412 px viewport reflow with zero horizontal overflow, and 200% root text scaling verifying fixed 32 px day chips (A16) and scaled rem text (D-061). No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const axe = await new AxeBuilder({ page }).include("#time-pickers").analyze();
    expect(axe.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.html) }))).toEqual([]);

    // Clicking J3Field label activates the wired trigger button (opening its popup) and Escape returns focus to it.
    await root.locator("#field-wrap label.j3-field-label").click();
    await expect(root.locator("#field-wrap button.j3-time-picker-trigger")).toHaveAttribute("aria-expanded", "true");
    await expect(root.locator("#field-wrap input.j3-time-filter")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(root.locator("#field-wrap button.j3-time-picker-trigger")).toBeFocused();
    await expect(root.locator("#fieldset-wrap button.j3-time-picker-trigger")).toBeDisabled();

    // Reflow at 1440 px and 412 px: zero horizontal overflow.
    for (const width of [1440, 412]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `viewport ${width}px`).toBeLessThanOrEqual(0);
    }

    // 200% root text scale: day chips keep 32 px circles (A16), range text scales via rem (D-061).
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "32px";
    });
    const chipBox = await root.locator("#tp-range button.j3-day-chip").first().boundingBox();
    expect(chipBox.width).toBe(32);
    expect(chipBox.height).toBe(32);
    await expect(root.locator("#tp-rest .j3-time-val")).toHaveCSS("font-size", "23px");
  },
);

test(
  "server-rendered J3TimePicker hydrates in Chromium with zero mismatch warnings",
  verification({
    component: "j3timepicker",
    category: "rendering",
    states: ["rest", "duration", "range"],
    variants: ["ssr", "hydration"],
    note: "Chromium SSR renderToString + createSSRApp hydration for J3TimePicker across field-wired time, duration and range modes, asserting zero Vue hydration mismatch warnings.",
  }),
  async ({ page }) => {
    const warnings = [];
    page.on("console", (msg) => {
      if (["warning", "error"].includes(msg.type())) warnings.push(msg.text());
    });
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/time-picker-ssr.ts").then(() => undefined));
    await expect(page.locator("#ssr-field-tp .j3-time-val")).toHaveText("09:30");
    await expect(page.locator("#ssr-range-tp .j3-next-day")).toHaveText("next day");
    await page.evaluate(() => window.hydrate());
    await page.waitForFunction(() => window.ssrHydrated === true);
    expect(warnings.filter((t) => /hydration|mismatch/i.test(t))).toEqual([]);
  },
);

test(
  "An invalid J3TimePicker has J3TextField's error look in time, duration and range modes",
  verification({
    component: "j3timepicker",
    category: "appearance",
    states: ["invalid", "open", "focus-visible", "disabled"],
    variants: ["time", "duration", "range"],
    note: "Chromium computed styles: every trigger's frame and fill and the error line's colour and size equal those of an invalid J3TextField; an open list gives its trigger the frame they share, as on every joined popup, and closing it and moving focus away brings the error frame back, under the pointer too; it clears for the focus ring, and a disabled one keeps the disabled frame. Not Firefox or WebKit; no screen reader claim.",
  }),
  async ({ page }) => {
    await fixture(page);
    const root = page.locator("#time-invalid");
    const frame = ["border-top-width", "border-top-style", "border-top-color", "border-bottom-color", "background-color"];
    const line = ["color", "font-size"];
    const field = root.locator(".j3-text-field");
    const want = await styleOf(field.locator(".j3-text-field-box"), frame);
    expect(want["border-top-color"]).toBe(V138.active);
    const wantLine = await styleOf(field.getByRole("alert"), line);
    for (const [index, name, count] of [[0, "time", 1], [1, "duration", 1], [2, "range", 2]]) {
      const picker = root.locator(".j3-time-picker--invalid").nth(index);
      const triggers = picker.locator("button.j3-time-picker-trigger");
      await expect(triggers, name).toHaveCount(count);
      for (const trigger of await triggers.all()) expect(await styleOf(trigger, frame), name).toEqual(want);
      expect(await styleOf(picker.getByRole("alert"), line), name).toEqual(wantLine);
    }
    const disabled = root.locator(".j3-time-picker--invalid").nth(3).locator("button.j3-time-picker-trigger");
    await expect(disabled).toHaveCSS("border-top-color", V138.disabledBorder);

    const trigger = root.locator(".j3-time-picker--invalid").first().locator("button.j3-time-picker-trigger");
    await trigger.click();
    await page.mouse.move(0, 0);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(trigger).toHaveAttribute("data-j3-join", /./);
    await expect(trigger).toHaveCSS("border-top-color", V138.control);
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(trigger).not.toBeFocused();
    await expect(trigger).toHaveCSS("border-top-color", V138.active);
    await trigger.hover();
    await expect(trigger).toHaveCSS("border-top-color", V138.active);
    await page.mouse.move(0, 0);
    await page.keyboard.press("Tab");
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveCSS("border-top-color", V138.clear);
    await expect(trigger).toHaveCSS("outline-color", V138.focus);
  },
);
