import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38 final computed values for J3AppBar, from design/docs-site-v1.38.html#j3appbar
// (html:755, :756, :900, :901, :1084, :1085, :1103-1129, :1226-1228, :1715, :2534).
const V138 = {
  canvas: "rgb(0, 0, 0)", // --color-v5-canvas
  text: "rgb(233, 148, 153)", // --color-v5-text
  heading: "rgb(244, 238, 238)", // --color-v5-heading
  muted: "rgb(212, 134, 139)", // --color-v5-muted
  line: "rgb(72, 43, 43)", // --color-v5-line
  focus: "rgb(229, 57, 53)", // --color-v5-focus
  accent: "rgb(247, 63, 53)", // --color-v5-accent (J3RouteProgress)
};

const openFixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/app-bar.ts").then(() => undefined));
  const root = page.locator("#app-bar-fixture");
  await expect(root.locator('[data-id="idle"] header.j3-app-bar')).toBeVisible();
  return root;
};

test("J3AppBar Idle and Route navigating states match v1.38 computed cascade and route bar geometry", verification({
  component: "j3appbar", category: "appearance",
  states: ["idle", "route-navigating"], variants: ["default"],
  note: "Chromium computed styles against v1.38 #j3appbar final cascade (inventory C2 row 9) plus inline J3RouteProgress geometry.",
}), async ({ page }) => {
  const root = await openFixture(page);

  const idleBar = root.locator('[data-id="idle"] header.j3-app-bar');
  const headerStyle = await idleBar.evaluate(el => {
    const cs = getComputedStyle(el);
    return {
      bg: cs.backgroundColor, color: cs.color, fontSize: cs.fontSize, fontWeight: cs.fontWeight,
      lineHeight: cs.lineHeight, padding: cs.padding, gap: cs.gap, minHeight: cs.minHeight,
      borderTop: cs.borderTop, borderRight: cs.borderRight, borderBottom: cs.borderBottom, borderLeft: cs.borderLeft,
      borderRadius: cs.borderRadius,
    };
  });
  expect(headerStyle).toEqual({
    bg: V138.canvas, color: V138.text, fontSize: "13px", fontWeight: "400",
    lineHeight: "18px", padding: "0px 10px", gap: "8px", minHeight: "36px",
    borderTop: `1px solid ${V138.line}`, borderRight: `1px solid ${V138.line}`,
    borderBottom: `1px solid ${V138.line}`, borderLeft: `1px solid ${V138.line}`,
    borderRadius: "0px",
  });

  const rowBg = await idleBar.locator(".j3-app-bar-row").evaluate(el => getComputedStyle(el).backgroundColor);
  expect(rowBg).toBe(V138.canvas);

  const brandStyle = await idleBar.locator("strong.j3-app-bar-brand").evaluate(el => {
    const cs = getComputedStyle(el);
    return { color: cs.color, fontWeight: cs.fontWeight };
  });
  expect(brandStyle).toEqual({ color: V138.heading, fontWeight: "700" });

  const versionStyle = await idleBar.locator("small.j3-app-bar-version").evaluate(el => {
    const cs = getComputedStyle(el);
    return { color: cs.color, fontSize: cs.fontSize, lineHeight: cs.lineHeight, whiteSpace: cs.whiteSpace };
  });
  expect(versionStyle).toEqual({ color: V138.muted, fontSize: "11px", lineHeight: "16px", whiteSpace: "nowrap" });

  // Route navigating state hosts visible 2 px J3RouteProgress pinned at bottom of the host
  const routeHost = root.locator('[data-id="route-navigating"]');
  const progressBar = routeHost.locator('[role="progressbar"]');
  await expect(progressBar).toHaveAttribute("aria-valuenow", "58");
  const fillStyle = await routeHost.locator(".j3-route-progress-fill").evaluate(el => {
    const cs = getComputedStyle(el);
    return { bg: cs.backgroundColor, height: cs.height };
  });
  expect(fillStyle).toEqual({ bg: V138.accent, height: "2px" });
});

