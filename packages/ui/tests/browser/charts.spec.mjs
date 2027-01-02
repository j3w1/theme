import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  black: "rgb(0, 0, 0)",
  track: "rgb(36, 20, 20)",
  text: "rgb(233, 148, 153)",
  rose: "rgb(233, 148, 153)",
  accent: "rgb(247, 63, 53)",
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
      color: V138.text,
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
  "A gauge keeps a short reading inside its ring at the left, and wraps a long one below it",
  verification({
    component: "j3chart",
    category: "rendering",
    states: ["rest"],
    variants: ["gauge", "short-reading", "full-reading", "chinese-reading", "long-reading"],
    note: "Chromium geometry (A497): the ring starts at the chart's left padding, 20 characters or 10 Chinese ones stay within the 151 units inside the ring, and a longer detail wraps below, no wider than 240 px. Also the line height of an hbar row.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const read = (id) =>
      root.locator(id).evaluate((el) => {
        const chart = el.matches(".j3-chart-gauge") ? el : el.querySelector(".j3-chart-gauge");
        const svg = chart.querySelector("svg");
        const text = svg.querySelectorAll("text")[1];
        const caption = chart.querySelector("figcaption");
        const style = getComputedStyle(chart);
        const left = chart.getBoundingClientRect().left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
        const box = caption?.getBoundingClientRect();
        return {
          ringOffset: Math.abs(svg.getBoundingClientRect().left - left),
          inside: text ? text.getBBox().width : null,
          caption: box && { top: box.top - svg.getBoundingClientRect().bottom, width: box.width, lines: box.height / parseFloat(getComputedStyle(caption).lineHeight), over: caption.scrollWidth - caption.clientWidth },
        };
      });
    for (const id of ["#chart-gauge", "#chart-gauge-full", "#chart-gauge-zh"]) {
      const gauge = await read(id);
      expect(gauge.ringOffset, id).toBeLessThan(1);
      expect(gauge.inside, id).toBeGreaterThan(20);
      expect(gauge.inside, id).toBeLessThanOrEqual(151);
      expect(gauge.caption, id).toBeUndefined();
    }
    const long = await read("#chart-gauge-long");
    expect(long.ringOffset).toBeLessThan(1);
    expect(long.inside).toBeNull();
    expect(long.caption.top).toBeGreaterThanOrEqual(0);
    expect(long.caption.width).toBeLessThanOrEqual(240);
    expect(long.caption.lines).toBeGreaterThanOrEqual(2);
    expect(long.caption.over).toBeLessThanOrEqual(0);

    await expect(root.locator("#chart-hbar button.j3-hbar").first()).toHaveCSS("line-height", "18px");
  },
);

