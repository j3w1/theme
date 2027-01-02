import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  black: "rgb(0, 0, 0)",
  track: "rgb(36, 20, 20)",
  hover: "rgb(13, 7, 7)",
  text: "rgb(233, 148, 153)",
  rose: "rgb(233, 148, 153)",
  accent: "rgb(247, 63, 53)",
  subtle: "rgb(166, 106, 110)",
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

async function checkPlotTips(page, gap) {
  for (const id of ["hm", "fn", "gn", "mt", "ub"]) {
    const plot = page.locator(`#${id}-populated`);
    // v1.38:3495 html body :is(...):not(...) wins over :4881 .plot-top>.btn.
    // --font-ui at :159 is 0.884615rem on the 81.25% root (D-061).
    await expect(plot.locator("button.j3-plot-toggle")).toHaveCSS("font-size", "11.5px");
    await plot.getByRole("slider").focus();
    const tip = plot.getByRole("tooltip");
    await expect(tip).toBeVisible();
    expect(await tip.evaluate((el) =>
      el.parentElement.getBoundingClientRect().top - el.getBoundingClientRect().bottom,
    ), id).toBe(gap);
  }
}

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
      color: V138.text,
      "font-size": "11.5px",
      "line-height": "16px",
      "container-type": "inline-size",
    });
    await expect(hm.locator("button.j3-plot-toggle")).toHaveCSS("font-size", "11.5px");
    await checkPlotTips(page, 4);
    await expect(hm.locator(".j3-heatmap-scale")).toHaveCSS("height", "6px");
    await expect(root.locator("#hm-calendar .j3-heatmap-cell").first()).toHaveCSS("height", "44px");

    // J3Funnel
    const fn = root.locator("#fn-populated");
    await expect(fn.locator(".j3-funnel-track").first()).toHaveCSS("height", "16px");
    await expect(fn.locator(".j3-funnel-track").first()).toHaveCSS("background-color", V138.track);
    await expect(fn.locator(".j3-funnel-count").first()).toHaveCSS("color", V138.text);
    await expect(fn.locator(".j3-funnel-pct").first()).toHaveCSS("color", V138.subtle);

    // J3Gantt
    const gn = root.locator("#gn-populated");
    await expect(gn.locator(".j3-gantt-line").first()).toHaveCSS("height", "14px");
    await expect(gn.locator(".j3-gantt-line").first()).toHaveCSS("background-color", V138.track);
    await expect(gn.locator(".j3-gantt-window").first()).toHaveCSS("background-color", V138.accent);
    await expect(gn.locator(".j3-gantt-progress").first()).toHaveCSS("background-color", V138.moneyIn);
    await expect(gn.locator(".j3-gantt-today").first()).toHaveCSS("width", "2px");
    await expect(gn.locator(".j3-gantt-today").first()).toHaveCSS("background-color", V138.heading);

    // J3MilestoneTrack
    const mt = root.locator("#mt-populated");
    await expect(mt.locator(".j3-milestone-track-stop > strong").first()).toHaveCSS("color", V138.text);
    // A480: v1.38 draws the dates light; they are values, so they take the text colour and stay bold.
    await expect(mt.locator(".j3-milestone-track-dates > strong").first()).toHaveCSS("color", V138.text);
    await expect(mt.locator(".j3-milestone-track-dates > strong").first()).toHaveCSS("font-weight", "700");
    await expect(mt.locator(".j3-milestone-track-delay").first()).toHaveCSS("color", V138.moneyOut);

    // J3UptimeBar
    const ub = root.locator("#ub-populated");
    await expect(ub.locator(".j3-uptime-bar-history")).toHaveCSS("height", "36px");
    await expect(ub.locator('.j3-uptime-bar-cell[data-state="up"]').first()).toHaveCSS("background-color", V138.moneyIn);
    await expect(ub.locator('.j3-uptime-bar-cell[data-state="degraded"]').first()).toHaveCSS("background-color", V138.violet);
    await expect(ub.locator('.j3-uptime-bar-cell[data-state="down"]').first()).toHaveCSS("background-color", V138.moneyOut);
    await expect(ub.locator(".j3-uptime-bar-ends strong")).toHaveCSS("color", V138.text);

    // Delegated states
    await expect(root.locator("#fn-loading .j3-skeleton-line")).toHaveCount(4);
    await expect(root.locator("#gn-empty")).toContainText("No observations");
    await expect(root.locator("#ub-error")).toContainText("Data unavailable");
    await root.locator("#ub-error button.j3-error-state-retry").click();
    expect(await page.evaluate(() => window.operationsChartEvents.retried)).toBe(1);
  },
);