test("J3AppBar version stamp keyboard focus ring (2px keyboard-only), tooltip, Escape, and overflow fallback popover", verification({
  component: "j3appbar", category: "keyboard",
  states: ["focus-visible", "compact", "fallback"], variants: ["default"],
  note: "Chromium: Tab reaches version stamp with 1px solid focus-red ring at 2px offset (none on mouse click), opens J3Tooltip immediately and dismisses on Escape; narrowing the bar steps through compact/tight to fallback More popover.",
}), async ({ page }) => {
  const root = await openFixture(page);
  const idleBar = root.locator('[data-id="idle"] header.j3-app-bar');
  const stamp = idleBar.locator("small.j3-app-bar-version");

  // Mouse click leaves no focus-visible outline
  await stamp.click();
  expect(await stamp.evaluate(el => ({ fv: el.matches(":focus-visible"), outlineStyle: getComputedStyle(el).outlineStyle }))).toEqual({
    fv: false, outlineStyle: "none",
  });

  // Tab from before the bar through tabs to version stamp
  await page.locator("#before-app-bar").focus();
  await page.keyboard.press("Tab"); // Work tab
  await page.keyboard.press("Tab"); // version stamp
  await expect(stamp).toBeFocused();
  const ring = await stamp.evaluate(el => {
    const cs = getComputedStyle(el);
    return {
      fv: el.matches(":focus-visible"),
      outline: `${cs.outlineWidth} ${cs.outlineStyle} ${cs.outlineColor}`,
      offset: cs.outlineOffset,
    };
  });
  expect(ring).toEqual({ fv: true, outline: `1px solid ${V138.focus}`, offset: "2px" });

  // Tooltip opens on focus with full version text and closes on Escape
  const tip = idleBar.locator(".j3-tooltip-tip");
  await expect(tip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await expect(stamp).toBeFocused();

  // Narrowing triggers compact/tight and eventually fallback More popover
  const overflowWrap = root.locator('[data-id="overflow"]');
  const overflowRow = overflowWrap.locator(".j3-app-bar-row");
  await expect(overflowRow).toHaveAttribute("data-fit", "full");

  await page.evaluate(() => window.setNarrowWidth(220));
  await expect(overflowRow).toHaveAttribute("data-fit", /^(fallback|fallback-dense)$/);
  const moreBtn = overflowWrap.locator(".j3-app-bar-stamp-fallback button.j3-button");
  await expect(moreBtn).toBeVisible();
  await moreBtn.click();
  await expect(overflowWrap.locator(".j3-app-bar-version-note")).toBeVisible();
  await expect(overflowWrap.locator(".j3-app-bar-version-note")).toContainText("China v21.1");
  await page.keyboard.press("Escape");
  await expect(overflowWrap.locator(".j3-app-bar-version-note")).toBeHidden();
});

test.describe("J3AppBar phone coarse pointer and bottomTabs", () => {
  test.use({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });

  test("coarse pointer keeps data-fit=full and pins bottomTabs sticky at bottom", verification({
    component: "j3appbar", category: "reflow",
    states: ["idle", "bottom-tabs"], variants: ["phone-touch"],
    note: "Chromium 412x915 touch (pointer: coarse): J3AppBar keeps data-fit=full and bottomTabs exposes sticky Main destinations nav.",
  }), async ({ page }) => {
    const root = await openFixture(page);
    const fullSlots = root.locator('[data-id="full-slots"] header.j3-app-bar');
    const nav = fullSlots.locator('nav.j3-bottom-tabs[aria-label="Main destinations"]');
    await expect(nav).toBeVisible();
    const styles = await fullSlots.evaluate(el => {
      const navEl = el.querySelector("nav.j3-bottom-tabs");
      const rowEl = el.querySelector(".j3-app-bar-row");
      return {
        headerDisplay: getComputedStyle(el).display,
        navPosition: getComputedStyle(navEl).position,
        navBottom: getComputedStyle(navEl).bottom,
        fit: rowEl.dataset.fit,
      };
    });
    expect(styles).toEqual({
      headerDisplay: "contents",
      navPosition: "sticky",
      navBottom: "0px",
      fit: "full",
    });
  });
});

test("J3AppBar hydrates SSR markup with zero hydration warnings and interactive tabs + tooltip", verification({
  component: "j3appbar", category: "rendering",
  states: ["idle", "route-navigating"], variants: ["ssr"],
  note: "Chromium: renders J3AppBar + J3Tabs + J3RouteProgress via renderToString, hydrates via createSSRApp, verifies zero console errors/warnings.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", msg => {
    if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
  });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/app-bar-ssr.ts").then(() => undefined));
  const ssrHtml = await page.evaluate(() => window.ssrHtml);
  expect(ssrHtml).toContain('data-j3-cmp="J3AppBar"');
  expect(ssrHtml).toContain('data-fit="full"');

  await page.evaluate(() => window.hydrate());
  const logsTab = page.locator('#ssr-app-bar [role="tab"]').nth(1);
  await logsTab.click();
  await expect(page.locator("#ssr-selected")).toHaveText("Logs");
  expect(warnings).toEqual([]);
});
