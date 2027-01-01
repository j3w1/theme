import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38 final computed values measured in Chromium on docs-site-v1.38.html (sha256 84219155…) at 1440 px.
const V138 = {
  canvas: "rgb(0, 0, 0)",
  control: "rgb(200, 26, 26)",
  text: "rgb(233, 148, 153)",
  heading: "rgb(244, 238, 238)",
  hover: "rgb(13, 7, 7)",
  selected: "rgb(20, 8, 8)",
  focus: "rgb(229, 57, 53)",
  danger: "rgb(240, 113, 120)",
  bright: "rgb(255, 162, 167)",
  line: "rgb(72, 43, 43)",
  backdrop: "rgba(0, 0, 0, 0.65)",
};

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/menu.ts").then(() => undefined));
  const root = page.locator("#menu-fixture");
  await expect(root.locator("#menu-full button.j3-button")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) => locator.evaluate((el, properties) => {
  const s = getComputedStyle(el);
  return Object.fromEntries(properties.map(p => [p, s.getPropertyValue(p)]));
}, properties);

const settle = page => page.evaluate(async () => {
  for (const animation of document.getAnimations()) {
    if (Number.isFinite(animation.effect?.getComputedTiming().endTime ?? Infinity)) animation.finish();
  }
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
});

test("J3Menu matches v1.38 computed styles for panel, rest, hover, keyboard focus, disabled (A31), danger, keys and divider", verification({
  component: "j3menu", category: "appearance",
  states: ["rest", "hover", "focus-visible", "disabled", "danger"], variants: ["default", "with-icons", "plain"],
  note: "Chromium desktop 1440 px: asserts exact v1.38 measured computed styles for the desktop panel (2 px padding, 1 px control border, black canvas, 11.5/16 px), menuitem rest, Hover #0d0707 lift, keyboard focus-visible (-1 px inset #e53935 ring, #140808 fill, danger keeps danger ink per v1.38 line 1762 > 3831), Disabled 38 % with no hover lift (A31), danger item ink, 14 px icon in 16 px slot, 16 px J3Kbd caps, 12 px submenu mark, and 1 px hairline divider. Plain menus reserve no icon slot.",
}), async ({ page }) => {
  const root = await fixture(page);
  const trigger = root.locator("#menu-full button.j3-button");
  await trigger.click();
  const panel = root.locator("#menu-full .j3-popover-panel");
  await expect(panel).toBeVisible();
  // Move pointer away so hover state is clean before rest measurement.
  await page.mouse.move(0, 0);

  expect(await styleOf(panel, [
    "background-color", "border-top-width", "border-top-color", "border-radius",
    "padding-top", "padding-right", "padding-bottom", "padding-left",
    "box-shadow", "font-size", "line-height",
  ])).toEqual({
    "background-color": V138.canvas,
    "border-top-width": "1px",
    "border-top-color": V138.control,
    "border-radius": "0px",
    "padding-top": "2px",
    "padding-right": "2px",
    "padding-bottom": "2px",
    "padding-left": "2px",
    "box-shadow": "none",
    "font-size": "11.5px",
    "line-height": "16px",
  });

  const items = panel.locator('[role="menuitem"]');
  const first = items.nth(0);
  const second = items.nth(1);
  const submenuItem = items.nth(2);
  const disabled = items.nth(3);
  const danger = items.nth(4);
  const divider = panel.locator('[role="separator"]');

  // Rest item (mouse opened, so no :focus-visible ring; outline-width stays 3px medium, matching v1.38)
  expect(await styleOf(first, [
    "height", "padding-top", "padding-right", "padding-bottom", "padding-left",
    "gap", "background-color", "color", "font-size", "line-height", "cursor", "opacity",
    "outline-style", "outline-width",
  ])).toEqual({
    height: "24px",
    "padding-top": "4px",
    "padding-right": "8px",
    "padding-bottom": "4px",
    "padding-left": "8px",
    gap: "4px",
    "background-color": "rgba(0, 0, 0, 0)",
    color: V138.text,
    "font-size": "11.5px",
    "line-height": "16px",
    cursor: "pointer",
    opacity: "1",
    "outline-style": "none",
    "outline-width": "3px",
  });

  // Hover (#0d0707 lift + heading text)
  await second.hover();
  await settle(page);
  expect(await styleOf(second, ["background-color", "color"])).toEqual({
    "background-color": V138.hover,
    color: V138.heading,
  });

  // Disabled (38 %, not-allowed) and A31: keeps rest look under the pointer (no lift)
  expect(await styleOf(disabled, ["background-color", "color", "opacity", "cursor"])).toEqual({
    "background-color": "rgba(0, 0, 0, 0)",
    color: V138.text,
    opacity: "0.38",
    cursor: "not-allowed",
  });
  await disabled.hover({ force: true });
  await settle(page);
  expect(await styleOf(disabled, ["background-color", "color", "opacity"])).toEqual({
    "background-color": "rgba(0, 0, 0, 0)",
    color: V138.text,
    opacity: "0.38",
  });

  // Danger item ink at rest and under pointer
  await page.mouse.move(0, 0);
  await settle(page);
  expect(await styleOf(danger, ["color", "background-color"])).toEqual({
    color: V138.danger,
    "background-color": "rgba(0, 0, 0, 0)",
  });
  await danger.hover();
  await settle(page);
  expect(await styleOf(danger, ["color", "background-color"])).toEqual({
    color: V138.danger,
    "background-color": V138.hover,
  });

  // Keyboard focus-visible: -1 px inset 1 px solid #e53935 ring + #140808 fill + heading ink
  await page.mouse.move(0, 0);
  await page.keyboard.press("ArrowDown");
  await expect(second).toBeFocused();
  await settle(page);
  expect(await styleOf(second, ["outline-style", "outline-width", "outline-color", "outline-offset", "background-color", "color"])).toEqual({
    "outline-style": "solid",
    "outline-width": "1px",
    "outline-color": V138.focus,
    "outline-offset": "-1px",
    "background-color": V138.selected,
    color: V138.heading,
  });

  // Focused danger item keeps danger ink while taking the selected fill and inset focus ring (v1.38 line 1762 > 3831)
  await page.keyboard.press("End");
  await expect(danger).toBeFocused();
  await settle(page);
  expect(await styleOf(danger, ["outline-style", "outline-width", "outline-color", "outline-offset", "background-color", "color"])).toEqual({
    "outline-style": "solid",
    "outline-width": "1px",
    "outline-color": V138.focus,
    "outline-offset": "-1px",
    "background-color": V138.selected,
    color: V138.danger,
  });

  // Leading icon slot (16 px slot, 14 px icon, heading/icon ink), J3Kbd (16 px tall, 14 px line), submenu chevron, divider
  expect(await styleOf(first.locator(".j3-menu-icon"), ["width", "height", "color"])).toEqual({
    width: "16px", height: "16px", color: V138.text,
  });
  expect(await styleOf(first.locator(".j3-menu-icon [data-j3-cmp='J3Icon']"), ["width", "height"])).toEqual({
    width: "14px", height: "14px",
  });
  expect(await styleOf(first.locator(".j3-kbd"), ["height", "line-height", "font-size"])).toEqual({
    height: "16px", "line-height": "14px", "font-size": "11px",
  });
  expect(await styleOf(submenuItem.locator(".j3-menu-submenu"), ["color"])).toEqual({ color: V138.bright });
  expect(await styleOf(divider, ["height", "margin-top", "margin-bottom", "background-color"])).toEqual({
    height: "1px", "margin-top": "2px", "margin-bottom": "2px", "background-color": V138.line,
  });

  // Plain menu reserves no empty icon slot
  await page.keyboard.press("Escape");
  await root.locator("#menu-plain button.j3-button").click();
  await expect(root.locator("#menu-plain .j3-menu-icon")).toHaveCount(0);
});

