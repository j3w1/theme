import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38 final computed values for J3Tabs, measured in Chromium from design/docs-site-v1.38.html#j3tabs
// (States card: Active & idle, Disabled tab (38%); Usage: icons + counts; mobile.css phone edge fade).
const V138 = {
  text: "rgb(233, 148, 153)", // --color-v5-text
  muted: "rgb(212, 134, 139)", // --color-v5-muted
  heading: "rgb(244, 238, 238)", // --color-v5-heading
  canvas: "rgb(0, 0, 0)", // --color-v5-canvas
  hover: "rgb(13, 7, 7)", // --color-v5-hover / --color-v5-ghost-hover
  accent: "rgb(247, 63, 53)", // --color-v5-accent (2px ink bar)
  focus: "rgb(229, 57, 53)", // --color-v5-focus (1px ring at -3px)
  disabledBorder: "rgb(42, 26, 26)", // --color-v5-disabled-border
  clear: "rgba(0, 0, 0, 0)",
};

const openFixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/tabs.ts").then(() => undefined));
  const root = page.locator("#tabs-fixture");
  await expect(root.locator('[data-id="active-idle"] .j3-tabs-ink')).toHaveClass(/j3-tabs-ink--ready/);
  await root.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
  return root;
};

const settle = root =>
  root.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));

