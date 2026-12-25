import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  canvas: "rgb(0, 0, 0)",
  raised: "rgb(7, 3, 3)",
  dataRule: "rgb(36, 20, 20)",
  heading: "rgb(244, 238, 238)",
  text: "rgb(233, 148, 153)",
  subtle: "rgb(189, 120, 125)",
  select: "rgb(66, 15, 12)",
  hover: "rgb(13, 7, 7)",
  focus: "rgb(229, 57, 53)",
};

const fixture = async (page) => {
  await page.addInitScript(() => {
    window.errors = [];
    addEventListener("error", event => window.errors.push(event.message));
  });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/text-viewer.ts").then(() => undefined));
  const viewer = page.locator("#viewer");
  await expect(viewer.locator(".j3-text-viewer-line").first()).toBeVisible();
  return viewer;
};
const setViewer = (page, props) => page.evaluate(next => window.setViewer(next), props);
const setLong = (page, lines, props = {}) =>
  page.evaluate(([count, rest]) => window.setViewer({ title: "long.txt", text: window.longText(count), ...rest }), [lines, props]);
const button = (viewer, name) => viewer.getByRole("button", { name, exact: true });
const view = viewer => viewer.locator(".j3-text-viewer-scroll > .j3-scroll-area-viewport");
const pageOverflow = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/**
 * The first line under the viewport's top edge, how far it sits below that edge, and whether lines fill the view, in a
 * painted frame: between a resize and its paint the lines already have the new width but not their new place.
 */
const reading = viewer => view(viewer).evaluate(async (el) => {
  await new Promise(done => requestAnimationFrame(() => setTimeout(done)));
  const box = el.getBoundingClientRect();
  const drawn = [...el.querySelectorAll(".j3-text-viewer-line")].map(line => [line, line.getBoundingClientRect()]);
  const [line, rect] = drawn.find(([, item]) => item.bottom > box.top + 1);
  return {
    index: Number(line.getAttribute("aria-posinset")),
    offset: rect.top - box.top,
    filled: rect.top <= box.top + 11 && drawn.at(-1)[1].bottom >= box.bottom - 11,
    drawn: drawn.length,
  };
});

