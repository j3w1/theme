import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's final computed values for J3SidebarNav, measured in Chromium (Playwright's bundled build) from
// design/docs-site-v1.38.html (sha256 84219155…) at 1440 x 900, route #j3sidebarnav: the States card's three flat
// lists, the Examples list, the Usage list of groups (its nav, 127 px wide in its cell) and the page's own docs
// sidebar for a nested group (227 px), read with getComputedStyle and getBoundingClientRect relative to the nav's own
// box; hover, focus and press by real pointer and keyboard input. Pinned here, so a changed token or rule fails.
const V138 = {
  text: "rgb(233, 148, 153)", // v5 text and v5 rose (same value)
  heading: "rgb(244, 238, 238)", // v5 heading: the current and hovered row
  hover: "rgb(13, 7, 7)", // v5 hover: the #0d0707 lift
  track: "rgb(36, 20, 20)", // v5 track: a flat list's frame
  canvas: "rgb(0, 0, 0)", // v5 canvas: a flat list's fill
  subtle: "rgb(166, 106, 110)", // v5 subtle: captions and counts
  muted: "rgb(189, 120, 125)", // v5 muted: a closed group's arrow
  active: "rgb(229, 57, 53)", // v5 active: an open arrow and a group icon; also v5 focus, the ring
  none: "rgba(0, 0, 0, 0)",
};

const fixture = async (page, query = "") => {
  await page.goto(`/tests/browser/harness.html${query}`);
  await page.evaluate(() => import("/tests/browser/sidebar-nav.ts").then(() => undefined));
  const root = page.locator("#sidebar");
  await expect(root.locator("#state-active nav")).toBeVisible();
  return root;
};

