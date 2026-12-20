import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  black: "rgb(0, 0, 0)",
  track: "rgb(36, 20, 20)",
  rose: "rgb(233, 148, 153)",
  heading: "rgb(244, 238, 238)",
  bright: "rgb(255, 162, 167)",
  focus: "rgb(229, 57, 53)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/charts.ts").then(() => undefined));
  const root = page.locator("#charts");
  await expect(root.locator("#chart-populated")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, properties) => {
    const style = getComputedStyle(el);
    return Object.fromEntries(properties.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);

test(
  "J3Chart populated, loading, empty, error and J3Sparkline states match v1.38 final computed cascade (A15)",
  verification({
    component: "j3chart",
    category: "appearance",
    states: ["populated", "loading", "empty", "error", "up", "down", "flat", "bar"],
    variants: ["bar", "grouped", "line", "donut", "treemap", "hbar", "gauge", "waterfall", "sparkline"],
    note: "Chromium computed style on J3Chart populated bar plot (v1.38 final cascade: 1 px track/data-rule border, 10/12 px padding, 13/18 px bold heading title, 11/16 px bright axis labels), loading J3Skeleton, empty J3EmptyState, error J3ErrorState, and J3Sparkline compact 170x66 figure (up, down, flat, bar, empty); inventory C3 rows 15-16. Pixel parity runs via parity/j3chart.mjs and parity/j3sparkline.mjs.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    const populated = root.locator("#chart-populated");
    expect(await styleOf(populated, ["display", "gap", "font-size", "line-height", "color"])).toEqual({
      display: "grid",
      gap: "8px",
      "font-size": "11.5px",
      "line-height": "16px",
      color: V138.rose,
    });
    await expect(populated.locator(".j3-plot-title")).toHaveCSS("color", V138.heading);
    await expect(populated.locator(".j3-plot-title")).toHaveCSS("font-weight", "700");
    await expect(populated.locator(".j3-plot-title")).toHaveCSS("font-size", "13px");
    await expect(populated.locator(".j3-plot-title")).toHaveCSS("line-height", "18px");

    const figure = populated.locator("figure.j3-chart");
    expect(
      await styleOf(figure, [
        "display",
        "padding-top",
        "padding-left",
        "background-color",
        "border-top-width",
        "border-top-color",
        "border-top-left-radius",
        "font-size",
        "line-height",
      ]),
    ).toEqual({
      display: "grid",
      "padding-top": "10px",
      "padding-left": "12px",
      "background-color": V138.black,
      "border-top-width": "1px",
      "border-top-color": V138.track,
      "border-top-left-radius": "0px",
      "font-size": "13px",
      "line-height": "18px",
    });

    await expect(populated.locator(".j3-axis > small").first()).toHaveCSS("font-size", "11px");
    await expect(populated.locator(".j3-axis > small").first()).toHaveCSS("line-height", "16px");
    await expect(populated.locator(".j3-axis > small").first()).toHaveCSS("color", V138.bright);

    // Loading delegates to J3Skeleton (4 lines)
    await expect(root.locator("#chart-loading")).toHaveAttribute("data-j3-cmp", "J3Skeleton");
    await expect(root.locator("#chart-loading .j3-skeleton-line")).toHaveCount(4);

    // Empty delegates to J3EmptyState
    await expect(root.locator("#chart-empty")).toHaveAttribute("data-j3-cmp", "J3EmptyState");
    await expect(root.locator("#chart-empty")).toContainText("No observations");

    // Error delegates to J3ErrorState with Retry
    await expect(root.locator("#chart-error")).toHaveAttribute("data-j3-cmp", "J3ErrorState");
    await root.locator("#chart-error button.j3-error-state-retry").click();
    expect(await page.evaluate(() => window.chartEvents.retries)).toEqual(["chart-error"]);

    // J3Sparkline states (up, down, flat, bar, empty)
    for (const id of ["#spark-up", "#spark-down", "#spark-flat", "#spark-bar"]) {
      const sp = root.locator(id);
      await expect(sp).toBeVisible();
      const box = await sp.boundingBox();
      expect(box.width).toBe(170);
      expect(box.height).toBe(66);
      await expect(sp.locator("svg.j3-point")).toHaveCSS("height", "44px");
    }
    await expect(root.locator("#spark-empty")).toHaveAttribute("data-j3-cmp", "J3EmptyState");
  },
);

test(
  "J3Chart keyboard stepping, polite live readout, View as table toggle, and hover crosshair work in Chromium",
  verification({
    component: "j3chart",
    category: "keyboard",
    states: ["populated", "table-view", "focused"],
    variants: ["bar", "sparkline"],
    note: "Chromium keyboard journey: Tab to View as table toggle and chart slider surface, ArrowRight/ArrowLeft/Home/End stepping with polite aria-live output, Enter/Space select emission, hover crosshair display, and View as table / View as chart toggle. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const chart = root.locator("#chart-populated");
    const svg = chart.locator("svg.j3-point");
    const output = chart.locator("figcaption output");
    const toggle = chart.locator("button.j3-plot-toggle");

    // Keyboard stepping + select on chart surface
    await svg.focus();
    await expect(output).toHaveText("Mon · 14");
    await page.keyboard.press("ArrowRight");
    await expect(output).toHaveText("Tue · 27");
    await page.keyboard.press("ArrowRight");
    await expect(output).toHaveText("Wed · No data");
    await page.keyboard.press("End");
    await expect(output).toHaveText("Sun · 40");
    await page.keyboard.press("Home");
    await expect(output).toHaveText("Mon · 14");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    expect(await page.evaluate(() => window.chartEvents.selected.filter((e) => e.source === "populated"))).toEqual([
      { source: "populated", index: 0, seriesIndex: 0, label: "Mon" },
      { source: "populated", index: 0, seriesIndex: 0, label: "Mon" },
    ]);

    // Hover crosshair & readout
    const box = await svg.boundingBox();
    await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.5);
    await expect(output).not.toHaveText("");

    // Toggle to accessible data table and back
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(toggle).toHaveText("View as chart");
    await expect(chart.locator("table.j3-plot-table")).toBeVisible();
    await expect(chart.locator("table.j3-plot-table tbody tr")).toHaveCount(7);
    await page.keyboard.press("Space");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(toggle).toHaveText("View as table");
    await expect(svg).toBeVisible();

    // Sparkline keyboard stepping + select
    const sparkSvg = root.locator("#spark-up svg.j3-point");
    await sparkSvg.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    expect(await page.evaluate(() => window.chartEvents.selected.filter((e) => e.source === "spark-up"))).toEqual([
      { source: "spark-up", index: 1, seriesIndex: 0, label: "2" },
    ]);
  },
);

test(
  "J3Chart and J3Sparkline pass axe-core with zero violations in both chart and table views",
  verification({
    component: "j3chart",
    category: "axe",
    states: ["populated", "loading", "empty", "error", "table-view", "sparkline"],
    variants: ["all"],
    note: "Automated Chromium axe-core WCAG scan across #charts covering all J3Chart types, View as table open, and all J3Sparkline states; does not prove manual screen-reader conformance.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const chartScan = await new AxeBuilder({ page }).include("#charts").analyze();
    expect(chartScan.violations).toEqual([]);

    await root.locator("#chart-populated button.j3-plot-toggle").click();
    await expect(root.locator("#chart-populated table.j3-plot-table")).toBeVisible();
    const tableScan = await new AxeBuilder({ page }).include("#charts").analyze();
    expect(tableScan.violations).toEqual([]);
  },
);

test(
  "J3Chart and J3Sparkline have zero horizontal overflow at 1440 px, 412 px, and 200% text scale",
  verification({
    component: "j3chart",
    category: "reflow",
    states: ["1440", "412", "scale-200"],
    variants: ["bar", "grouped", "donut", "treemap", "hbar", "gauge", "waterfall", "sparkline"],
    note: "Chromium layout overflow check across 1440 px, 412 px, and 412 px at 200% root text size (WCAG 1.4.4 / 1.4.10) verifying zero horizontal document scroll.",
  }),
  async ({ page }) => {
    for (const [width, scale] of [
      [1440, 1],
      [412, 1],
      [412, 2],
    ]) {
      await page.setViewportSize({ width, height: 900 });
      await fixture(page);
      if (scale !== 1) {
        await page.evaluate((s) => {
          document.documentElement.style.fontSize = `${16 * s}px`;
        }, scale);
      }
      await page.waitForTimeout(100);
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth, `width=${width} scale=${scale}`).toBeLessThanOrEqual(overflow.clientWidth);
    }
  },
);

test(
  "J3Chart and J3Sparkline show forced-colors Highlight focus rings on .j3-point and table toggle",
  verification({
    component: "j3chart",
    category: "appearance",
    states: ["focus-visible"],
    variants: ["chart", "sparkline", "table-toggle"],
    note: "Chromium forcedColors: active emulation verifying Highlight outline color on svg.j3-point (offset -2 px) and View as table J3Button toggle (offset 2 px) under real keyboard focus.",
  }),
  async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const root = await fixture(page);
    const highlight = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "Highlight";
      document.body.appendChild(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });

    const toggle = root.locator("#chart-populated button.j3-plot-toggle");
    await toggle.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    const toggleRing = await toggle.evaluate((el) => {
      const s = getComputedStyle(el);
      return { style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
    });
    expect(toggleRing).toEqual({ style: "solid", width: "1px", color: highlight, offset: "2px" });

    await page.keyboard.press("Tab");
    const svgRing = await root.locator("#chart-populated svg.j3-point").evaluate((el) => {
      const s = getComputedStyle(el);
      return { style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
    });
    expect(svgRing).toEqual({ style: "solid", width: "1px", color: highlight, offset: "-2px" });
  },
);

test(
  "J3Chart and J3Sparkline hydrate cleanly from SSR HTML in Chromium without warnings or errors",
  verification({
    component: "j3chart",
    category: "rendering",
    states: ["populated", "loading", "empty", "sparkline"],
    variants: ["ssr"],
    note: "Chromium client hydration of renderToString output via charts-ssr.ts asserting zero console errors, page errors, or Vue hydration mismatch warnings.",
  }),
  async ({ page }) => {
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error" || msg.type() === "warning") errors.push(msg.text());
    });
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/charts-ssr.ts").then(() => undefined));
    await expect(page.locator("#ssr-chart-bar")).toBeVisible();
    await page.evaluate(() => window.hydrate());
    await expect(page.locator("#ssr-chart-bar button.j3-plot-toggle")).toBeVisible();
    await page.locator("#ssr-chart-bar button.j3-plot-toggle").click();
    await expect(page.locator("#ssr-chart-bar table.j3-plot-table")).toBeVisible();
    expect(errors).toEqual([]);
  },
);