test("J3Menu keyboard journey: ArrowDown/Up, Home/End, Enter/Space, Escape restores trigger focus, Tab closes, no type-ahead", verification({
  component: "j3menu", category: "keyboard",
  states: ["closed", "open", "focus-visible", "disabled"], variants: ["default", "custom-trigger", "links"],
  note: "Chromium keyboard journey verifying trigger ArrowDown/ArrowUp open, ArrowDown/ArrowUp wrapping while skipping disabled items, Home/End, Enter/Space selection (including Space on link items), Escape returning focus to the trigger, Tab closing while advancing focus to the next button, and absence of type-ahead matching v1.38.",
}), async ({ page }) => {
  const root = await fixture(page);
  const trigger = root.locator("#menu-full button.j3-button");
  const after = root.locator("#after-full");
  const panel = root.locator("#menu-full .j3-popover-panel");
  const items = panel.locator('[role="menuitem"]');

  // Focus trigger and open with ArrowDown -> focuses first enabled item
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  await expect(panel).toBeVisible();
  await expect(items.nth(0)).toBeFocused();

  // Type-ahead is not in v1.38: pressing "d" leaves focus on first item
  await page.keyboard.press("d");
  await expect(items.nth(0)).toBeFocused();

  // ArrowDown -> Duplicate, ArrowRight -> Export as, ArrowLeft -> Duplicate, End -> Delete, Home -> New file, ArrowUp wraps -> Delete, ArrowUp skips disabled -> Export as
  await page.keyboard.press("ArrowDown");
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(items.nth(2)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press("End");
  await expect(items.nth(4)).toBeFocused();
  await settle(page);
  expect(await styleOf(items.nth(4), ["color"])).toEqual({ color: V138.danger });
  await page.keyboard.press("Home");
  await expect(items.nth(0)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(items.nth(4)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(items.nth(2)).toBeFocused();

  // Escape closes and returns focus to trigger
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();

  // ArrowUp on closed trigger opens and focuses last enabled item (Delete)
  await page.keyboard.press("ArrowUp");
  await expect(panel).toBeVisible();
  await expect(items.nth(4)).toBeFocused();

  // Enter selects Delete, closes, and returns focus to trigger
  await page.keyboard.press("Enter");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(root.locator("#menu-status")).toHaveText("delete:Delete");

  // Tab closes menu and moves focus to the next control on the page
  await page.keyboard.press("Enter");
  await expect(items.nth(0)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(panel).toBeHidden();
  await expect(after).toBeFocused();

  // Link item activates on Space and closes menu
  const linkTrigger = root.locator("#menu-links button.j3-button");
  await linkTrigger.focus();
  await page.keyboard.press("Enter");
  const linkItem = root.locator('#menu-links [role="menuitem"]').nth(0);
  await expect(linkItem).toBeFocused();
  await page.keyboard.press("Space");
  await expect(root.locator("#menu-links .j3-popover-panel")).toBeHidden();
  await expect(root.locator("#menu-status")).toHaveText("link:internal");

  // Custom trigger slot (frameless tertiary button) opens 2 px clear of trigger, checked item is bold, and count keeps 11/16 px caption typography
  const customTrigger = root.locator("#custom-trigger");
  await customTrigger.click();
  const customPanel = root.locator("#menu-custom .j3-popover-panel");
  await expect(customPanel).toBeVisible();
  expect(await customPanel.getAttribute("data-attach")).toBe("detached");
  expect(await styleOf(customPanel.locator('[role="menuitem"]').nth(0), ["font-weight", "background-color", "color"])).toEqual({
    "font-weight": "700",
    "background-color": V138.hover,
    color: V138.heading,
  });
  expect(await styleOf(customPanel.locator(".j3-menu-count").first(), ["font-size", "line-height"])).toEqual({
    "font-size": "11px",
    "line-height": "16px",
  });
  await page.keyboard.press("Escape");
  await expect(customTrigger).toBeFocused();

  // Long menu: ArrowUp reveals Command 20 inside the 240 px viewport and keeps the menuitem as the single tab stop
  const longTrigger = root.locator("#menu-long button.j3-button");
  await longTrigger.focus();
  await page.keyboard.press("ArrowUp");
  const longPanel = root.locator("#menu-long .j3-popover-panel");
  const longLast = longPanel.locator('[role="menuitem"]').nth(19);
  const longViewport = longPanel.locator(".j3-scroll-area-viewport");
  await expect(longLast).toBeFocused();
  await expect(longViewport).toHaveAttribute("tabindex", "-1");
  await expect.poll(() => longViewport.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await expect(longTrigger).toBeFocused();
});

test.describe("touch", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 }, reducedMotion: "reduce" });
  test("J3Menu opens as a bottom sheet over the P1 scrim on phones (coarse pointer) and matches v1.38/P1 sheet and row values (A133)", verification({
    component: "j3menu", category: "reflow",
    states: ["open", "closed", "focus-visible", "disabled", "danger"], variants: ["sheet"],
    note: "Chromium 412x915 touch/coarse-pointer emulation (A133 / A47.2): asserts J3Menu opens as a bottom sheet (data-sheet, no data-attach join) with exact v1.38/P1 sheet edges, 1 px control frame, 0 px radius, 8/12/12/12 px padding, max-height calc(915 - 12) px, D-055 backdrop dim, compact 24 px item rows with v1.38 rest/focus-visible/danger/38%-disabled idle values, and closes on a tap on the dim scrim.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const size = await page.evaluate(() => ({ width: document.documentElement.clientWidth, height: document.documentElement.clientHeight }));
    const trigger = root.locator("#menu-full button.j3-button");
    await trigger.tap();
    const panel = root.locator("#menu-full .j3-popover-panel");
    await expect(panel).toBeVisible();
    await settle(page);
    await expect(panel).toHaveAttribute("data-sheet", "");
    await expect(panel).not.toHaveAttribute("data-attach", /.*/);
    const box = await panel.evaluate(el => el.getBoundingClientRect().toJSON());
    expect(box.left).toBe(0);
    expect(box.width).toBe(Math.min(size.width, 30.875 * 16));
    expect(box.right).toBe(size.width);
    expect(box.bottom).toBe(size.height);
    expect(await styleOf(panel, [
      "background-color", "border-top-width", "border-right-width", "border-bottom-width", "border-left-width",
      "border-top-color", "border-radius", "padding-top", "padding-right", "padding-bottom", "padding-left",
      "max-height", "box-shadow",
    ])).toEqual({
      "background-color": V138.canvas,
      "border-top-width": "1px",
      "border-right-width": "1px",
      "border-bottom-width": "1px",
      "border-left-width": "1px",
      "border-top-color": V138.control,
      "border-radius": "0px",
      "padding-top": "8px",
      "padding-right": "12px",
      "padding-bottom": "12px",
      "padding-left": "12px",
      "max-height": `${size.height - 12}px`,
      "box-shadow": "none",
    });
    expect(await panel.evaluate(el => getComputedStyle(el, "::backdrop").backgroundColor)).toBe(V138.backdrop);

    // A145: live phone bottom sheets with >= 5 entries render the 42 px Filter options search bar without auto-focusing the input.
    const searchWrap = panel.locator(".j3-menu-search");
    await expect(searchWrap).toBeVisible();
    const searchBox = await searchWrap.evaluate(el => el.getBoundingClientRect().toJSON());
    expect(Math.round(searchBox.height)).toBe(32);
    // The bar is outside the scroller, so it stays put while the rows scroll (#586).
    await expect(panel.locator(".j3-scroll-area .j3-menu-search")).toHaveCount(0);
    const filterInput = searchWrap.getByRole("textbox", { name: "Filter options" });
    await expect(filterInput).toBeVisible();
    await expect(filterInput).not.toBeFocused();
    // D-061: at 0.8 text scale (12.8 px root) the 30.875 rem cap narrows a 412 px sheet to 395.2 px.
    await page.evaluate(() => { document.documentElement.style.fontSize = "12.8px"; });
    await settle(page);
    const scaledBox = await panel.evaluate(el => el.getBoundingClientRect().toJSON());
    expect(scaledBox.width).toBeCloseTo(30.875 * 12.8, 1);
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
    await settle(page);

    // Rows stay compact 24 px on phones and keep exact v1.38 rest, keyboard focus, danger, and 38 % disabled row values (A133 / A55.4 / A26).
    const items = panel.locator('[role="menuitem"]');
    const first = items.nth(0);
    const second = items.nth(1);
    const disabled = items.nth(3);
    const danger = items.nth(4);
    expect(await styleOf(first, [
      "height", "padding-top", "padding-right", "padding-bottom", "padding-left",
      "gap", "background-color", "color", "font-size", "line-height", "opacity", "cursor",
    ])).toEqual({
      height: "24px",
      "padding-top": "4px",
      "padding-right": "8px",
      "padding-bottom": "4px",
      "padding-left": "8px",
      gap: "4px",
      "background-color": "rgba(0, 0, 0, 0)",
      color: V138.text,
      "font-size": "11.5px",
      "line-height": "16px",
      opacity: "1",
      cursor: "pointer",
    });
    expect(await styleOf(danger, ["height", "padding-top", "padding-right", "padding-bottom", "padding-left", "color", "background-color"])).toEqual({
      height: "24px",
      "padding-top": "4px",
      "padding-right": "8px",
      "padding-bottom": "4px",
      "padding-left": "8px",
      color: V138.danger,
      "background-color": "rgba(0, 0, 0, 0)",
    });
    expect(await styleOf(disabled, [
      "height", "padding-top", "padding-right", "padding-bottom", "padding-left",
      "background-color", "color", "opacity", "cursor",
    ])).toEqual({
      height: "24px",
      "padding-top": "4px",
      "padding-right": "8px",
      "padding-bottom": "4px",
      "padding-left": "8px",
      "background-color": "rgba(0, 0, 0, 0)",
      color: V138.text,
      opacity: "0.38",
      cursor: "not-allowed",
    });
    // Keyboard focus-visible inside the sheet matches v1.38 selected fill + -1 px inset focus ring.
    await expect(first).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(second).toBeFocused();
    await settle(page);
    expect(await styleOf(second, ["outline-style", "outline-width", "outline-color", "outline-offset", "background-color", "color"])).toEqual({
      "outline-style": "solid",
      "outline-width": "1px",
      "outline-color": V138.focus,
      "outline-offset": "-1px",
      "background-color": V138.selected,
      color: V138.heading,
    });
    // Filtering narrows the list, strips dividers, and Enter activates the first enabled match.
    await filterInput.fill("dup");
    await expect(panel.locator('[role="menuitem"]')).toHaveCount(1);
    await expect(panel.locator('[role="separator"]')).toHaveCount(0);
    await filterInput.press("Enter");
    await expect(panel).toBeHidden();
    await expect(root.locator("#menu-status")).toHaveText("dup:Duplicate");
    // Reopen and tap the scrim above the sheet to dismiss; short menus (< 5 entries) omit the filter bar.
    await trigger.tap();
    await expect(panel).toBeVisible();
    await expect(filterInput).toHaveValue("");
    await page.touchscreen.tap(200, 100);
    await expect(panel).toBeHidden();
    await root.locator("#menu-plain button.j3-button").tap();
    const plainPanel = root.locator("#menu-plain .j3-popover-panel");
    await expect(plainPanel).toBeVisible();
    await expect(plainPanel.locator(".j3-menu-search")).toHaveCount(0);
    await page.touchscreen.tap(200, 100);
    await expect(plainPanel).toBeHidden();
  });
});

test("J3Menu hydrates server-rendered HTML with zero console errors or mismatches", verification({
  component: "j3menu", category: "rendering",
  states: ["closed", "open"], variants: ["default"],
  note: "Chromium SSR + hydration of J3Menu via menu-ssr.ts: verifies zero console warnings/errors during hydration and full interactive opening afterwards.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", msg => { if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text()); });
  page.on("pageerror", err => warnings.push(err.message));
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/menu-ssr.ts").then(() => undefined));
  expect(await page.evaluate(() => window.ssrHtml)).toContain('data-j3-cmp="J3Menu"');
  await page.evaluate(() => window.hydrate());
  expect(await page.evaluate(() => window.ssrHydrated)).toBe(true);
  await page.locator("#ssr-menu button.j3-button").click();
  await expect(page.locator('#ssr-menu [role="menu"]')).toBeVisible();
  expect(warnings).toEqual([]);
});

test("J3Menu in a shadow root judges where focus lands after an item blurred to nothing (#513)", verification({
  component: "j3menu", category: "keyboard",
  states: ["open", "closed"], variants: ["default", "custom-trigger"],
  note: "Chromium event retargeting and native slots, in open and closed shadow roots: after item.blur(), focus beside the menu or in the outer document closes it with one update:open(false); focus on its own trigger, a slotted trigger or a custom element's shadow button keeps it open. The blur is scripted. No screen-reader check.",
}), async ({ page }) => {
  await fixture(page);
  const run = (...args) => page.evaluate(async input => {
    const { lostFocusInShadow } = await import("/tests/browser/menu.ts");
    return lostFocusInShadow(...input);
  }, args);

  for (const mode of ["open", "closed"]) {
    for (const to of ["root", "document"]) {
      expect(await run(mode, "own", to), `${mode} root, focus in the ${to}`)
        .toEqual({ focused: true, afterBlur: [], landed: true, updates: [false], open: false });
    }
    for (const trigger of ["own", "slotted", "custom"]) {
      expect(await run(mode, trigger, "trigger"), `${mode} root, ${trigger} trigger`)
        .toEqual({ focused: true, afterBlur: [], landed: true, updates: [], open: true });
    }
  }
});

test("the default trigger is v1.38's picker button, and its structure frame stays under the pointer (A308)", verification({
  component: "j3menu", category: "appearance",
  states: ["closed", "hover", "open"], variants: ["default", "custom-trigger"],
  note: "Chromium desktop: the default trigger's canvas fill, 1 px structure frame, 400 rose label at rest and its frame under a hovering pointer, against v1.38 html:709 and html:3504; the open trigger leaves this look and a custom trigger slot never takes it.",
}), async ({ page }) => {
  const root = await fixture(page);
  const structure = await root.evaluate(el => {
    const probe = el.appendChild(document.createElement("i"));
    probe.style.color = "var(--color-v5-structure)";
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  });
  expect(structure).not.toBe(V138.line);
  const trigger = root.locator("#menu-full button.j3-button");
  await page.mouse.move(0, 0);
  await settle(page);
  const frame = ["background-color", "border-top-color", "border-top-width", "border-bottom-color", "color", "font-weight"];
  expect(await styleOf(trigger, frame)).toEqual({
    "background-color": V138.canvas, "border-top-color": structure, "border-top-width": "1px", "border-bottom-color": structure, color: "rgb(233, 148, 153)", "font-weight": "400",
  });
  await trigger.hover();
  await settle(page);
  expect((await styleOf(trigger, ["border-top-color"]))["border-top-color"]).toBe(structure);
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await settle(page);
  expect((await styleOf(trigger, ["border-top-color"]))["border-top-color"]).not.toBe(structure);
  await expect(root.locator("#custom-trigger")).not.toHaveClass(/j3-menu-trigger/);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 } });

  test("the default trigger keeps its label colour when :hover stays behind (A308)", verification({
    component: "j3menu", category: "appearance",
    states: ["closed", "hover"], variants: ["default", "touch"],
    note: "Chromium phone emulation (hover: none), with :hover set through the mouse, as a tap can leave it: the label stays v5 text. The trigger stands outside a row, where J3Button alone would turn bright. No real phone.",
  }), async ({ page }) => {
    const root = await fixture(page);
    expect(await page.evaluate(() => matchMedia("(hover: hover)").matches)).toBe(false);
    const trigger = root.locator("#menu-plain button.j3-button");
    await trigger.hover();
    expect(await trigger.evaluate(el => el.matches(":hover"))).toBe(true);
    await settle(page);
    expect((await styleOf(trigger, ["color"])).color).toBe(V138.text);
  });
});