/** Each listed part's box relative to the nav, with the computed values the tests compare. */
const measure = (nav, parts) => nav.evaluate((root, parts) => {
  const origin = root.getBoundingClientRect();
  const read = el => {
    const s = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    return {
      x: box.x - origin.x, y: box.y - origin.y, width: box.width, height: box.height,
      display: s.display, align: s.alignItems, justify: s.justifyContent, gap: s.columnGap, padding: s.padding, margin: s.margin,
      border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`, background: s.backgroundColor, color: s.color,
      fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight, letterSpacing: s.letterSpacing,
      transform: s.textTransform, rotate: s.transform, opacity: s.opacity, cursor: s.cursor, textAlign: s.textAlign,
      shadow: s.boxShadow, radius: s.borderTopLeftRadius, clip: s.clipPath,
    };
  };
  return Object.fromEntries(Object.entries(parts).map(([name, selector]) => [name, read(selector ? root.querySelector(selector) : root)]));
}, parts);

const look = locator => locator.evaluate(el => {
  const s = getComputedStyle(el);
  return { background: s.backgroundColor, color: s.color, fontWeight: s.fontWeight, opacity: s.opacity, cursor: s.cursor };
});
const ring = locator => locator.evaluate(el => {
  const s = getComputedStyle(el);
  return { visible: el.matches(":focus-visible"), style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
});
const colour = (root, name) => root.evaluate((el, name) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.color = `var(${name})`;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, name);
const tabTo = async (page, part) => {
  await page.locator("#before").focus();
  for (let step = 0; step < 30; step += 1) {
    await page.keyboard.press("Tab");
    if (await part.evaluate(el => el === document.activeElement)) return;
  }
  throw new Error("Tab never reached the part");
};

const FLAT = {
  display: "block", width: 168, padding: "6px 0px", border: `1px solid ${V138.track}`, background: V138.canvas, color: V138.text,
  fontSize: "13px", lineHeight: "18px", fontWeight: "400", radius: "0px",
};
const ROW = {
  x: 1, width: 166, height: 24, display: "flex", align: "center", padding: "0px 10px 0px 26px", border: `0px none ${V138.text}`,
  fontSize: "12px", lineHeight: "18px", textAlign: "left", cursor: "pointer", shadow: "none", radius: "0px", opacity: "1",
};

test("J3SidebarNav Active row: v1.38's flat list with the current row on the #0d0707 lift", verification({
  component: "j3sidebarnav", category: "appearance",
  states: ["active-row"], variants: ["items"],
  note: "Chromium computed style and layout against the measured v1.38 values (inventory row 11, Active row; shell.sidebar): the States card's Views list (Overview current) and the Examples list (Labels current). Text widths depend on the installed mono face and are not compared. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const m = await measure(root.locator("#state-active nav"), { nav: "", current: "button:nth-child(1)", other: "button:nth-child(2)" });
  expect(m.nav).toMatchObject({ ...FLAT, height: 62 });
  expect(m.current).toMatchObject({ ...ROW, y: 7, background: V138.hover, color: V138.heading, fontWeight: "700", border: `0px none ${V138.heading}` });
  expect(m.other).toMatchObject({ ...ROW, y: 31, background: V138.none, color: V138.text, fontWeight: "400" });
  const examples = await measure(root.locator("#examples nav"), { nav: "", last: "button:nth-child(3)" });
  expect(examples.nav).toMatchObject({ ...FLAT, height: 86 });
  expect(examples.last).toMatchObject({ ...ROW, y: 55 });
  // The pinned values are the v5 roles.
  for (const [value, role] of [[V138.hover, "--color-v5-hover"], [V138.heading, "--color-v5-heading"], [V138.track, "--color-v5-track"], [V138.text, "--color-v5-text"], [V138.canvas, "--color-v5-canvas"]]) {
    expect(value).toBe(await colour(root, role));
  }
});

test("J3SidebarNav Hover: a real pointer lifts the row to #0d0707 in heading, the current row keeps 700", verification({
  component: "j3sidebarnav", category: "appearance",
  states: ["hover", "pressed"], variants: ["items", "groups"],
  note: "Chromium, real mouse move and held button over each row (inventory row 11, Hover (#0d0707 lift)): v1.38 measured bg rgb(13, 7, 7), heading text, weight unchanged; the same while pressed; a disabled grouped row takes no lift. A touch screen has no hover. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const overview = root.locator("#state-hover nav > button").first();
  expect(await look(overview)).toMatchObject({ background: V138.none, color: V138.text, fontWeight: "400" });
  await overview.hover();
  expect(await look(overview)).toEqual({ background: V138.none, color: V138.heading, fontWeight: "400", opacity: "1", cursor: "pointer" });
  await page.mouse.down();
  expect(await look(overview)).toEqual({ background: V138.none, color: V138.heading, fontWeight: "400", opacity: "1", cursor: "pointer" });
  await page.mouse.up();
  const current = root.locator("#state-hover nav > button").nth(1);
  await current.hover();
  expect(await look(current)).toEqual({ background: V138.hover, color: V138.heading, fontWeight: "700", opacity: "1", cursor: "pointer" });
  // Groups: a title and an item brighten text on hover without tint, and lift on press; a disabled item does not.
  const usage = root.locator("#usage nav");
  // The item first: pressing the title closes its group.
  for (const part of [usage.locator(".j3-sidebar-nav-item").nth(1), usage.locator(".j3-sidebar-nav-title").first()]) {
    await part.hover();
    const weight = (await look(part)).fontWeight;
    expect(await look(part)).toEqual({ background: V138.none, color: V138.heading, fontWeight: weight, opacity: "1", cursor: "pointer" });
    await page.mouse.down();
    expect(await look(part)).toMatchObject({ background: V138.hover, color: V138.heading });
    await page.mouse.up();
  }
  await page.mouse.move(0, 0);
  // The press closed the Workspace group; open it again for the disabled row.
  await usage.locator(".j3-sidebar-nav-title").first().click();
  await page.mouse.move(0, 0);
  const billing = usage.locator(".j3-sidebar-nav-item:disabled");
  await billing.hover({ force: true });
  expect(await look(billing)).toEqual({ background: V138.none, color: V138.text, fontWeight: "400", opacity: "0.38", cursor: "default" });
});

test("J3SidebarNav Disabled: the row fades to 38 % with a not-allowed cursor and takes no lift", verification({
  component: "j3sidebarnav", category: "appearance",
  states: ["disabled"], variants: ["items"],
  note: "Chromium computed style against the measured v1.38 values (inventory row 11, Disabled (38%)): opacity 0.38, cursor not-allowed, no fill, v5 text, disabled and aria-disabled. A31 rules that v1.38's flat-row hover lift (.j3-side > :is(a, button):hover) is a mockup leak and a disabled flat row keeps its rest look under the pointer. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const nav = root.locator("#state-disabled nav");
  const m = await measure(nav, { off: "button:nth-child(1)", current: "button:nth-child(2)" });
  expect(m.off).toMatchObject({ ...ROW, y: 7, background: V138.none, color: V138.text, fontWeight: "400", opacity: "0.38", cursor: "not-allowed" });
  expect(m.current).toMatchObject({ ...ROW, y: 31, background: V138.hover, color: V138.heading, fontWeight: "700", border: `0px none ${V138.heading}` });
  const disabledRow = nav.locator("button").first();
  await expect(disabledRow).toBeDisabled();
  await expect(disabledRow).toHaveAttribute("aria-disabled", "true");
  const rest = await look(disabledRow);
  await disabledRow.hover({ force: true });
  const hovered = await look(disabledRow);
  expect(hovered).toEqual(rest);
  expect(hovered).toEqual({ background: V138.none, color: V138.text, fontWeight: "400", opacity: "0.38", cursor: "not-allowed" });
});

test("J3SidebarNav A31: hovering a disabled flat row changes neither background, colour nor font weight", verification({
  component: "j3sidebarnav", category: "appearance",
  states: ["disabled"], variants: ["items"],
  note: "Chromium, real pointer moved onto a disabled flat row (ruling A31): background, color and fontWeight are identical at rest and under :hover. A touch screen has no hover. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const disabledRow = root.locator("#state-disabled nav > button:disabled");
  await disabledRow.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  const atRest = await look(disabledRow);
  const box = await disabledRow.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  expect(await disabledRow.evaluate(el => el.matches(":hover"))).toBe(true);
  const onHover = await look(disabledRow);
  expect({ background: onHover.background, color: onHover.color, fontWeight: onHover.fontWeight })
    .toEqual({ background: atRest.background, color: atRest.color, fontWeight: atRest.fontWeight });
});

test("J3SidebarNav groups: v1.38's Usage sidebar, its titles, arrows, caption, count, current and disabled rows", verification({
  component: "j3sidebarnav", category: "appearance",
  states: ["active-row", "disabled", "open", "closed"], variants: ["groups"],
  note: "Chromium computed style and layout against the measured v1.38 Usage specimen (Usage.vue: Workspace with a folder icon, a Reports caption, Overview current, Releases with count 3, Billing disabled; Settings closed), nav 127 px wide (shell.sidebar, shell.sidebar-tree, nav.disclosure). Text widths are not compared. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const nav = root.locator("#usage nav");
  const m = await measure(nav, {
    nav: "", title: ".j3-sidebar-nav-title", icon: '.j3-sidebar-nav-title > [data-j3-cmp="J3Icon"]', arrow: ".j3-sidebar-nav-arrow",
    caption: ".j3-sidebar-nav-caption", current: '[aria-current="page"]', count: ".j3-sidebar-nav-count", off: ".j3-sidebar-nav-item:disabled",
    closed: ".j3-sidebar-nav-group:nth-child(2) > .j3-sidebar-nav-title", closedArrow: ".j3-sidebar-nav-group:nth-child(2) .j3-sidebar-nav-arrow",
  });
  expect(m.nav).toMatchObject({ display: "block", width: 127, height: 194, padding: "8px 0px 16px", border: `0px none ${V138.text}`, background: V138.none, fontSize: "12px", lineHeight: "16px" });
  const title = { x: 0, width: 127, height: 28, display: "flex", align: "center", gap: "8px", padding: "0px 12px", background: V138.none, color: V138.text, fontSize: "11.5px", lineHeight: "16px", fontWeight: "700", cursor: "pointer", textAlign: "start" };
  expect(m.title).toMatchObject({ ...title, y: 8 });
  expect(m.icon).toMatchObject({ x: 12, y: 16, width: 12, height: 12, color: V138.active });
  expect(m.arrow).toMatchObject({ x: 103, y: 16, width: 12, height: 12, background: V138.active, rotate: "matrix(0, 1, -1, 0, 0, 0)", clip: "polygon(3px 2px, 9px 6px, 3px 10px)" });
  expect(m.caption).toMatchObject({ x: 0, y: 40, width: 127, height: 14, display: "flex", align: "center", justify: "space-between", padding: "0px 8px 0px 24px", margin: "4px 0px", color: V138.subtle, fontSize: "10px", lineHeight: "14px", fontWeight: "700", letterSpacing: "1px", transform: "uppercase" });
  const row = { x: 0, width: 127, height: 28, display: "flex", align: "center", gap: "8px", padding: "0px 12px 0px 32px", fontSize: "12px", lineHeight: "16px", cursor: "pointer", textAlign: "start", shadow: "none" };
  expect(m.current).toMatchObject({ ...row, y: 58, background: V138.hover, color: V138.heading, fontWeight: "700" });
  expect(m.count).toMatchObject({ y: 92, height: 16, color: V138.subtle, fontSize: "11px", lineHeight: "16px", fontWeight: "400" });
  expect(m.count.x + m.count.width).toBe(115);
  expect(m.off).toMatchObject({ ...row, y: 114, background: V138.none, color: V138.text, fontWeight: "400", opacity: "0.38", cursor: "default" });
  expect(m.closed).toMatchObject({ ...title, y: 146 });
  expect(m.closedArrow).toMatchObject({ x: 103, y: 154, background: V138.muted, rotate: "matrix(1, 0, 0, 1, 0, 0)" });
  await expect(nav.locator(".j3-sidebar-nav-group:nth-child(2) > .j3-sidebar-nav-rows")).toBeHidden();
  for (const [value, role] of [[V138.subtle, "--color-v5-subtle"], [V138.muted, "--color-v5-muted"], [V138.active, "--color-v5-active"]]) {
    expect(value).toBe(await colour(root, role));
  }
});

test("J3SidebarNav nested group: v1.38's docs sidebar subgroup, its arrow first, captions and 48 px items", verification({
  component: "j3sidebarnav", category: "appearance",
  states: ["active-row", "open", "closed"], variants: ["groups", "nested", "links"],
  note: "Chromium computed style and layout against v1.38's own docs sidebar (nav Pages, 227 px): Components with a count, an Overview link, the open Layout subgroup holding the current J3Page link, the closed Text and content subgroup. Text widths are not compared. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const nav = root.locator("#docs nav");
  const nested = ".j3-sidebar-nav-group--nested";
  const m = await measure(nav, {
    title: ".j3-sidebar-nav-title", count: ".j3-sidebar-nav-title .j3-sidebar-nav-count", link: ".j3-sidebar-nav-rows > a.j3-sidebar-nav-item",
    sub: `${nested} > .j3-sidebar-nav-title`, subArrow: `${nested} .j3-sidebar-nav-arrow`, subCount: `${nested} .j3-sidebar-nav-count`,
    firstCaption: `${nested} .j3-sidebar-nav-caption`, caption: `${nested} .j3-sidebar-nav-caption:nth-of-type(2)`, current: '[aria-current="page"]',
    closed: `${nested}:nth-child(3) > .j3-sidebar-nav-title`, closedArrow: `${nested}:nth-child(3) .j3-sidebar-nav-arrow`,
  });
  expect(m.title).toMatchObject({ y: 8, width: 227, height: 28, padding: "0px 12px", fontSize: "11.5px", fontWeight: "700", color: V138.text });
  expect(m.count).toMatchObject({ height: 16, color: V138.subtle, fontSize: "11px", fontWeight: "400" });
  expect(m.link).toMatchObject({ y: 36, height: 28, padding: "0px 12px 0px 32px", fontSize: "11.5px", lineHeight: "16px", fontWeight: "400", color: V138.text, background: V138.none });
  expect(m.sub).toMatchObject({ y: 64, width: 227, height: 28, gap: "8px", padding: "0px 12px 0px 28px", fontSize: "11.5px", fontWeight: "700", color: V138.text });
  expect(m.subArrow).toMatchObject({ x: 28, y: 72, width: 12, height: 12, background: V138.active, rotate: "matrix(0, 1, -1, 0, 0, 0)" });
  expect(m.subCount).toMatchObject({ height: 16, color: V138.subtle, fontSize: "11px", fontWeight: "400" });
  expect(m.subCount.x + m.subCount.width).toBe(215);
  expect(m.firstCaption).toMatchObject({ y: 96, height: 14, padding: "0px 8px 0px 40px", margin: "4px 0px", color: V138.subtle, fontSize: "10px" });
  expect(m.current).toMatchObject({ y: 114, height: 28, padding: "0px 12px 0px 48px", fontSize: "11.5px", fontWeight: "700", color: V138.heading, background: V138.hover });
  expect(m.caption).toMatchObject({ y: 158, padding: "0px 8px 0px 40px", margin: "16px 0px 4px" });
  expect(m.closed).toMatchObject({ padding: "0px 12px 0px 28px" });
  expect(m.closedArrow).toMatchObject({ x: 28, background: V138.active, rotate: "none" });
});

test("J3SidebarNav focus: a flat row rings 2 px outside, a grouped row and title 3 px inside, on keyboard focus only", verification({
  component: "j3sidebarnav", category: "keyboard",
  states: ["focus-visible"], variants: ["items", "groups"],
  note: "Chromium, Tab from a button before the nav (v1.38 measured by Shift+Tab then Tab: .j3-side > button 1px solid rgb(229, 57, 53) offset 2px; .docnav button and a offset -3px). A mouse press leaves no ring. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const journey = root.locator("#journey");
  const title = journey.locator(".j3-sidebar-nav-title").first();
  const item = journey.locator(".j3-sidebar-nav-rows .j3-sidebar-nav-item").first();
  const flat = journey.locator('nav[aria-label="Flat"] > .j3-sidebar-nav-item').first();
  for (const [part, offset] of [[title, "-3px"], [item, "-3px"], [flat, "2px"]]) {
    await tabTo(page, part);
    expect(await ring(part)).toEqual({ visible: true, style: "solid", width: "1px", color: V138.active, offset });
  }
  await page.locator("#after").focus();
  await flat.click();
  expect((await ring(flat)).style).toBe("none");
});

test("J3SidebarNav keyboard: Tab through every visible control, Enter and Space toggle, Escape closes and returns focus", verification({
  component: "j3sidebarnav", category: "keyboard",
  states: ["open", "closed", "disabled"], variants: ["groups", "items", "links"],
  note: "Chromium, real keys (v1.38 sidebar.js and its usage notes: Tab moves through visible controls, no roving focus; Enter or Space toggles a group or selects a button; Enter follows a link; Escape collapses the nearest group and returns focus to its button). Disabled rows are skipped. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const journey = root.locator("#journey");
  await page.locator("#before").focus();
  const stops = [];
  for (let step = 0; step < 12; step += 1) {
    await page.keyboard.press("Tab");
    const name = await page.evaluate(() => document.activeElement.textContent.trim());
    stops.push(name);
    if (name === "After") break;
  }
  // Settings starts closed, so its rows are not stops; Billing and Two are disabled.
  expect(stops).toEqual(["Workspace", "Overview", "Releases3", "Settings", "One", "Three", "After"]);
  const workspace = journey.locator(".j3-sidebar-nav-title").first();
  const settings = journey.locator(".j3-sidebar-nav-title").nth(1);
  await settings.focus();
  await page.keyboard.press("Enter");
  await expect(settings).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Space");
  await expect(settings).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press(" ");
  await expect(settings).toHaveAttribute("aria-expanded", "true");
  // Escape from a row inside a group closes that group and returns focus to its title.
  await journey.locator(".j3-sidebar-nav-item").filter({ hasText: "Releases" }).focus();
  await page.keyboard.press("Escape");
  await expect(workspace).toHaveAttribute("aria-expanded", "false");
  await expect(workspace).toBeFocused();
  await expect(journey.locator(".j3-sidebar-nav-rows").first()).toBeHidden();
  // Enter on a button item makes it current; Enter on a link follows it.
  await page.keyboard.press("Enter");
  await journey.locator(".j3-sidebar-nav-item").filter({ hasText: "Overview" }).focus();
  await page.keyboard.press("Enter");
  await expect(journey.locator('[aria-current="page"]').first()).toHaveText("Overview");
  await journey.locator('nav[aria-label="Flat"] > .j3-sidebar-nav-item').first().focus();
  await page.keyboard.press("Enter");
  await expect(journey.locator('nav[aria-label="Flat"] [aria-current="page"]')).toHaveText("One");
  await journey.locator('nav[aria-label="Flat"] a').focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("#three");
  await expect(journey.locator('nav[aria-label="Flat"] [aria-current="page"]')).toHaveText("Three");
  await expect(root.locator('nav[aria-label="Journey"]')).toHaveRole("navigation");
});

test("J3SidebarNav scroll: the list of groups scrolls through v-j3-scroll and reveals the current item by the smallest scroll", verification({
  component: "j3sidebarnav", category: "structure",
  states: ["reveal", "scroll"], variants: ["groups"],
  note: "Chromium, real component in a 200 px tall nav of 4 groups of 12 items, Page 4.7 current: the nav is the scroller (overflow-y auto) with v-j3-scroll's overlay as its next sibling and the native bar hidden; on mount the current row's bottom meets the view's bottom (the smallest scroll, as v1.38's place()). Choosing an item out of view scrolls it in the same way. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const nav = root.locator("#scroll nav");
  await expect(nav).toHaveCSS("overflow-y", "auto");
  await expect(root.locator("#scroll nav + .j3-scroll-overlay")).toHaveCount(1);
  await expect(nav).toHaveClass(/\bj3-scroll\b/);
  const edges = () => nav.evaluate(view => {
    const row = view.querySelector('[aria-current="page"]').getBoundingClientRect();
    const box = view.getBoundingClientRect();
    return { top: view.scrollTop, rowBottom: Math.round(row.bottom), viewBottom: Math.round(box.bottom), rowTop: Math.round(row.top), viewTop: Math.round(box.top) };
  });
  await expect.poll(async () => (await edges()).top).toBeGreaterThan(0);
  const placed = await edges();
  expect(placed.rowBottom).toBe(placed.viewBottom);
  // A current item above the view scrolls up until its top meets the view's top.
  await page.evaluate(() => (window.sidebarCases.page.value = "p0-2"));
  await expect.poll(async () => { const e = await edges(); return e.rowTop - e.viewTop; }).toBe(0);
});

test("J3SidebarNav in a J3ScrollArea of its own: the area scrolls to the current item, and Back and a reload keep its place", verification({
  component: "j3sidebarnav", category: "structure",
  states: ["reveal", "restore"], variants: ["groups", "scroll-area"],
  note: "Chromium, real component, history and reload (#865): the nav is all a 200 px J3ScrollArea holds, as v1.38's docs sidebar, so the area scrolls by the smallest scroll on mount, for a pushed page and for a change without a new address; Back, Forward and a reload keep the place the area remembers, whether the current item follows before the area has read it or later. A nav that shares its area with other content leaves it alone. No manual screen reader claim.",
}), async ({ page }) => {
  const load = () => page.evaluate(() => import("/tests/browser/sidebar-nav.ts").then(() => undefined));
  const view = page.locator("#area .j3-scroll-area-viewport");
  const top = () => view.evaluate(el => el.scrollTop);
  const gaps = () => view.evaluate(el => {
    const row = el.querySelector('[aria-current="page"]').getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return { above: Math.round(row.top - box.top), below: Math.round(box.bottom - row.bottom) };
  });
  const frames = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
  await fixture(page, "?area=own&key=app/area");
  await expect.poll(async () => (await gaps()).below).toBe(0);
  expect(await top()).toBeGreaterThan(0);
  // The reader moves away from the current row; a reload keeps that place.
  await view.evaluate(el => { el.scrollTop = 120; });
  await expect.poll(() => page.evaluate(() => history.state?.["j3:scroll:app/area"]?.top)).toBe(120);
  await page.reload();
  // Added before the nav mounts, as vue-router's own listener: the current item changes before the area has read its place.
  await page.evaluate(() => addEventListener("popstate", () => {
    const { to, late } = window.travel;
    const go = () => {
      window.sidebarCases.page.value = to;
      window.travel.done?.();
    };
    if (late) setTimeout(go, 100);
    else go();
  }));
  const travel = async (by, to, late) => {
    await page.evaluate(([by, to, late]) => { window.travel = { to, late }; history.go(by); }, [by, to, late]);
    await expect(view.locator('[aria-current="page"]')).toHaveText(to === "p3-6" ? "Page 4.7" : "Page 1.1");
    await frames();
  };
  await load();
  await expect.poll(top).toBe(120);
  await frames();
  expect(await top()).toBe(120);
  // A new page above the view brings its row to the top edge.
  await page.evaluate(() => { history.pushState(null, "", "#second"); window.sidebarCases.page.value = "p0-0"; });
  await expect.poll(async () => (await gaps()).above).toBe(0);
  const second = await top();
  expect(second).toBeLessThan(120);
  // Back and Forward: the area's own place wins, whether the current item follows at once or once its page has loaded.
  for (const late of [false, true]) {
    await travel(-1, "p3-6", late);
    await expect.poll(top).toBe(120);
    await travel(1, "p0-0", late);
    await expect.poll(top).toBe(second);
  }
  // Back right after a push, while the new page's row may still wait for its frame.
  await travel(-1, "p3-6", true);
  await expect.poll(top).toBe(120);
  await page.evaluate(() => new Promise(done => {
    window.travel = { to: "p3-6", late: true, done };
    history.pushState(null, "", "#third");
    window.sidebarCases.page.value = "p0-0";
    history.back();
  }));
  await frames();
  await expect.poll(top).toBe(120);
  // A first visit: the current item changes without a new address.
  await fixture(page, "?area=own&key=app/first");
  await expect.poll(async () => (await gaps()).below).toBe(0);
  await expect.poll(() => page.evaluate(() => history.state?.["j3:scroll:app/first"]?.top)).toBeGreaterThan(0);
  await page.evaluate(() => { window.sidebarCases.page.value = "p0-0"; });
  await expect.poll(async () => (await gaps()).above).toBe(0);
  // With other content in the area, the nav does not scroll it.
  await fixture(page, "?area=shared");
  await frames();
  expect(await top()).toBe(0);
});

test("J3SidebarNav memory: with a scrollKey the scroll position and open groups survive a reload; without one nothing is kept", verification({
  component: "j3sidebarnav", category: "structure",
  states: ["restore"], variants: ["groups", "scroll-key"],
  note: "Chromium, real component and reload (A8: memory by scrollKey only, history entry state, the same keys and memory as J3ScrollArea): with scrollKey app/sidebar the nav is scrolled to 120 and Group 2 is closed, then the page reloads at 120 with Group 2 still closed (#452, A177, A196), while history.state holds only the scroll place and its entry mark; without a scrollKey the same steps leave history.state without a record and the reload shows the defaults. No manual screen reader claim.",
}), async ({ page }) => {
  let root = await fixture(page, "?key=app/sidebar");
  let nav = root.locator("#scroll nav");
  const group2 = () => root.locator("#scroll .j3-sidebar-nav-title").nth(1);
  await group2().click();
  await expect(group2()).toHaveAttribute("aria-expanded", "false");
  await nav.evaluate(el => (el.scrollTop = 120));
  await expect.poll(() => page.evaluate(() => history.state?.["j3:scroll:app/sidebar"]?.top)).toBe(120);
  expect(await page.evaluate(() => Object.keys(history.state).filter(key => key.startsWith("j3:")))).toEqual(["j3:scroll:app/sidebar", "j3:entry"]);
  await page.reload();
  root = await page.evaluate(() => import("/tests/browser/sidebar-nav.ts").then(() => undefined)).then(() => page.locator("#sidebar"));
  nav = root.locator("#scroll nav");
  await expect(group2()).toHaveAttribute("aria-expanded", "false");
  await expect.poll(() => nav.evaluate(el => el.scrollTop)).toBe(120);
  // Without a key: the reload shows the defaults and the revealed current item again.
  root = await fixture(page);
  nav = root.locator("#scroll nav");
  await group2().click();
  await nav.evaluate(el => (el.scrollTop = 30));
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => Object.keys(history.state ?? {}).filter(key => key.startsWith("j3:")))).toEqual([]);
  await page.reload();
  root = await page.evaluate(() => import("/tests/browser/sidebar-nav.ts").then(() => undefined)).then(() => page.locator("#sidebar"));
  await expect(group2()).toHaveAttribute("aria-expanded", "true");
});

test("J3SidebarNav on a phone: under a coarse pointer the flat rows sit 4 px apart and keep their size", verification({
  component: "j3sidebarnav", category: "reflow",
  states: ["active-row"], variants: ["items", "touch"],
  note: "Chromium in a touch context (hasTouch and isMobile, 412 x 915, so pointer: coarse matches), as v1.38 measured on the same profile: the flat list is a one-column grid with 4 px between rows (66 px tall for two rows against 62 px), rows still 24 px tall and 166 px wide. Placement and spacing only. No manual screen reader claim.",
}), async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 } });
  try {
    const page = await context.newPage();
    const root = await fixture(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const m = await measure(root.locator("#state-active nav"), { nav: "", first: "button:nth-child(1)", second: "button:nth-child(2)" });
    expect(m.nav).toMatchObject({ display: "grid", gap: "4px", width: 168, height: 66 });
    expect(m.first).toMatchObject({ x: 1, y: 7, width: 166, height: 24 });
    expect(m.second).toMatchObject({ x: 1, y: 35, width: 166, height: 24 });
    // A list of groups is unchanged.
    expect((await measure(root.locator("#usage nav"), { nav: "" })).nav).toMatchObject({ display: "block", height: 194 });
  } finally {
    await context.close();
  }
});

test("J3SidebarNav marks the current row, arrows and focus with system colours when colours are forced", verification({
  component: "j3sidebarnav", category: "appearance",
  states: ["current", "hover", "focus-visible"], variants: ["flat", "groups"],
  note: "Chromium forcedColors emulation: the current row is a Highlight fill with HighlightText ink, also under a pointer; disclosure arrows are ButtonText; the ring is Highlight, or HighlightText where it sits inside the fill. No manual screen reader claim.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const root = await fixture(page);
  const [fill, ink, arrow] = await root.evaluate(el => ["Highlight", "HighlightText", "ButtonText"].map(name => {
    const probe = el.appendChild(document.createElement("i"));
    probe.style.cssText = `forced-color-adjust: none; color: ${name}`;
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }));
  for (const [selector, offset, outline] of [["#state-active", "2px", fill], ["#journey nav[aria-label=Journey]", "-3px", ink]]) {
    const row = root.locator(`${selector} [aria-current="page"]`);
    const marked = async () => {
      await expect(row).toHaveCSS("background-color", fill);
      await expect(row).toHaveCSS("color", ink);
    };
    await marked();
    await row.hover();
    await marked();
    await row.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(row).toBeFocused();
    expect(await ring(row)).toEqual({ visible: true, style: "solid", width: "1px", color: outline, offset });
  }
  // The count pill of the current flat row drops its red fill, so its text stays readable on Highlight.
  const pill = root.locator('#counts [aria-current="page"] .j3-sidebar-nav-count');
  await expect(pill).toHaveText("1,234");
  await expect(pill).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(pill).toHaveCSS("color", ink);
  for (const open of ["true", "false"]) {
    await expect(root.locator(`#usage .j3-sidebar-nav-title[aria-expanded="${open}"] .j3-sidebar-nav-arrow`)).toHaveCSS("background-color", arrow);
  }
});

for (const api of [true, false]) {
  test(`J3SidebarNav memory: Back and Forward keep each page's position when the router resolves at once, Navigation API=${api}`, verification({
    component: "j3sidebarnav", category: "structure", states: ["restore"], variants: ["groups", "scroll-key"],
    note: "Chromium, real history entries (#452, review a27 of #491), with and without window.navigation. No screen reader claim.",
  }), async ({ page }) => {
    if (!api) await page.addInitScript(() => Object.defineProperty(window, "navigation", { configurable: true, value: undefined }));
    const root = await fixture(page, "?key=app/sidebar&router&current=p0-0");
    const nav = root.locator("#scroll nav");
    const top = () => nav.evaluate(el => el.scrollTop);
    const scroll = value => nav.evaluate((el, to) => new Promise(done => {
      el.addEventListener("scroll", () => requestAnimationFrame(done), { once: true });
      el.scrollTop = to;
    }), value);
    const current = value => expect(nav.locator('[aria-current="page"]')).toHaveText(value);
    await scroll(25);
    await page.evaluate(() => {
      history.pushState({}, "", "?key=app/sidebar&router&current=p3-6");
      window.sidebarCases.page.value = "p3-6";
    });
    await current("Page 4.7");
    await expect.poll(top).toBeGreaterThan(100);
    await scroll(40);
    for (const [step, name, at] of [["back", "Page 1.1", 25], ["forward", "Page 4.7", 40], ["back", "Page 1.1", 25], ["forward", "Page 4.7", 40]]) {
      await page.evaluate(to => history[to](), step);
      await current(name);
      await page.waitForTimeout(100);
      expect(await top(), step).toBe(at);
    }
  });
}

test("J3SidebarNav memory: a fragment link leaves the list where it is, and Back returns to each position", verification({
  component: "j3sidebarnav", category: "structure", states: ["restore"], variants: ["groups", "scroll-key"],
  note: "Chromium, a real same-document fragment link outside the nav (#452, review a25 of #491). Hosts with the Navigation API.",
}), async ({ page }) => {
  const root = await fixture(page, "?key=app/sidebar&current=p3-6");
  const nav = root.locator("#scroll nav");
  const top = () => nav.evaluate(el => el.scrollTop);
  await expect.poll(top).toBeGreaterThan(100);
  await nav.evaluate(el => { el.scrollTop = 40; });
  await page.waitForTimeout(100);
  await page.evaluate(() => {
    window.tops = [];
    const link = document.body.appendChild(document.createElement("a"));
    link.href = "#journey";
    const nav = document.querySelector("#scroll nav");
    nav.addEventListener("scroll", () => window.tops.push(nav.scrollTop));
    link.click();
  });
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => [location.hash, window.tops])).toEqual(["#journey", []]);
  await nav.evaluate(el => { el.scrollTop = 90; });
  await page.waitForTimeout(100);
  await page.evaluate(() => history.back());
  await expect.poll(top).toBe(40);
  await page.evaluate(() => history.forward());
  await expect.poll(top).toBe(90);
});