test(
  "A horizontal bar is red until hovered, and keeps a colour of its own",
  verification({
    component: "j3chart",
    category: "appearance",
    states: ["rest", "hover"],
    variants: ["hbar", "default-colour", "item-colour", "money-tone"],
    note: "Chromium computed bar colours of a J3Chart hbar at rest and under the pointer (A406, D-104): bars without a colour take series-1 red and turn to the heading colour, a gold bar and a money-out bar keep theirs.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const rows = root.locator("#chart-hbar button.j3-hbar");
    await expect(rows).toHaveCount(4);
    const bar = (i) => rows.nth(i).locator(".j3-hbar-track > i");
    for (const i of [0, 1]) await expect(bar(i)).toHaveCSS("background-color", V138.accent);
    const own = [];
    for (const i of [2, 3]) own.push((await styleOf(bar(i), ["background-color"]))["background-color"]);
    expect(own[0]).toBe("rgb(242, 198, 114)");
    expect(own[1]).toBe("rgb(229, 57, 53)");

    for (const i of [0, 1]) {
      await rows.nth(i).hover();
      await expect(bar(i)).toHaveCSS("background-color", V138.heading);
    }
    for (const i of [2, 3]) {
      await rows.nth(i).hover();
      await expect(bar(i)).toHaveCSS("background-color", own[i - 2]);
    }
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
  "J3Chart's donut stands beside its legend from 192 px inside and above it when narrower",
  verification({
    component: "j3chart",
    category: "reflow",
    states: ["rest", "scale-200", "disabled", "forced-colors"],
    variants: ["donut"],
    note: "Chromium layout at 260, 192, 191 and 150 px inside the chart, at 100 % and 200 % text: v1.38's columns (A450), the breakpoint in px, every legend value fully inside its button, and at 200 % text a click near an entry's lower edge reaches that entry (A471); a long name and a too wide value end in an ellipsis inside their entry, and a disabled value keeps its entry's forced colour. Not covered: compact, WebKit and Firefox.",
  }),
  async ({ page }) => {
    await fixture(page);
    for (const scale of [1, 2]) {
      for (const inside of [260, 192, 191, 150]) {
        const box = await page.evaluate(([size, width]) => {
          document.documentElement.style.fontSize = `${16 * size}px`;
          const chart = document.querySelector("#chart-donut .j3-chart--donut, #chart-donut.j3-chart--donut");
          const css = getComputedStyle(chart);
          const edges = ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"].reduce((sum, key) => sum + parseFloat(css[key]), 0);
          chart.style.boxSizing = "border-box";
          chart.style.width = `${width + edges}px`;
          const ring = chart.querySelector("svg").getBoundingClientRect();
          const legend = chart.querySelector(".j3-donut-key");
          const { left, right, top, width: legendWidth } = legend.getBoundingClientRect();
          return {
            ring: { right: ring.right, bottom: ring.bottom },
            legend: { left, right, top, width: legendWidth },
            end: chart.getBoundingClientRect().right,
            inside: chart.getBoundingClientRect().width - edges,
            cut: [...legend.querySelectorAll("button")].filter((entry) => {
              const value = entry.querySelector("strong").getBoundingClientRect();
              return [entry, entry.querySelector(".j3-button-label")].some((outer) => {
                const edge = outer.getBoundingClientRect();
                return value.width === 0 || value.left < edge.left - 0.5 || value.right > edge.right + 0.5;
              });
            }).length,
          };
        }, [scale, inside]);
        const at = `${inside} px inside, text ${scale}`;
        expect(box.inside, at).toBeCloseTo(inside, 1);
        expect(box.legend.right, at).toBeLessThanOrEqual(box.end + 0.5);
        if (inside >= 192) {
          expect(box.legend.left, at).toBeGreaterThanOrEqual(box.ring.right);
          expect(box.legend.width, at).toBeCloseTo(Math.max(110, ((inside - 12) * 1.2) / 2.2), 0);
        } else {
          expect(box.legend.top, at).toBeGreaterThanOrEqual(box.ring.bottom);
          expect(box.legend.width, at).toBeCloseTo(inside, 0);
        }
        expect(box.cut, `value cut at ${at}`).toBe(0);
      }
    }

    // Text is still at 200 %, where an entry's line is taller than its button.
    const entries = page.locator("#chart-donut .j3-donut-key > button");
    expect(await entries.count()).toBeGreaterThan(1);
    await entries.first().scrollIntoViewIfNeeded();
    const first = await entries.first().boundingBox();
    await page.evaluate(() => {
      document.querySelector("#chart-donut .j3-donut-key").addEventListener("click", (event) => {
        const entry = event.target.closest("button");
        window.pickedDonutEntry = entry ? [...entry.parentElement.children].indexOf(entry) : -1;
      });
    });
    await page.mouse.click(first.x + first.width / 2, first.y + first.height - 2);
    expect(await page.evaluate(() => window.pickedDonutEntry)).toBe(0);

    // A value that does not fit ends in "…" inside its entry, never without a mark; a long name is shortened first.
    const long = await page.evaluate(() => {
      document.documentElement.style.fontSize = "16px";
      const chart = document.querySelector("#chart-donut-long .j3-chart--donut, #chart-donut-long.j3-chart--donut");
      chart.style.boxSizing = "content-box";
      chart.style.width = "192px";
      return [...chart.querySelectorAll(".j3-donut-key > button")].map((entry) => {
        const edge = entry.querySelector(".j3-button-label").getBoundingClientRect();
        const read = (node) => ({
          fits: node.scrollWidth <= node.clientWidth,
          mark: getComputedStyle(node).textOverflow,
          inside: node.getBoundingClientRect().left >= edge.left - 0.5 && node.getBoundingClientRect().right <= edge.right + 0.5,
        });
        return { value: read(entry.querySelector("strong")), name: getComputedStyle(entry.querySelector(".j3-donut-key-name")).textOverflow };
      });
    });
    expect(long.map((entry) => entry.value.inside)).toEqual([true, true, true]);
    expect(long.map((entry) => entry.value.mark)).toEqual(["ellipsis", "ellipsis", "ellipsis"]);
    expect(long[0].name).toBe("ellipsis");
    expect(long[1].value.fits, "the long value is really too wide here").toBe(false);

    await page.emulateMedia({ forcedColors: "active" });
    const disabled = page.locator("#chart-donut-long .j3-donut-key > button:disabled");
    await expect(disabled).toHaveCount(1);
    const grey = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement("span"));
      probe.style.color = "GrayText";
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    });
    // These retry: the button's colour changes over 100 ms.
    await expect(disabled, "a disabled entry").toHaveCSS("color", grey);
    await expect(disabled.locator("strong"), "a disabled entry's value").toHaveCSS("color", grey);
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
  "J3Chart draws solid series with round legend dots and shows patterns in forced colours only (A309)",
  verification({
    component: "j3chart",
    category: "appearance",
    states: ["default", "forced-colors"],
    variants: ["grouped", "stacked", "multi-line"],
    note: "Chromium computed styles with and without forced colours emulation. The forced colours test above covers the patterns themselves.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const shown = (selector) => root.locator(selector).evaluateAll((els) => els.filter((el) => getComputedStyle(el).display !== "none").length);
    for (const id of ["#chart-grouped", "#chart-stacked", "#chart-multiline"]) {
      expect(await shown(`${id} .j3-chart-pattern`), `${id} patterns`).toBe(0);
      expect(await shown(`${id} .j3-plot-swatch`), `${id} pattern swatches`).toBe(0);
      const dots = root.locator(`${id} .j3-plot-key-dot`);
      expect(await dots.count()).toBeGreaterThan(1);
      for (const dot of await dots.all()) {
        await expect(dot).toHaveCSS("width", "8px");
        await expect(dot).toHaveCSS("height", "8px");
        await expect(dot).toHaveCSS("border-radius", "50%");
      }
    }
    const lines = root.locator("#chart-multiline .j3-plot-svg .j3-plot-line");
    expect(await lines.count()).toBe(3);
    for (const line of await lines.all()) await expect(line).toHaveCSS("stroke-dasharray", "none");
    expect(await shown('#chart-multiline .j3-plot-svg .j3-plot-mark:not([data-series="0"])')).toBe(0);
    expect(await shown("#chart-multiline .j3-plot-svg .j3-plot-dot")).toBeGreaterThan(0);

    await page.emulateMedia({ forcedColors: "active" });
    expect(await shown("#chart-grouped .j3-plot-swatch")).toBe(2);
    expect(await shown("#chart-grouped .j3-plot-key-dot")).toBe(0);
    expect(await shown("#chart-grouped .j3-chart-pattern")).toBeGreaterThan(0);
    expect(await shown("#chart-multiline .j3-plot-svg .j3-plot-dot")).toBe(0);
    await expect(lines.nth(1)).not.toHaveCSS("stroke-dasharray", "none");
  },
);

test(
  "J3Chart draws a treemap without a frame, with 6 by 8 px tile padding (A309)",
  verification({
    component: "j3chart",
    category: "appearance",
    states: ["default"],
    variants: ["treemap"],
    note: "Chromium computed styles.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const treemap = root.locator("#chart-treemap .j3-chart-treemap, #chart-treemap.j3-chart-treemap").first();
    await expect(treemap).toHaveCSS("border-top-width", "0px");
    await expect(treemap).toHaveCSS("padding", "0px");
    await expect(treemap.locator(".j3-treemap")).toHaveCSS("row-gap", "4px");
    await expect(treemap.locator(".j3-treemap button").first()).toHaveCSS("padding", "6px 8px");
  },
);

test(
  "J3Chart treemap preserves proportional unfocused rows and expands focused tiny rows inside bounds in Chromium (a12.3, a14.4, a14.6, a16.3)",
  verification({
    component: "j3chart",
    category: "rendering",
    states: ["populated", "focused"],
    variants: ["treemap"],
    note: "Chromium bounding-box geometry and Tab-focus verification of mounted 160 px treemaps for [0, 0, 20, 10] (all-zero fallback row), [1, 0, 20, 10] and [20, 10, 1, 0] (proportional 1:30 positive rows), [1_000_000, 1_000_000, 1, 0] (ultra-skewed positive row), and a 170 px 16-tile compact treemap (8 buttons per row) walking all 16 tiles in Tab order, asserting zero overlap, strict unfocused proportionality, and visible >= 20 px width and height, two-axis horizontal and vertical containment, and focus outline on every focused tile.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    for (const id of ["#tm-zero-row", "#tm-pos-row", "#tm-pos-second-row", "#tm-ultra-skewed"]) {
      await expect(root.locator(`${id} .j3-treemap`)).toBeVisible();
    }

    const measureTreemap = (id) =>
      root.locator(`#${id}`).evaluate((chartRoot) => {
        const container = chartRoot.querySelector(".j3-treemap");
        const c = container.getBoundingClientRect();
        const rows = [...chartRoot.querySelectorAll(".j3-treemap > .j3-treemap-row")];
        return {
          container: { top: c.top, bottom: c.bottom, left: c.left, right: c.right, height: c.height },
          rows: rows.map((row) => {
            const r = row.getBoundingClientRect();
            const buttons = [...row.querySelectorAll("button")].map((btn) => {
              const b = btn.getBoundingClientRect();
              return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, width: b.width, height: b.height };
            });
            return {
              isFallback: row.classList.contains("j3-treemap-row--fallback"),
              top: r.top,
              bottom: r.bottom,
              height: r.height,
              buttons,
            };
          }),
        };
      });

    const zero = await measureTreemap("tm-zero-row");
    const posFirst = await measureTreemap("tm-pos-row");
    const posSecond = await measureTreemap("tm-pos-second-row");
    const ultraSkewed = await measureTreemap("tm-ultra-skewed");

    expect(zero.rows).toHaveLength(2);
    expect(posFirst.rows).toHaveLength(2);
    expect(posSecond.rows).toHaveLength(2);
    expect(ultraSkewed.rows).toHaveLength(2);

    // 1. Zero-row treemap [0, 0, 20, 10]: row 0 uses fallback class, stays inside container, zero overlap with row 1, positive row 1 dominates
    expect(zero.rows[0].isFallback).toBe(true);
    expect(zero.rows[1].isFallback).toBe(false);
    expect(zero.rows[0].height).toBeGreaterThan(0);
    expect(zero.rows[0].top).toBeGreaterThanOrEqual(zero.container.top - 0.5);
    expect(zero.rows[0].bottom).toBeLessThanOrEqual(zero.rows[1].top + 0.5);
    expect(zero.rows[1].bottom).toBeLessThanOrEqual(zero.container.bottom + 0.5);
    for (const btn of zero.rows[0].buttons) {
      expect(btn.top).toBeGreaterThanOrEqual(zero.container.top - 0.5);
      expect(btn.bottom).toBeLessThanOrEqual(zero.rows[1].top + 0.5);
    }
    expect(zero.rows[1].height).toBeGreaterThan(zero.rows[0].height * 2);

    // 2. Unfocused proportional positive treemaps [1, 0, 20, 10] and [20, 10, 1, 0]: neither row is fallback, zero overlap, [20, 10] row dominates (> 20x)
    expect(posFirst.rows[0].isFallback).toBe(false);
    expect(posFirst.rows[1].isFallback).toBe(false);
    expect(posFirst.rows[0].height).toBeGreaterThan(0);
    expect(posFirst.rows[0].height).toBeLessThan(16);
    expect(posFirst.rows[0].height).toBeLessThan(zero.rows[0].height);
    expect(posFirst.rows[0].bottom).toBeLessThanOrEqual(posFirst.rows[1].top + 0.5);
    expect(posFirst.rows[1].height / posFirst.rows[0].height).toBeGreaterThan(20);

    expect(posSecond.rows[0].isFallback).toBe(false);
    expect(posSecond.rows[1].isFallback).toBe(false);
    expect(posSecond.rows[1].height).toBeGreaterThan(0);
    expect(posSecond.rows[1].height).toBeLessThan(16);
    expect(posSecond.rows[0].bottom).toBeLessThanOrEqual(posSecond.rows[1].top + 0.5);
    expect(posSecond.rows[0].height / posSecond.rows[1].height).toBeGreaterThan(20);

    // 3. Unfocused ultra-skewed treemap [1_000_000, 1_000_000, 1, 0]: row 0 dominates while row 1 stays strictly proportional (< 2 px)
    expect(ultraSkewed.rows[0].isFallback).toBe(false);
    expect(ultraSkewed.rows[1].isFallback).toBe(false);
    expect(ultraSkewed.rows[0].height).toBeGreaterThan(140);
    expect(ultraSkewed.rows[1].height).toBeLessThan(2);

    // 4. Tab-focusing buttons inside tiny positive rows ([20, 10, 1, 0] and [1_000_000, 1_000_000, 1, 0]) expands them to >= 20 px height inside the treemap with a visible focus outline
    for (const id of ["tm-pos-second-row", "tm-ultra-skewed"]) {
      const row0LastBtn = root.locator(`#${id} .j3-treemap > .j3-treemap-row`).nth(0).locator("button").last();
      await row0LastBtn.focus();

      for (const expectedIdx of [0, 1]) {
        await page.keyboard.press("Tab");
        const focusedState = await root.locator(`#${id}`).evaluate((chartRoot, idx) => {
          const container = chartRoot.querySelector(".j3-treemap").getBoundingClientRect();
          const row1Buttons = [...chartRoot.querySelectorAll(".j3-treemap > .j3-treemap-row")[1].querySelectorAll("button")];
          const target = row1Buttons[idx];
          const rect = target.getBoundingClientRect();
          const style = getComputedStyle(target);
          return {
            isFocused: document.activeElement === target,
            height: rect.height,
            width: rect.width,
            top: rect.top,
            bottom: rect.bottom,
            containerTop: container.top,
            containerBottom: container.bottom,
            outlineStyle: style.outlineStyle,
            outlineWidth: parseFloat(style.outlineWidth),
          };
        }, expectedIdx);

        expect(focusedState.isFocused, `${id} row1 button ${expectedIdx} focused`).toBe(true);
        expect(focusedState.height, `${id} row1 button ${expectedIdx} height`).toBeGreaterThanOrEqual(20);
        expect(focusedState.width, `${id} row1 button ${expectedIdx} width`).toBeGreaterThanOrEqual(20);
        expect(focusedState.top, `${id} row1 button ${expectedIdx} top inside container`).toBeGreaterThanOrEqual(focusedState.containerTop - 0.5);
        expect(focusedState.bottom, `${id} row1 button ${expectedIdx} bottom inside container`).toBeLessThanOrEqual(focusedState.containerBottom + 0.5);
        expect(focusedState.outlineStyle, `${id} row1 button ${expectedIdx} outlineStyle`).toBe("solid");
        expect(focusedState.outlineWidth, `${id} row1 button ${expectedIdx} outlineWidth`).toBeGreaterThanOrEqual(1);
      }
    }

    // 5. Narrow 170px 16-tile (8 buttons per row) compact treemap stays horizontally AND vertically bounded when Tab-focusing every tile including the 8th/last tile (a16.3)
    const compactTm = root.locator("#tm-compact-16");
    await expect(compactTm.locator(".j3-treemap")).toBeVisible();
    const compactContainerBox = await compactTm.locator(".j3-treemap").boundingBox();
    expect(compactContainerBox.width).toBeLessThanOrEqual(170.5);

    const compactButtons = compactTm.locator(".j3-treemap button");
    await expect(compactButtons).toHaveCount(16);
    await compactButtons.first().focus();
    await page.keyboard.press("Shift+Tab");

    for (let idx = 0; idx < 16; idx++) {
      await page.keyboard.press("Tab");
      const tileState = await compactTm.evaluate((chartRoot, expectedIdx) => {
        const container = chartRoot.querySelector(".j3-treemap").getBoundingClientRect();
        const btns = [...chartRoot.querySelectorAll(".j3-treemap button")];
        const target = btns[expectedIdx];
        const rect = target.getBoundingClientRect();
        const style = getComputedStyle(target);
        return {
          isFocused: document.activeElement === target,
          left: rect.left,
          right: rect.right,
          top: rect.top,
          bottom: rect.bottom,
          width: rect.width,
          height: rect.height,
          containerLeft: container.left,
          containerRight: container.right,
          containerTop: container.top,
          containerBottom: container.bottom,
          outlineStyle: style.outlineStyle,
          outlineWidth: parseFloat(style.outlineWidth),
        };
      }, idx);

      expect(tileState.isFocused, `tm-compact-16 tile ${idx} focused`).toBe(true);
      expect(tileState.left, `tm-compact-16 tile ${idx} left inside container`).toBeGreaterThanOrEqual(tileState.containerLeft - 0.5);
      expect(tileState.right, `tm-compact-16 tile ${idx} right inside container`).toBeLessThanOrEqual(tileState.containerRight + 0.5);
      expect(tileState.top, `tm-compact-16 tile ${idx} top inside container`).toBeGreaterThanOrEqual(tileState.containerTop - 0.5);
      expect(tileState.bottom, `tm-compact-16 tile ${idx} bottom inside container`).toBeLessThanOrEqual(tileState.containerBottom + 0.5);
      expect(tileState.height, `tm-compact-16 tile ${idx} height`).toBeGreaterThanOrEqual(20);
      expect(tileState.width, `tm-compact-16 tile ${idx} width`).toBeGreaterThanOrEqual(20);
      expect(tileState.outlineStyle, `tm-compact-16 tile ${idx} outlineStyle`).toBe("solid");
      expect(tileState.outlineWidth, `tm-compact-16 tile ${idx} outlineWidth`).toBeGreaterThanOrEqual(1);
    }
  },
);

test(
  "J3Chart multi-line SVG badges including two-digit '10' stay inside 120x44 bounds at 200% root text scale in Chromium (a16.4)",
  verification({
    component: "j3chart",
    category: "reflow",
    states: ["scale-200", "populated"],
    variants: ["multi-line"],
    note: "Chromium 200% root text scale verification on a 120x44 compact multi-line chart asserting that every rendered .j3-plot-series-badge (including two-digit '10') stays strictly inside the SVG bounding box including stroke width with zero pairwise badge overlap.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const root = await fixture(page);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    await page.waitForTimeout(100);

    const chart = root.locator("#chart-multiline-compact-120");
    await expect(chart.locator("svg.j3-plot-svg")).toBeVisible();

    const report = await chart.evaluate((chartRoot) => {
      const svg = chartRoot.querySelector("svg.j3-plot-svg");
      const svgRect = svg.getBoundingClientRect();
      const badges = [...svg.querySelectorAll("text.j3-plot-series-badge")].map((el) => {
        const rect = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        const strokeHalf = (parseFloat(cs.strokeWidth) || parseFloat(el.getAttribute("stroke-width") || "0") || 0) / 2;
        return {
          text: el.textContent,
          fontSize: parseFloat(cs.fontSize),
          strokeHalf,
          left: rect.left - strokeHalf,
          right: rect.right + strokeHalf,
          top: rect.top - strokeHalf,
          bottom: rect.bottom + strokeHalf,
        };
      });
      return {
        svg: {
          left: svgRect.left,
          right: svgRect.right,
          top: svgRect.top,
          bottom: svgRect.bottom,
          width: svgRect.width,
          height: svgRect.height,
        },
        badges,
      };
    });

    expect(report.svg.width).toBeLessThanOrEqual(120.5);
    expect(report.svg.height).toBeLessThanOrEqual(44.5);
    expect(report.badges.length).toBeGreaterThan(0);
    expect(report.badges.some((b) => b.text === "10")).toBe(true);

    for (const badge of report.badges) {
      expect(badge.fontSize, `badge '${badge.text}' scales with 200% rem`).toBeGreaterThanOrEqual(21);
      expect(badge.left, `badge '${badge.text}' left inside SVG`).toBeGreaterThanOrEqual(report.svg.left - 0.5);
      expect(badge.right, `badge '${badge.text}' right inside SVG`).toBeLessThanOrEqual(report.svg.right + 0.5);
      expect(badge.top, `badge '${badge.text}' top inside SVG`).toBeGreaterThanOrEqual(report.svg.top - 0.5);
      expect(badge.bottom, `badge '${badge.text}' bottom inside SVG`).toBeLessThanOrEqual(report.svg.bottom + 0.5);
    }

    for (let a = 0; a < report.badges.length; a++) {
      for (let b = a + 1; b < report.badges.length; b++) {
        const ba = report.badges[a];
        const bb = report.badges[b];
        const overlaps =
          ba.left < bb.right && bb.left < ba.right && ba.top < bb.bottom && bb.top < ba.bottom;
        expect(overlaps, `badges '${ba.text}' and '${bb.text}' must not overlap`).toBe(false);
      }
    }
  },
);

test(
  "J3Chart bounds SVG axis ticks/categories, prevents tick-tick and tick-bar overlap at 200% text, and keeps 10-series badges disjoint from axis labels in Chromium (a20.3, a20.4, a20.5)",
  verification({
    component: "j3chart",
    category: "reflow",
    states: ["scale-200", "320", "populated", "table-view"],
    variants: ["histogram", "multi-line"],
    note: "Chromium bounding-box verification for a20.3 (170x44 1M histogram at 200% text with zero tick-tick or tick-bar overlap), a20.4 (80-char category in compact histogram and finite Number.MAX_VALUE histogram at 320px viewport with zero horizontal page scroll and full unclipped text in readout + accessible table), and a20.5 (170x44 10-series identical-reading multi-line with pairwise disjointness across all 10 badges and all visible axis labels).",
  }),
  async ({ page }) => {
    const LONG_CAT = "Quarterly regional fulfillment throughput summary for warehouse cluster north-east";

    // 1. a20.5: 170x44 ten identical readings of 10 at default text size — all 10 badges and visible axis labels are pairwise disjoint and in-bounds
    await page.setViewportSize({ width: 1280, height: 900 });
    let root = await fixture(page);
    const identicalChart = root.locator("#chart-multiline-10-identical");
    await expect(identicalChart.locator("svg.j3-plot-svg")).toBeVisible();
    const identicalReport = await identicalChart.evaluate((chartRoot) => {
      const svg = chartRoot.querySelector("svg.j3-plot-svg");
      const svgRect = svg.getBoundingClientRect();
      const boxOf = (el, kind) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        const strokeHalf =
          kind === "badge"
            ? (parseFloat(cs.strokeWidth) || parseFloat(el.getAttribute("stroke-width") || "0") || 0) / 2
            : 0;
        return {
          kind,
          text: el.textContent,
          left: r.left - strokeHalf,
          right: r.right + strokeHalf,
          top: r.top - strokeHalf,
          bottom: r.bottom + strokeHalf,
        };
      };
      const badges = [...svg.querySelectorAll("text.j3-plot-series-badge")].map((el) => boxOf(el, "badge"));
      const axes = [...svg.querySelectorAll("text[data-axis]")].map((el) => boxOf(el, `axis-${el.getAttribute("data-axis")}`));
      return {
        svg: {
          left: svgRect.left,
          right: svgRect.right,
          top: svgRect.top,
          bottom: svgRect.bottom,
          width: svgRect.width,
          height: svgRect.height,
        },
        badges,
        axes,
      };
    });

    expect(identicalReport.svg.width).toBeLessThanOrEqual(170.5);
    expect(identicalReport.svg.height).toBeLessThanOrEqual(44.5);
    expect(identicalReport.badges).toHaveLength(10);
    expect(identicalReport.axes.length).toBeGreaterThanOrEqual(2);
    const allIdenticalBoxes = [...identicalReport.badges, ...identicalReport.axes];
    for (const box of allIdenticalBoxes) {
      expect(box.left, `${box.kind} '${box.text}' left inside SVG`).toBeGreaterThanOrEqual(identicalReport.svg.left - 0.5);
      expect(box.right, `${box.kind} '${box.text}' right inside SVG`).toBeLessThanOrEqual(identicalReport.svg.right + 0.5);
      expect(box.top, `${box.kind} '${box.text}' top inside SVG`).toBeGreaterThanOrEqual(identicalReport.svg.top - 0.5);
      expect(box.bottom, `${box.kind} '${box.text}' bottom inside SVG`).toBeLessThanOrEqual(identicalReport.svg.bottom + 0.5);
    }
    for (let a = 0; a < allIdenticalBoxes.length; a++) {
      for (let b = a + 1; b < allIdenticalBoxes.length; b++) {
        const ba = allIdenticalBoxes[a];
        const bb = allIdenticalBoxes[b];
        const overlaps = ba.left < bb.right && bb.left < ba.right && ba.top < bb.bottom && bb.top < ba.bottom;
        expect(overlaps, `${ba.kind} '${ba.text}' and ${bb.kind} '${bb.text}' must not overlap`).toBe(false);
      }
    }

    // 2. a20.3: 170x44 1M histogram at 200% root text scale — zero tick-tick overlap and zero tick-bar overlap
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    await page.waitForTimeout(100);

    const hist1m = root.locator("#chart-histogram-compact-1m");
    await expect(hist1m.locator("svg.j3-plot-svg")).toBeVisible();
    const hist1mReport = await hist1m.evaluate((chartRoot) => {
      const svg = chartRoot.querySelector("svg.j3-plot-svg");
      const svgCs = getComputedStyle(svg);
      const svgRect = svg.getBoundingClientRect();
      const yTicks = [...svg.querySelectorAll('text[data-axis="y"]')].map((el) => {
        const r = el.getBoundingClientRect();
        return { text: el.textContent, left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
      });
      const bars = [...svg.querySelectorAll("rect.j3-plot-bar")].map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      });
      const slider = chartRoot.querySelector('.j3-plot-body[role="slider"]');
      return {
        overflowX: svgCs.overflowX,
        overflowY: svgCs.overflowY,
        svg: { left: svgRect.left, right: svgRect.right, top: svgRect.top, bottom: svgRect.bottom, width: svgRect.width, height: svgRect.height },
        yTicks,
        bars,
        valueText: slider?.getAttribute("aria-valuetext") ?? "",
      };
    });

    expect(hist1mReport.overflowX).toBe("hidden");
    expect(hist1mReport.overflowY).toBe("hidden");
    expect(hist1mReport.svg.width).toBeLessThanOrEqual(170.5);
    expect(hist1mReport.svg.height).toBeLessThanOrEqual(44.5);
    expect(hist1mReport.yTicks.length).toBeGreaterThanOrEqual(1);
    expect(hist1mReport.bars.length).toBeGreaterThanOrEqual(1);
    expect(hist1mReport.valueText).toContain("1,000,000");

    for (const tick of hist1mReport.yTicks) {
      expect(tick.width).toBeGreaterThan(10);
      expect(tick.height).toBeGreaterThan(10);
      expect(tick.left, `tick '${tick.text}' left inside SVG`).toBeGreaterThanOrEqual(hist1mReport.svg.left - 0.5);
      expect(tick.right, `tick '${tick.text}' right inside SVG`).toBeLessThanOrEqual(hist1mReport.svg.right + 0.5);
      expect(tick.top, `tick '${tick.text}' top inside SVG`).toBeGreaterThanOrEqual(hist1mReport.svg.top - 0.5);
      expect(tick.bottom, `tick '${tick.text}' bottom inside SVG`).toBeLessThanOrEqual(hist1mReport.svg.bottom + 0.5);
    }
    for (let a = 0; a < hist1mReport.yTicks.length; a++) {
      for (let b = a + 1; b < hist1mReport.yTicks.length; b++) {
        const ta = hist1mReport.yTicks[a];
        const tb = hist1mReport.yTicks[b];
        const overlaps = ta.left < tb.right && tb.left < ta.right && ta.top < tb.bottom && tb.top < ta.bottom;
        expect(overlaps, `y-ticks '${ta.text}' and '${tb.text}' must not overlap`).toBe(false);
      }
    }
    for (const tick of hist1mReport.yTicks) {
      for (const bar of hist1mReport.bars) {
        const overlaps = tick.left < bar.right && bar.left < tick.right && tick.top < bar.bottom && bar.top < tick.bottom;
        expect(overlaps, `y-tick '${tick.text}' must not overlap histogram bar`).toBe(false);
      }
    }

    // 3. a20.4: 80-char category in compact histogram and finite Number.MAX_VALUE histogram at 320px viewport (100% and 200%)
    for (const scale of [1, 2]) {
      await page.setViewportSize({ width: 320, height: 900 });
      root = await fixture(page);
      if (scale !== 1) {
        await page.evaluate((s) => {
          document.documentElement.style.fontSize = `${16 * s}px`;
        }, scale);
        await page.waitForTimeout(100);
      }

      const overflowReport = await page.evaluate(() => {
        const doc = document.documentElement;
        const outOfSvg = [];
        for (const id of ["chart-histogram-long-cat-compact", "chart-histogram-extreme"]) {
          const svg = document.querySelector(`#${id} svg.j3-plot-svg`);
          const sr = svg.getBoundingClientRect();
          for (const textEl of svg.querySelectorAll("text")) {
            const tr = textEl.getBoundingClientRect();
            if (tr.width > 0 && (tr.left < sr.left - 1 || tr.right > sr.right + 1 || tr.left < -1 || tr.right > doc.clientWidth + 1)) {
              outOfSvg.push({ id, text: textEl.textContent, trLeft: tr.left, trRight: tr.right, srLeft: sr.left, srRight: sr.right });
            }
          }
        }
        return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth, outOfSvg };
      });

      expect(overflowReport.scrollWidth, `320px scale=${scale} scrollWidth`).toBeLessThanOrEqual(overflowReport.clientWidth);
      expect(overflowReport.outOfSvg, `320px scale=${scale} bounded SVG text`).toEqual([]);

      // Full unclipped 80-char category and finite Number.MAX_VALUE preserved in inspection readout and accessible table
      await expect(root.locator('#chart-histogram-long-cat-compact .j3-plot-body[role="slider"]')).toHaveAttribute(
        "aria-valuetext",
        new RegExp(LONG_CAT),
      );
      const extremeSlider = root.locator('#chart-histogram-extreme .j3-plot-body[role="slider"]');
      const extremeReadout = await extremeSlider.getAttribute("aria-valuetext");
      expect(extremeReadout).toContain(LONG_CAT);
      expect(extremeReadout).toContain("179,769,313,486,231,570");

      await root.locator("#chart-histogram-extreme button.j3-plot-toggle").click();
      await expect(root.locator("#chart-histogram-extreme table.j3-plot-table")).toBeVisible();
      const tableTexts = await root.locator("#chart-histogram-extreme table.j3-plot-table tbody tr td").allTextContents();
      expect(tableTexts[0]).toBe(LONG_CAT);
      expect(tableTexts[1]).toContain("179,769,313,486,231,570");
      const tableScrollCheck = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(tableScrollCheck.scrollWidth, `320px scale=${scale} table view scrollWidth`).toBeLessThanOrEqual(
        tableScrollCheck.clientWidth,
      );
    }
  },
);

