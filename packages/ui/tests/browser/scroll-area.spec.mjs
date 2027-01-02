import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/scroll-area.ts").then(() => undefined));
  return page.locator("#scroll-areas");
};

const area = (root, id) => {
  const node = root.locator("#" + id);
  const gutter = node.locator("> .j3-scroll-area-gutter").first();
  return { node, view: node.locator("> .j3-scroll-area-viewport"), gutter, thumb: gutter.locator(".j3-scroll-area-thumb"), arrows: gutter.locator(".j3-scroll-area-arrow") };
};

const resolved = (locator, name, property = "color") => locator.evaluate((el, [name, property]) => {
  const probe = el.ownerDocument.body.appendChild(document.createElement("i"));
  probe.style.setProperty(property, `var(${name})`);
  const value = getComputedStyle(probe).getPropertyValue(property);
  probe.remove();
  return value;
}, [name, property]);

const indicator = thumb => thumb.evaluate(el => {
  const s = getComputedStyle(el, "::before");
  return { width: s.width, height: s.height, color: s.backgroundColor };
});

const scrollTop = view => view.evaluate(el => el.scrollTop);

test("the rest indicator shows while the pointer is inside, then fades after idle", verification({
  component: "j3scrollarea", category: "motion",
  states: ["rest-indicator", "idle-fade"], variants: ["default"],
  note: "Chromium computed gutter opacity and indicator geometry and colour with a mouse pointer; the fade is observed by polling, not by frame timing.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { node, view, gutter, thumb } = area(root, "tall");
  await expect(gutter).toHaveCSS("opacity", "0");
  await expect(gutter).toHaveCSS("width", await resolved(root, "--v5-size-gutter", "width"));
  await node.hover({ position: { x: 40, y: 40 } });
  await expect(gutter).toHaveCSS("opacity", "1");
  const rest = await indicator(thumb);
  expect(rest.width).toBe(await resolved(root, "--v5-size-space-2", "width"));
  expect(rest.color).toBe(await resolved(root, "--color-v5-line", "background-color"));
  await expect(gutter.locator(".j3-scroll-area-arrow").first()).toHaveCSS("color", rest.color);
  await view.evaluate(el => el.scrollBy(0, 200));
  await page.mouse.move(600, 600);
  await expect(gutter).toHaveCSS("opacity", "1");
  const left = Date.now();
  await expect(gutter).toHaveCSS("opacity", "0", { timeout: 4000 });
  expect(Date.now() - left).toBeGreaterThanOrEqual(900);
});

test("a vertical area that scrolls keeps the bar's column free of content", verification({
  component: "j3scrollarea", category: "structure",
  states: ["overflow", "fits", "forced-colors"], variants: ["default", "horizontal", "both"],
  note: "Chromium layout with a mouse pointer: rows end where the gutter starts; areas that fit, scroll sideways or scroll both ways get no end padding, and forced colours drop it.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { node, view, gutter } = area(root, "tall");
  const room = id => root.locator(`#${id} > .j3-scroll-area-viewport > .j3-scroll-area-content`).evaluate(el => getComputedStyle(el).paddingInlineEnd);
  await expect(gutter).toHaveCount(1);
  const row = await view.getByText("Row 1", { exact: true }).boundingBox();
  expect(row.x + row.width).toBeCloseTo((await gutter.boundingBox()).x, 1);
  const outer = await node.boundingBox();
  expect(outer.x + outer.width - row.x - row.width).toBeCloseTo(12, 1);
  expect([await room("fits"), await room("wide"), await room("grid")]).toEqual(["0px", "0px", "0px"]);
  await page.emulateMedia({ forcedColors: "active" });
  expect(await room("tall")).toBe("0px");
});

test("using the gutter expands the bar with arrows, pages and steps", verification({
  component: "j3scrollarea", category: "appearance",
  states: ["gutter-hover", "arrows", "paging"], variants: ["default"],
  note: "Chromium mouse hover on the gutter, arrow clicks and a gutter press below the thumb.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { view, gutter, thumb, arrows } = area(root, "tall");
  await gutter.hover({ position: { x: 6, y: 150 } });
  await expect(gutter).toHaveClass(/j3-scroll-area-gutter--expanded/);
  await expect.poll(async () => (await indicator(thumb)).width).toBe(await resolved(root, "--v5-size-space-4", "width"));
  const expandedColor = (await indicator(thumb)).color;
  expect(expandedColor).toBe(await resolved(root, "--color-v5-edge", "background-color"));
  await expect(arrows).toHaveCount(2);
  await expect(arrows.first()).toHaveCSS("color", expandedColor);
  await expect(arrows.last()).toHaveCSS("color", expandedColor);
  await expect(arrows.last()).toHaveCSS("opacity", "1");
  await arrows.last().click();
  expect(await scrollTop(view)).toBe(26);
  await arrows.first().click();
  expect(await scrollTop(view)).toBe(0);
  const height = await view.evaluate(el => el.clientHeight);
  await gutter.click({ position: { x: 6, y: 280 } });
  expect(await scrollTop(view)).toBeCloseTo(height * 0.9, 0);
});

test("dragging the thumb scrolls in proportion and Escape restores the start", verification({
  component: "j3scrollarea", category: "appearance",
  states: ["dragging", "drag-cancel"], variants: ["default"],
  note: "Chromium mouse drag on the thumb with pointer capture, including a release outside the area.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { view, gutter, thumb } = area(root, "tall");
  await gutter.hover({ position: { x: 6, y: 150 } });
  const box = await thumb.boundingBox();
  const { max, travel } = await view.evaluate(el => {
    const run = el.clientHeight - 32;
    const length = Math.min(run, Math.max(24, run * el.clientHeight / el.scrollHeight));
    return { max: el.scrollHeight - el.clientHeight, travel: run - length };
  });
  await page.mouse.move(box.x + 6, box.y + 4);
  await page.mouse.down();
  await page.mouse.move(box.x + 6, box.y + 44, { steps: 4 });
  await expect(gutter).toHaveClass(/j3-scroll-area-gutter--expanded/);
  expect(await scrollTop(view)).toBeCloseTo(40 * max / travel, -1);
  await page.keyboard.press("Escape");
  expect(await scrollTop(view)).toBe(0);
  await page.mouse.up();
  await page.mouse.move(box.x + 6, box.y + 4);
  await page.mouse.down();
  await page.mouse.move(box.x + 400, box.y + 64, { steps: 4 });
  await page.mouse.up();
  expect(await scrollTop(view)).toBeCloseTo(60 * max / travel, -1);
});

test("areas under 160 px use the short inset and no arrows; horizontal areas use a bottom gutter", verification({
  component: "j3scrollarea", category: "structure",
  states: ["small", "horizontal"], variants: ["default", "horizontal"],
  note: "Chromium DOM and geometry for a 120 px area and a horizontal area.",
}), async ({ page }) => {
  const root = await fixture(page);
  const small = area(root, "short");
  await expect(small.node).toHaveClass(/j3-scroll-area--small/);
  await expect(small.arrows).toHaveCount(0);
  const gutterBox = await small.gutter.boundingBox();
  expect((await small.thumb.boundingBox()).y - gutterBox.y).toBeCloseTo(4, 0);
  const wide = area(root, "wide");
  await expect(wide.gutter).toHaveClass(/j3-scroll-area-gutter--across/);
  const nodeBox = await wide.node.boundingBox();
  const across = await wide.gutter.boundingBox();
  expect(across.y + across.height).toBeCloseTo(nodeBox.y + nodeBox.height, 0);
  expect(across.height).toBe(12);
  const fits = area(root, "fits");
  await expect(fits.node.locator("> .j3-scroll-area-gutter")).toHaveCount(0);
  await expect(fits.view).not.toHaveAttribute("tabindex");
});

test("an area that stops overflowing keeps the focus until it moves on", verification({
  component: "j3scrollarea", category: "keyboard",
  states: ["focus", "overflow", "fits"], variants: ["default"],
  note: "Chromium: the rows of the focused area are hidden, so nothing overflows any more. It keeps the focus and its tab stop, and gives the tab stop up once the focus leaves.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { view, gutter } = area(root, "latched");
  await expect(view).toHaveAttribute("tabindex", "0");
  await view.focus();
  // The area writes its own height again when it draws, so its content goes instead.
  await view.locator("> .j3-scroll-area-content").evaluate(el => { el.style.display = "none"; });
  await expect(gutter).toHaveCount(0);
  // Two frames: the browser takes the focus from an element that lost its tab stop when it next renders.
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  await expect(view).toBeFocused();
  await expect(view).toHaveAttribute("tabindex", "0");
  await view.evaluate(el => el.blur());
  await expect(view).not.toHaveAttribute("tabindex");
});

test("a scrolling viewport is one named tab stop, scrolls by keyboard and shows the indicator on focus", verification({
  component: "j3scrollarea", category: "keyboard",
  states: ["focus-visible", "keyboard-scroll"], variants: ["default"],
  note: "Chromium Tab into the viewport, PageDown and End, computed indicator visibility. No screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { view, gutter } = area(root, "tall");
  await expect(view).toHaveAttribute("role", "region");
  await expect(view).toHaveAttribute("aria-label", "Orders");
  // The harness has its own controls first; Tab until the viewport takes focus.
  for (let i = 0; i < 20 && !(await view.evaluate(el => el === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(view).toBeFocused();
  await expect(gutter).toHaveCSS("opacity", "1");
  await page.keyboard.press("PageDown");
  await expect.poll(() => scrollTop(view)).toBeGreaterThan(100);
  await page.keyboard.press("End");
  await expect.poll(() => view.evaluate(el => el.scrollHeight - el.clientHeight - el.scrollTop)).toBeLessThanOrEqual(1);
  await expect(gutter).toHaveAttribute("aria-hidden", "true");
});

test("page areas never trap the wheel: an area that cannot scroll further hands the page on", verification({
  component: "j3scrollarea", category: "reflow",
  states: ["no-overflow", "at-end"], variants: ["default"],
  note: "Chromium mouse wheel over an area with no overflow and over an area at its end (R06 scroll trap ruling).",
}), async ({ page }) => {
  const root = await fixture(page);
  const fits = area(root, "fits");
  await expect(fits.view).toHaveCSS("overscroll-behavior-y", "auto");
  await fits.node.hover();
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  const tall = area(root, "tall");
  await page.evaluate(() => window.scrollTo(0, 0));
  await tall.view.evaluate(el => (el.scrollTop = el.scrollHeight));
  await tall.node.hover({ position: { x: 40, y: 40 } });
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test("a wheel that sticks at an area's end moves a page that scrolls as a document, unless something contains it", verification({
  component: "j3scrollarea", category: "reflow",
  states: ["at-start", "at-end", "hand-on", "no-hand-on"], variants: ["default", "contain", "page-locked"],
  note: "Untrusted WheelEvents reach the component and never scroll natively, which models the latched wheel (R06); a real latch is not reproducible headless.",
}), async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const root = await fixture(page);
  const { node, view } = area(root, "latched");
  const wheel = async (deltaY) => {
    const before = await page.evaluate(() => window.scrollY);
    await view.evaluate(async (el, deltaY) => {
      el.dispatchEvent(new WheelEvent("wheel", { deltaY, bubbles: true, cancelable: true }));
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
    }, deltaY);
    return (await page.evaluate(() => window.scrollY)) - before;
  };
  await node.evaluate(el => el.scrollIntoView({ block: "center" }));
  const middle = await page.evaluate(() => window.scrollY);
  expect(middle).toBeGreaterThan(60);

  await view.evaluate(el => (el.scrollTop = el.scrollHeight));
  const end = await scrollTop(view);
  expect(await wheel(50)).toBe(50);
  expect(await scrollTop(view)).toBe(end);
  // Not at that end: the wheel belongs to the area.
  expect(await wheel(-50)).toBe(0);
  await view.evaluate(el => (el.scrollTop = 0));
  expect(await wheel(-50)).toBe(-50);

  await view.evaluate(el => (el.style.overscrollBehaviorY = "contain"));
  expect(await wheel(-50)).toBe(0);
  await view.evaluate(el => (el.style.overscrollBehaviorY = ""));
  // An ancestor that scrolls and contains keeps it as well, also at its own end.
  await node.evaluate(el => {
    const box = document.createElement("div");
    box.id = "keeps";
    box.style.cssText = "height: 120px; overflow-y: auto; overscroll-behavior-y: contain";
    el.before(box);
    box.append(el);
  });
  await page.evaluate(() => document.getElementById("keeps").scrollIntoView({ block: "center" }));
  await view.evaluate(el => (el.scrollTop = 0));
  expect(await wheel(-50)).toBe(0);
  await page.evaluate(() => (document.getElementById("keeps").style.cssText = ""));
  // A page locked behind an open dialog stays where it is.
  await page.evaluate(() => (document.documentElement.style.overflowY = "hidden"));
  expect(await wheel(-50)).toBe(0);
  await page.evaluate(() => (document.documentElement.style.overflowY = ""));
  expect(await wheel(-50)).toBe(-50);
});

test("a remembered position is restored on history traversal without flashing the indicator", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore"], variants: ["default"],
  note: "Chromium history.pushState then history.back within one document; the stored position lives in history.state.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { view, gutter } = area(root, "tall");
  await view.evaluate(el => (el.scrollTop = 300));
  await expect.poll(() => page.evaluate(() => JSON.stringify(history.state))).toContain('"top":300');
  await expect(gutter).toHaveCSS("opacity", "0", { timeout: 4000 });
  await page.evaluate(() => history.pushState({}, "", "#next"));
  await view.evaluate(el => (el.scrollTop = 0));
  await expect(gutter).toHaveCSS("opacity", "0", { timeout: 4000 });
  await page.evaluate(() => history.back());
  await expect.poll(() => scrollTop(view)).toBe(300);
  await expect(gutter).not.toHaveClass(/j3-scroll-area-gutter--shown/);
});

test("forced colours hide the custom bar and keep the system scrollbar", verification({
  component: "j3scrollarea", category: "appearance",
  states: ["forced-colors"], variants: ["default"],
  note: "Chromium emulated forced-colors: active: the custom gutter is gone and the viewport no longer hides its native bar (computed scrollbar-width auto). Headless Chromium hides native scrollbars, so the system bar itself is not measured. Not a Windows High Contrast run.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const root = await fixture(page);
  const { view, gutter } = area(root, "tall");
  await expect(gutter).toHaveCSS("display", "none");
  await expect(view).toHaveCSS("scrollbar-width", "auto");
});

test.describe("touch", () => {
  test.use({ hasTouch: true, isMobile: true });
  test("content that arrives late on a coarse pointer keeps its touch reserve without a resize observer loop", verification({
    component: "j3scrollarea", category: "reflow",
    states: ["touch", "late-content"], variants: ["default"],
    note: "Chromium with touch: the Fetched area's rows arrive 300 ms after mount, so the measure adds the touch reserve padding to content that is itself observed; the page records every window error.",
  }), async ({ page }) => {
    await page.addInitScript(() => {
      window.pageErrors = [];
      window.addEventListener("error", event => window.pageErrors.push(event.message));
    });
    const root = await fixture(page);
    const content = root.locator("#late > .j3-scroll-area-viewport > .j3-scroll-area-content");
    await expect(content).toHaveCSS("padding-inline-end", "12px");
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.pageErrors)).toEqual([]);
  });
  test("on a coarse pointer the bar is display-only at rest, has no arrows and a 44 px thumb target", verification({
    component: "j3scrollarea", category: "appearance",
    states: ["touch"], variants: ["default"],
    note: "Chromium mobile emulation (hasTouch, isMobile) so pointer: coarse matches. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const { view, gutter, thumb, arrows } = area(root, "long");
    await expect(gutter).toHaveCSS("visibility", "hidden", { timeout: 4000 });
    await expect(gutter).toHaveCSS("pointer-events", "none");
    await expect(arrows).toHaveCount(2);
    await expect(arrows.first()).toHaveCSS("display", "none");
    await view.evaluate(el => el.scrollBy(0, 400));
    await expect(gutter).toHaveCSS("visibility", "visible");
    await expect(thumb).toHaveCSS("pointer-events", "auto");
    const target = await thumb.evaluate(el => {
      const after = getComputedStyle(el, "::after");
      return el.getBoundingClientRect().height - parseFloat(after.top) - parseFloat(after.bottom);
    });
    expect(target).toBeGreaterThanOrEqual(44);
    const padding = await view.locator("> .j3-scroll-area-content").evaluate(el => getComputedStyle(el).paddingInlineEnd);
    expect(padding).toBe("12px");
  });

  const swipe = async (page, x, from, to, steps = 10) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: from }] });
    for (let i = 1; i <= steps; i++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: from + (to - from) * i / steps }] });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
  };
  // Untrusted touch events reach the component's handlers but never scroll
  // natively, which is exactly a swipe that latched to the area and moves nothing.
  const latchedSwipe = (view, x, from, to, steps = 10) => view.evaluate((el, [x, from, to, steps]) => {
    const fire = (type, y) => {
      const touches = y == null ? [] : [new Touch({ identifier: 1, target: el, clientX: x, clientY: y })];
      el.dispatchEvent(new TouchEvent(type, { touches, changedTouches: touches, bubbles: true, cancelable: true }));
    };
    fire("touchstart", from);
    for (let i = 1; i <= steps; i++) fire("touchmove", from + (to - from) * i / steps);
    fire("touchend");
  }, [x, from, to, steps]);

  test("a swipe latched to an area at its end is handed on to the page", verification({
    component: "j3scrollarea", category: "reflow",
    states: ["touch", "at-end", "hand-on"], variants: ["default"],
    note: "Chromium mobile emulation; untrusted TouchEvents on the real component model the latched swipe that moves nothing (the touch trap ruling), since a real latch under load is not reproducible headless. Reduced motion, so no release glide. Not a real device.",
  }), async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const root = await fixture(page);
    const { node, view } = area(root, "latched");
    await view.evaluate(el => (el.scrollTop = el.scrollHeight));
    await node.evaluate(el => el.scrollIntoView({ block: "center" }));
    const box = await node.boundingBox();
    const before = await page.evaluate(() => window.scrollY);
    const top = await scrollTop(view);
    await latchedSwipe(view, box.x + 100, box.y + 180, box.y + 20);
    expect(await page.evaluate(() => window.scrollY) - before).toBe(160);
    expect(await scrollTop(view)).toBe(top);
  });

  test("a swipe that pulls back from the end scrolls the area itself and is not handed on", verification({
    component: "j3scrollarea", category: "reflow",
    states: ["touch", "at-end"], variants: ["default"],
    note: "Chromium mobile emulation with CDP touch events: from the end, a swipe toward the start moves the area natively; the page stays put. Not a real device.",
  }), async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const root = await fixture(page);
    const { node, view } = area(root, "tall");
    await view.evaluate(el => (el.scrollTop = el.scrollHeight));
    const end = await scrollTop(view);
    await node.evaluate(el => el.scrollIntoView({ block: "center" }));
    const box = await node.boundingBox();
    const before = await page.evaluate(() => window.scrollY);
    await swipe(page, box.x + 100, box.y + 40, box.y + 200);
    await expect.poll(() => scrollTop(view)).toBeLessThan(end - 100);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
  });

  const atEnd = async (root, id) => {
    const { node, view } = area(root, id);
    await view.evaluate(el => (el.scrollTop = el.scrollHeight));
    await node.evaluate(el => el.scrollIntoView({ block: "center" }));
    return { node, view, box: await node.boundingBox() };
  };

  test("a latched swipe is still handed on when html and body fill the viewport and body hides sideways overflow", verification({
    component: "j3scrollarea", category: "reflow",
    states: ["touch", "at-end", "hand-on"], variants: ["full-height-body"],
    note: "Chromium mobile emulation with the common page CSS html, body { height: 100% } and body { overflow-x: hidden }, whose body overflow propagates to the viewport; untrusted TouchEvents model the latch as in the default case. Not a real device.",
  }), async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const root = await fixture(page);
    await page.addStyleTag({ content: "html, body { height: 100%; } body { overflow-x: hidden; }" });
    const { node, view } = area(root, "latched");
    await view.evaluate(el => (el.scrollTop = el.scrollHeight));
    await node.evaluate(el => el.scrollIntoView({ block: "center" }));
    const box = await node.boundingBox();
    const before = await page.evaluate(() => window.scrollY);
    await latchedSwipe(view, box.x + 100, box.y + 180, box.y + 20);
    expect(await page.evaluate(() => window.scrollY) - before).toBe(160);
  });

  test("a swipe whose touched node is replaced mid-gesture does not carry into the next swipe", verification({
    component: "j3scrollarea", category: "reflow",
    states: ["touch", "at-end", "no-hand-on"], variants: ["default"],
    note: "Chromium mobile emulation; untrusted TouchEvents start on a row of an area at its end, the row is replaced by an equal-height clone mid-swipe (as a re-render does) so its end never reaches window, then a second swipe runs on a page element outside the area. The page must not move. Not a real device.",
  }), async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const root = await fixture(page);
    const { node, view } = area(root, "latched");
    await view.evaluate(el => (el.scrollTop = el.scrollHeight));
    await node.evaluate(el => el.scrollIntoView({ block: "center" }));
    const before = await page.evaluate(() => window.scrollY);
    await view.evaluate(el => {
      const row = el.querySelector(".j3-scroll-area-content").lastElementChild;
      const pad = document.body.appendChild(document.createElement("div"));
      const fire = (target, type, y) => {
        const touches = y == null ? [] : [new Touch({ identifier: 1, target, clientX: 100, clientY: y })];
        target.dispatchEvent(new TouchEvent(type, { touches, changedTouches: touches, bubbles: true, cancelable: true }));
      };
      fire(row, "touchstart", 300);
      fire(row, "touchmove", 296);
      row.replaceWith(row.cloneNode(true));
      fire(row, "touchend");
      for (let i = 1; i <= 10; i++) fire(pad, "touchmove", 300 - 16 * i);
      fire(pad, "touchend");
      pad.remove();
    });
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
  });

  test("trusted swipes the browser would not pan are never handed on: touch-action none, an app cancel at document level, a sideways nested scroller", verification({
    component: "j3scrollarea", category: "reflow",
    states: ["touch", "at-end", "no-hand-on"], variants: ["default"],
    note: "Chromium mobile emulation with trusted CDP touch swipes on an area resting at its end: a touch-action none child, a document-level non-passive preventDefault on touchmove and on touchstart, and a sideways swipe with 40 px drift on a nested horizontal scroller. The page must stay where the browser alone leaves it. Not a real device.",
  }), async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const root = await fixture(page);
    const still = async (run) => {
      const before = await page.evaluate(() => window.scrollY);
      await run();
      await page.waitForTimeout(100);
      expect(await page.evaluate(() => window.scrollY)).toBe(before);
    };
    let { box } = await atEnd(root, "grip");
    const grip = await root.locator("#grip .grip").boundingBox();
    await still(() => swipe(page, grip.x + 100, grip.y + 150, grip.y + 50));
    for (const type of ["touchmove", "touchstart"]) {
      ({ box } = await atEnd(root, "tall"));
      await page.evaluate(type => { window.cancelTouch = e => e.preventDefault(); document.addEventListener(type, window.cancelTouch, { passive: false }); }, type);
      await still(() => swipe(page, box.x + 100, box.y + 250, box.y + 150));
      await page.evaluate(type => document.removeEventListener(type, window.cancelTouch), type);
    }
    ({ box } = await atEnd(root, "nest"));
    const inner = root.locator("#nest .inner");
    const rect = await inner.boundingBox();
    const cdp = await page.context().newCDPSession(page);
    await still(async () => {
      const y0 = rect.y + 120, x0 = rect.x + 280;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0 }] });
      for (let i = 1; i <= 10; i++) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 - 20 * i, y: y0 - 4 * i }] });
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    });
    await cdp.detach();
    expect(await inner.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  });
});