// The five cases ruled for open groups (A177), against real history entries and reloads.
for (const late of ["", "beforeunload", "pagehide"]) {
  test(`J3SidebarNav memory: open groups survive a reload beside the app's state${late ? `, also when the app replaces it in ${late}` : ""}`, verification({
    component: "j3sidebarnav", category: "structure",
    states: ["restore"], variants: ["groups", "scroll-key", ...(late ? [late] : [])],
    note: "Chromium, real component, entries and reloads (#452, A177). No manual screen reader claim.",
  }), async ({ page }) => {
    const open = () => page.evaluate(() => import("/tests/browser/sidebar-nav.ts").then(() => undefined));
    const root = await fixture(page, "?key=app/groups");
    const group2 = root.locator("#scroll .j3-sidebar-nav-title").nth(1);
    await page.evaluate(() => {
      history.replaceState({ ...history.state, app: "h" }, "");
      navigation.updateCurrentEntry({ state: { ...navigation.currentEntry.getState(), app: "n" } });
    });
    await group2.click();
    await expect(group2).toHaveAttribute("aria-expanded", "false");
    expect(await page.evaluate(() => navigation.currentEntry.getState().app)).toBe("n");
    // The app writes its own state over the entry's: the groups stay.
    await page.evaluate(type => {
      const write = () => history.replaceState({ app: "h2" }, "");
      if (type) window.addEventListener(type, write);
      else write();
    }, late);
    await page.reload();
    await open();
    await expect(group2).toHaveAttribute("aria-expanded", "false");
    // Chromium keeps no write made in pagehide across a reload, the app's included.
    expect(await page.evaluate(() => history.state.app)).toBe(late === "pagehide" ? "h" : "h2");
  });
}