test("J3TextViewer draws v1.38's bar and lines on v5 roles", verification({
  component: "j3textviewer", category: "rendering",
  states: ["wrapped", "loading", "empty", "error"], variants: ["default"],
  note: "Chromium computed styles for the frame, bar, text, numbers, switched-on and hovered buttons and a matching line, plus blank and indented lines keeping their shape. Loading, empty and error content is centred in a 200 px frame.",
}), async ({ page }) => {
  const viewer = await fixture(page);
  await expect(viewer).toHaveCSS("background-color", V5.canvas);
  await expect(viewer).toHaveCSS("padding", "0px");
  const bar = viewer.locator(".j3-text-viewer-bar");
  await expect(bar).toHaveCSS("background-color", V5.raised);
  await expect(bar).toHaveCSS("border-bottom", `1px solid ${V5.dataRule}`);
  await expect(bar).toHaveCSS("padding", "6px 10px");
  await expect(viewer.locator(".j3-text-viewer-title")).toHaveCSS("color", V5.heading);
  await expect(viewer.locator(".j3-text-viewer-title")).toHaveCSS("font-weight", "700");
  await expect(viewer.locator(".j3-text-viewer-count")).toHaveCSS("color", V5.subtle);
  await expect(viewer.locator(".j3-text-viewer-scroll")).toHaveCSS("height", "240px");
  await expect(viewer.locator(".j3-text-viewer-scroll")).toHaveCSS("background-color", V5.raised);
  const body = viewer.locator(".j3-text-viewer-body");
  await expect(body).toHaveCSS("color", V5.text);
  await expect(body).toHaveCSS("font-size", "12px");
  await expect(viewer.locator(".j3-text-viewer-number").first()).toHaveCSS("color", V5.subtle);
  await expect(viewer.locator(".j3-text-viewer-number").first()).toHaveCSS("user-select", "none");

  // A blank line keeps one row and an indent stays visible while lines wrap.
  const rows = viewer.locator(".j3-text-viewer-line");
  const [plain, blank] = await Promise.all([rows.nth(5).boundingBox(), rows.nth(2).boundingBox()]);
  expect(Math.abs(plain.height - blank.height)).toBeLessThan(0.1);
  await expect(rows.nth(3).locator(".j3-text-viewer-text")).toHaveCSS("white-space", "pre-wrap");

  // The switched-on Wrap button is filled, and hover still shows on it and on a plain button.
  const wrap = button(viewer, "Wrap");
  await expect(wrap).toHaveCSS("background-color", V5.select);
  await expect(wrap).toHaveCSS("color", V5.heading);
  await expect(wrap).toHaveCSS("font-weight", "700");
  await wrap.hover();
  await expect(wrap).toHaveCSS("background-color", V5.hover);
  await page.mouse.down();
  await expect(wrap).toHaveCSS("background-color", V5.hover);
  await page.mouse.up();
  await button(viewer, "Lines").hover();
  await expect(button(viewer, "Lines")).toHaveCSS("background-color", V5.hover);
  await expect(button(viewer, "Lines")).toHaveCSS("color", V5.heading);

  await viewer.getByRole("textbox").or(viewer.getByRole("searchbox")).fill("supplier");
  const hits = viewer.locator(".j3-text-viewer-line--hit");
  await expect(hits).toHaveCount(2);
  const tint = await hits.first().evaluate((el) => {
    const probe = document.createElement("i");
    probe.style.backgroundColor = "color-mix(in srgb, rgb(242, 198, 114) 10%, transparent)";
    el.append(probe);
    const colours = [getComputedStyle(el).backgroundColor, getComputedStyle(probe).backgroundColor];
    probe.remove();
    return colours;
  });
  expect(tint[0]).toBe(tint[1]);
  await expect(hits.first().locator("mark")).toHaveText("SUPPLIER");

  for (const id of ["loading", "empty", "error"]) {
    const gap = await page.locator(`#${id}`).evaluate((el) => {
      const frame = el.getBoundingClientRect();
      const content = el.firstElementChild.getBoundingClientRect();
      return Math.abs((content.top - frame.top) - (frame.bottom - content.bottom));
    });
    expect(gap, `${id} is centred`).toBeLessThanOrEqual(1);
  }
});