test("J3Tabs Active & idle and Disabled tab (38%) match v1.38 computed cascade and ink geometry", verification({
  component: "j3tabs", category: "appearance",
  states: ["active", "idle", "disabled"], variants: ["default", "icons-counts"],
  note: "Chromium computed styles and layout against v1.38 #j3tabs final cascade (inventory row 13). Text widths depend on installed mono face; ink bar matches active tab offsetWidth and offsetLeft.",
}), async ({ page }) => {
  const root = await openFixture(page);

  const activeIdle = root.locator('[data-id="active-idle"]');
  const [tab0, tab1] = [activeIdle.locator('[role="tab"]').nth(0), activeIdle.locator('[role="tab"]').nth(1)];
  const ink = activeIdle.locator(".j3-tabs-ink");

  const activeStyle = await tab0.evaluate(el => {
    const cs = getComputedStyle(el);
    return {
      color: cs.color, bg: cs.backgroundColor, fontSize: cs.fontSize, fontWeight: cs.fontWeight,
      lineHeight: cs.lineHeight, padding: cs.padding, gap: cs.gap, height: cs.height,
      borderBottom: cs.borderBottom, borderTopWidth: cs.borderTopWidth, cursor: cs.cursor, opacity: cs.opacity,
      offsetLeft: el.offsetLeft, offsetWidth: el.offsetWidth,
    };
  });
  expect(activeStyle).toMatchObject({
    color: V138.heading, bg: V138.canvas, fontSize: "12px", fontWeight: "700",
    lineHeight: "18px", padding: "0px 8px", gap: "4px", height: "24px",
    borderBottom: `2px solid ${V138.clear}`, borderTopWidth: "0px", cursor: "pointer", opacity: "1",
  });

  const idleStyle = await tab1.evaluate(el => {
    const cs = getComputedStyle(el);
    return {
      color: cs.color, bg: cs.backgroundColor, fontSize: cs.fontSize, fontWeight: cs.fontWeight,
      lineHeight: cs.lineHeight, padding: cs.padding, gap: cs.gap, height: cs.height,
      borderBottomWidth: cs.borderBottomWidth, cursor: cs.cursor, opacity: cs.opacity,
    };
  });
  expect(idleStyle).toMatchObject({
    color: V138.muted, bg: V138.clear, fontSize: "12px", fontWeight: "400",
    lineHeight: "18px", padding: "0px 8px", gap: "4px", height: "24px",
    borderBottomWidth: "0px", cursor: "pointer", opacity: "1",
  });

  const inkStyle = await ink.evaluate(el => {
    const cs = getComputedStyle(el);
    return {
      bg: cs.backgroundColor, height: cs.height, width: cs.width, opacity: cs.opacity,
      bottom: cs.bottom, left: cs.left, transform: cs.transform, transitionDuration: cs.transitionDuration,
    };
  });
  expect(inkStyle).toMatchObject({
    bg: V138.accent, height: "2px", width: `${activeStyle.offsetWidth}px`, opacity: "1",
    bottom: "0px", left: "0px", transform: `matrix(1, 0, 0, 1, ${activeStyle.offsetLeft}, 0)`,
    transitionDuration: "0.14s, 0.14s",
  });

  // Disabled tab (38%)
  const disabledTab = root.locator('[data-id="disabled-tab"] [role="tab"]').nth(1);
  await expect(disabledTab).toBeDisabled();
  const disabledStyle = await disabledTab.evaluate(el => {
    const cs = getComputedStyle(el);
    return {
      color: cs.color, bg: cs.backgroundColor, opacity: cs.opacity, cursor: cs.cursor,
      borderTop: cs.borderTop, borderRight: cs.borderRight, borderBottom: cs.borderBottom, borderLeft: cs.borderLeft,
    };
  });
  expect(disabledStyle).toMatchObject({
    color: V138.muted, bg: V138.clear, opacity: "0.38", cursor: "not-allowed",
    borderTop: `1px solid ${V138.disabledBorder}`,
    borderRight: `1px solid ${V138.disabledBorder}`,
    borderBottom: `1px solid ${V138.disabledBorder}`,
    borderLeft: `1px solid ${V138.disabledBorder}`,
  });

  // Icons & counts
  const usage = root.locator('[data-id="usage-icons-counts"]');
  const selCount = await usage.locator('[role="tab"][aria-selected="true"] small').evaluate(el => {
    const cs = getComputedStyle(el);
    return { color: cs.color, fontSize: cs.fontSize, fontWeight: cs.fontWeight, lineHeight: cs.lineHeight };
  });
  const idleCount = await usage.locator('[role="tab"][aria-selected="false"] small').first().evaluate(el => {
    const cs = getComputedStyle(el);
    return { color: cs.color, fontSize: cs.fontSize, fontWeight: cs.fontWeight, lineHeight: cs.lineHeight };
  });
  expect(selCount).toEqual({ color: V138.heading, fontSize: "11px", fontWeight: "400", lineHeight: "18px" });
  expect(idleCount).toEqual({ color: V138.muted, fontSize: "11px", fontWeight: "400", lineHeight: "18px" });
  const iconBox = await usage.locator('[role="tab"] svg').first().boundingBox();
  expect(iconBox.width).toBeCloseTo(14, 0.5);
  expect(iconBox.height).toBeCloseTo(14, 0.5);
});