test("J3SidebarNav memory: a push copies no groups into its entry, and Back returns to each page's own", verification({
  component: "j3sidebarnav", category: "structure",
  states: ["restore"], variants: ["groups", "scroll-key"],
  note: "Chromium, real history entries (#452, A177). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page, "?key=app/push");
  const group2 = root.locator("#scroll .j3-sidebar-nav-title").nth(1);
  await group2.click();
  // Even with the app copying its whole history state.
  await page.evaluate(() => { history.pushState({ ...history.state }, "", "#next"); });
  await expect(group2).toHaveAttribute("aria-expanded", "false");
  await group2.click();
  await expect(group2).toHaveAttribute("aria-expanded", "true");
  await page.goBack();
  await expect(group2).toHaveAttribute("aria-expanded", "false");
  await page.goForward();
  await expect(group2).toHaveAttribute("aria-expanded", "true");
  expect(await page.evaluate(() => Object.keys(history.state ?? {}).filter(key => key.includes("group") || key.includes("sidebar")))).toEqual([]);
});

test("J3SidebarNav memory: a scroll write keeps the app's Navigation API state and the open groups, also through a reload", verification({
  component: "j3sidebarnav", category: "structure",
  states: ["restore"], variants: ["groups", "scroll-key", "app-state"],
  note: "Chromium, real history and reloads (#452, A199), also with the scroll and the reload in one task. Firefox and WebKit not run.",
}), async ({ page }) => {
  const open = () => page.evaluate(() => import("/tests/browser/sidebar-nav.ts").then(() => undefined));
  const root = await fixture(page, "?key=app/state");
  const nav = root.locator("#scroll nav");
  const group2 = root.locator("#scroll .j3-sidebar-nav-title").nth(1);
  const app = () => page.evaluate(() => navigation.currentEntry.getState());
  // The whole state: the app's field and the open groups, nothing else.
  const whole = { app: "n", "j3:groups": { "app/state": { open: { "/g0": true, "/g1": false, "/g2": true, "/g3": true }, current: "p3-6", at: "/g3" } } };
  await page.evaluate(() => navigation.updateCurrentEntry({ state: { ...navigation.currentEntry.getState(), app: "n" } }));
  await group2.click();
  const top = () => nav.evaluate(el => el.scrollTop);
  const kept = () => page.evaluate(() => history.state?.["j3:scroll:app/state"]?.top);
  await nav.evaluate(el => { el.scrollTop = 200; });
  await expect.poll(kept).toBe(200);
  expect(await app()).toEqual(whole);
  await page.reload();
  await open();
  await expect(group2).toHaveAttribute("aria-expanded", "false");
  await expect.poll(top).toBe(200);
  expect(await app()).toEqual(whole);
  await Promise.all([page.waitForEvent("load"), nav.evaluate(el => {
    for (let to = 201; to <= 300; to++) { el.scrollTop = to; el.dispatchEvent(new Event("scroll")); }
    location.reload();
  })]);
  await open();
  await expect(group2).toHaveAttribute("aria-expanded", "false");
  await expect.poll(top).toBe(300);
  expect(await app()).toEqual(whole);
});

// Which groups show when the reader comes back (#452, Analyst A217 and A219; reviews a1 and a2 of #585).
const memory = note => verification({
  component: "j3sidebarnav", category: "structure", states: ["restore"], variants: ["groups", "scroll-key"],
  note: `Chromium, real component, history entries and reloads (#452, A217, A219): ${note}. Firefox and WebKit not run. No screen reader claim.`,
});
const journey = async (page, query, current = "p0-0") => {
  await fixture(page, `?key=app/journey&current=${current}${query}`);
  const nav = page.locator("#sidebar #scroll nav");
  const titles = nav.locator(".j3-sidebar-nav-title");
  return {
    nav,
    title: n => titles.nth(n - 1),
    row: name => nav.locator(".j3-sidebar-nav-item", { hasText: new RegExp(`${name.replace(".", "\\.")}$`) }),
    open: () => titles.evaluateAll(all => all.map(el => el.getAttribute("aria-expanded") === "true" ? 1 : 0).join("")),
    set: (name, value) => page.evaluate(([name, value]) => { window.sidebarCases[name].value = value; }, [name, value]),
    push: current => page.evaluate(([query, current]) => {
      history.pushState({}, "", `?key=app/journey&current=${current}${query}`);
      window.sidebarCases.page.value = current;
    }, [query, current]),
    reopen: async () => {
      await page.waitForTimeout(50);
      await page.evaluate(() => { window.sidebarCases.shown.value = false; });
      await expect(nav).toHaveCount(0);
      await page.evaluate(() => { window.sidebarCases.shown.value = true; });
      await expect(nav).toBeVisible();
    },
    reload: async () => {
      await page.waitForTimeout(50);
      await page.reload();
      await page.evaluate(() => import("/tests/browser/sidebar-nav.ts").then(() => undefined));
      await expect(nav).toBeVisible();
    },
  };
};
const record = page => page.evaluate(() => JSON.stringify(navigation.currentEntry.getState()));

test("J3SidebarNav memory: a closed current group stays closed after reopening the drawer, a reload and Back", memory("the record names the current item, also when a router sets it 60 ms late"), async ({ page }) => {
  for (const query of ["", "&late=60"]) {
    const it = await journey(page, query);
    await expect(it.row("Page 1.1")).toHaveAttribute("aria-current", "page");
    await it.title(1).click();
    await it.title(2).click();
    expect(await it.open()).toBe("0011");
    await it.reopen();
    expect(await it.open()).toBe("0011");
    await it.reload();
    await page.waitForTimeout(150);
    expect(await it.open()).toBe("0011");
    await it.push("p1-0");
    await expect.poll(it.open).toBe("0111");
    await page.waitForTimeout(50);
    // Without the late router of the fixture the item follows by hand, as from an app's own listener.
    await page.evaluate(() => new Promise(done => { addEventListener("popstate", () => setTimeout(done), { once: true }); history.back(); }));
    // The other page's group does not open meanwhile.
    expect(await it.open()).toBe("0011");
    if (!query) await it.set("page", "p0-0");
    await expect(it.nav.locator('[aria-current="page"]')).toHaveText("Page 1.1");
    await page.waitForTimeout(700);
    expect(await it.open()).toBe("0011");
  }
});

test("J3SidebarNav memory: the current item is visible after Back when it is not the one the page was left with", memory("another item in the record, an item after 700 ms, and one that never changes"), async ({ page }) => {
  // The app names the next item before it navigates, so the entry keeps that one.
  let it = await journey(page, "&late=60");
  await it.title(1).click();
  await it.set("page", "p1-0");
  await page.waitForTimeout(50);
  await it.push("p1-0");
  await page.waitForTimeout(50);
  await page.goBack();
  await expect(it.row("Page 1.1")).toBeVisible();
  await expect(it.nav.locator('[aria-current="page"]')).toHaveText("Page 1.1");
  // A router slower than half a second: first the item still shown, then the late one.
  it = await journey(page, "&late=700");
  await expect(it.row("Page 1.1")).toHaveAttribute("aria-current", "page");
  await it.title(1).click();
  await it.title(2).click();
  await it.push("p1-0");
  await page.waitForTimeout(50);
  await page.goBack();
  expect((await it.open())[1]).toBe("0");
  await expect(it.row("Page 2.1")).toBeVisible();
  await expect(it.row("Page 1.1")).toBeVisible();
  // No router at all: the shown item is not in the record.
  it = await journey(page, "");
  await it.title(2).click();
  await it.push("p1-0");
  await page.waitForTimeout(50);
  await page.goBack();
  expect((await it.open())[1]).toBe("0");
  await expect(it.row("Page 2.1")).toBeVisible();
});

test("J3SidebarNav memory: while Back waits for the router only the reader changes the entry", memory("a toggle during the wait survives a reload; leaving during the wait writes nothing"), async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(String(error)));
  const it = await journey(page, "&late=300");
  await expect(it.row("Page 1.1")).toHaveAttribute("aria-current", "page");
  await it.title(1).click();
  await page.waitForTimeout(50);
  const before = await record(page);
  await it.push("p1-0");
  await page.waitForTimeout(50);
  await page.evaluate(() => new Promise(done => { addEventListener("popstate", () => setTimeout(done), { once: true }); history.back(); }));
  await page.evaluate(() => { window.sidebarCases.shown.value = false; });
  await page.waitForTimeout(700);
  expect(await record(page)).toBe(before);
  await it.set("shown", true);
  await it.push("p1-0");
  await page.waitForTimeout(50);
  await page.evaluate(() => new Promise(done => {
    addEventListener("popstate", () => setTimeout(() => {
      document.querySelectorAll("#scroll .j3-sidebar-nav-title")[2].click();
      done();
    }), { once: true });
    history.back();
  }));
  await it.reload();
  await page.waitForTimeout(400);
  expect(await it.open()).toBe("0101");
  expect(errors).toEqual([]);
});