test("J3TextViewer keys, buttons and full screen work from the keyboard", verification({
  component: "j3textviewer", category: "keyboard",
  states: ["wrapped", "unwrapped", "full-screen"], variants: ["default"],
  note: "Chromium: W, + and -, F, Escape, typing in the search field, the Tab loop and focus return in full screen, the root's focus ring, and arrow scrolling of the text viewport.",
}), async ({ page }) => {
  const viewer = await fixture(page);
  await page.locator("#before").focus();
  await page.keyboard.press("Tab");
  await expect(viewer).toBeFocused();
  await expect(viewer).toHaveCSS("outline", `1px solid ${V5.focus}`);
  await expect(viewer).toHaveCSS("outline-offset", "2px");

  const body = viewer.locator(".j3-text-viewer-body");
  await page.keyboard.press("w");
  await expect(body).toHaveCSS("white-space", "pre");
  // Unwrapped text scrolls both ways, so neither long lines nor later lines are cut off.
  const scroll = await view(viewer).evaluate(el => [el.scrollWidth > el.clientWidth, el.scrollHeight > el.clientHeight, getComputedStyle(el).overflowY]);
  expect(scroll).toEqual([true, true, "auto"]);
  await page.keyboard.press("+");
  await expect(body).toHaveCSS("font-size", "13px");
  await page.keyboard.press("-");
  await page.keyboard.press("-");
  await expect(body).toHaveCSS("font-size", "11px");

  await page.keyboard.press("f");
  await expect(viewer).toHaveCSS("position", "fixed");
  await expect(viewer).toHaveCSS("outline-offset", "-1px");
  const size = page.viewportSize();
  expect(await viewer.boundingBox()).toEqual({ x: 0, y: 0, width: size.width, height: size.height });
  const area = await viewer.locator(".j3-text-viewer-scroll").boundingBox();
  expect(Math.round(area.y + area.height)).toBe(size.height);
  for (let step = 0; step < 10; step += 1) {
    await page.keyboard.press("Tab");
    expect(await viewer.evaluate(el => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCSS("position", "relative");
  await expect(viewer).toBeFocused();

  const full = button(viewer, "Full screen");
  await full.focus();
  await page.keyboard.press("Enter");
  await expect(button(viewer, "Exit")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(full).toBeFocused();

  const input = viewer.locator("input");
  await input.focus();
  await page.keyboard.type("wf+");
  await expect(input).toHaveValue("wf+");
  await expect(viewer).toHaveCSS("position", "relative");
  await expect(body).toHaveCSS("white-space", "pre");

  // Tab from the last control reaches the text itself, which then scrolls with the arrow and End keys.
  await full.focus();
  await page.keyboard.press("Tab");
  await expect(view(viewer)).toBeFocused();
  await page.keyboard.press("End");
  await expect.poll(() => view(viewer).evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.errors)).toEqual([]);
});

test("J3TextViewer opens its shortcuts sheet in the page and in full screen", verification({
  component: "j3textviewer", category: "keyboard",
  states: ["shortcuts", "full-screen"], variants: ["default"],
  note: "Chromium: the ? button and key open the sheet, ?, Escape and Close close it and focus returns; in full screen Escape closes only the sheet first. At both sizes and at 200 % text the sheet and the bar stay inside the page.",
}), async ({ page }) => {
  const viewer = await fixture(page);
  const sheet = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  const help = button(viewer, "Keyboard shortcuts");
  await help.focus();
  await page.keyboard.press("Enter");
  await expect(sheet).toBeVisible();
  await expect(sheet.locator(".j3-shortcuts-dialog-row")).toHaveCount(4);
  await page.keyboard.press("w");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(help).toBeFocused();
  await expect(viewer.locator(".j3-text-viewer-body")).toHaveCSS("white-space", "pre-wrap");

  await viewer.focus();
  await page.keyboard.press("f");
  await page.keyboard.press("?");
  await expect(sheet).toBeVisible();
  // The sheet draws above the full-screen viewer and keeps Tab inside itself.
  expect(await sheet.evaluate((el) => {
    const box = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
  })).toBe(true);
  for (let step = 0; step < 3; step += 1) {
    await page.keyboard.press("Tab");
    expect(await sheet.evaluate(el => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(viewer).toHaveCSS("position", "fixed");
  await expect(viewer).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCSS("position", "relative");

  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  await page.keyboard.press("?");
  await expect(sheet).toBeVisible();
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
  const box = await sheet.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
  await page.keyboard.press("?");
  await expect(sheet).toBeHidden();
  expect(await page.evaluate(() => window.errors)).toEqual([]);
});

test("J3TextViewer keeps 100,000 lines responsive and holds the reader's line", verification({
  component: "j3textviewer", category: "enhancements",
  states: ["long-text"], variants: ["wrapped", "unwrapped"],
  note: "Chromium with 100,000 lines, every fifth one wrapping: at most 150 lines are drawn, scrolling to the middle and the end always shows lines, and the line at the top stays put when the width, text size or wrapping changes. Durations are attached, not asserted.",
}), async ({ page }, info) => {
  const viewer = await fixture(page);
  const paint = action => page.evaluate(async (source) => {
    const started = performance.now();
    await new Function(`return (${source})()`)();
    await new Promise(done => requestAnimationFrame(() => setTimeout(done)));
    return Math.round(performance.now() - started);
  }, action);
  await page.evaluate(() => {
    window.big = window.longText(100_000);
    window.tasks = [];
    new PerformanceObserver(list => window.tasks.push(...list.getEntries().map(entry => Math.round(entry.duration)))).observe({ type: "longtask" });
  });
  const times = {};
  times.open = await paint('() => window.setViewer({ title: "long.txt", text: window.big })');
  await expect(viewer.locator(".j3-text-viewer-count")).toHaveText("100,000 lines");
  const jump = to => paint(`() => { const el = document.querySelector("#viewer .j3-text-viewer-scroll > .j3-scroll-area-viewport"); el.scrollTop = el.scrollHeight * ${to}; }`);

  times.middle = await jump(0.5);
  await expect.poll(async () => (await reading(viewer)).filled).toBe(true);
  const middle = await reading(viewer);
  expect(middle.index).toBeGreaterThan(40_000);
  expect(middle.index).toBeLessThan(60_000);
  expect(middle.drawn).toBeLessThanOrEqual(150);

  // Wheel upwards into lines not measured yet: the view never blanks and moves only by what was scrolled.
  await view(viewer).hover();
  for (let step = 0; step < 8; step += 1) {
    const before = await reading(viewer);
    await page.mouse.wheel(0, -120);
    // A tall wrapped line can hold a whole step, so the step may end higher up in the same line.
    await expect.poll(async () => {
      const now = await reading(viewer);
      return now.filled && (now.index < before.index || (now.index === before.index && now.offset >= before.offset + 100));
    }).toBe(true);
    expect((await reading(viewer)).index).toBeGreaterThan(before.index - 12);
  }

  const held = await reading(viewer);
  await page.locator("#viewer").evaluate((el) => { el.style.width = "300px"; });
  await expect.poll(async () => { const now = await reading(viewer); return [now.index, now.filled]; }).toEqual([held.index, true]);
  await viewer.evaluate((el) => { el.style.width = ""; el.focus({ preventScroll: true }); });
  await expect.poll(async () => { const now = await reading(viewer); return [now.index, now.filled]; }).toEqual([held.index, true]);
  times.textSize = await paint('() => document.querySelector("#viewer").dispatchEvent(new KeyboardEvent("keydown", { key: "+", bubbles: true }))');
  await expect.poll(async () => { const now = await reading(viewer); return [now.index, now.filled]; }).toEqual([held.index, true]);
  times.unwrap = await paint('() => document.querySelector("#viewer .j3-text-viewer-wrap").click()');
  await expect.poll(async () => { const now = await reading(viewer); return [now.index, now.filled]; }).toEqual([held.index, true]);
  await paint('() => document.querySelector("#viewer .j3-text-viewer-wrap").click()');

  times.end = await jump(1);
  await expect(viewer.locator('.j3-text-viewer-line[aria-posinset="100000"]')).toBeInViewport();

  const search = text => paint(`() => { const el = document.querySelector("#viewer input"); el.value = ${JSON.stringify(text)}; el.dispatchEvent(new Event("input", { bubbles: true })); }`);
  times.firstSearch = await search("line 9999");
  times.nextSearch = await search("line 99999");
  await expect(viewer.locator(".j3-search-field-count")).toContainText("1 result");
  await expect(viewer.locator(".j3-text-viewer-line--hit")).toHaveCount(1);
  // Measuring lines must not loop a ResizeObserver, which reaches an app's error reporting.
  expect(await page.evaluate(() => window.errors)).toEqual([]);
  times.longTasks = await page.evaluate(() => window.tasks);
  info.annotations.push({ type: "timings", description: JSON.stringify(times) });
});

test("J3TextViewer fits 1440 and 412 px, follows text size and hydrates cleanly", verification({
  component: "j3textviewer", category: "reflow",
  states: ["wrapped", "unwrapped", "long-text", "loading", "empty", "error", "ssr-hydrate"], variants: ["desktop-1440", "mobile-412"],
  note: "Chromium at 1440 and 412 px without horizontal page overflow, a doubled root text size, and SSR hydration of every state and a long text without console errors or warnings.",
}), async ({ browser }) => {
  for (const width of [1440, 412]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    try {
      const viewer = await fixture(page);
      expect(await pageOverflow(page), `wrapped at ${width} px`).toBeLessThanOrEqual(0);
      await button(viewer, "Wrap").click();
      expect(await pageOverflow(page), `unwrapped at ${width} px`).toBeLessThanOrEqual(0);
      await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
      await expect(viewer.locator(".j3-text-viewer-body")).toHaveCSS("font-size", "24px");
      expect(await pageOverflow(page), `200 % text at ${width} px`).toBeLessThanOrEqual(0);
      await setLong(page, 2000);
      await expect(viewer.locator(".j3-text-viewer-count")).toHaveText("2,000 lines");
      expect(await pageOverflow(page), `long text at ${width} px`).toBeLessThanOrEqual(0);
    } finally {
      await context.close();
    }
  }

  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) errors.push(`${message.type()}: ${message.text()}`);
  });
  try {
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/text-viewer-ssr.ts").then(() => undefined));
    await expect(page.locator("#ssr-text .j3-text-viewer-line")).toHaveCount(3);
    await page.evaluate(() => window.hydrate());
    await button(page.locator("#ssr-text"), "Wrap").click();
    await expect(page.locator("#ssr-text .j3-text-viewer-body")).toHaveCSS("white-space", "pre");
    for (const id of ["long", "loading", "empty", "error"]) await expect(page.locator(`#ssr-${id}`)).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});

test("J3TextViewer keeps its marks in forced colours, its targets on touch and has no motion of its own", verification({
  component: "j3textviewer", category: "appearance",
  states: ["wrapped", "match"], variants: ["forced-colors", "coarse-pointer", "reduced-motion"],
  note: "Chromium emulation: a matching line gets a Highlight outline and the switched-on button a Highlight border in forced colours; the bar's buttons are at least 24 px tall under a coarse pointer; the viewer's own parts have no transition or animation, and reduced motion shortens its controls' transitions to 0.01 ms.",
}), async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, forcedColors: "active" });
  const page = await context.newPage();
  try {
    const viewer = await fixture(page);
    for (const part of [".j3-text-viewer-bar", ".j3-text-viewer-line", ".j3-text-viewer-body"]) {
      await expect(viewer.locator(part).first()).toHaveCSS("transition-duration", "0s");
      await expect(viewer.locator(part).first()).toHaveCSS("animation-name", "none");
    }
    await viewer.locator("input").fill("supplier");
    const line = viewer.locator(".j3-text-viewer-line--hit").first();
    await expect(line).toHaveCSS("outline-style", "solid");
    await expect(line).toHaveCSS("outline-width", "1px");
    await expect(line).toHaveCSS("outline-offset", "-1px");
    const [on, off] = await Promise.all(["Wrap", "Lines"].map(name => button(viewer, name).evaluate(el => getComputedStyle(el).borderTopColor)));
    expect(on).not.toBe(off);
    await page.locator("#before").focus();
    await page.keyboard.press("Tab");
    await expect(viewer).toHaveCSS("outline-style", "solid");
    await expect(viewer).toHaveCSS("outline-width", "1px");
  } finally {
    await context.close();
  }

  const touch = await browser.newContext({ viewport: { width: 412, height: 800 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
  const phone = await touch.newPage();
  try {
    const viewer = await fixture(phone);
    for (const name of ["Wrap", "Lines", "Full screen"]) {
      expect((await button(viewer, name).boundingBox()).height, name).toBeGreaterThanOrEqual(24);
    }
    // The kit's reduced-motion rule shortens every transition in the viewer to 0.01 ms.
    const longest = await viewer.evaluate(el => Math.max(...[el, ...el.querySelectorAll("*")].flatMap(node =>
      getComputedStyle(node).transitionDuration.split(",").map(parseFloat))));
    expect(longest).toBeLessThanOrEqual(0.00001);
  } finally {
    await touch.close();
  }
});