test("J3Tabs hover, roving keyboard navigation, focus ring (-3px keyboard-only), and ink slide", verification({
  component: "j3tabs", category: "keyboard",
  states: ["hover", "focus-visible", "active", "reduced-motion"], variants: ["default"],
  note: "Chromium: real pointer hover and click, real Tab and arrow/Home/End keys, exact -3px 1px focus-red ring on keyboard focus only (never mouse click), sliding ink bar and instant move under motion=reduce.",
}), async ({ page }) => {
  const root = await openFixture(page);
  const activeIdle = root.locator('[data-id="active-idle"]');
  const tab0 = activeIdle.locator('[role="tab"]').nth(0);
  const tab1 = activeIdle.locator('[role="tab"]').nth(1);
  const ink = activeIdle.locator(".j3-tabs-ink");

  // Hover on unselected tab
  await tab1.hover();
  await settle(root);
  expect(await tab1.evaluate(el => ({ color: getComputedStyle(el).color, bg: getComputedStyle(el).backgroundColor }))).toEqual({
    color: V138.text, bg: V138.hover,
  });

  // Hover on selected tab
  await tab0.hover();
  await settle(root);
  expect(await tab0.evaluate(el => ({ color: getComputedStyle(el).color, bg: getComputedStyle(el).backgroundColor }))).toEqual({
    color: V138.heading, bg: V138.hover,
  });

  // Mouse click selects tab1, slides ink bar, and leaves NO focus-visible ring
  await tab1.click();
  await settle(root);
  await expect(tab1).toHaveAttribute("aria-selected", "true");
  const tab1Metrics = await tab1.evaluate(el => ({ left: el.offsetLeft, width: el.offsetWidth }));
  expect(await ink.evaluate(el => ({ width: getComputedStyle(el).width, transform: getComputedStyle(el).transform }))).toEqual({
    width: `${tab1Metrics.width}px`,
    transform: `matrix(1, 0, 0, 1, ${tab1Metrics.left}, 0)`,
  });
  expect(await tab1.evaluate(el => ({ fv: el.matches(":focus-visible"), outlineStyle: getComputedStyle(el).outlineStyle }))).toEqual({
    fv: false, outlineStyle: "none",
  });

  // Keyboard Tab focuses the active tab with exact 1px solid focus-red ring at -3px offset
  await page.locator("#before-tabs").focus();
  await page.keyboard.press("Tab");
  await expect(tab1).toBeFocused();
  const ring = await tab1.evaluate(el => {
    const cs = getComputedStyle(el);
    return {
      fv: el.matches(":focus-visible"),
      outline: `${cs.outlineWidth} ${cs.outlineStyle} ${cs.outlineColor}`,
      offset: cs.outlineOffset,
    };
  });
  expect(ring).toEqual({ fv: true, outline: `1px solid ${V138.focus}`, offset: "-3px" });

  // ArrowLeft moves selection and focus back to tab0
  await page.keyboard.press("ArrowLeft");
  await settle(root);
  await expect(tab0).toBeFocused();
  await expect(tab0).toHaveAttribute("aria-selected", "true");
  const events = await page.evaluate(() => window.tabsEvents);
  expect(events.some(e => e.kind === "model" && e.payload === "Overview")).toBe(true);
  expect(events.some(e => e.kind === "select" && e.payload === "Overview")).toBe(true);

  // Home and End jump to the first and last enabled tabs across a 3-tab strip
  const usage = root.locator('[data-id="usage-icons-counts"]');
  const usageTab0 = usage.locator('[role="tab"]').nth(0);
  const usageTab2 = usage.locator('[role="tab"]').nth(2);
  await usageTab0.focus();
  await expect(usageTab0).toBeFocused();
  await page.keyboard.press("End");
  await settle(root);
  await expect(usageTab2).toBeFocused();
  await expect(usageTab2).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Home");
  await settle(root);
  await expect(usageTab0).toBeFocused();
  await expect(usageTab0).toHaveAttribute("aria-selected", "true");

  // Reduced-motion provider disables ink transition
  const reducedInk = root.locator('[data-id="reduced-motion"] .j3-tabs-ink');
  expect(await reducedInk.evaluate(el => getComputedStyle(el).transitionProperty)).toBe("none");
});