test("J3SidebarNav memory: a fragment link's new entry keeps its own groups, though Chromium copies the old state into it", memory("review a2, finding 1"), async ({ page }) => {
  const it = await journey(page, "&links");
  await it.title(4).click();
  await it.row("Page 2.1").click();
  await expect(it.row("Page 2.1")).toHaveAttribute("aria-current", "page");
  expect(new URL(page.url()).hash).toBe("#p1-0");
  await it.reopen();
  expect(await it.open()).toBe("1110");
  await it.title(3).click();
  await it.reopen();
  expect(await it.open()).toBe("1100");
  await page.goBack();
  await it.set("page", "p0-0");
  await page.waitForTimeout(100);
  expect(await it.open()).toBe("1110");
});

test("J3SidebarNav memory: an unbound nav comes back with the item chosen last", memory("review a2, finding 2"), async ({ page }) => {
  let it = await journey(page, "&own");
  await it.row("Page 1.2").click();
  await it.row("Page 2.1").click();
  await it.reopen();
  await expect(it.nav.locator('[aria-current="page"]')).toHaveText("Page 2.1");
  await it.reload();
  await expect(it.nav.locator('[aria-current="page"]')).toHaveText("Page 2.1");
});

test("J3SidebarNav memory: an unbound nav keeps the last choice when its drawer closes on select", memory("review a3, finding 1"), async ({ page }) => {
  for (const query of ["&own", "&own&links"]) {
    const it = await journey(page, query);
    await it.title(4).click();
    await it.row("Page 1.2").click();
    await page.waitForTimeout(50);
    await it.set("close", true);
    await it.row("Page 2.1").click();
    await expect(it.nav).toHaveCount(0);
    await it.set("shown", true);
    await expect(it.nav.locator('[aria-current="page"]')).toHaveText("Page 2.1");
    expect(await it.open()).toBe("1110");
    await it.reload();
    await expect(it.nav.locator('[aria-current="page"]')).toHaveText("Page 2.1");
    expect(await it.open()).toBe("1110");
  }
});