test(
  "J3Chart keeps emoji and supplementary kana category labels strictly inside a 170 px chart in Chromium (#478 a24.2)",
  verification({
    component: "j3chart",
    category: "reflow",
    states: ["populated"],
    variants: ["histogram"],
    note: "Chromium bounding-box verification of 31-character U+26BD, U+231A, U+1F680 and U+1B000 category labels in 170x44 compact histograms at 100% text: each label is truncated and its left and right edges lie strictly inside the SVG. Glyph widths are those of the fonts installed on the test host.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const root = await fixture(page);
    for (const name of ["ball", "watch", "rocket", "kana"]) {
      const chart = root.locator(`#chart-histogram-wide-${name}`);
      await expect(chart.locator("svg.j3-plot-svg")).toBeVisible();
      const report = await chart.evaluate((chartRoot) => {
        const svg = chartRoot.querySelector("svg.j3-plot-svg").getBoundingClientRect();
        return {
          svg: { left: svg.left, right: svg.right, width: svg.width },
          labels: [...chartRoot.querySelectorAll('text[data-axis="x"]')].map((el) => {
            const r = el.getBoundingClientRect();
            return { text: el.textContent, left: r.left, right: r.right, width: r.width };
          }),
        };
      });
      expect(report.svg.width).toBeLessThanOrEqual(170);
      expect(report.labels).toHaveLength(1);
      const [label] = report.labels;
      expect(label.text).toMatch(/…$/);
      expect(label.width).toBeGreaterThan(10);
      expect(label.left, `${name} label '${label.text}' left inside SVG`).toBeGreaterThan(report.svg.left);
      expect(label.right, `${name} label '${label.text}' right inside SVG`).toBeLessThan(report.svg.right);
    }
  },
);

test(
  "J3Chart keeps RTL SVG ticks left of bars, keeps RTL 10-series badges disjoint from axis ticks, and bounds wide CJK category labels in Chromium (a22.2, a22.3)",
  verification({
    component: "j3chart",
    category: "reflow",
    states: ["rtl", "scale-200", "populated", "table-view"],
    variants: ["histogram", "multi-line"],
    note: "Chromium bounding-box verification for a22.2 (dir='rtl' container on 170x44 1M histogram at 200% text asserting y-tick stays left of bar with zero overlap and in-bounds, and dir='rtl' 170x44 10-reading multi-line asserting pairwise disjointness across all badges and visible axis ticks) and a22.3 (31-char CJK category in 170x44 compact histogram at 100% text asserting both left and right edges stay inside SVG with zero clipping while full CJK text remains intact in readout and accessible table).",
  }),
  async ({ page }) => {
    const LONG_CJK = "华东区域季度仓储履约吞吐量汇总分析指标明细报表记录数据统计结果";

    await page.setViewportSize({ width: 1280, height: 900 });
    const root = await fixture(page);

    // 1. a22.2 (part 2): dir="rtl" 170x44 10-reading multi-line plot — zero pairwise overlap across all badges and all visible axis labels
    const rtlMulti = root.locator("#chart-rtl-multiline-10-identical");
    await expect(rtlMulti.locator("svg.j3-plot-svg")).toBeVisible();
    const rtlMultiReport = await rtlMulti.evaluate((chartRoot) => {
      const svg = chartRoot.querySelector("svg.j3-plot-svg");
      const svgRect = svg.getBoundingClientRect();
      const boxOf = (el, kind) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        const strokeHalf =
          kind === "badge"
            ? (parseFloat(cs.strokeWidth) || parseFloat(el.getAttribute("stroke-width") || "0") || 0) / 2
            : 0;
        return {
          kind,
          text: el.textContent,
          direction: cs.direction,
          left: r.left - strokeHalf,
          right: r.right + strokeHalf,
          top: r.top - strokeHalf,
          bottom: r.bottom + strokeHalf,
        };
      };
      return {
        svgDirection: getComputedStyle(svg).direction,
        svg: {
          left: svgRect.left,
          right: svgRect.right,
          top: svgRect.top,
          bottom: svgRect.bottom,
          width: svgRect.width,
          height: svgRect.height,
        },
        badges: [...svg.querySelectorAll("text.j3-plot-series-badge")].map((el) => boxOf(el, "badge")),
        axes: [...svg.querySelectorAll("text[data-axis]")].map((el) => boxOf(el, `axis-${el.getAttribute("data-axis")}`)),
      };
    });

    expect(rtlMultiReport.svgDirection).toBe("ltr");
    expect(rtlMultiReport.svg.width).toBeLessThanOrEqual(170.5);
    expect(rtlMultiReport.svg.height).toBeLessThanOrEqual(44.5);
    expect(rtlMultiReport.badges).toHaveLength(10);
    expect(rtlMultiReport.axes.length).toBeGreaterThanOrEqual(2);
    const allRtlBoxes = [...rtlMultiReport.badges, ...rtlMultiReport.axes];
    for (const box of allRtlBoxes) {
      expect(box.direction, `RTL ${box.kind} '${box.text}' direction`).toBe("ltr");
      expect(box.left, `RTL ${box.kind} '${box.text}' left inside SVG`).toBeGreaterThanOrEqual(rtlMultiReport.svg.left - 0.5);
      expect(box.right, `RTL ${box.kind} '${box.text}' right inside SVG`).toBeLessThanOrEqual(rtlMultiReport.svg.right + 0.5);
      expect(box.top, `RTL ${box.kind} '${box.text}' top inside SVG`).toBeGreaterThanOrEqual(rtlMultiReport.svg.top - 0.5);
      expect(box.bottom, `RTL ${box.kind} '${box.text}' bottom inside SVG`).toBeLessThanOrEqual(rtlMultiReport.svg.bottom + 0.5);
    }
    for (let a = 0; a < allRtlBoxes.length; a++) {
      for (let b = a + 1; b < allRtlBoxes.length; b++) {
        const ba = allRtlBoxes[a];
        const bb = allRtlBoxes[b];
        const overlaps = ba.left < bb.right && bb.left < ba.right && ba.top < bb.bottom && bb.top < ba.bottom;
        expect(overlaps, `RTL ${ba.kind} '${ba.text}' and ${bb.kind} '${bb.text}' must not overlap`).toBe(false);
      }
    }

    // 2. a22.3: 31-char CJK category in 170x44 compact histogram at 100% text — zero clipping on left or right; full CJK text in readout & table
    const cjkCompact = root.locator("#chart-histogram-cjk-compact");
    await expect(cjkCompact.locator("svg.j3-plot-svg")).toBeVisible();
    const cjkCompactReport = await cjkCompact.evaluate((chartRoot) => {
      const svg = chartRoot.querySelector("svg.j3-plot-svg");
      const svgRect = svg.getBoundingClientRect();
      const xLabels = [...svg.querySelectorAll('text[data-axis="x"]')].map((el) => {
        const r = el.getBoundingClientRect();
        return { text: el.textContent, left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width };
      });
      const slider = chartRoot.querySelector('.j3-plot-body[role="slider"]');
      return {
        svg: { left: svgRect.left, right: svgRect.right, top: svgRect.top, bottom: svgRect.bottom, width: svgRect.width, height: svgRect.height },
        xLabels,
        valueText: slider?.getAttribute("aria-valuetext") ?? "",
      };
    });

    expect(cjkCompactReport.svg.width).toBeLessThanOrEqual(170.5);
    expect(cjkCompactReport.xLabels.length).toBeGreaterThanOrEqual(1);
    for (const label of cjkCompactReport.xLabels) {
      expect(label.text).toMatch(/…$/);
      expect(label.width).toBeGreaterThan(10);
      expect(label.left, `CJK label '${label.text}' left inside SVG`).toBeGreaterThan(cjkCompactReport.svg.left);
      expect(label.right, `CJK label '${label.text}' right inside SVG`).toBeLessThan(cjkCompactReport.svg.right);
    }
    expect(cjkCompactReport.valueText).toContain(LONG_CJK);

    // Full CJK text preserved intact in accessible table view
    const cjkFull = root.locator("#chart-histogram-cjk-full");
    await expect(cjkFull.locator('.j3-plot-body[role="slider"]')).toHaveAttribute("aria-valuetext", new RegExp(LONG_CJK));
    await cjkFull.locator("button.j3-plot-toggle").click();
    await expect(cjkFull.locator("table.j3-plot-table")).toBeVisible();
    const cjkTableCells = await cjkFull.locator("table.j3-plot-table tbody tr td").allTextContents();
    expect(cjkTableCells[0]).toBe(LONG_CJK);
    expect(cjkTableCells[1]).toBe("420");

    // 3. a22.2 (part 1): dir="rtl" 170x44 1M histogram at 200% text — tick stays left of the bar with zero overlap and in-bounds
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    await page.waitForTimeout(100);

    const rtlHist1m = root.locator("#chart-rtl-histogram-compact-1m");
    await expect(rtlHist1m.locator("svg.j3-plot-svg")).toBeVisible();
    const rtlHistReport = await rtlHist1m.evaluate((chartRoot) => {
      const svg = chartRoot.querySelector("svg.j3-plot-svg");
      const svgRect = svg.getBoundingClientRect();
      const yTicks = [...svg.querySelectorAll('text[data-axis="y"]')].map((el) => {
        const r = el.getBoundingClientRect();
        return {
          text: el.textContent,
          direction: getComputedStyle(el).direction,
          left: r.left,
          right: r.right,
          top: r.top,
          bottom: r.bottom,
          width: r.width,
        };
      });
      const bars = [...svg.querySelectorAll("rect.j3-plot-bar")].map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      });
      return {
        svgDirection: getComputedStyle(svg).direction,
        svg: { left: svgRect.left, right: svgRect.right, top: svgRect.top, bottom: svgRect.bottom, width: svgRect.width, height: svgRect.height },
        yTicks,
        bars,
      };
    });

    expect(rtlHistReport.svgDirection).toBe("ltr");
    expect(rtlHistReport.svg.width).toBeLessThanOrEqual(170.5);
    expect(rtlHistReport.svg.height).toBeLessThanOrEqual(44.5);
    expect(rtlHistReport.yTicks.length).toBeGreaterThanOrEqual(1);
    expect(rtlHistReport.bars.length).toBeGreaterThanOrEqual(1);
    for (const tick of rtlHistReport.yTicks) {
      expect(tick.direction).toBe("ltr");
      expect(tick.width).toBeGreaterThan(10);
      expect(tick.left, `RTL 1M tick '${tick.text}' left inside SVG`).toBeGreaterThanOrEqual(rtlHistReport.svg.left - 0.5);
      expect(tick.right, `RTL 1M tick '${tick.text}' right inside SVG`).toBeLessThanOrEqual(rtlHistReport.svg.right + 0.5);
      expect(tick.top, `RTL 1M tick '${tick.text}' top inside SVG`).toBeGreaterThanOrEqual(rtlHistReport.svg.top - 0.5);
      expect(tick.bottom, `RTL 1M tick '${tick.text}' bottom inside SVG`).toBeLessThanOrEqual(rtlHistReport.svg.bottom + 0.5);
      for (const bar of rtlHistReport.bars) {
        expect(tick.right, `RTL 1M tick '${tick.text}' stays left of bar`).toBeLessThanOrEqual(bar.left + 0.5);
        const overlaps = tick.left < bar.right && bar.left < tick.right && tick.top < bar.bottom && bar.top < tick.bottom;
        expect(overlaps, `RTL 1M tick '${tick.text}' must not overlap histogram bar`).toBe(false);
      }
    }
  },
);