for (const [id, variant] of [["menu-new-tab", "with-filter"], ["menu-new-tab-slot", "item-slot"]]) {
  test(`J3Menu marks a row that opens a new tab with an arrow after its label and in its name (${variant}, #795)`, verification({
    component: "j3menu", category: "appearance",
    states: ["rest", "hover", "disabled"], variants: ["external-link", variant],
    note: "Chromium desktop 1440 px, SPEC link.icons (A354): the 1em arrow stands 4 px plus the link icon gap after the label, in its colour and never underlined; count and keys keep the right edge of an ordinary row, a long label is cut before the arrow, and a disabled row has neither.",
  }), async ({ page }) => {
    const root = await fixture(page);
    await root.locator(`#${id} button.j3-button`).click();
    const rows = root.locator(`#${id} [role="menuitem"]`);
    await expect(rows).toHaveCount(4);
    const checkNames = async () => {
      await expect(rows.nth(0)).toHaveAccessibleName(/^Guide \(opens in a new tab\)/);
      await expect(rows.nth(1)).toHaveAccessibleName(/^Guide here(?!.*new tab)/);
      await expect(rows.nth(2)).toHaveAccessibleName(/long name \(opens in a new tab\)/);
      await expect(rows.nth(3)).toHaveAccessibleName("Guide locked");
    };
    await checkNames();
    await settle(page);
    const read = () => rows.evaluateAll(all => all.map(row => {
      const box = selector => {
        const el = row.querySelector(selector);
        if (!el) return null;
        const { left, right, width, height } = el.getBoundingClientRect();
        return { left, right, width, height };
      };
      const label = row.querySelector(".j3-menu-label");
      const out = row.querySelector(".j3-menu-out");
      return {
        height: row.getBoundingClientRect().height, right: row.getBoundingClientRect().right,
        label: box(".j3-menu-label"), out: box(".j3-menu-out"), count: box(".j3-menu-count"), keys: box(".j3-menu-keys"),
        cut: label.scrollWidth > label.clientWidth, colour: getComputedStyle(label).color,
        ink: out && getComputedStyle(out).backgroundColor, line: getComputedStyle(row).textDecorationLine,
      };
    }));
    const [guide, here, long, locked] = await read();
    expect([guide, here, long, locked].map(row => row.height)).toEqual([24, 24, 24, 24]);
    expect([here.out, locked.out]).toEqual([null, null]);
    for (const row of [guide, long]) {
      expect(row.out.width).toBeCloseTo(11.5, 1);
      expect(row.out.height).toBeCloseTo(11.5, 1);
      expect(row.out.left - row.label.right).toBeCloseTo(4 + 11.5 / 4, 1);
      expect(row.ink).toBe(row.colour);
      expect(row.line).toBe("none");
      expect(row.keys.right).toBeCloseTo(row.right - 8, 1);
    }
    expect([guide.cut, long.cut]).toEqual([false, true]);
    expect(long.out.right).toBeLessThanOrEqual(long.keys.left);
    // The free space stays between the arrow and the count, as in a row without an arrow.
    expect(guide.keys.left - guide.count.right).toBeCloseTo(here.keys.left - here.count.right, 1);

    await rows.nth(0).hover();
    await settle(page);
    const [hovered] = await read();
    expect(hovered.colour).toBe(V138.heading);
    expect(hovered.ink).toBe(V138.heading);

    if (variant === "with-filter") {
      await root.locator(`#${id} input`).fill("guide");
      await expect(rows.nth(0)).toHaveAttribute("aria-label", "Guide (opens in a new tab)");
      await checkNames();
      await expect(rows.nth(0).locator(".j3-menu-out")).toHaveCount(1);
    }
  });
}