test("J3SidebarNav memory: a drawer that closes on select leaves the page's own item to Back", memory("review a4, finding 1: an unbound nav with native fragment links"), async ({ page }) => {
  const it = await journey(page, "&own&links");
  const current = it.nav.locator('[aria-current="page"]');
  await it.row("Page 1.2").click();
  await page.waitForTimeout(50);
  await it.set("close", true);
  await it.row("Page 2.1").click();
  await expect(it.nav).toHaveCount(0);
  await page.waitForTimeout(50);
  await page.goBack();
  await it.set("shown", true);
  await expect(current).toHaveText("Page 1.2");
  await it.reload();
  await expect(current).toHaveText("Page 1.2");
  await page.goForward();
  await expect(current).toHaveText("Page 2.1");
});

test("J3SidebarNav memory: the list keeps its place when a group above it comes back closed or open", memory("review a5, finding 1: the browser's scroll anchoring must not move the kept place"), async ({ page }) => {
  const it = await journey(page, "", "p3-6");
  const kept = () => page.evaluate(() => history.state?.["j3:scroll:app/journey"]?.top);
  const stays = async step => {
    await page.waitForTimeout(200);
    expect([await it.nav.evaluate(el => el.scrollTop), await kept(), await it.open()], step).toEqual([500, 500, "0111"]);
  };
  await it.title(1).click();
  await it.nav.evaluate(el => { el.scrollTop = 500; });
  await expect.poll(kept).toBe(500);
  await it.reopen();
  await stays("the drawer opens again");
  await it.reload();
  await stays("reload");
  await it.push("p3-7");
  await page.waitForTimeout(50);
  await it.title(1).click();
  expect(await it.open()).toBe("1111");
  await page.waitForTimeout(50);
  await page.goBack();
  await it.set("page", "p3-6");
  await stays("Back");
  // Afterwards the browser may anchor the list again, but not to a row from before.
  await expect(it.nav).toHaveCSS("overflow-anchor", "auto");
  await it.nav.evaluate(el => { el.append(Object.assign(document.createElement("div"), { style: "height: 50px" })); });
  await stays("a change below, after Back");
});