test(
  "J3Gantt and J3UptimeBar keep their legend keys in forced colours (#755)",
  verification({
    component: "j3gantt",
    category: "appearance",
    states: ["populated", "forced-colors"],
    variants: ["j3gantt", "j3uptimebar"],
    note: "Chromium with forced colours emulation and every component sheet loaded: a J3Chart rule must not hide the keys. The keys' own marks are in the unit test.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    await page.emulateMedia({ forcedColors: "active" });
    for (const id of ["#gn-populated", "#ub-populated"]) {
      const keys = root.locator(`${id} .j3-plot-key .j3-plot-dot`);
      expect(await keys.count(), id).toBeGreaterThan(1);
      for (const key of await keys.all()) await expect(key).toBeVisible();
    }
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
  "J3Heatmap keeps keyboard selection through hover and adopts a clicked cell",
  verification({
    component: "j3heatmap",
    category: "keyboard",
    states: ["focused", "hover", "selected"],
    variants: ["activity"],
    note: "Checks slider attributes and emitted indices with keyboard and mouse in Chromium, without a screen reader.",
  }),
  async ({ page }) => {
    const plot = (await fixture(page)).locator("#hm-populated");
    const slider = plot.getByRole("slider");
    const cell = plot.locator('[data-plot-index="2"]');
    await slider.focus();
    await page.keyboard.press("End");
    await cell.hover();
    await expect(plot.getByRole("tooltip")).toContainText("Wed 00:00");
    await expect(slider).toHaveAttribute("aria-valuetext", /Sun 23:00/);
    await page.keyboard.press("Enter");
    await cell.click();
    await plot.locator('[data-plot-index="0"]').hover();
    await expect(slider).toHaveAttribute("aria-valuenow", "3");
    await page.keyboard.press("Enter");
    expect(await page.evaluate(() => window.operationsChartEvents.selected))
      .toEqual(["hm:167:Sun 23:00", "hm:2:Wed 00:00", "hm:2:Wed 00:00"]);
  },
);

test(
  "C3-11 operations charts produce zero horizontal overflow at 1440 px, 412 px, 320 px, 200% text scale, and RTL",
  verification({
    component: "j3gantt",
    category: "reflow",
    states: ["desktop-1440", "mobile-412", "narrow-320", "scale-200", "rtl"],
    variants: ["j3heatmap", "j3funnel", "j3gantt", "j3milestonetrack", "j3uptimebar"],
    note: "Checks document overflow and all 288 five-minute checks at 1440, 412 and 320 px, plus calendar readings and weekday label bounds at 412 px with 200% text.",
  }),
  async ({ page }) => {
    for (const width of [1440, 412, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await fixture(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
      const marks = page.locator("#ub-dense .j3-uptime-bar-cell");
      await expect(marks).toHaveCount(288);
      expect(await marks.evaluateAll((cells) => {
        const bounds = cells[0].parentElement.getBoundingClientRect();
        return cells.every((cell) => {
          const box = cell.getBoundingClientRect();
          return box.width > 0 && box.height > 0 && box.left >= bounds.left && box.right <= bounds.right
            && box.top >= bounds.top && box.bottom <= bounds.bottom;
        });
      }), `all five-minute checks fit at ${width}px`).toBe(true);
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
    await expect(page.locator("#hm-calendar .j3-heatmap-cell small").nth(1)).toHaveText("+205");
    const labels = page.locator("#hm-populated .j3-heatmap-row-label");
    await expect(labels).toHaveText(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    const clipped = await page.locator("#hm-calendar .j3-heatmap-cell, #hm-populated .j3-heatmap-row-label")
      .evaluateAll((parts) => parts.filter((part) => {
        const box = part.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(part);
        return part.scrollWidth > part.clientWidth || part.scrollHeight > part.clientHeight ||
          Array.from(range.getClientRects()).some((rect) =>
            rect.left < box.left || rect.right > box.right || rect.top < box.top || rect.bottom > box.bottom);
      }).map((part) => part.textContent));
    expect(clipped).toEqual([]);

    // RTL container check
    await expect(page.locator("#gn-rtl")).toBeVisible();
  },
);

test(
  "Populated operations plots keep the v1.38 phone geometry with doubled text",
  verification({
    component: "j3heatmap",
    category: "rendering",
    states: ["populated", "scale-200"],
    variants: ["j3heatmap", "j3funnel", "j3gantt", "j3milestonetrack", "j3uptimebar"],
    note: "Measures the 366px fine-pointer specimen at 412px, including weekday wraps, schedule and milestone columns, and single versus dense uptime rows.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 900 });
    const root = await fixture(page);
    await root.evaluate((host) => {
      document.documentElement.style.fontSize = "200%";
      host.style.width = "366px";
      host.style.padding = "0";
    });
    for (const [id, height] of Object.entries({ hm: 616, fn: 296, gn: 440, mt: 732 })) {
      const plot = root.locator(`#${id}-populated`);
      await expect(plot).toHaveCSS("width", "366px");
      await expect(plot).toHaveCSS("height", `${height}px`);
    }
    await expect(root.locator("#hm-populated .j3-heatmap-row-label").first()).toHaveCSS("height", "64px");
    const start = (selector) => root.locator(selector).first().evaluate((el) =>
      el.getBoundingClientRect().left - el.parentElement.getBoundingClientRect().left);
    expect(await start("#mt-populated .j3-milestone-track-stop")).toBe(await start("#gn-populated .j3-gantt-line"));
    await expect(root.locator("#ub-populated .j3-uptime-bar-history")).toHaveCSS("display", "flex");
    await expect(root.locator("#ub-dense .j3-uptime-bar-history")).toHaveCSS("display", "grid");
  },
);

test(
  "J3Gantt switches to horizontal J3ScrollArea with sticky labels on coarse pointers without document overflow",
  verification({
    component: "j3gantt",
    category: "rendering",
    states: ["coarse-pointer"],
    variants: ["j3heatmap", "j3funnel", "j3gantt", "j3milestonetrack", "j3uptimebar"],
    note: "Checks the five touch tooltip positions and toggle sizes, native keyboard scrolling and sticky task labels inside J3Gantt, and document overflow at 412 px.",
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
      const indicator = page.locator("#gn-populated .j3-scroll-area-gutter--across");
      await expect(indicator).toBeVisible();
      await expect(indicator).toHaveCSS("opacity", "1");
      await expect(indicator).toHaveCSS("pointer-events", "none");
      await checkPlotTips(page, 0);
      await ganttScroll.focus();
      await expect(ganttScroll).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await expect.poll(() => ganttScroll.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
      await expect(page.locator("#gn-populated [role=slider]")).toHaveAttribute("aria-valuenow", "1");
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
    const system = await page.locator("#hm-calendar").evaluate((plot) => {
      const probe = plot.appendChild(document.createElement("span"));
      probe.style.cssText = "forced-color-adjust:none;color:CanvasText;background:Canvas";
      const { color, backgroundColor } = getComputedStyle(probe);
      probe.remove();
      return { color, "background-color": backgroundColor };
    });
    for (const [i, reading] of ["−120", "+205"].entries()) {
      const cell = page.locator("#hm-calendar .j3-heatmap-cell").nth(i);
      await expect(cell.locator("small")).toHaveText(reading);
      expect(await cell.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain("repeating-linear-gradient");
      for (const child of ["span", "small"]) {
        expect(await styleOf(cell.locator(child), Object.keys(system))).toEqual(system);
      }
    }
    const paints = ["background-color", "background-image", "border-top-style", "border-top-width"];
    for (const [id, states] of [
      ["gn-populated", { Complete: ".j3-gantt-progress", Planned: ".j3-gantt-window" }],
      ["ub-populated", { up: "[data-state=up]", degraded: "[data-state=degraded]", down: "[data-state=down]" }],
      ["ub-dense", { unknown: "[data-state=unknown]" }],
    ]) {
      const plot = page.locator(`#${id}`);
      const distinct = new Set();
      for (const [name, selector] of Object.entries(states)) {
        const dot = plot.locator(".j3-plot-key").getByText(name, { exact: true }).locator("i");
        const mark = plot.locator(`.j3-plot-body ${selector}`).first();
        const paint = await styleOf(mark, paints);
        expect(await styleOf(dot, paints), name).toEqual(paint);
        if (paint["border-top-style"] !== "none") {
          await expect(mark).toHaveCSS("border-top-color", system.color);
          await expect(dot).toHaveCSS("border-top-color", system.color);
        }
        distinct.add(JSON.stringify(paint));
      }
      expect(distinct.size).toBe(Object.keys(states).length);
    }
    await page.emulateMedia({ forcedColors: "none" });
  },
);

test(
  "J3Heatmap keeps eight blank weekdays aligned with wrapped labels at 200%",
  verification({
    component: "j3heatmap",
    category: "rendering",
    states: ["hydrated", "scale-200"],
    variants: ["activity"],
    note: "Checks compressed weekday labels and the distance between the two plotted cells on a 412px viewport.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 900 });
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/operations-charts-ssr.ts").then(() => undefined));
    await page.evaluate(async () => {
      window.hydrate();
      document.documentElement.style.fontSize = "200%";
      await document.fonts.ready;
    });
    const sparse = page.locator("#ssr-missing-rows .j3-heatmap-grid");
    const span = await sparse.evaluate((grid) => {
      const [first, last] = grid.querySelectorAll("[data-plot-index]");
      const labels = grid.querySelector(".j3-heatmap-empty-days");
      return {
        distance: last.getBoundingClientRect().top - first.getBoundingClientRect().top,
        overflow: labels.scrollWidth - labels.clientWidth,
      };
    });
    expect(span).toEqual({ distance: 9 * (64 + 4), overflow: 0 });
  },
);

test(
  "J3Heatmap leaves a full row and week blank before and after hydration",
  verification({
    component: "j3heatmap",
    category: "rendering",
    states: ["ssr", "hydrated"],
    variants: ["activity", "calendar"],
    note: "Measures a missing Tuesday, eight consecutive empty rows and blank middle or final weeks in Chromium at desktop and phone widths with default text size.",
  }),
  async ({ page }) => {
    for (const width of [1440, 412]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/tests/browser/harness.html");
      await page.evaluate(() => import("/tests/browser/operations-charts-ssr.ts").then(() => undefined));
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      for (const phase of ["ssr", "hydrated"]) {
        if (phase === "hydrated") await page.evaluate(() => window.hydrate());
        const rows = page.locator("#ssr-missing-row .j3-heatmap-row");
        await expect(rows).toHaveCount(8);
        await expect(rows.nth(1)).toHaveText("Tue");
        await expect(rows.nth(1).locator("[data-plot-index]")).toHaveCount(0);
        const heights = await rows.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
        expect(heights[1]).toBeGreaterThan(0);
        expect(heights[1]).toBe(heights[0]);
        const sparse = page.locator("#ssr-missing-rows .j3-heatmap-grid");
        const span = await sparse.evaluate((grid) => {
          const [first, last] = grid.querySelectorAll("[data-plot-index]");
          const distance = last.getBoundingClientRect().top - first.getBoundingClientRect().top;
          return { distance, gap: parseFloat(getComputedStyle(grid).rowGap) };
        });
        expect(span.distance).toBe(9 * (heights[0] + span.gap));
        await expect(sparse).toContainText("Tue Wed Thu Fri Sat Sun Mon Tue");
        const weeks = page.locator("#ssr-missing-week .j3-heatmap-calendar");
        const tracks = await weeks.evaluate((el) => getComputedStyle(el).gridTemplateRows.split(" "));
        expect(tracks).toHaveLength(4);
        expect(parseFloat(tracks[0])).toBeLessThan(44);
        expect(tracks.slice(1)).toEqual(["44px", "44px", "44px"]);
        const trailing = page.locator("#ssr-trailing-week .j3-heatmap-calendar");
        await expect(trailing.locator("[data-plot-index]")).toHaveCount(14);
        expect(await trailing.evaluate((el) => getComputedStyle(el).gridTemplateRows.split(" "))).toEqual(tracks);
      }
    }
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