test.describe("J3Tabs phone horizontal scroll and edge fade", () => {
  test.use({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });

  test("overflowing tabs never wrap, scroll horizontally, keep active tab in view, and draw edge fade on coarse pointers", verification({
    component: "j3tabs", category: "reflow",
    states: ["active", "overflow"], variants: ["phone-touch"],
    note: "Chromium 412x915 touch (pointer: coarse): tabs stay single-row, horizontal scroll gutter and ::after edge fade appear on overflow, and selecting an off-screen tab scrolls it into view with edge-fade clearance.",
  }), async ({ page }) => {
    const root = await openFixture(page);
    const wrap = root.locator('[data-id="overflow-narrow"]');
    const strip = wrap.locator(".j3-tabs");
    const viewport = strip.locator(":scope > .j3-scroll-area-viewport");
    const tabs = strip.locator('[role="tab"]');

    // All tabs sit on a single horizontal row (never wrap)
    const ys = await tabs.evaluateAll(list => list.map(el => Math.round(el.getBoundingClientRect().y)));
    expect(new Set(ys).size).toBe(1);

    // Strip overflows horizontally, shows horizontal gutter (visible & opaque when idle), and draws ::after edge fade
    const metrics = await strip.evaluate(el => {
      const vp = el.querySelector(":scope > .j3-scroll-area-viewport");
      const gutter = el.querySelector(":scope > .j3-scroll-area-gutter--across");
      const after = getComputedStyle(el, "::after");
      return {
        scrollWidth: vp.scrollWidth,
        clientWidth: vp.clientWidth,
        hasGutter: Boolean(gutter),
        gutterVisibility: gutter ? getComputedStyle(gutter).visibility : null,
        gutterOpacity: gutter ? getComputedStyle(gutter).opacity : null,
        afterContent: after.content,
        afterBg: after.backgroundImage,
      };
    });
    expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth);
    expect(metrics.hasGutter).toBe(true);
    expect(metrics.gutterVisibility).toBe("visible");
    expect(metrics.gutterOpacity).toBe("1");
    expect(metrics.afterContent).toBe('""');
    expect(metrics.afterBg).toContain("linear-gradient");

    // Non-overflowing strip does not render a horizontal gutter
    const nonOverflowGutter = await root.locator('[data-id="active-idle"] .j3-tabs > .j3-scroll-area-gutter--across').count();
    expect(nonOverflowGutter).toBe(0);

    // Selecting the last tab scrolls the strip so the active tab is inside the viewport
    await page.evaluate(() => window.setTabValue("Settings"));
    await settle(root);
    const revealCheck = await viewport.evaluate(vp => {
      const active = vp.querySelector('[role="tab"][aria-selected="true"]');
      const a = active.getBoundingClientRect();
      const b = vp.getBoundingClientRect();
      return { scrollLeft: vp.scrollLeft, rightDelta: a.right - b.right, leftDelta: a.left - b.left };
    });
    expect(revealCheck.scrollLeft).toBeGreaterThan(0);
    expect(revealCheck.rightDelta).toBeLessThanOrEqual(1);
    expect(revealCheck.leftDelta).toBeGreaterThanOrEqual(-1);
  });

  test("ink bar tracks a later selected tab when an earlier tab gains an icon or grows its #item slot in a full-width strip", verification({
    component: "j3tabs", category: "reflow",
    states: ["active"], variants: ["phone-touch", "icons-counts", "slot"],
    note: "Chromium 412x915 touch (pointer: coarse): in a full-width strip with spare space, adding an icon to an earlier tab or growing its #item slot moves the later selected tab without resizing the list or viewport, and the sliding ink bar updates to match the new offsetLeft and offsetWidth.",
  }), async ({ page }) => {
    const root = await openFixture(page);

    const readGeometry = loc =>
      loc.evaluate(el => {
        const list = el.querySelector(".j3-tabs-list");
        const active = el.querySelector('[role="tab"][aria-selected="true"]');
        const ink = el.querySelector(".j3-tabs-ink");
        const cs = getComputedStyle(ink);
        return {
          listWidth: list.clientWidth,
          tabLeft: active.offsetLeft,
          tabWidth: active.offsetWidth,
          inkWidth: cs.width,
          inkTransform: cs.transform,
        };
      });

    // Case 1: earlier tab gains an icon while later tab stays selected
    const iconStrip = root.locator('[data-id="dynamic-ink-icon"]');
    const beforeIcon = await readGeometry(iconStrip);
    expect(beforeIcon.inkWidth).toBe(`${beforeIcon.tabWidth}px`);
    expect(beforeIcon.inkTransform).toBe(`matrix(1, 0, 0, 1, ${beforeIcon.tabLeft}, 0)`);

    await page.evaluate(() => window.addEarlierTabIcon());
    await settle(root);
    const afterIcon = await readGeometry(iconStrip);
    expect(afterIcon.listWidth).toBe(beforeIcon.listWidth);
    expect(afterIcon.tabLeft).toBeGreaterThan(beforeIcon.tabLeft);
    expect(afterIcon.inkWidth).toBe(`${afterIcon.tabWidth}px`);
    expect(afterIcon.inkTransform).toBe(`matrix(1, 0, 0, 1, ${afterIcon.tabLeft}, 0)`);

    // Case 2: earlier tab's #item slot grows while later tab stays selected
    const slotStrip = root.locator('[data-id="dynamic-ink-slot"]');
    const beforeSlot = await readGeometry(slotStrip);
    expect(beforeSlot.inkWidth).toBe(`${beforeSlot.tabWidth}px`);
    expect(beforeSlot.inkTransform).toBe(`matrix(1, 0, 0, 1, ${beforeSlot.tabLeft}, 0)`);

    await page.evaluate(() => window.growEarlierTabSlot());
    await expect.poll(async () => {
      await settle(root);
      const geom = await readGeometry(slotStrip);
      return {
        listWidth: geom.listWidth,
        movedRight: geom.tabLeft > beforeSlot.tabLeft,
        widthMatches: geom.inkWidth === `${geom.tabWidth}px`,
        transformMatches: geom.inkTransform === `matrix(1, 0, 0, 1, ${geom.tabLeft}, 0)`,
      };
    }).toEqual({
      listWidth: beforeSlot.listWidth,
      movedRight: true,
      widthMatches: true,
      transformMatches: true,
    });
  });
});

