import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's final computed values for J3Segmented, measured in Chromium (Playwright's bundled build) from
// design/docs-site-v1.38.html at 1440 x 900 with the real fonts: route #j3segmented, the States card's Default,
// Disabled option (38%) and Disabled group specimens (View: All chosen, New, Changed), each read at rest, under a real
// pointer (hover and press on an unchosen and on the chosen segment, and a click) and under a real Tab and arrow keys,
// including the dividers' ::before. getComputedStyle and getBoundingClientRect relative to the group's own box. Pinned
// here, so a changed token or rule fails.
const V138 = {
  text: "rgb(233, 148, 153)", // v5 text: the group
  muted: "rgb(212, 134, 139)", // v5 muted: an unchosen segment
  heading: "rgb(244, 238, 238)", // v5 heading: the chosen segment
  bright: "rgb(255, 162, 167)", // v5 bright: a hovered segment
  structure: "rgb(106, 28, 26)", // v5 structure: the frame and the dividers
  canvas: "rgb(0, 0, 0)", // v5 canvas
  select: "rgb(66, 15, 12)", // v5 select: the thumb, and a pressed segment
  selected: "rgb(20, 8, 8)", // v5 selected: a hovered segment
  thumbHover: "rgb(74, 22, 20)", // wine-425, html:3695: color.v5.on-hover (D-062)
  thumbPress: "rgb(58, 17, 16)", // wine-375, html:3699: color.v5.on-press (D-062)
  focus: "rgb(229, 57, 53)", // v5 focus
  clear: "rgba(0, 0, 0, 0)",
};
const DIVIDER = `linear-gradient(rgba(0, 0, 0, 0), ${V138.structure} 12%, ${V138.structure} 88%, rgba(0, 0, 0, 0))`;

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/segmented.ts").then(() => undefined));
  const root = page.locator("#segmented");
  await expect(root.locator("[data-id='default'] > .j3-segmented-thumb")).toBeVisible();
  await expect(root.locator("[data-id='default']")).toHaveClass(/j3-segmented--ready/);
  await root.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(animation => animation.finished)));
  return root;
};

/** Waits for every running transition and animation under the root to end, so the values read are the settled ones. */
const settle = root => root.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(animation => animation.finished)));

/** v1.38 places the thumb from the chosen segment's offset box (ui.js:256): whole pixels, inside the 1 px frame. */
const offsetBox = (group, index) => group.locator("button").nth(index).evaluate(el => ({ x: el.offsetLeft + 1, y: el.offsetTop + 1, width: el.offsetWidth, height: el.offsetHeight }));

const at = (root, id) => root.locator(`[data-id='${id}']`);
const events = page => page.evaluate(() => [...window.segmentedEvents]);

/** A colour token resolved the way the browser computes a colour. */
const colour = (root, name) => root.evaluate((el, name) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.color = `var(${name})`;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, name);

/** Each listed part's box relative to the group's own box, with the computed values the tests compare. */
const measure = (component, parts) => component.evaluate((root, parts) => {
  const origin = root.getBoundingClientRect();
  const read = (el, pseudo) => {
    if (!el) return null;
    const style = getComputedStyle(el, pseudo);
    const box = el.getBoundingClientRect();
    return {
      x: pseudo ? style.left : box.x - origin.x, y: pseudo ? style.top : box.y - origin.y,
      width: pseudo ? style.width : box.width, height: pseudo ? style.height : box.height,
      display: style.display, padding: style.padding, minHeight: style.minHeight, color: style.color, opacity: style.opacity,
      fontSize: style.fontSize, lineHeight: style.lineHeight, fontWeight: style.fontWeight, zIndex: style.zIndex, position: style.position,
      border: `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`, radius: style.borderTopLeftRadius,
      background: style.backgroundColor, image: style.backgroundImage, cursor: style.cursor, content: style.content,
      outline: `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`, outlineStyle: style.outlineStyle, outlineOffset: style.outlineOffset,
    };
  };
  return Object.fromEntries(Object.entries(parts).map(([name, selector]) => {
    const [path, pseudo] = selector.split("::");
    return [name, read(path ? root.querySelector(path) : root, pseudo ? `::${pseudo}` : undefined)];
  }));
}, parts);

