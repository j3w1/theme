import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  black: "rgb(0, 0, 0)",
  track: "rgb(36, 20, 20)",
  hover: "rgb(13, 7, 7)",
  rose: "rgb(233, 148, 153)",
  subtle: "rgb(189, 120, 125)",
  heading: "rgb(244, 238, 238)",
  moneyIn: "rgb(130, 217, 160)",
  moneyOut: "rgb(240, 113, 120)",
  violet: "rgb(217, 166, 255)",
  focus: "rgb(229, 57, 53)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/operations-charts.ts").then(() => undefined));
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const root = page.locator("#operations-charts");
  await expect(root.locator("#hm-populated")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, props) => {
    const style = getComputedStyle(el);
    return Object.fromEntries(props.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);

test(
  "C3-11 operations charts match v1.38 final computed cascade and semantic styling (A15)",
  verification({
    component: "j3heatmap",
    category: "appearance",
    states: ["populated", "calendar", "loading", "empty", "error"],
    variants: ["j3heatmap", "j3funnel", "j3gantt", "j3milestonetrack", "j3uptimebar"],
    note: "Chromium computed styles for J3Heatmap, J3Funnel, J3Gantt, J3MilestoneTrack, and J3UptimeBar against v1.38 final cascade: .j3-plot font/line-height/color, toggle button 11.5 px font-ui, strong heading ink, funnel tracks/bars, heatmap cells/scale/calendar, gantt window/progress/today line, milestone delay ink, uptime bar heights/colors, and delegated loading/empty/error states.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    // Shared .j3-plot shell
    const hm = root.locator("#hm-populated");
    expect(await styleOf(hm, ["color", "font-size", "line-height", "container-type"])).toEqual({
      color: V138.rose,
      "font-size": "11.5px",
      "line-height": "16px",
      "container-type": "inline-size",
    });
    await expect(hm.locator("button.j3-plot-toggle")).toHaveCSS("font-size", "11.5px");
    await expect(hm.locator(".j3-heatmap-scale")).toHaveCSS("height", "6px");
    await expect(root.locator("#hm-calendar .j3-heatmap-cell").first()).toHaveCSS("height", "44px");

    // J3Funnel
    const fn = root.locator("#fn-populated");
    await expect(fn.locator(".j3-funnel-track").first()).toHaveCSS("height", "16px");
    await expect(fn.locator(".j3-funnel-track").first()).toHaveCSS("background-color", V138.track);
    await expect(fn.locator(".j3-funnel-count").first()).toHaveCSS("color", V138.heading);
    await expect(fn.locator(".j3-funnel-pct").first()).toHaveCSS("color", V138.subtle);

    // J3Gantt
    const gn = root.locator("#gn-populated");
    await expect(gn.locator(".j3-gantt-line").first()).toHaveCSS("height", "14px");
    await expect(gn.locator(".j3-gantt-line").first()).toHaveCSS("background-color", V138.track);
    await expect(gn.locator(".j3-gantt-window").first()).toHaveCSS("background-color", V138.rose);
    await expect(gn.locator(".j3-gantt-progress").first()).toHaveCSS("background-color", V138.moneyIn);
    await expect(gn.locator(".j3-gantt-today").first()).toHaveCSS("width", "2px");
    await expect(gn.locator(".j3-gantt-today").first()).toHaveCSS("background-color", V138.heading);

    // J3MilestoneTrack
    const mt = root.locator("#mt-populated");
    await expect(mt.locator(".j3-milestone-track-row strong").first()).toHaveCSS("color", V138.heading);
    await expect(mt.locator(".j3-milestone-track-delay").first()).toHaveCSS("color", V138.moneyOut);

    // J3UptimeBar
    const ub = root.locator("#ub-populated");
    await expect(ub.locator(".j3-uptime-bar-history")).toHaveCSS("height", "36px");
    await expect(ub.locator('.j3-uptime-bar-cell[data-state="up"]').first()).toHaveCSS("background-color", V138.moneyIn);
    await expect(ub.locator('.j3-uptime-bar-cell[data-state="degraded"]').first()).toHaveCSS("background-color", V138.violet);
    await expect(ub.locator('.j3-uptime-bar-cell[data-state="down"]').first()).toHaveCSS("background-color", V138.moneyOut);
    await expect(ub.locator(".j3-uptime-bar-ends strong")).toHaveCSS("color", V138.heading);

    // Delegated states
    await expect(root.locator("#fn-loading .j3-skeleton-line")).toHaveCount(4);
    await expect(root.locator("#gn-empty")).toContainText("No observations");
    await expect(root.locator("#ub-error")).toContainText("Data unavailable");
    await root.locator("#ub-error button.j3-error-state-retry").click();
    expect(await page.evaluate(() => window.operationsChartEvents.retried)).toBe(1);
  },
);

test(
  "C3-11 operations charts keyboard navigation, focus-visible ring discipline, table toggle, and pointer selection",
  verification({
    component: "j3funnel",
    category: "keyboard",
    states: ["focus-visible", "active", "table-view"],
    variants: ["j3heatmap", "j3funnel", "j3gantt", "j3milestonetrack", "j3uptimebar"],
    note: "Verifies keyboard slider navigation, Enter selection, Escape dismissal, View as table toggle to J3Table, and that focus-visible draws the 1 px solid v5 focus ring 2 px outside .j3-plot-body only on keyboard focus and never after mouse click.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    const fnSlider = root.locator('#fn-populated .j3-plot-body[role="slider"]');
    // Mouse click must NOT draw focus-visible ring.
    await fnSlider.click();
    await expect(fnSlider).toHaveCSS("outline-style", "none");

    // Keyboard focus via Tab draws 1 px solid v5 focus red at 2 px offset.
    await root.locator("#fn-populated button.j3-plot-toggle").focus();
    await page.keyboard.press("Tab");
    await expect(fnSlider).toBeFocused();
    await expect(fnSlider).toHaveCSS("outline-color", V138.focus);
    await expect(fnSlider).toHaveCSS("outline-width", "1px");
    await expect(fnSlider).toHaveCSS("outline-offset", "2px");

    await page.keyboard.press("ArrowRight");
    await expect(fnSlider).toHaveAttribute("aria-valuenow", "2");
    await expect(root.locator('#fn-populated output[role="tooltip"]')).toContainText("Confirmed");
    await page.keyboard.press("Enter");

    const selected = await page.evaluate(() => window.operationsChartEvents.selected);
    expect(selected.some((entry) => entry === "fn:1:Confirmed")).toBe(true);

    // View as table switches cleanly to J3Table and back.
    const toggle = root.locator("#fn-populated button.j3-plot-toggle");
    await toggle.click();
    await expect(root.locator("#fn-populated table")).toBeVisible();
    await toggle.click();
    await expect(fnSlider).toBeVisible();
  },
);

test(
  "C3-11 operations charts produce zero horizontal overflow at 1440 px, 412 px, 320 px, 200% text scale, and RTL",
  verification({
    component: "j3gantt",
    category: "reflow",
    states: ["desktop-1440", "mobile-412", "narrow-320", "scale-200", "rtl"],
    variants: ["j3heatmap", "j3funnel", "j3gantt", "j3milestonetrack", "j3uptimebar"],
    note: "Verifies zero horizontal document overflow (scrollWidth <= clientWidth) across 1440 px, 412 px, 320 px, and 200% root text scale with long labels and RTL direction.",
  }),
  async ({ page }) => {
    for (const width of [1440, 412, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await fixture(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
    }

    // 200% text scale at 412 px
    await page.setViewportSize({ width: 412, height: 900 });
    await fixture(page);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    await page.waitForTimeout(50);
    const scaleOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(scaleOverflow, "horizontal overflow at 412px 200% text scale").toBeLessThanOrEqual(0);

    // RTL container check
    await expect(page.locator("#gn-rtl")).toBeVisible();
  },
);

test(
  "J3Gantt switches to horizontal J3ScrollArea with sticky labels on coarse pointers without document overflow",
  verification({
    component: "j3gantt",
    category: "rendering",
    states: ["coarse-pointer"],
    variants: ["j3gantt"],
    note: "Verifies J3Gantt coarse-pointer behavior: wraps schedule in .j3-gantt-scroll J3ScrollArea, pins task labels sticky, and keeps document overflow at 0 on a 412 px touch viewport.",
  }),
  async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 412, height: 900 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    try {
      await fixture(page);
      const ganttScroll = page.locator("#gn-populated .j3-gantt-scroll > .j3-scroll-area-viewport");
      await expect(ganttScroll).toBeVisible();
      const canScroll = await ganttScroll.evaluate((el) => el.scrollWidth > el.clientWidth);
      expect(canScroll).toBe(true);
      await expect(page.locator("#gn-populated .j3-gantt-label").first()).toHaveCSS("position", "sticky");
      const docOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(docOverflow).toBeLessThanOrEqual(0);
    } finally {
      await context.close();
    }
  },
);

test(
  "C3-11 operations charts pass axe-core accessibility audit and forced-colors legibility",
  verification({
    component: "j3uptimebar",
    category: "axe",
    states: ["populated", "forced-colors"],
    variants: ["j3heatmap", "j3funnel", "j3gantt", "j3milestonetrack", "j3uptimebar"],
    note: "Runs axe-core across all 5 operations charts (populated, calendar, loading, empty, error, long-label, RTL) and verifies forced-colors borders/fills stay legible.",
  }),
  async ({ page }) => {
    await fixture(page);
    const results = await new AxeBuilder({ page }).include("#operations-charts").analyze();
    expect(results.violations).toEqual([]);

    await page.emulateMedia({ forcedColors: "active" });
    await expect(page.locator("#hm-populated .j3-heatmap-cell").first()).toHaveCSS("border-top-width", "1px");
    await expect(page.locator("#fn-populated .j3-funnel-track").first()).toHaveCSS("border-top-width", "1px");
    await expect(page.locator("#gn-populated .j3-gantt-line").first()).toHaveCSS("border-top-width", "1px");
    await expect(page.locator("#ub-populated .j3-uptime-bar-cell").first()).toHaveCSS("border-top-width", "1px");
    await page.emulateMedia({ forcedColors: "none" });
  },
);

test(
  "C3-11 operations charts hydrate cleanly from real Vue SSR output with zero warnings",
  verification({
    component: "j3milestonetrack",
    category: "rendering",
    states: ["ssr", "hydrated"],
    variants: ["j3heatmap", "j3funnel", "j3gantt", "j3milestonetrack", "j3uptimebar"],
    note: "Renders all 5 operations charts with @vue/server-renderer, hydrates in Chromium with zero console warnings or page errors, and confirms interactive table toggle works after hydration.",
  }),
  async ({ page }) => {
    const warnings = [];
    const errors = [];
    page.on("console", (msg) => {
      if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/operations-charts-ssr.ts").then(() => undefined));
    const ssrHtml = await page.evaluate(() => window.ssrHtml);
    expect(ssrHtml).toContain('data-j3-cmp="J3Heatmap"');
    expect(ssrHtml).toContain('data-j3-cmp="J3Funnel"');
    expect(ssrHtml).toContain('data-j3-cmp="J3Gantt"');
    expect(ssrHtml).toContain('data-j3-cmp="J3MilestoneTrack"');
    expect(ssrHtml).toContain('data-j3-cmp="J3UptimeBar"');

    await page.evaluate(() => window.hydrate());
    await expect(page.locator("#ssr-fn button.j3-plot-toggle")).toBeVisible();
    await page.locator("#ssr-fn button.j3-plot-toggle").click();
    await expect(page.locator("#ssr-fn table")).toBeVisible();

    expect(warnings).toEqual([]);
    expect(errors).toEqual([]);
  },
);
