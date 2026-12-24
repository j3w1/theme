import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

async function fixture(page) {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(async () => {
    const { render } = await import("/tests/browser/multiselect.ts");
    render();
    await document.fonts.ready;
  });
}

test("empty, selected and disabled fields and the searchable list", verification({
  component: "j3multiselect", category: "appearance", states: ["empty", "selected", "disabled", "hover", "open"],
  variants: ["searchable"], note: "Chromium computed values and accessibility tree. No screen reader claim.",
}), async ({ page }) => {
  await fixture(page);
  const empty = page.locator("#empty");
  await expect(empty).toHaveAccessibleName("Colours Choose");
  await expect(empty).toHaveCSS("height", "24px");
  await expect(empty).toHaveCSS("border-top-color", "rgb(152, 111, 114)");
  await empty.hover();
  await expect(empty).toHaveCSS("border-top-color", "rgb(229, 57, 53)");
  await expect(empty).toHaveCSS("background-color", "rgb(0, 0, 0)");
  const disabled = page.locator(".j3-multiselect:has(#disabled)");
  await expect(disabled.locator("button:disabled")).toHaveCount(3);
  await expect(disabled.locator(".j3-multiselect-frame")).toHaveCSS("opacity", "0.38");
  const trigger = page.locator("#topics");
  await expect(trigger).toHaveAccessibleName("Topics · 2 selected items");
  await expect(trigger).toHaveCSS("font-size", "11.5px");
  const chip = page.locator(".j3-multiselect:has(#topics) .j3-chip").first();
  await expect(chip).toHaveCSS("height", "18px");
  await expect(chip).toHaveCSS("column-gap", "4px");
  await expect(chip.locator("svg")).toHaveCSS("width", "7px");
  await trigger.locator("svg").click();
  const list = page.getByRole("listbox", { name: "Topics" });
  await expect(list).toHaveAttribute("aria-multiselectable", "true");
  await expect(trigger).toHaveAttribute("aria-controls", await list.getAttribute("id"));
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(list.getByRole("option", { selected: true })).toHaveCount(2);
  const row = list.getByRole("option").first();
  await expect(row).toHaveCSS("height", "24px");
  await expect(row).toHaveCSS("background-color", "rgb(13, 7, 7)");
  await expect(row).toHaveCSS("font-weight", "700");
  const box = row.locator(".j3-multiselect-box");
  await expect(box).toHaveCSS("width", "16px");
  await expect(box).toHaveCSS("background-color", "rgb(125, 19, 16)");
  await expect(list.getByRole("option").last().locator(".j3-multiselect-box")).toHaveCSS("border-top-color", "rgb(200, 26, 26)");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(list.getByRole("option", { selected: true })).toHaveCount(0);
  await expect(trigger).toHaveAccessibleName("Topics Choose");
});