const PARTS = {
  root: "", thumb: ".j3-segmented-thumb",
  first: "button:nth-of-type(1)", second: "button:nth-of-type(2)", third: "button:nth-of-type(3)",
  divider2: "button:nth-of-type(2)::before", divider3: "button:nth-of-type(3)::before",
};

test("J3Segmented Default: the v1.38 frame, thumb, segments and dividers", verification({
  component: "j3segmented", category: "appearance",
  states: ["default", "chosen", "unchosen"], variants: ["default"],
  note: "Chromium computed style and layout against the measured v1.38 values (inventory row 17, Default; button.groups, button.selected). Text widths depend on the installed mono face and are not compared. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const m = await measure(at(root, "default"), PARTS);
  expect(m.root).toMatchObject({ display: "flex", height: 24, position: "relative", border: `1px solid ${V138.structure}`, radius: "0px", background: V138.canvas, color: V138.text, fontSize: "13px", lineHeight: "18px" });
  expect(m.thumb).toMatchObject({ ...await offsetBox(at(root, "default"), 0), position: "absolute", zIndex: "0", background: V138.select });
  expect(m.thumb).toMatchObject({ x: 1, y: 1, height: 22 });
  expect(m.first).toMatchObject({ x: 1, y: 1, height: 22, minHeight: "22px", padding: "0px 8px", zIndex: "1", background: V138.clear, color: V138.heading, fontWeight: "700", fontSize: "11.5px", lineHeight: "22px", cursor: "pointer", outlineStyle: "none" });
  for (const segment of [m.second, m.third]) {
    expect(segment).toMatchObject({ y: 1, height: 22, padding: "0px 8px", background: V138.clear, color: V138.muted, fontWeight: "400", fontSize: "11.5px", lineHeight: "22px" });
  }
  // The divider beside the chosen segment hides; the one between two resting segments shows. Its 20 % top and 60 %
  // height of the 22 px segment compute in Chromium's 1/64 px layout units, as v1.38's do.
  for (const divider of [m.divider2, m.divider3]) {
    expect(divider).toMatchObject({ content: '""', position: "absolute", x: "0px", y: "4.39062px", width: "1px", height: "13.1875px", image: DIVIDER });
  }
  expect([m.divider2.opacity, m.divider3.opacity]).toEqual(["0", "1"]);
  expect(await at(root, "default").locator("button:nth-of-type(1)").evaluate(el => getComputedStyle(el, "::before").content)).toBe("none");
  // Each label reserves its bold width: choosing it never moves its neighbours.
  expect(await at(root, "default").locator(".j3-segmented-text").evaluateAll(list => list.map(text => getComputedStyle(text, "::after").fontWeight))).toEqual(["700", "700", "700"]);
  for (const [value, name] of [[V138.text, "--color-v5-text"], [V138.muted, "--color-v5-muted"], [V138.heading, "--color-v5-heading"], [V138.structure, "--color-v5-structure"], [V138.select, "--color-v5-select"]]) {
    expect(value).toBe(await colour(root, name));
  }
});

test("J3Segmented hover and press: the lift and press fills, the deeper thumb, and the dividers beside them hide", verification({
  component: "j3segmented", category: "appearance",
  states: ["hover", "pressed", "chosen-hover", "chosen-pressed"], variants: ["default"],
  note: "Chromium: a real pointer over and held down on New (unchosen) and on All (chosen) of the Default specimen, against the measured v1.38 values (button.selected: #140808 lift with #ffa2a7 text, #420f0c press; the thumb deepens to wine-425 on hover and wine-375 on press, html:3695 and :3699). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const group = at(root, "default");
  await group.locator("button").nth(1).hover();
  await settle(root);
  const hover = await measure(group, PARTS);
  expect(hover.second).toMatchObject({ background: V138.selected, color: V138.bright });
  expect([hover.divider2.opacity, hover.divider3.opacity]).toEqual(["0", "0"]);
  expect(hover.thumb.background).toBe(V138.select);
  await page.mouse.down();
  await settle(root);
  const press = await measure(group, PARTS);
  expect(press.second).toMatchObject({ background: V138.select, color: V138.bright, outlineStyle: "none" });
  await page.mouse.up();
  await page.mouse.move(0, 0);
  // The press chose New: its thumb deepens under the pointer and further under a press.
  expect(await events(page)).toEqual(["default:New"]);
  await group.locator("button").nth(1).hover();
  await settle(root);
  expect((await measure(group, PARTS)).thumb.background).toBe(V138.thumbHover);
  await page.mouse.down();
  await settle(root);
  expect((await measure(group, PARTS)).thumb.background).toBe(V138.thumbPress);
  await page.mouse.up();
  expect(V138.selected).toBe(await colour(root, "--color-v5-selected"));
  expect(V138.bright).toBe(await colour(root, "--color-v5-bright"));
  expect(V138.thumbHover).toBe(await colour(root, "--color-v5-on-hover"));
  expect(V138.thumbPress).toBe(await colour(root, "--color-v5-on-press"));
});

test("J3Segmented Disabled option (38%) and Disabled group: faded, not-allowed, unchanged under the pointer", verification({
  component: "j3segmented", category: "appearance",
  states: ["disabled-option", "disabled-group", "disabled-hover"], variants: ["default"],
  note: "Chromium computed style against the measured v1.38 values (inventory row 17: Disabled option (38%), Disabled group; A18 B2: no hover change when disabled), at rest and under a real pointer. A disabled chosen segment fades the thumb too (html:2214). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const option = at(root, "disabled-option");
  await page.mouse.move(0, 0);
  const resting = await measure(option, PARTS);
  expect(resting.third).toMatchObject({ opacity: "0.38", cursor: "not-allowed", background: V138.clear, color: V138.muted });
  expect([resting.first.opacity, resting.second.opacity, resting.thumb.opacity]).toEqual(["1", "1", "1"]);
  await option.locator("button").nth(2).hover({ force: true });
  await settle(root);
  expect(await measure(option, PARTS)).toEqual(resting);
  const all = await measure(at(root, "disabled-group"), PARTS);
  for (const segment of [all.first, all.second, all.third]) expect(segment).toMatchObject({ opacity: "0.38", cursor: "not-allowed" });
  expect(all.thumb).toMatchObject({ opacity: "0.38", background: V138.select });
  await at(root, "disabled-group").locator("button").nth(1).click({ force: true });
  expect(await events(page)).toEqual([]);
});

test("J3Segmented focus: the 1 px ring 1 px inside the chosen segment, above its neighbours, never after a mouse press", verification({
  component: "j3segmented", category: "keyboard",
  states: ["focus-visible", "mouse-press"], variants: ["default"],
  note: "Chromium: Tab from the button before the group focuses its chosen segment, which computes a 1 px solid #e53935 outline at -1 px and z-index 4 (v1.38 html:3596, A14 inset inside groups, measured under a real Tab); a mouse press chooses a segment and leaves no ring. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await root.locator("#before").focus();
  await page.keyboard.press("Tab");
  const chosen = at(root, "journey").locator("button").nth(1);
  await expect(chosen).toBeFocused();
  expect((await measure(at(root, "journey"), { second: "button:nth-of-type(2)" })).second).toMatchObject({ outline: `1px solid ${V138.focus}`, outlineOffset: "-1px", zIndex: "4" });
  const next = at(root, "default").locator("button").nth(2);
  await next.click();
  await expect(next).toBeFocused();
  await expect(next).toHaveAttribute("aria-checked", "true");
  expect(await next.evaluate(el => [el.matches(":focus-visible"), getComputedStyle(el).outlineStyle])).toEqual([false, "none"]);
  // The thumb slides to the chosen segment.
  const { width, height, ...place } = await offsetBox(at(root, "default"), 2);
  await expect.poll(async () => { await settle(root); const { x, y } = (await measure(at(root, "default"), PARTS)).thumb; return { x, y }; }).toEqual(place);
});

test("J3Segmented keyboard journey: one tab stop, arrows choose and skip the disabled segment, Tab leaves", verification({
  component: "j3segmented", category: "keyboard",
  states: ["focus-visible", "chosen"], variants: ["default"],
  note: "Chromium, real keys: Tab enters at the chosen segment; ArrowRight and ArrowDown choose and focus the next enabled segment, skipping the disabled one and wrapping; ArrowLeft and ArrowUp go back; Home and End go to the ends; Tab and Shift+Tab leave the group as one stop. A disabled group is never a stop. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const segments = at(root, "journey").locator("button");
  await root.locator("#before").focus();
  await page.keyboard.press("Tab");
  await expect(segments.nth(1)).toBeFocused();
  expect(await segments.evaluateAll(list => list.map(segment => segment.tabIndex))).toEqual([-1, 0, -1, -1]);
  await page.keyboard.press("ArrowRight");
  await expect(segments.nth(3)).toBeFocused();
  await expect(segments.nth(3)).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("ArrowDown");
  await expect(segments.nth(0)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(segments.nth(3)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(segments.nth(1)).toBeFocused();
  await page.keyboard.press("Home");
  await expect(segments.nth(0)).toBeFocused();
  await page.keyboard.press("End");
  await expect(segments.nth(3)).toBeFocused();
  expect(await events(page)).toEqual(["journey:Four", "journey:One", "journey:Four", "journey:Two", "journey:One", "journey:Four"]);
  await page.keyboard.press("Tab");
  await expect(root.locator("#after")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(segments.nth(3)).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(root.locator("#before")).toBeFocused();
  expect(await page.evaluate(() => [...document.querySelectorAll("[data-id='disabled-group'] button, [data-id='fieldset'] button")].map(segment => segment.matches(":disabled")))).toEqual([true, true, true, true, true]);
});

test("J3Segmented names and states: radiogroup named by its label or field label, radios with aria-checked", verification({
  component: "j3segmented", category: "structure",
  states: ["chosen", "disabled", "required", "invalid"], variants: ["standalone", "in-field"],
  note: "Chromium accessibility tree through Playwright role queries: the radiogroup is named by its label, or the J3Field's label inside a field with the field's help as its description and its required state; each radio is named by its text and reports checked. v1.38 sets no aria-busy or aria-pressed. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const view = at(root, "default");
  await expect(view).toHaveAttribute("role", "radiogroup");
  await expect(view).toHaveAccessibleName("View");
  await expect(view.getByRole("radio", { name: "All", checked: true })).toHaveCount(1);
  await expect(view.getByRole("radio", { name: "New", checked: false })).toHaveCount(1);
  await expect(at(root, "disabled-option").getByRole("radio", { name: "Changed" })).toBeDisabled();
  const field = root.getByRole("radiogroup", { name: "Issues" });
  await expect(field).toHaveAccessibleDescription("Archived issues are read-only.");
  await expect(field).toHaveAttribute("aria-required", "true");
  await expect(root.locator("[aria-busy], [aria-pressed]")).toHaveCount(0);
});

test("J3Segmented wraps into balanced rows when the segments do not fit", verification({
  component: "j3segmented", category: "reflow",
  states: ["wrapped"], variants: ["four-options"],
  note: "Chromium: four segments in a 220 px box wrap into two rows of two (v1.38's balanced wrapping, ui.js measure), each row filling the width, the second row marked data-next and each row start data-first, and the thumb sits on the chosen segment in the second row. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const group = at(root, "wrapped");
  await expect(group).toHaveClass(/j3-segmented--wrapped/);
  const layout = await group.evaluate(el => [...el.querySelectorAll("button")].map(button => ({
    first: button.dataset.first ?? null, next: button.dataset.next ?? null, basis: button.style.flexBasis, top: button.offsetTop,
  })));
  expect(layout.map(({ first, next, basis }) => [first, next, basis])).toEqual([["true", null, "50%"], [null, null, "50%"], ["true", "true", "50%"], [null, "true", "50%"]]);
  expect(layout[0].top).toBe(layout[1].top);
  expect(layout[2].top).toBeGreaterThan(layout[0].top);
  const { width, height, ...place } = await offsetBox(group, 2);
  await expect.poll(async () => { await settle(root); const { x, y } = (await measure(group, PARTS)).thumb; return { x, y }; }).toEqual(place);
});

test("J3Segmented on a coarse pointer: the intact group scrolls sideways in a named scroll area", verification({
  component: "j3segmented", category: "reflow",
  states: ["default", "overflow", "focus-visible"], variants: ["coarse-pointer"],
  note: "Chromium with touch emulation (pointer: coarse), as v1.38 wraps the track in its scroll area on phones (ui.js J3Segmented): the group sits in a horizontal J3ScrollArea named by its label, and stays a radiogroup with its id and segments. End scrolls the last segment into view. No manual screen reader claim.",
}), async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 }, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/segmented.ts").then(() => undefined));
  const group = page.locator("[data-id='default']");
  await expect(group).toBeVisible();
  const rail = page.locator(".j3-segmented-rail:has([data-id='default'])");
  await expect(rail).toHaveClass(/j3-scroll-area--horizontal/);
  await expect(rail.locator(".j3-scroll-area-viewport")).toHaveAttribute("aria-label", "View");
  await expect(group.getByRole("radio")).toHaveCount(3);
  const overflow = at(page, "wrapped");
  await page.locator("#narrow").evaluate(el => { el.style.width = "125px"; });
  const viewport = page.locator(".j3-scroll-area-viewport:has([data-id='wrapped'])");
  await expect.poll(() => viewport.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  const options = overflow.getByRole("radio");
  await options.first().focus();
  expect(await viewport.evaluate(el => el.scrollLeft)).toBe(0);
  await page.keyboard.press("End");
  await expect(options.last()).toBeFocused();
  await expect.poll(() => viewport.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  await expect(options.last()).toBeInViewport({ ratio: 1 });
  await context.close();
});

const aligned = async group => {
  await expect.poll(async () => {
    const { thumb } = await measure(group, { thumb: ".j3-segmented-thumb" });
    return thumb && { x: thumb.x, y: thumb.y, width: thumb.width, height: thumb.height };
  }).toEqual(await offsetBox(group, 2));
};

test("J3Segmented live resize rebalances rows without observer errors", verification({
  component: "j3segmented", category: "reflow", states: ["wrapped", "chosen"], variants: ["four-options"],
  note: "Chromium layout, thumb geometry and window errors through repeated changes to the containing width.",
}), async ({ page }) => {
  const root = await fixture(page);
  const group = at(root, "wrapped");
  await page.evaluate(() => {
    window.errors = [];
    window.addEventListener("error", event => window.errors.push(event.message));
  });
  for (const [width, rows] of [[450, 1], [220, 2], [135, 4], [450, 1]]) {
    await root.locator("#narrow").evaluate((el, width) => { el.style.width = width + "px"; }, width);
    await expect.poll(() => group.locator("button").evaluateAll(list => new Set(list.map(el => el.offsetTop)).size)).toBe(rows);
    await aligned(group);
  }
  expect(await page.evaluate(() => window.errors)).toEqual([]);
});

test("J3Segmented follows inherited direction at constant width", verification({
  component: "j3segmented", category: "reflow", states: ["chosen"], variants: ["rtl", "ltr"],
  note: "Chromium offset boxes before and after an inherited direction change.",
}), async ({ page }) => {
  const root = await fixture(page);
  const group = at(root, "wrapped");
  await root.locator("#narrow").evaluate(el => { el.dir = "rtl"; el.style.width = "450px"; });
  await expect(group).not.toHaveClass(/j3-segmented--wrapped/);
  await aligned(group);
  const width = await group.evaluate(el => el.clientWidth);
  await root.locator("#narrow").evaluate(el => { el.dir = "ltr"; });
  expect(await group.evaluate(el => el.clientWidth)).toBe(width);
  await aligned(group);
});

test("J3Segmented's thumb follows an automatic direction at constant width (#277)", verification({
  component: "j3segmented", category: "reflow", states: ["chosen"], variants: ["dir-auto", "rtl", "ltr"],
  note: "Chromium offset boxes: text before the group turns an inherited dir=auto both ways, also after dir changes to auto while mounted.",
}), async ({ page }) => {
  const root = await fixture(page);
  const group = at(root, "wrapped");
  const narrow = root.locator("#narrow");
  await narrow.evaluate(el => { el.style.width = "450px"; el.prepend(document.createTextNode("Latin")); });
  await expect(group).not.toHaveClass(/j3-segmented--wrapped/);
  await narrow.evaluate(el => { el.dir = "auto"; });
  await aligned(group);
  const width = await group.evaluate(el => el.clientWidth);
  const start = await offsetBox(group, 2);
  for (const [text, direction] of [["\u05e9\u05dc\u05d5\u05dd", "rtl"], ["Latin", "ltr"]]) {
    await narrow.evaluate((el, text) => { el.firstChild.data = text; }, text);
    await expect(group).toHaveCSS("direction", direction);
    expect(await group.evaluate(el => el.clientWidth)).toBe(width);
    if (direction === "rtl") expect((await offsetBox(group, 2)).x).not.toBe(start.x);
    await aligned(group);
  }
});

test("J3Segmented's thumb follows a direction that turns together with new options, then back alone (#277)", verification({
  component: "j3segmented", category: "reflow", states: ["chosen"], variants: ["rtl", "ltr", "options-change"],
  note: "Chromium offset boxes: one patch sets dir=rtl and replaces the options with equal ones, a later patch only sets dir=ltr.",
}), async ({ page }) => {
  await fixture(page);
  await page.evaluate(async () => { window.turn = (await import("/tests/browser/segmented.ts")).mountTurned(); });
  const group = page.locator("#turned [role=radiogroup]");
  await aligned(group);
  const start = await offsetBox(group, 2);
  await page.evaluate(() => window.turn({ dir: "rtl", items: ["One", "Two", "Three"] }));
  await expect(group).toHaveCSS("direction", "rtl");
  expect((await offsetBox(group, 2)).x).not.toBe(start.x);
  await aligned(group);
  await page.evaluate(() => window.turn({ dir: "ltr" }));
  await expect(group).toHaveCSS("direction", "ltr");
  await aligned(group);
});

test("J3Segmented's thumb follows a segment that changes size at constant width (#277)", verification({
  component: "j3segmented", category: "reflow", states: ["chosen"], variants: ["four-options"],
  note: "Chromium offset boxes: one segment's padding grows inside a track of fixed width, which moves the chosen segment.",
}), async ({ page }) => {
  const root = await fixture(page);
  const group = at(root, "wrapped");
  await root.locator("#narrow").evaluate(el => { el.style.width = "450px"; });
  await expect(group).not.toHaveClass(/j3-segmented--wrapped/);
  await group.evaluate(el => { el.style.width = "440px"; });
  await aligned(group);
  const before = await offsetBox(group, 2);
  await group.locator("button").first().evaluate(el => { el.style.paddingInline = "24px"; });
  expect((await offsetBox(group, 2)).x).not.toBe(before.x);
  await aligned(group);
});

test("J3Segmented switches between rows and rail with the pointer, keeping focus and the choice (#277)", verification({
  component: "j3segmented", category: "keyboard", states: ["chosen", "focus-visible", "wrapped"], variants: ["coarse-pointer", "four-options"],
  note: "Chromium: CDP touch emulation turned on and off on the mounted page, as a 2-in-1 device does. A real Tab focuses the chosen segment first. A group without focus takes none. Not a real device.",
}), async ({ page }) => {
  const root = await fixture(page);
  const group = at(root, "journey");
  const two = group.getByRole("radio", { name: "Two" });
  const wrapped = at(root, "wrapped");
  await page.locator("#before").focus();
  await page.keyboard.press("Tab");
  await expect(two).toBeFocused();
  const cdp = await page.context().newCDPSession(page);
  for (const coarse of [true, false]) {
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: coarse });
    await expect.poll(() => page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(coarse);
    await expect(root.locator(".j3-segmented-rail:has([data-id='journey'])")).toHaveCount(coarse ? 1 : 0);
    await expect(two).toBeFocused();
    await expect(two).toHaveAttribute("aria-checked", "true");
    await expect.poll(() => wrapped.locator("button").evaluateAll(list => new Set(list.map(el => el.offsetTop)).size)).toBe(coarse ? 1 : 2);
    await aligned(wrapped);
  }
  await page.keyboard.press("ArrowRight");
  await expect(group.getByRole("radio", { name: "Four" })).toBeFocused();
  await page.evaluate(() => document.activeElement.blur());
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await expect(root.locator(".j3-segmented-rail:has([data-id='journey'])")).toHaveCount(1);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test("J3Segmented recovers only the focus its own patch displaced (#277)", verification({
  component: "j3segmented", category: "keyboard", states: ["focus-visible"], variants: ["options-change", "iframe"],
  note: "Chromium: the focused segment is removed (recovered), the page blurs a segment the patch left alone (kept blurred), and the page around an iframe takes focus right after the patch (kept there).",
}), async ({ page }) => {
  await fixture(page);
  const patch = (frame, next, after) => frame.evaluate(async ([next, after]) => {
    const root = document.querySelector("#patched [role=radiogroup]");
    root.querySelector("button").focus();
    await window.patch(next, () => {
      if (after === "blur") document.activeElement.blur();
      if (after === "leave") window.parent.document.getElementById("outside").focus();
    });
    return document.activeElement === document.body ? "body" : document.activeElement.textContent;
  }, [next, after]);
  const mount = frame => frame.evaluate(async () => { window.patch = (await import("/tests/browser/segmented.ts")).mountPatched(); });
  await mount(page);
  expect.soft(await patch(page, ["Two", "Three", "Four"])).toBe("Two");
  expect.soft(await patch(page, ["Two", "Four", "Three"], "blur")).toBe("body");

  await page.evaluate(() => {
    document.body.insertAdjacentHTML("afterbegin", '<input id="outside" aria-label="Outside"><iframe name="inner" src="/tests/browser/harness.html"></iframe>');
  });
  await expect.poll(() => page.frame("inner")?.url()).toContain("harness.html");
  const frame = page.frame("inner");
  await frame.waitForLoadState();
  await mount(frame);
  // The frame's own focus is still recovered while the frame has it.
  expect.soft(await patch(frame, ["Two", "Three", "Four"])).toBe("Two");
  expect.soft(await patch(frame, ["Three", "Four"], "leave")).toBe("body");
  await expect(page.locator("#outside")).toBeFocused();
});

test("J3Segmented selection moves immediately under reduced motion", verification({
  component: "j3segmented", category: "motion", states: ["chosen"], variants: ["reduced-motion"],
  note: "Chromium media emulation, thumb transition property and destination after changing the selection.",
}), async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const group = at(await fixture(page), "default");
  await group.getByRole("radio").last().click();
  await expect(group.getByRole("radio").last()).toHaveAttribute("aria-checked", "true");
  await expect(group.locator(".j3-segmented-thumb")).toHaveCSS("transition-property", "none");
  await aligned(group);
});

test("J3Segmented skips the overflowing viewport on Tab even when disabled", verification({
  component: "j3segmented", category: "keyboard", states: ["chosen", "disabled"], variants: ["coarse-pointer"],
  note: "Chromium touch emulation, real Tab from the preceding button before and after disabling the field.",
}), async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(async () => (await import("/tests/browser/choices.ts")).mountChoices(true));
  await page.evaluate(() => {
    window.errors = [];
    window.addEventListener("error", event => window.errors.push(event.message));
  });
  await page.locator(".j3-field").evaluate(el => { el.style.width = "125px"; });
  const viewport = page.locator(".j3-field .j3-scroll-area-viewport");
  await expect.poll(() => viewport.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  await expect(page.locator(".j3-field .j3-scroll-area-gutter")).toBeAttached();
  await page.locator("#before").focus();
  await page.keyboard.press("Tab");
  await expect.soft(viewport.getByRole("radio", { name: "Two" })).toBeFocused();
  await page.evaluate(() => { window.choices.disabled = true; });
  await page.locator("#before").focus();
  await page.keyboard.press("Tab");
  await expect(page.locator("#after")).toBeFocused();
  expect(await page.evaluate(() => window.errors)).toEqual([]);
  await context.close();
});

test("J3Segmented unwrapped stays 24/22 px nowrap at text scale 0.8, 1 and 2 while wrapped stays auto (A69)", verification({
  component: "j3segmented", category: "appearance",
  states: ["default", "disabled-option", "disabled-group", "wrapped"], variants: ["text-scale-0.8", "text-scale-1", "text-scale-2"],
  note: "Chromium computed height and bounding-box height at root font-size 12.8 px (0.8x), 16 px (1x) and 32 px (2x), matching v1.38 unwrapped .segments fixed 24 px / 22 px nowrap (html:336, :338, :728-730; A69(2)) and wrapped .segments.wrapped auto height (html:337, :342, :873-874). No manual zoom or screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const scale of [0.8, 1, 2]) {
    await page.evaluate(size => { document.documentElement.style.fontSize = `${size}px`; }, 16 * scale);
    for (const id of ["default", "disabled-option", "disabled-group"]) {
      const group = at(root, id);
      await expect(group).not.toHaveClass(/j3-segmented--wrapped/);
      const measured = await group.evaluate(el => {
        const frame = el.getBoundingClientRect();
        const frameStyle = getComputedStyle(el);
        const options = [...el.querySelectorAll("button")].map(button => {
          const box = button.getBoundingClientRect();
          const style = getComputedStyle(button);
          return {
            boxHeight: box.height,
            computedHeight: style.height,
            whiteSpace: style.whiteSpace,
          };
        });
        return {
          frameBoxHeight: frame.height,
          frameComputedHeight: frameStyle.height,
          options,
        };
      });
      expect(measured.frameBoxHeight, `${id} root boxHeight at scale ${scale}`).toBe(24);
      expect(measured.frameComputedHeight, `${id} root computedHeight at scale ${scale}`).toBe("24px");
      expect(measured.options.length, `${id} option count at scale ${scale}`).toBe(3);
      for (const option of measured.options) {
        expect(option.boxHeight, `${id} option boxHeight at scale ${scale}`).toBe(22);
        expect(option.computedHeight, `${id} option computedHeight at scale ${scale}`).toBe("22px");
        expect(option.whiteSpace, `${id} option whiteSpace at scale ${scale}`).toBe("nowrap");
      }
    }
    if (scale >= 1) {
      const wrapped = at(root, "wrapped");
      await expect(wrapped).toHaveClass(/j3-segmented--wrapped/);
      const wrappedHeight = await wrapped.evaluate(el => ({
        frameHeight: el.getBoundingClientRect().height,
        optionHeights: [...el.querySelectorAll("button")].map(button => button.getBoundingClientRect().height),
      }));
      expect(wrappedHeight.frameHeight, `wrapped root grows at scale ${scale}`).toBeGreaterThan(24);
      if (scale === 2) {
        expect(wrappedHeight.optionHeights.every(h => h > 22), "wrapped options keep auto height at scale 2").toBe(true);
      }
    }
  }
});