test("J3SidebarNav memory: a link to a place on the same page is not taken for Back", memory("review a3, finding 2; A234"), async ({ page }) => {
  // The fragment already in the URL: Chromium replaces the entry and still fires popstate.
  let it = await journey(page, "&own&links#p1-0");
  await it.row("Page 2.1").click();
  await expect(it.nav.locator('[aria-current="page"]')).toHaveText("Page 2.1");
  await page.waitForTimeout(700);
  await expect(it.nav.locator('[aria-current="page"]')).toHaveText("Page 2.1");
  // A closed group, the current one included, stays closed through an outline link, also when clicked twice.
  it = await journey(page, "");
  await it.title(1).click();
  await it.title(3).click();
  await page.evaluate(() => {
    const link = document.body.appendChild(document.createElement("a"));
    link.href = "#journey";
    link.id = "outline";
    link.textContent = "Outline";
  });
  for (let n = 0; n < 2; n++) {
    await page.evaluate(() => document.getElementById("outline").click());
    await page.waitForTimeout(700);
    expect(new URL(page.url()).hash).toBe("#journey");
    expect(await it.open()).toBe("0101");
  }
});

test("J3SidebarNav memory: the current item is never hidden in a group that came late or that it moved to", memory("review a3, finding 3; A234"), async ({ page }) => {
  const query = "&shut&few";
  // The last group is closed by default and arrives after the reload; the record has never seen it.
  let it = await journey(page, query, "p3-0");
  await it.reload();
  await page.waitForTimeout(700);
  await page.evaluate(() => window.sidebarCases.all());
  await expect(it.row("Page 4.1")).toBeVisible();
  // Closed by the reader and known: as left, also when it arrives late.
  await it.title(4).click();
  await it.reload();
  await page.evaluate(() => window.sidebarCases.all());
  await page.waitForTimeout(700);
  expect(await it.open()).toBe("1110");
  // After a reload the item sits in another group, which the record knows as closed.
  it = await journey(page, "&shut");
  await it.title(2).click();
  expect(await it.open()).toBe("1010");
  await page.evaluate(() => history.replaceState(history.state, "", `${location.href}&moved`));
  await it.reload();
  await expect(it.row("Page 1.1")).toBeVisible();
  expect(await it.open()).toBe("1011");
});

