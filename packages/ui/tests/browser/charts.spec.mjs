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
  "J3Chart populated, loading, empty, error, reduced-motion, and compact sparkline states match v1.38 final computed cascade (A15)",
  verification({
    component: "j3chart",
    category: "appearance",
    states: ["populated", "loading", "empty", "error", "reduced-motion", "up", "down", "flat", "bar"],
    variants: ["bar", "sparkline"],
    note: "Chromium computed style on J3Chart populated bar plot (v1.38 final cascade: 1 px data-rule border, 10/12 px padding, 13/18 px bold heading title, 11/16 px bright axis labels), loading J3Skeleton, empty J3EmptyState, error J3ErrorState, reduced-motion suppression (provider motion='reduce' and prefers-reduced-motion: reduce), and compact 170x66 sparkline mode (up, down, flat, bar, empty); inventory C3 row 15. Pixel parity runs via parity/j3chart.mjs.",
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

    // Reduced motion via provider motion="reduce" and system prefers-reduced-motion: reduce:
    // assert active animation/transition rules exist at rest and are suppressed under reduced motion (a4.11).
    const loadingRoot = root.locator("#chart-loading");
    const toggleBtn = populated.locator("button.j3-plot-toggle");
    const restLoadingAnim = await styleOf(loadingRoot, ["animation-name", "animation-duration"]);
    expect(restLoadingAnim["animation-name"]).toBe("j3-skeleton-sweep");
    expect(parseFloat(restLoadingAnim["animation-duration"])).toBeGreaterThan(0.5);
    const restToggleTrans = await styleOf(toggleBtn, ["transition-duration"]);
    expect(parseFloat(restToggleTrans["transition-duration"])).toBeGreaterThan(0.01);

    const reducedToggle = root.locator("#chart-reduced-motion button.j3-plot-toggle");
    const reducedLoadingRoot = root.locator("#chart-reduced-motion-loading");
    const providerReducedToggle = await styleOf(reducedToggle, ["transition-duration"]);
    expect(parseFloat(providerReducedToggle["transition-duration"])).toBeLessThanOrEqual(0.001);
    await expect(reducedLoadingRoot).toHaveCSS("animation-name", "none");

    await page.emulateMedia({ reducedMotion: "reduce" });
    const mediaReducedToggle = await styleOf(toggleBtn, ["transition-duration"]);
    expect(parseFloat(mediaReducedToggle["transition-duration"])).toBeLessThanOrEqual(0.001);
    await expect(loadingRoot).toHaveCSS("animation-name", "none");
    await expect(populated).toHaveCSS("animation-name", "none");
    await expect(populated).toHaveCSS("transition-property", "none");
    await page.emulateMedia({ reducedMotion: "no-preference" });

    // Compact J3Chart sparkline states (up, down, flat, bar, empty)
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
  "J3Chart passes axe-core with zero violations in both chart and table views",
  verification({
    component: "j3chart",
    category: "axe",
    states: ["populated", "loading", "empty", "error", "table-view", "sparkline"],
    variants: ["bar", "grouped", "line", "donut", "donut-compact", "treemap", "hbar", "gauge", "waterfall", "stacked", "multi-line", "sparkline"],
    note: "Automated Chromium axe-core WCAG scan across #charts covering all rendered J3Chart types, View as table open, and compact sparkline states; does not prove manual screen-reader conformance.",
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
  "J3Chart has zero horizontal overflow at 1440 px, 412 px, 320 px, and 200% text scale including compact donut and SVG labels",
  verification({
    component: "j3chart",
    category: "reflow",
    states: ["1440", "412", "320", "scale-200"],
    variants: ["bar", "grouped", "line", "donut", "donut-compact", "treemap", "hbar", "gauge", "waterfall", "stacked", "multi-line", "sparkline"],
    note: "Chromium layout overflow check across 1440 px, 412 px, 320 px, and 412/320 px at 200% root text size (WCAG 1.4.4 / 1.4.10) verifying zero horizontal document scroll, zero compact donut container overflow, and SVG labels remaining within the viewport.",
  }),
  async ({ page }) => {
    for (const [width, scale] of [
      [1440, 1],
      [412, 1],
      [412, 2],
      [320, 1],
      [320, 2],
    ]) {
      await page.setViewportSize({ width, height: 900 });
      await fixture(page);
      if (scale !== 1) {
        await page.evaluate((s) => {
          document.documentElement.style.fontSize = `${16 * s}px`;
        }, scale);
      }
      await page.waitForTimeout(100);
      const metrics = await page.evaluate(() => {
        const doc = document.documentElement;
        const compactDonut = document.getElementById("chart-donut-compact");
        const donutRect = compactDonut?.getBoundingClientRect();
        const donutParentRect = compactDonut?.parentElement?.getBoundingClientRect();
        const donutKeyRect = compactDonut?.querySelector(".j3-donut-key")?.getBoundingClientRect();
        const overflowLabels = [];
        for (const textEl of document.querySelectorAll("#charts svg text")) {
          const r = textEl.getBoundingClientRect();
          if (r.width > 0 && (r.left < -1 || r.right > doc.clientWidth + 1)) {
            overflowLabels.push({
              text: textEl.textContent,
              left: Math.round(r.left),
              right: Math.round(r.right),
              clientWidth: doc.clientWidth,
            });
          }
        }
        return {
          scrollWidth: doc.scrollWidth,
          clientWidth: doc.clientWidth,
          donutOverflowsParent: Boolean(donutRect && donutParentRect && donutRect.right > donutParentRect.right + 1),
          donutKeyOverflowsFigure: Boolean(donutKeyRect && donutRect && donutKeyRect.right > donutRect.right + 1),
          overflowLabels,
        };
      });
      expect(metrics.scrollWidth, `width=${width} scale=${scale}`).toBeLessThanOrEqual(metrics.clientWidth);
      expect(metrics.donutOverflowsParent, `compact donut parent overflow width=${width} scale=${scale}`).toBe(false);
      expect(metrics.donutKeyOverflowsFigure, `compact donut key overflow width=${width} scale=${scale}`).toBe(false);
      expect(metrics.overflowLabels, `SVG labels width=${width} scale=${scale}`).toEqual([]);
    }
  },
);

test(
  "J3Chart shows forced-colors Highlight focus rings and non-colour multi-series distinction",
  verification({
    component: "j3chart",
    category: "appearance",
    states: ["focus-visible", "forced-colors"],
    variants: ["bar", "grouped", "stacked", "multi-line", "sparkline", "table-toggle"],
    note: "Chromium forcedColors: active emulation verifying Highlight outline color on svg.j3-point (offset -2 px) for both full and compact sparkline J3Chart plus View as table J3Button toggle (offset 2 px) under real keyboard focus, rendered pattern overlays via computed fill on grouped/stacked bars and legend swatches, and distinct stroke-dasharray + marker shapes on multi-line series and legend swatches surviving forced colours.",
  }),
  async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const root = await fixture(page);
    const colors = await page.evaluate(() => {
      const probe = (val) => {
        const el = document.createElement("span");
        el.style.color = val;
        document.body.appendChild(el);
        const c = getComputedStyle(el).color;
        el.remove();
        return c;
      };
      return { highlight: probe("Highlight"), canvas: probe("Canvas"), canvasText: probe("CanvasText") };
    });

    const toggle = root.locator("#chart-populated button.j3-plot-toggle");
    await toggle.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    const toggleRing = await toggle.evaluate((el) => {
      const s = getComputedStyle(el);
      return { style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
    });
    expect(toggleRing).toEqual({ style: "solid", width: "1px", color: colors.highlight, offset: "2px" });

    await page.keyboard.press("Tab");
    const svgRing = await root.locator("#chart-populated svg.j3-point").evaluate((el) => {
      const s = getComputedStyle(el);
      return { style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
    });
    expect(svgRing).toEqual({ style: "solid", width: "1px", color: colors.highlight, offset: "-2px" });

    // Compact J3Chart sparkline forced-colors Highlight focus ring (a4.11 alignment with variants annotation)
    const sparkSvg = root.locator("#spark-up svg.j3-point");
    await sparkSvg.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    const sparkRing = await sparkSvg.evaluate((el) => {
      const s = getComputedStyle(el);
      return { style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
    });
    expect(sparkRing).toEqual({ style: "solid", width: "1px", color: colors.highlight, offset: "-2px" });

    // Multi-series non-colour distinction under forced-colors: active (rendered computed fill + legend swatches + distinct markers)
    const groupedCheck = await root.locator("#chart-grouped").evaluate(() => {
      const s0 = document.querySelector('#chart-grouped svg.j3-point rect.j3-chart-bar[data-series="0"]');
      const s1 = document.querySelector('#chart-grouped svg.j3-point rect.j3-chart-bar[data-series="1"]');
      const pat = document.querySelector('#chart-grouped svg.j3-point rect.j3-chart-pattern[data-series="1"]');
      const patLine = document.querySelector("#chart-grouped svg.j3-point .j3-chart-pattern-line");
      const sw0 = document.querySelector('#chart-grouped .j3-plot-key svg.j3-plot-swatch[data-series="0"] rect.j3-chart-bar');
      const sw1 = document.querySelector('#chart-grouped .j3-plot-key svg.j3-plot-swatch[data-series="1"] rect.j3-chart-bar');
      const sw1Pat = document.querySelector('#chart-grouped .j3-plot-key svg.j3-plot-swatch[data-series="1"] rect.j3-chart-pattern');
      return {
        s0Fill: s0 ? getComputedStyle(s0).fill : null,
        s1Fill: s1 ? getComputedStyle(s1).fill : null,
        patComputedFill: pat ? getComputedStyle(pat).fill : null,
        patStroke: patLine ? getComputedStyle(patLine).stroke : null,
        sw0Fill: sw0 ? getComputedStyle(sw0).fill : null,
        sw1Fill: sw1 ? getComputedStyle(sw1).fill : null,
        sw1PatComputedFill: sw1Pat ? getComputedStyle(sw1Pat).fill : null,
      };
    });
    expect(groupedCheck.s0Fill).toBe(colors.canvasText);
    expect(groupedCheck.s1Fill).toBe(colors.canvas);
    expect(groupedCheck.patComputedFill).toMatch(/^url\(/);
    expect(groupedCheck.patStroke).toBe(colors.canvasText);
    expect(groupedCheck.sw0Fill).toBe(colors.canvasText);
    expect(groupedCheck.sw1Fill).toBe(colors.canvas);
    expect(groupedCheck.sw1PatComputedFill).toMatch(/^url\(/);

    const stackedCheck = await root.locator("#chart-stacked").evaluate(() => {
      const s0 = document.querySelector('#chart-stacked svg.j3-plot-svg rect.j3-plot-bar[data-series="0"]');
      const s1 = document.querySelector('#chart-stacked svg.j3-plot-svg rect.j3-plot-bar[data-series="1"]');
      const pat = document.querySelector('#chart-stacked svg.j3-plot-svg rect.j3-chart-pattern[data-series="1"]');
      const sw1Pat = document.querySelector('#chart-stacked .j3-plot-key svg.j3-plot-swatch[data-series="1"] rect.j3-chart-pattern');
      return {
        s0Fill: s0 ? getComputedStyle(s0).fill : null,
        s1Fill: s1 ? getComputedStyle(s1).fill : null,
        patComputedFill: pat ? getComputedStyle(pat).fill : null,
        sw1PatComputedFill: sw1Pat ? getComputedStyle(sw1Pat).fill : null,
      };
    });
    expect(stackedCheck.s0Fill).toBe(colors.canvasText);
    expect(stackedCheck.s1Fill).toBe(colors.canvas);
    expect(stackedCheck.patComputedFill).toMatch(/^url\(/);
    expect(stackedCheck.sw1PatComputedFill).toMatch(/^url\(/);

    const multiLineCheck = await root.locator("#chart-multiline").evaluate(() => {
      const lines = [...document.querySelectorAll("#chart-multiline svg.j3-plot-svg polyline.j3-plot-line")].map((el) => ({
        dash: getComputedStyle(el).strokeDasharray,
        stroke: getComputedStyle(el).stroke,
      }));
      const swatches = [...document.querySelectorAll("#chart-multiline .j3-plot-key svg.j3-plot-swatch")].map((sw) => {
        const ln = sw.querySelector("line.j3-plot-line");
        const mk = sw.querySelector(".j3-plot-mark");
        return {
          dash: ln ? getComputedStyle(ln).strokeDasharray : null,
          stroke: ln ? getComputedStyle(ln).stroke : null,
          markerTag: mk?.tagName.toLowerCase() ?? null,
          markerShape: mk?.getAttribute("data-marker") ?? null,
          markerFill: mk ? getComputedStyle(mk).fill : null,
        };
      });
      const plotMarkers = ["0", "1", "2"].map((s) => {
        const mk = document.querySelector(`#chart-multiline svg.j3-plot-svg .j3-plot-mark[data-series="${s}"]`);
        return {
          tag: mk?.tagName.toLowerCase() ?? null,
          shape: mk?.getAttribute("data-marker") ?? null,
          fill: mk ? getComputedStyle(mk).fill : null,
        };
      });
      return { lines, swatches, plotMarkers };
    });
    expect(multiLineCheck.lines).toHaveLength(3);
    expect(multiLineCheck.lines[0].dash).toBe("none");
    expect(multiLineCheck.lines[1].dash).not.toBe("none");
    expect(multiLineCheck.lines[2].dash).not.toBe("none");
    expect(multiLineCheck.lines[1].dash).not.toBe(multiLineCheck.lines[2].dash);
    for (const line of multiLineCheck.lines) {
      expect(line.stroke).toBe(colors.canvasText);
    }

    // Legend swatches mirror line dash + distinct marker shapes in forced colors
    expect(multiLineCheck.swatches).toHaveLength(3);
    expect(multiLineCheck.swatches[0].dash).toBe("none");
    expect(multiLineCheck.swatches[1].dash).not.toBe("none");
    expect(multiLineCheck.swatches[2].dash).not.toBe("none");
    expect(multiLineCheck.swatches[1].dash).not.toBe(multiLineCheck.swatches[2].dash);
    expect(multiLineCheck.swatches.map((s) => s.markerShape)).toEqual(["circle", "square", "diamond"]);
    expect(multiLineCheck.swatches[0].markerFill).toBe(colors.canvasText);
    expect(multiLineCheck.swatches[1].markerFill).toBe(colors.canvas);
    expect(multiLineCheck.swatches[2].markerFill).toBe(colors.canvas);

    // Point markers carry distinct shapes per series in forced colors
    expect(multiLineCheck.plotMarkers.map((m) => m.shape)).toEqual(["circle", "square", "diamond"]);
    expect(multiLineCheck.plotMarkers.map((m) => m.tag)).toEqual(["circle", "rect", "polygon"]);
    expect(multiLineCheck.plotMarkers[0].fill).toBe(colors.canvasText);
    expect(multiLineCheck.plotMarkers[1].fill).toBe(colors.canvas);
    expect(multiLineCheck.plotMarkers[2].fill).toBe(colors.canvas);
  },
);

test(
  "J3Chart hydrates cleanly from SSR HTML in Chromium without warnings or errors",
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

test(
  "J3Chart treemap separates zero-row fallback sizing from proportional positive rows without overlap in Chromium (a12.3)",
  verification({
    component: "j3chart",
    category: "rendering",
    states: ["populated"],
    variants: ["treemap"],
    note: "Chromium bounding-box geometry verification of 160 px treemaps for [0, 0, 20, 10] (all-zero fallback row) and [1, 0, 20, 10] (genuine 1:30 positive row), asserting zero row/button overlap in both cases and that the positive 1:30 row stays proportional rather than inflated to a 32 px fallback floor.",
  }),
  async ({ page }) => {
    await fixture(page);
    await page.evaluate(async () => {
      const chartsSrc = await (await fetch("/tests/browser/charts.ts")).text();
      const vueSpec = chartsSrc.match(/import\s*\{[^}]*\bcreateApp\b[^}]*\}\s*from\s*["']([^"']+)["']/)?.[1];
      if (!vueSpec) throw new Error("Unable to resolve Vite Vue module specifier from charts.ts");
      const [{ createApp, h }, uiMod] = await Promise.all([
        import(vueSpec),
        import("/src/index.ts"),
      ]);
      const { default: UI, J3Chart, J3Provider } = uiMod;
      const host = document.body.appendChild(document.createElement("section"));
      host.id = "treemap-a12";
      createApp(() =>
        h(J3Provider, null, () =>
          h("div", { style: "padding: 24px; display: grid; gap: 16px; max-width: 760px" }, [
            h(J3Chart, {
              id: "tm-zero-row",
              label: "Zero row treemap",
              type: "treemap",
              height: 160,
              items: [0, 0, 20, 10],
            }),
            h(J3Chart, {
              id: "tm-pos-row",
              label: "Positive proportional treemap",
              type: "treemap",
              height: 160,
              items: [1, 0, 20, 10],
            }),
          ]),
        ),
      )
        .use(UI)
        .mount(host);
    });

    await expect(page.locator("#tm-zero-row .j3-treemap")).toBeVisible();
    await expect(page.locator("#tm-pos-row .j3-treemap")).toBeVisible();

    const measureTreemap = (id) =>
      page.locator(`#${id}`).evaluate((root) => {
        const rows = [...root.querySelectorAll(".j3-treemap > .j3-treemap-row")];
        return rows.map((row) => {
          const r = row.getBoundingClientRect();
          const buttons = [...row.querySelectorAll("button")].map((btn) => {
            const b = btn.getBoundingClientRect();
            return { top: b.top, bottom: b.bottom, height: b.height };
          });
          return {
            isFallback: row.classList.contains("j3-treemap-row--fallback"),
            top: r.top,
            bottom: r.bottom,
            height: r.height,
            buttons,
          };
        });
      });

    const zeroRows = await measureTreemap("tm-zero-row");
    const posRows = await measureTreemap("tm-pos-row");

    expect(zeroRows).toHaveLength(2);
    expect(posRows).toHaveLength(2);

    // Zero-row treemap [0, 0, 20, 10]: row 0 uses fallback class, zero overlap with row 1, positive row 1 dominates
    expect(zeroRows[0].isFallback).toBe(true);
    expect(zeroRows[1].isFallback).toBe(false);
    expect(zeroRows[0].height).toBeGreaterThan(0);
    expect(zeroRows[0].bottom).toBeLessThanOrEqual(zeroRows[1].top + 0.5);
    for (const btn of zeroRows[0].buttons) {
      expect(btn.bottom).toBeLessThanOrEqual(zeroRows[1].top + 0.5);
    }
    expect(zeroRows[1].height).toBeGreaterThan(zeroRows[0].height * 2);

    // Positive treemap [1, 0, 20, 10]: neither row is fallback, zero overlap, row 0 stays strictly proportional (~5 px, NOT inflated to 32 px floor)
    expect(posRows[0].isFallback).toBe(false);
    expect(posRows[1].isFallback).toBe(false);
    expect(posRows[0].height).toBeGreaterThan(0);
    expect(posRows[0].bottom).toBeLessThanOrEqual(posRows[1].top + 0.5);
    expect(posRows[0].height).toBeLessThan(16);
    expect(posRows[0].height).toBeLessThan(zeroRows[0].height);
    expect(posRows[1].height / posRows[0].height).toBeGreaterThan(20);
  },
);