test("J3Tabs hydrates SSR markup with zero hydration warnings and interactive tab switching", verification({
  component: "j3tabs", category: "rendering",
  states: ["active", "idle", "disabled"], variants: ["ssr"],
  note: "Chromium: renders J3Tabs via renderToString, hydrates via createSSRApp, verifies zero console errors/warnings, ink placement after mount, and click + keyboard switching.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", msg => {
    if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
  });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/tabs-ssr.ts").then(() => undefined));
  const ssrHtml = await page.evaluate(() => window.ssrHtml);
  expect(ssrHtml).toContain('role="tablist"');
  expect(ssrHtml).toContain('aria-selected="true"');

  await page.evaluate(() => window.hydrate());
  const ssrTabs = page.locator("#ssr-tabs");
  const ssrTab0 = ssrTabs.locator('[role="tab"]').nth(0);
  const ssrTab2 = ssrTabs.locator('[role="tab"]').nth(2);
  const ssrInk = ssrTabs.locator(".j3-tabs-ink");
  await expect(ssrInk).toHaveClass(/j3-tabs-ink--ready/);
  await settle(ssrTabs);

  // Ink bar matches initial active tab after mount
  const initialTab0 = await ssrTab0.evaluate(el => ({ left: el.offsetLeft, width: el.offsetWidth }));
  expect(await ssrInk.evaluate(el => ({ width: getComputedStyle(el).width, transform: getComputedStyle(el).transform }))).toEqual({
    width: `${initialTab0.width}px`,
    transform: `matrix(1, 0, 0, 1, ${initialTab0.left}, 0)`,
  });

  // Click switches to Logs
  await ssrTab2.click();
  await expect(page.locator("#ssr-selected")).toHaveText("Logs");
  await expect(ssrTab2).toHaveAttribute("aria-selected", "true");

  // Keyboard ArrowLeft skips disabled Review and switches back to Overview
  await ssrTab2.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#ssr-selected")).toHaveText("Overview");
  await expect(ssrTab0).toHaveAttribute("aria-selected", "true");
  await expect(ssrTab0).toBeFocused();
  expect(warnings).toEqual([]);
});