const reload = async page => {
  await page.reload();
  await page.evaluate(() => import("/tests/browser/scroll-area.ts").then(() => undefined));
  return page.locator("#scroll-areas");
};

test("areas that share a label but have their own scrollKey keep separate positions and restore separately after reload", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "same-label"], variants: ["default"],
  note: "Chromium: two areas labelled Example code with scrollKeys code-a and code-b are scrolled to different positions, then the page reloads; history.state survives the reload.",
}), async ({ page }) => {
  let root = await fixture(page);
  await area(root, "code-a").view.evaluate(el => (el.scrollTop = 300));
  await expect.poll(() => scrollTop(area(root, "code-b").view)).toBe(0);
  await area(root, "code-b").view.evaluate(el => (el.scrollTop = 120));
  await expect.poll(() => scrollTop(area(root, "code-a").view)).toBe(300);
  await expect.poll(() => page.evaluate(() => history.state?.["j3:scroll:code-b"]?.top)).toBe(120);
  root = await reload(page);
  await expect.poll(() => scrollTop(area(root, "code-a").view)).toBe(300);
  await expect.poll(() => scrollTop(area(root, "code-b").view)).toBe(120);
});

test("a remembered position is restored after reload when the content arrives late", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "late-content"], variants: ["default"],
  note: "Chromium reload; the area's rows arrive 300 ms after mount, inside the 1.5 s retry window.",
}), async ({ page }) => {
  let root = await fixture(page);
  const late = () => area(root, "late").view;
  await expect.poll(() => late().evaluate(el => el.scrollHeight)).toBeGreaterThan(4000);
  await late().evaluate(el => (el.scrollTop = 1500));
  await expect.poll(() => page.evaluate(() => JSON.stringify(history.state))).toContain('"top":1500');
  root = await reload(page);
  await expect.poll(() => scrollTop(late())).toBe(1500);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => JSON.stringify(history.state))).toContain('"top":1500');
});