test("J3SidebarNav memory: an item that changes without a new entry keeps the reader's groups and opens its own", memory("review a2, findings 3, 4 and 5"), async ({ page }) => {
  let it = await journey(page, "&shut");
  await it.title(3).click();
  await it.row("Page 2.1").click();
  await it.reopen();
  expect(await it.open()).toBe("1100");
  // The item moves into a group that starts closed; the next page has the same item.
  await it.set("page", "p3-0");
  await expect(it.row("Page 4.1")).toBeVisible();
  await page.waitForTimeout(50);
  await it.push("p3-0");
  await page.waitForTimeout(50);
  await page.goBack();
  await page.waitForTimeout(700);
  await expect(it.row("Page 4.1")).toBeVisible();
  // A group never closes over the row just used.
  it = await journey(page, "");
  await it.title(1).click();
  await it.set("page", "p0-1");
  await it.row("Page 1.1").click();
  await page.waitForTimeout(100);
  await expect(it.row("Page 1.1")).toBeFocused();
  expect(await it.open()).toBe("1111");
});

test("a flat row ends in v1.38's count pill (A308)", verification({
  component: "j3sidebarnav", category: "appearance",
  states: ["rest", "current"], variants: ["items", "count"],
  note: "Chromium computed look and boxes of the count pill in a flat list, on a plain and on the current row, against v1.38 html:1939: 18 px high and at least 18 px wide, 9 px corners, 11/16 px heading text on #9e1d1a, 10 px from the row's end.",
}), async ({ page }) => {
  const root = await fixture(page);
  const pills = root.locator("#counts .j3-sidebar-nav-count");
  await expect(pills).toHaveText(["3", "1,234"]);
  const read = index => pills.nth(index).evaluate(el => {
    const s = getComputedStyle(el), box = el.getBoundingClientRect(), row = el.parentElement.getBoundingClientRect();
    return {
      height: box.height, end: Math.round(row.right - box.right), centred: Math.abs((box.top + box.bottom) / 2 - (row.top + row.bottom) / 2) <= 0.5,
      padding: s.padding, radius: s.borderTopLeftRadius, background: s.backgroundColor, color: s.color, fontSize: s.fontSize, lineHeight: Math.round(parseFloat(s.lineHeight)), rowHeight: row.height,
    };
  });
  const pill = { height: 18, end: 10, centred: true, padding: "0px 5px", radius: "9px", background: "rgb(158, 29, 26)", color: V138.heading, fontSize: "11px", lineHeight: 16, rowHeight: 24 };
  expect(await read(0)).toEqual(pill);
  expect(await read(1)).toEqual(pill);
  expect(await pills.nth(0).evaluate(el => el.getBoundingClientRect().width)).toBe(18);
  expect(await pills.nth(1).evaluate(el => el.getBoundingClientRect().width)).toBeGreaterThan(18);
});

for (const [id, gap, size] of [["new-tab-flat", 0, 12], ["new-tab-groups", 8, 11.5], ["new-tab-slot", 8, 11.5]]) {
  test(`J3SidebarNav marks an item that opens a new tab with an arrow after its label and in its name (${id}, #799)`, verification({
    component: "j3sidebarnav", category: "appearance",
    states: ["rest", "hover", "disabled"], variants: ["external-link", id],
    note: "Chromium desktop, SPEC link.icons (A360): the 1em arrow stands the row's own gap (0 flat, 8 px in groups) plus the link icon gap after the label, in its colour, not underlined and not raised; the row keeps its height, a count stays at the right edge, a label that wraps keeps the arrow beside it, and a disabled item has neither.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const rows = root.locator(`#${id} .j3-sidebar-nav-item`);
    await expect(rows).toHaveCount(4);
    await expect(rows.nth(0)).toHaveAccessibleName(/^Guide \(opens in a new tab\)/);
    await expect(rows.nth(1)).toHaveAccessibleName(/^Guide here(?!.*new tab)/);
    await expect(rows.nth(2)).toHaveAccessibleName(/that wraps \(opens in a new tab\)/);
    await expect(rows.nth(3)).toHaveAccessibleName("Guide locked");
    const read = () => rows.evaluateAll(all => all.map(row => {
      const box = el => {
        if (!el) return null;
        const { left, right, top, width, height } = el.getBoundingClientRect();
        return { left, right, width, height, middle: top + height / 2 };
      };
      const label = row.querySelector(".j3-sidebar-nav-label, em");
      const out = row.querySelector(".j3-sidebar-nav-out");
      return {
        row: box(row), label: box(label), out: box(out), count: box(row.querySelector(".j3-sidebar-nav-count")),
        colour: getComputedStyle(label).color, ink: out && getComputedStyle(out).backgroundColor,
        line: getComputedStyle(row).textDecorationLine,
      };
    }));
    const [guide, here, long, locked] = await read();
    expect([here.out, locked.out]).toEqual([null, null]);
    expect(guide.row.height).toBe(here.row.height);
    for (const item of [guide, long]) {
      expect(item.out.width).toBeCloseTo(size, 1);
      expect(item.out.height).toBeCloseTo(size, 1);
      expect(item.out.left - item.label.right).toBeCloseTo(gap + size / 4, 1);
      expect(item.out.middle).toBeCloseTo(item.row.middle, 1);
      expect(item.out.right).toBeLessThanOrEqual(item.row.right);
      expect(item.ink).toBe(item.colour);
      expect(item.line).toBe("none");
    }
    if (id === "new-tab-groups") {
      expect(long.label.height).toBeGreaterThan(guide.label.height);
      expect(guide.count.right).toBeCloseTo(here.count.right, 1);
      expect(long.count.right).toBeCloseTo(here.count.right, 1);
      expect(long.out.right).toBeLessThanOrEqual(long.count.left);
    }
    // The nav holds the hidden text, so it moves and is clipped with the rows of a scrolling nav.
    expect(await rows.nth(0).locator(".j3-sidebar-nav-sr").evaluate(el => el.offsetParent?.matches("nav.j3-sidebar-nav"))).toBe(true);
    await rows.nth(0).hover();
    const [hovered] = await read();
    expect([hovered.colour, hovered.ink]).toEqual([V138.heading, V138.heading]);
  });
}

test("a current item that opens a new tab leaves the focus ring of the next flat item whole (#799)", verification({
  component: "j3sidebarnav", category: "appearance",
  states: ["focus-visible", "current"], variants: ["external-link", "flat"],
  note: "Chromium desktop, read from pixels: flat rows touch and their ring is drawn 2 px outside, so its upper line lies on the filled current row above. The line must be painted there.",
}), async ({ page }) => {
  const root = await fixture(page);
  const rows = root.locator("#new-tab-ring .j3-sidebar-nav-item");
  await expect(rows.nth(0)).toHaveAttribute("aria-current", "page");
  await rows.nth(1).scrollIntoViewIfNeeded();
  await rows.nth(0).focus();
  await page.keyboard.press("Tab");
  await expect(rows.nth(1)).toBeFocused();
  const box = await rows.nth(1).boundingBox();
  const shot = await page.screenshot({ clip: { x: Math.round(box.x) + 10, y: Math.round(box.y) - 5, width: 4, height: 5 } });
  const red = await page.evaluate(async data => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
    const canvas = new OffscreenCanvas(image.width, image.height).getContext("2d");
    canvas.drawImage(image, 0, 0);
    const { data: bytes } = canvas.getImageData(0, 0, 1, image.height);
    return Array.from({ length: image.height }, (_, y) => bytes[y * 4] > 200 && bytes[y * 4 + 1] < 100);
  }, shot.toString("base64"));
  expect(red.filter(Boolean)).toHaveLength(1);
});