test("Space and Enter toggle in place, type-ahead roves and Escape returns to the opener", verification({
  component: "j3multiselect", category: "keyboard", states: ["empty", "open", "selected", "disabled", "focus-visible"],
  variants: ["default"], note: "Chromium keyboard events, including a change of trigger contents.",
}), async ({ page }) => {
  await fixture(page);
  const trigger = page.locator("#empty");
  await page.keyboard.press("Tab");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveCSS("outline-offset", "2px");
  await trigger.press("ArrowDown");
  const list = page.getByRole("listbox");
  await expect(list.getByRole("separator")).toHaveCount(1);
  for (const [key, label] of [["ArrowUp", "Blue"], ["ArrowLeft", "Rose"], ["Home", "Red"], ["End", "Blue"], ["r", "Red"]]) {
    await page.keyboard.press(key);
    await expect(list.getByRole("option", { name: label })).toBeFocused();
  }
  await page.keyboard.press("Space");
  await expect(list.getByRole("option", { selected: true })).toHaveText("Red");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(list.getByRole("option", { selected: true })).toHaveCount(2);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAccessibleName("Colours · 2 selected items");
  await page.getByRole("button", { name: "Remove Red" }).first().click();
  await expect(trigger).toHaveAccessibleName("Colours · 1 selected item");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("search takes printable keys, preserves selections and lets Space toggle the focused row", verification({
  component: "j3multiselect", category: "keyboard", states: ["open", "filtered", "selected"],
  variants: ["searchable"], note: "Chromium focus and input events. No IME or manual check.",
}), async ({ page }) => {
  await fixture(page);
  const trigger = page.locator("#topics");
  await trigger.press("Enter");
  const input = page.getByPlaceholder("Filter topics");
  await expect(input).toBeFocused();
  await input.press("ArrowDown");
  await page.keyboard.press("g");
  await expect(input).toHaveValue("g");
  await input.press("Enter");
  const guides = page.getByRole("option", { name: "Guides" });
  await expect(guides).toHaveAttribute("aria-selected", "true");
  await input.press("ArrowDown");
  await page.keyboard.press("Space");
  await expect(guides).toBeFocused();
  await expect(guides).toHaveAttribute("aria-selected", "false");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAccessibleName("Topics · 2 selected items");
});

for (const side of ["below", "above"]) {
  test(`the ${side} popup borders only the overhangs before and after Clear`, verification({
    component: "j3multiselect", category: "appearance", states: ["open", "selected", "empty"],
    variants: ["searchable", side], note: "Chromium geometry and computed borders of a framed trigger.",
  }), async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await fixture(page);
    const field = page.locator(".j3-multiselect:has(#topics)");
    await field.evaluate((el, side) => {
      if (side === "above") el.style.cssText = "position:fixed;bottom:16px;right:16px";
      el.style.maxWidth = "190px"; // Clearing a wrapped row changes both dimensions of the anchor.
    }, side);
    const trigger = field.locator("#topics");
    await trigger.locator("svg").click();
    const panel = field.locator(".j3-popover-panel");
    for (const state of ["filled", "cleared", "empty"]) {
      if (state === "cleared") await panel.getByRole("button", { name: "Clear", exact: true }).click();
      if (state === "empty") {
        await page.keyboard.press("Escape");
        await expect(panel).toHaveCount(0);
        await trigger.click();
      }
      await expect(field.locator(".j3-chip")).toHaveCount(state === "filled" ? 2 : 0);
      await expect(trigger).toHaveAttribute("data-j3-join", side);
      await expect(trigger).toHaveCSS("border-color", "rgb(229, 57, 53)");
      await expect(panel).toHaveAttribute("data-side", side);
      const edge = side === "above" ? "bottom" : "top";
      await expect(panel).toHaveCSS(`border-${edge}-width`, "0px");
      // Allow the popup's ResizeObserver to follow the changed trigger.
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const anchor = await trigger.boundingBox();
      const box = await panel.boundingBox();
      if (side === "above") expect(box.y + box.height).toBe(anchor.y);
      else expect(box.y).toBe(anchor.y + anchor.height);
      expect(box.width).toBeGreaterThan(anchor.width);
      const overhangs = await panel.evaluate((el, edge) => ["::before", "::after"].map(pseudo => {
        const style = getComputedStyle(el, pseudo);
        return [style[edge], style.height, style.backgroundColor, parseFloat(style.width)];
      }), edge);
      const left = anchor.x - box.x;
      const right = box.x + box.width - anchor.x - anchor.width;
      expect(overhangs).toEqual([
        ["0px", "1px", "rgb(200, 26, 26)", left],
        ["0px", "1px", "rgb(200, 26, 26)", right],
      ]);
    }
  });
}

test("a long chip wraps inside a narrow field at 200% text size", verification({
  component: "j3multiselect", category: "reflow", states: ["selected"],
  variants: ["narrow"], note: "Chromium text ranges at a 32 px root font size, without page zoom.",
}), async ({ page }) => {
  await fixture(page);
  const field = page.locator(".j3-multiselect:has(#wrapped)");
  await field.evaluate(el => {
    document.documentElement.style.fontSize = "32px";
    el.style.width = "184px";
  });
  const chips = field.locator(".j3-chip");
  const chip = chips.first();
  await expect(chip).toHaveCSS("font-size", "22px");
  const lines = await chip.evaluate(el => {
    const text = document.createRange();
    text.selectNodeContents(el);
    text.setEndBefore(el.querySelector("button"));
    return Array.from(text.getClientRects(), rect => rect.toJSON());
  });
  expect(lines.length).toBeGreaterThan(1);
  const box = await chip.boundingBox();
  for (const line of lines) {
    expect(line.top).toBeGreaterThanOrEqual(box.y);
    expect(line.bottom).toBeLessThanOrEqual(box.y + box.height);
    expect(line.left).toBeGreaterThanOrEqual(box.x);
    expect(line.right).toBeLessThanOrEqual(box.x + box.width);
  }
  expect((await chips.nth(1).boundingBox()).y).toBeGreaterThan(box.y + box.height);
  expect(await field.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

const widthTopics = ["Releases", "Components", "Guides", "App themes"];
const longer = "Release notes for the next version now"; // past 260 px, inside 360 px
const longest = longer + " with every component change listed";
async function openWidth(page, kind, options, textSize = 1) {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(async ([kind, options, textSize]) => {
    if (textSize !== 1) document.documentElement.style.fontSize = 16 * textSize + "px";
    const { renderWidth } = await import("/tests/browser/multiselect.ts");
    renderWidth(kind, options);
    await document.fonts.ready;
  }, [kind, options, textSize]);
  await page.locator("#width").click();
  const panel = page.locator(".j3-popover-panel");
  await expect(panel).toBeVisible();
  return panel;
}
const cut = locator => locator.evaluate(el => el.scrollWidth > el.clientWidth);

for (const kind of ["multiselect", "select"]) {
  test(`the ${kind} list grows with its options up to 360 px, then ends them in an ellipsis`, verification({
    component: "j3" + kind, category: "appearance", states: ["open"], variants: ["searchable"],
    note: "Chromium layout of the anchored list, one option past 260 px and one past the 360 px limit (A207).",
  }), async ({ page }) => {
    let panel = await openWidth(page, kind, [...widthTopics, longer]);
    const width = await panel.evaluate(el => el.getBoundingClientRect().width);
    expect(width).toBeGreaterThan(262);
    expect(width).toBeLessThanOrEqual(Math.min(360, page.viewportSize().width - 12));
    expect(await cut(panel.locator(".j3-select-text").last())).toBe(false);
    expect(await cut(panel.getByRole("option").last())).toBe(false);

    panel = await openWidth(page, kind, [...widthTopics, longest]);
    const limit = Math.min(360, page.viewportSize().width - 12);
    expect(await panel.evaluate(el => el.getBoundingClientRect().width)).toBeCloseTo(limit, 0);
    const text = panel.locator(".j3-select-text").last();
    expect(await cut(text)).toBe(true);
    await expect(text).toHaveCSS("text-overflow", "ellipsis");
    // The text gives way, so the row itself never cuts a letter.
    expect(await cut(panel.getByRole("option").last())).toBe(false);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test("the filter's text is not cut at 200% text size", verification({
  component: "j3multiselect", category: "reflow", states: ["open"], variants: ["searchable"],
  note: "Chromium at a 32 px root font: the placeholder's measured width against the filter input (A207).",
}), async ({ page }) => {
  const panel = await openWidth(page, "multiselect", widthTopics, 2);
  const [room, text] = await panel.locator(".j3-select-filter input").evaluate(input => {
    const probe = document.body.appendChild(document.createElement("span"));
    probe.style.cssText = `position:absolute;white-space:pre;font:${getComputedStyle(input).font}`;
    probe.textContent = input.placeholder;
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    return [input.clientWidth, width];
  });
  expect(text).toBeGreaterThan(100);
  expect(room).toBeGreaterThanOrEqual(text);
  // Clear's text stays centred in its button, though its line is taller than the button here.
  const off = await panel.locator(".j3-multiselect-clear").evaluate(button => {
    const range = document.createRange();
    range.selectNodeContents(button);
    const [line, box] = [range.getBoundingClientRect(), button.getBoundingClientRect()];
    return line.top + line.height / 2 - (box.top + box.height / 2);
  });
  expect(Math.abs(off)).toBeLessThanOrEqual(1);
  // Four short rows fit, so letters that hang below a row must not make the list scroll.
  const scroll = await panel.locator(".j3-scroll-area-viewport").evaluate(el => el.scrollHeight - el.clientHeight);
  expect(scroll).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("the list has its full width and meets its trigger from its first frame under reduced motion", verification({
  component: "j3multiselect", category: "motion", states: ["open"], variants: ["searchable", "reduced-motion"],
  note: "Chromium with prefers-reduced-motion: every width the opening list shows (A207) and its gap to the trigger (#666), frame by frame.",
}), async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fixture(page);
  const frames = await page.evaluate(async () => {
    const trigger = document.querySelector("#topics");
    trigger.click();
    const seen = [];
    for (let frame = 0; frame < 60 && seen.length < 6; frame++) {
      await new Promise(done => requestAnimationFrame(done));
      const panel = document.querySelector(".j3-popover-panel:popover-open");
      if (!panel) continue;
      const box = panel.getBoundingClientRect();
      seen.push({ width: box.width, gap: box.top - trigger.getBoundingClientRect().bottom });
    }
    return seen;
  });
  expect(frames).toHaveLength(6);
  expect(new Set(frames.map(frame => frame.width)).size).toBe(1);
  // The seam's margin once came a frame after its border, so the list sat 1 px high and the test above could read it there.
  expect(frames.map(frame => frame.gap)).toEqual([0, 0, 0, 0, 0, 0]);
});

test.describe("coarse pointer", () => {
  test.use({ hasTouch: true, viewport: { width: 412, height: 800 } });
  test("long choices open in a searchable bottom sheet at desktop sizes", verification({
    component: "j3multiselect", category: "appearance", states: ["open", "filtered", "selected"],
    variants: ["sheet"], note: "Chromium touch emulation only, without a soft keyboard.",
  }), async ({ page }) => {
    await fixture(page);
    const trigger = page.locator("#long");
    await expect(trigger).toHaveCSS("height", "24px");
    await trigger.tap();
    const sheet = page.locator(".j3-popover-panel[data-sheet]");
    await expect(sheet).toHaveCSS("bottom", "0px");
    const search = sheet.locator('[data-j3-cmp="J3SearchField"]');
    await expect(search.getByRole("textbox", { name: "Filter options" })).toBeVisible();
    await expect(sheet.locator(".j3-select-search")).toHaveCSS("height", "42px");
    await expect(sheet.getByRole("option")).toHaveCount(80);
    const input = sheet.getByRole("textbox");
    await expect(input).not.toBeFocused();
    await input.fill("79");
    const row = sheet.getByRole("option", { name: "Branch 79" });
    await expect(row).toHaveCSS("height", "24px");
    await row.tap();
    await expect(row).toHaveAttribute("aria-selected", "true");
    await expect(sheet).toBeVisible();
  });

  test("Escape in the sheet's filter clears its text first, then closes", verification({
    component: "j3multiselect", category: "keyboard", states: ["open", "filtered"],
    variants: ["sheet"], note: "Chromium touch emulation at 412 px with a hardware keyboard (#626). No device or soft keyboard claim.",
  }), async ({ page }) => {
    await fixture(page);
    const trigger = page.locator("#long");
    const sheet = page.locator(".j3-popover-panel[data-sheet]");
    const filter = sheet.getByRole("textbox", { name: "Filter options" });
    await trigger.tap();
    await expect(sheet).toBeVisible();
    // Only a focused option hands its keys to the filter.
    await page.keyboard.press("7");
    await expect(filter).toHaveValue("");
    await filter.tap();
    await page.keyboard.type("79");
    await expect(sheet.getByRole("option")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(filter).toHaveValue("");
    await expect(filter).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();
    // From an option it closes at once, with text in the filter.
    await trigger.tap();
    await filter.tap();
    await page.keyboard.type("79");
    await page.keyboard.press("ArrowDown");
    await expect(sheet.getByRole("option")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});

for (const kind of ["multiselect", "select"]) {
  test(`the ${kind} filter stays put while only the rows scroll`, verification({
    component: "j3" + kind, category: "reflow", states: ["open"], variants: ["searchable"],
    note: "Chromium layout of a long anchored list (#586): the filter is outside the scroller. Sideways containment is what draws the rows on whole device pixels.",
  }), async ({ page }) => {
    // The opening rise moves the list 2 px, so it is off while places are measured.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(async (value) => {
      const { renderWidth } = await import("/tests/browser/multiselect.ts");
      renderWidth(value, Array.from({ length: 80 }, (_, n) => "Branch " + n));
      await document.fonts.ready;
    }, kind);
    await page.locator("#width").click();
    const panel = page.locator(".j3-popover-panel");
    const viewport = panel.locator(":scope > .j3-scroll-area > .j3-scroll-area-viewport");
    const filter = panel.locator(":scope > .j3-select-search");
    await expect(filter).toBeVisible();
    await expect(viewport).toHaveCSS("overscroll-behavior-x", "contain");
    const before = await filter.boundingBox();
    await viewport.evaluate(el => { el.scrollTop = 300; });
    await expect.poll(() => viewport.evaluate(el => el.scrollTop)).toBe(300);
    expect(await filter.boundingBox()).toEqual(before);
    expect((await viewport.boundingBox()).y).toBeGreaterThanOrEqual(before.y + before.height - 0.01);
    // From the filter, the arrow keys still bring the first row back into view.
    await page.getByRole("textbox", { name: "Filter options" }).press("ArrowDown");
    const row = await panel.locator('[role="option"]:focus').boundingBox();
    const box = await viewport.boundingBox();
    expect(row.y).toBeGreaterThanOrEqual(box.y - 0.5);
    expect(row.y + row.height).toBeLessThanOrEqual(box.y + box.height + 0.5);
  });

  test(`Tab goes from the ${kind} filter straight to an option of a long list, and back`, verification({
    component: "j3" + kind, category: "keyboard", states: ["open", "focus-visible"], variants: ["searchable"],
    note: "Chromium keyboard events on an 80-row anchored list with nothing chosen, so Clear is disabled (#586): the scrolling list is no Tab stop of its own.",
  }), async ({ page }) => {
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(async (value) => {
      const { renderWidth } = await import("/tests/browser/multiselect.ts");
      renderWidth(value, Array.from({ length: 80 }, (_, n) => "Branch " + n));
      await document.fonts.ready;
    }, kind);
    await page.locator("#width").click();
    const panel = page.locator(".j3-popover-panel");
    const viewport = panel.locator(":scope > .j3-scroll-area > .j3-scroll-area-viewport");
    const filter = page.getByRole("textbox", { name: "Filter options" });
    // The list does scroll: without that it would be no Tab stop anyway.
    await expect.poll(() => viewport.evaluate(el => el.scrollHeight > el.clientHeight + 1)).toBe(true);
    await filter.focus();
    await page.keyboard.press("Tab");
    await expect(panel.getByRole("option").first()).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(filter).toBeFocused();
  });

  test(`at the end of the ${kind} list the wheel goes on to the page`, verification({
    component: "j3" + kind, category: "reflow", states: ["open"], variants: ["searchable"],
    note: "Chromium mouse wheel over an 80-row anchored list on a tall page (scroll.behaviour): the list scrolls first, and from its end the page does.",
  }), async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(async (value) => {
      const { renderWidth } = await import("/tests/browser/multiselect.ts");
      renderWidth(value, Array.from({ length: 80 }, (_, n) => "Branch " + n));
      const tall = document.body.appendChild(document.createElement("div"));
      tall.style.height = "3000px";
      await document.fonts.ready;
    }, kind);
    await page.locator("#width").click();
    const viewport = page.locator(".j3-popover-panel > .j3-scroll-area > .j3-scroll-area-viewport");
    await expect(viewport).toHaveCSS("overscroll-behavior-y", "auto");
    await viewport.hover();
    await page.mouse.wheel(0, 60);
    await expect.poll(() => viewport.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await viewport.evaluate(el => { el.scrollTop = el.scrollHeight; });
    // A new wheel gesture: Chromium keeps one gesture on the scroller it began on.
    await page.waitForTimeout(700);
    await page.mouse.wheel(0, 60);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  });
}

test.describe("list sheet", () => {
  test.use({ hasTouch: true, viewport: { width: 412, height: 800 } });
  for (const kind of ["multiselect", "select"]) {
    test(`the ${kind} sheet keeps its scrolling to itself`, verification({
      component: "j3" + kind, category: "reflow", states: ["open"], variants: ["sheet"],
      note: "Computed style in Chromium with a coarse pointer (scroll.behaviour): an open sheet contains its scroll. No real touch scrolling.",
    }), async ({ page }) => {
      await page.goto("/tests/browser/harness.html");
      await page.evaluate(async (value) => {
        const { renderWidth } = await import("/tests/browser/multiselect.ts");
        renderWidth(value, Array.from({ length: 80 }, (_, n) => "Branch " + n));
      }, kind);
      await page.locator("#width").tap();
      const viewport = page.locator(".j3-popover-panel[data-sheet] > .j3-scroll-area > .j3-scroll-area-viewport");
      await expect(viewport).toHaveCSS("overscroll-behavior-y", "contain");
    });
  }
});