test("the both-axes mode draws both gutters and leaves no blank strips in forced colours", verification({
  component: "j3scrollarea", category: "reflow",
  states: ["both", "forced-colors"], variants: ["both"],
  note: "Chromium: a 300 x 200 area with both set, then emulated forced-colors: active.",
}), async ({ page }) => {
  const root = await fixture(page);
  const grid = area(root, "grid");
  await expect(grid.node.locator("> .j3-scroll-area-gutter")).toHaveCount(2);
  const size = () => grid.view.evaluate(el => [el.offsetWidth, el.offsetHeight]);
  expect(await size()).toEqual([288, 188]);
  await grid.view.evaluate(el => (el.scrollLeft = 200));
  await expect.poll(() => grid.view.evaluate(el => el.scrollLeft)).toBe(200);
  await page.emulateMedia({ forcedColors: "active" });
  await expect(grid.gutter).toHaveCSS("display", "none");
  expect(await size()).toEqual([300, 200]);
});

test("the wheel over the gutter scrolls the area, not the page", verification({
  component: "j3scrollarea", category: "reflow",
  states: ["gutter-wheel"], variants: ["default"],
  note: "Chromium mouse wheel over the 12 px gutter of a 300 px area.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { node, view } = area(root, "tall");
  const box = await node.boundingBox();
  await page.mouse.move(box.x + box.width - 4, box.y + 150);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => scrollTop(view)).toBeGreaterThan(100);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("a thumb drag that loses pointer capture keeps the position it reached", verification({
  component: "j3scrollarea", category: "appearance",
  states: ["dragging", "capture-lost"], variants: ["default"],
  note: "Chromium mouse drag on the thumb; lostpointercapture dispatched mid-drag, as when the page takes the pointer.",
}), async ({ page }) => {
  const root = await fixture(page);
  const { node, view, thumb } = area(root, "tall");
  await node.hover();
  const box = await thumb.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 60, { steps: 4 });
  const reached = await scrollTop(view);
  expect(reached).toBeGreaterThan(0);
  await thumb.evaluate(el => el.dispatchEvent(new PointerEvent("lostpointercapture", { pointerId: 1 })));
  await page.mouse.up();
  expect(await scrollTop(view)).toBe(reached);
});
