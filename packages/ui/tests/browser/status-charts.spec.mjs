import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  black: "rgb(0, 0, 0)",
  raised: "rgb(0, 0, 0)",
  track: "rgb(36, 20, 20)",
  text: "rgb(233, 148, 153)",
  subtle: "rgb(166, 106, 110)",
  moneyLabel: "rgb(189, 120, 125)",
  heading: "rgb(244, 238, 238)",
  accent: "rgb(247, 63, 53)",
  green: "rgb(130, 217, 160)",
  gold: "rgb(242, 198, 114)",
  danger: "rgb(240, 113, 120)",
  statusDanger: "rgb(255, 172, 172)",
  redSolid: "rgb(112, 23, 19)",
  focus: "rgb(229, 57, 53)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/status-charts.ts").then(() => undefined));
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const root = page.locator("#status-charts");
  await expect(root.locator("#sb-populated")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, properties) => {
    const style = getComputedStyle(el);
    return Object.fromEntries(properties.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);

test(
  "J3StackBar, J3Gauge, and J3Latency match v1.38 final computed cascade and reduced motion (A15)",
  verification({
    component: "j3stackbar",
    category: "appearance",
    states: ["populated", "empty", "loading", "under-pace", "at-pace", "ahead-of-pace", "full-danger", "tone-ok", "tone-warn", "tone-danger", "reduced-motion"],
    variants: ["j3stackbar", "j3gauge", "j3latency"],
    note: "Chromium computed styles on J3StackBar (14 px bar on v5 raised, 4 px gaps, 3 px radius, 7 px legend dots; 1 px v5 data-rule empty hairline, tabular 0 in v5 money-label, 11/15 px subtle caption; 1-line J3Skeleton loading), J3Gauge (6 px v5 track bar, 2x12 px near-white v5 heading limit marker with 1 px canvas shadow, gold ⚠ pace warning, danger ✕ at 100%, reduced-motion transition/animation suppression), and J3Latency (J3Gauge ms + 170x66 compact sparkline). Pixel parity runs via parity/j3{stackbar,gauge,latency}.mjs.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    // J3StackBar populated
    const sbPop = root.locator("#sb-populated");
    await expect(sbPop).toHaveCSS("line-height", "20.8px");
    expect(await styleOf(sbPop.locator(".j3-stack-bar-track"), ["display", "height", "gap", "background-color", "border-top-left-radius"])).toEqual({
      display: "flex",
      height: "14px",
      gap: "4px",
      "background-color": V138.raised,
      "border-top-left-radius": "3px",
    });
    expect(await styleOf(sbPop.locator(".j3-stack-bar-dot").first(), ["width", "height", "border-top-left-radius"])).toEqual({
      width: "7px",
      height: "7px",
      "border-top-left-radius": "50%",
    });

    // J3StackBar empty
    const sbEmpty = root.locator("#sb-empty");
    expect(await styleOf(sbEmpty.locator(".j3-stack-bar-track--empty"), ["height", "background-color", "border-top-left-radius", "margin-top", "margin-bottom"])).toEqual({
      height: "1px",
      "background-color": V138.track,
      "border-top-left-radius": "0px",
      "margin-top": "6px",
      "margin-bottom": "4px",
    });
    await expect(sbEmpty.locator(".j3-stack-bar-zero")).toHaveCSS("color", V138.moneyLabel);
    await expect(sbEmpty.locator(".j3-stack-bar-zero")).toHaveCSS("font-weight", "700");
    await expect(sbEmpty.locator(".j3-stack-bar-cap")).toHaveCSS("color", V138.subtle);
    await expect(sbEmpty.locator(".j3-stack-bar-cap")).toHaveCSS("font-size", "11px");

    // J3StackBar loading
    await expect(root.locator("#sb-loading [data-j3-cmp='J3Skeleton'] .j3-skeleton-line")).toHaveCount(1);

    // J3Gauge under pace, at pace, ahead of pace, 100% danger
    const gaugeUnder = root.locator("#gauge-under");
    await expect(gaugeUnder).toHaveCSS("line-height", "19.2px");
    expect(await styleOf(gaugeUnder.locator(".j3-gauge-track"), ["height", "background-color", "border-top-left-radius"])).toEqual({
      height: "6px",
      "background-color": V138.track,
      "border-top-left-radius": "4px", // v1.38 line 650 (.j3-gauge [role=meter], 0,2,0) beats line 3993 (html body .j3-gauge-track, 0,1,2)
    });
    expect(await styleOf(gaugeUnder.locator(".j3-gauge-marker"), ["width", "height", "background-color"])).toEqual({
      width: "2px",
      height: "12px",
      "background-color": V138.heading,
    });
    await expect(gaugeUnder.locator(".j3-gauge-fill")).toHaveCSS("background-color", V138.accent);
    await expect(gaugeUnder.locator(".j3-gauge-label")).toHaveCSS("color", V138.text);
    await expect(gaugeUnder.locator(".j3-gauge-label")).toHaveCSS("font-weight", "700");
    await expect(gaugeUnder.locator(".j3-gauge-val")).toHaveCSS("color", V138.text);

    const gaugeAhead = root.locator("#gauge-ahead");
    await expect(gaugeAhead.locator(".j3-gauge-pace")).toHaveCSS("color", V138.gold);
    await expect(gaugeAhead.locator(".j3-gauge-pace")).toHaveCSS("font-weight", "700");

    const gaugeFull = root.locator("#gauge-full");
    await expect(gaugeFull.locator(".j3-gauge-fill")).toHaveCSS("background-color", V138.danger);
    await expect(gaugeFull.locator(".j3-gauge-val")).toHaveCSS("color", V138.statusDanger);
    await expect(gaugeFull.locator(".j3-gauge-val")).toHaveCSS("background-color", V138.redSolid);
    await expect(gaugeFull.locator(".j3-gauge-cap")).toHaveCSS("color", V138.statusDanger);
    await expect(gaugeFull.locator(".j3-gauge-cap")).toHaveCSS("background-color", V138.redSolid);
    await expect(gaugeFull.locator(".j3-gauge-val")).toContainText("✕");

    // Optional J3Gauge tones (ok, warn, danger) use status colours with glyphs and spoken state
    const gaugeToneOk = root.locator("#gauge-tone-ok");
    await expect(gaugeToneOk.locator(".j3-gauge-fill")).toHaveCSS("background-color", V138.green);
    await expect(gaugeToneOk.locator(".j3-gauge-val")).toHaveCSS("color", V138.green);
    await expect(gaugeToneOk.locator(".j3-gauge-val")).toContainText("✓");
    await expect(gaugeToneOk.locator('[role="meter"]')).toHaveAttribute("aria-valuetext", "38% of 100%, good");

    const gaugeToneWarn = root.locator("#gauge-tone-warn");
    await expect(gaugeToneWarn.locator(".j3-gauge-fill")).toHaveCSS("background-color", V138.gold);
    await expect(gaugeToneWarn.locator(".j3-gauge-val")).toHaveCSS("color", V138.gold);
    await expect(gaugeToneWarn.locator(".j3-gauge-val")).toContainText("⚠");
    await expect(gaugeToneWarn.locator('[role="meter"]')).toHaveAttribute("aria-valuetext", "76% of 100%, warning");

    const gaugeToneDanger = root.locator("#gauge-tone-danger");
    await expect(gaugeToneDanger.locator(".j3-gauge-fill")).toHaveCSS("background-color", V138.danger);
    await expect(gaugeToneDanger.locator(".j3-gauge-val")).toHaveCSS("color", V138.statusDanger);
    await expect(gaugeToneDanger.locator(".j3-gauge-val")).toHaveCSS("background-color", V138.redSolid);
    await expect(gaugeToneDanger.locator(".j3-gauge-cap")).toHaveCSS("color", V138.statusDanger);
    await expect(gaugeToneDanger.locator(".j3-gauge-cap")).toHaveCSS("background-color", V138.redSolid);
    await expect(gaugeToneDanger.locator(".j3-gauge-val")).toContainText("✕");
    await expect(gaugeToneDanger.locator('[role="meter"]')).toHaveAttribute("aria-valuetext", "92% of 100%, danger");

    // Reduced motion via provider and media query
    const providerReducedFill = root.locator("#gauge-reduced-motion .j3-gauge-fill");
    await expect(providerReducedFill).toHaveCSS("animation-name", "none");
    await expect(providerReducedFill).toHaveCSS("transition-property", "none");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(gaugeUnder.locator(".j3-gauge-fill")).toHaveCSS("animation-name", "none");
    await expect(gaugeUnder.locator(".j3-gauge-fill")).toHaveCSS("transition-property", "none");
    await page.emulateMedia({ reducedMotion: "no-preference" });

    // J3Latency
    const latency = root.locator("#latency-full");
    expect(await styleOf(latency, ["display", "flex-wrap", "gap"])).toEqual({
      display: "flex",
      "flex-wrap": "wrap",
      gap: "8px",
    });
    await expect(latency.locator(".j3-gauge-val")).toHaveText("148 ms");
    const sparkBox = await latency.locator('[data-j3-cmp="J3Chart"]').boundingBox();
    expect(sparkBox.width).toBe(170);
    expect(sparkBox.height).toBe(66);

    // Verify exact v1.38 resting parity dimensions in the parity holder geometries
    const parityDims = await page.evaluate(() => {
      const measure = (id, css) => {
        const el = document.getElementById(id);
        const parent = el.parentElement;
        const next = el.nextSibling;
        const holder = document.createElement("div");
        holder.style.cssText = css;
        parent.appendChild(holder);
        holder.appendChild(el);
        const rect = el.getBoundingClientRect();
        parent.insertBefore(el, next);
        holder.remove();
        return { width: rect.width, height: rect.height };
      };
      return {
        sbPop: measure("sb-populated", "position:absolute;display:grid;grid-template-columns:minmax(0,1fr);align-items:start;width:359px"),
        sbEmpty: measure("sb-empty", "position:absolute;display:grid;grid-template-columns:minmax(0,1fr);align-items:start;width:359px"),
        gaugeUnder: measure("gauge-under", "position:absolute;display:grid;grid-template-columns:minmax(0,1fr);align-items:start;width:359px"),
        latency: measure("latency-full", "position:absolute;display:flex;align-items:flex-start"),
      };
    });
    expect(parityDims.sbPop.width).toBe(359);
    expect(parityDims.sbPop.height).toBe(106.796875);
    expect(parityDims.sbEmpty).toEqual({ width: 359, height: 61.1875 });
    expect(parityDims.gaugeUnder.width).toBe(359);
    expect(parityDims.latency).toEqual({ width: 178, height: 102 });
  },
);

test(
  "J3StackBar legend buttons and J3Latency sparkline show keyboard focus rings only on :focus-visible, never after mouse press",
  verification({
    component: "j3latency",
    category: "keyboard",
    states: ["focus-visible", "rest", "selected"],
    variants: ["j3stackbar", "j3latency"],
    note: "Chromium keyboard focus ring check: Tab reaches J3StackBar legend J3Button (1 px solid v5 focus red at 2 px offset) and J3Latency sparkline slider (1 px solid v5 focus red at -2 px offset); mouse press leaves both without a focus ring; Enter emits select on J3StackBar and ArrowRight steps J3Latency sparkline readout. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const sbBtn = root.locator("#sb-populated .j3-stack-bar-legend button.j3-button").first();
    const sparkSvg = root.locator("#latency-full figure.j3-chart > svg.j3-point");

    // Mouse press: no ring
    await sbBtn.click();
    expect(await sbBtn.evaluate((el) => ({ vis: el.matches(":focus-visible"), style: getComputedStyle(el).outlineStyle }))).toEqual({
      vis: false,
      style: "none",
    });
    expect(await page.evaluate(() => window.statusChartEvents.selected)).toEqual(["Photos"]);

    // Keyboard focus via Tab from top of page: 1px solid focus red at 2px offset
    await page.evaluate(() => {
      const anchor = document.body.insertBefore(document.createElement("span"), document.body.firstChild);
      anchor.tabIndex = -1;
      anchor.focus();
      anchor.remove();
    });
    await page.keyboard.press("Tab");
    await expect(sbBtn).toBeFocused();
    expect(await styleOf(sbBtn, ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
      "outline-style": "solid",
      "outline-width": "1px",
      "outline-color": V138.focus,
      "outline-offset": "2px",
    });
    await page.keyboard.press("Enter");
    expect(await page.evaluate(() => window.statusChartEvents.selected)).toEqual(["Photos", "Photos"]);

    // Mouse press on latency sparkline: no ring
    await sparkSvg.click();
    expect(await sparkSvg.evaluate((el) => ({ vis: el.matches(":focus-visible"), style: getComputedStyle(el).outlineStyle }))).toEqual({
      vis: false,
      style: "none",
    });

    // Keyboard Tab into latency sparkline (start from last legend button)
    const lastLegendBtn = root.locator("#sb-populated .j3-stack-bar-legend button.j3-button").last();
    await lastLegendBtn.focus();
    await page.keyboard.press("Tab");
    await expect(sparkSvg).toBeFocused();
    expect(await styleOf(sparkSvg, ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
      "outline-style": "solid",
      "outline-width": "1px",
      "outline-color": V138.focus,
      "outline-offset": "-2px",
    });
    await page.keyboard.press("Home");
    await expect(root.locator("#latency-full figcaption output")).toContainText("122");
    await page.keyboard.press("ArrowRight");
    await expect(root.locator("#latency-full figcaption output")).toContainText("135");
  },
);

test(
  "a wide J3Gauge centres its bar on the label and grows only when the marker text needs it (A309, A323)",
  verification({
    component: "j3gauge",
    category: "structure",
    states: ["wide", "scale-200"],
    variants: ["marker-label"],
    note: "Chromium layout boxes on a 688 px wide row at 100% and 200% text. The wide-row state of the hosted v1.38 compare covers the pixels.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const root = await fixture(page);
    const measure = (id) => root.locator(id).evaluate((el) => {
      const box = (name) => el.querySelector(`.j3-gauge-${name}`).getBoundingClientRect();
      const [row, info, track, cap, value] = ["row", "info", "track", "mark-cap", "val"].map(box);
      const middle = (r) => r.top + r.height / 2;
      return {
        beside: track.left > info.right && track.right < value.left,
        offCentre: Math.abs(middle(track) - middle(info)),
        extra: row.height - info.height,
        gap: cap.top - track.bottom,
        cap: cap.height,
        room: row.bottom - cap.bottom,
      };
    });
    const check = async () => {
      // A short marker text fits, so the row is the label plus v1.38's 20 px.
      const short = await measure("#gauge-ahead");
      expect(short.beside).toBe(true);
      expect(short.offCentre).toBeLessThan(0.51);
      expect(short.extra).toBeCloseTo(20, 1);
      expect(short.gap).toBeCloseTo(6, 1);
      expect(short.room).toBeGreaterThanOrEqual(0);

      // A long one wraps to several lines. The row grows, the bar stays centred and the text stays inside.
      const long = await measure("#gauge-center-cap");
      expect(long.beside).toBe(true);
      expect(long.cap).toBeGreaterThan(40);
      expect(long.offCentre).toBeLessThan(0.51);
      expect(long.extra).toBeGreaterThan(21);
      expect(long.room).toBeGreaterThan(-0.51);
    };
    await check();
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    await check();
  },
);

test(
  "Zero horizontal overflow at desktop (1440), narrow (412 & 320), and 200% text scaling, plus forced-colors and axe-core contrast",
  verification({
    component: "j3gauge",
    category: "axe",
    states: ["desktop-1440", "narrow-412", "narrow-320", "scale-200", "forced-colors"],
    variants: ["j3stackbar", "j3gauge", "j3latency"],
    note: "Chromium layout checks across 1440 px, 412 px, and 320 px viewports plus 200% root font scaling (zero horizontal overflow), J3Gauge stacked bar layout at narrow width, forced-colors active system styling, and axe-core WCAG 2.1 AA automated audit. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    for (const width of [1440, 412, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `overflow at ${width}px`).toBeLessThanOrEqual(0);
    }

    // At 320 px narrow viewport, J3Gauge moves bar below label
    const gaugeBarBelow = await root.locator("#gauge-under").evaluate((el) => {
      const info = el.querySelector(".j3-gauge-info").getBoundingClientRect();
      const bar = el.querySelector(".j3-gauge-bar-col").getBoundingClientRect();
      return bar.top >= info.bottom - 1;
    });
    expect(gaugeBarBelow).toBe(true);

    // Normal resting J3StackBar legend buttons keep exact single-line 24 px height at 1440 px 100% scale (a2.8)
    await page.setViewportSize({ width: 1440, height: 900 });
    const normalLegendHeight = await root.locator("#sb-populated .j3-stack-bar-legend > .j3-button").first().evaluate((el) => el.getBoundingClientRect().height);
    expect(normalLegendHeight).toBe(24);

    // Stacked J3Gauge rows with wildly different readings ('5%' vs '9,999,999%') share aligned bar edges (a2.7)
    const stackedBarEdges = await root.locator("#gauge-stacked-mixed .j3-gauge-track").evaluateAll((tracks) =>
      tracks.map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, width: r.width };
      }),
    );
    expect(stackedBarEdges).toHaveLength(2);
    expect(Math.abs(stackedBarEdges[0].left - stackedBarEdges[1].left)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(stackedBarEdges[0].right - stackedBarEdges[1].right)).toBeLessThanOrEqual(0.5);

    // 200% text scaling at 1440 px and 412 px (a2.6, a2.8)
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "32px";
    });
    for (const width of [1440, 412]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `overflow at ${width}px 200% text`).toBeLessThanOrEqual(0);

      // Long valueText stays inside J3Gauge bounds (a2.6)
      const longValBounds = await root.locator("#gauge-long-val").evaluate((el) => {
        const g = el.getBoundingClientRect();
        const v = el.querySelector(".j3-gauge-val").getBoundingClientRect();
        return { gLeft: g.left, gRight: g.right, vLeft: v.left, vRight: v.right };
      });
      expect(longValBounds.vLeft, `long valueText left at ${width}px 200%`).toBeGreaterThanOrEqual(longValBounds.gLeft - 1);
      expect(longValBounds.vRight, `long valueText right at ${width}px 200%`).toBeLessThanOrEqual(longValBounds.gRight + 1);

      // End-aligned long markerLabel wraps inside bar and row bounds without truncation (a2.6, a4.1, A123)
      const endCapBounds = await root.locator("#gauge-end-cap").evaluate((el) => {
        const row = el.querySelector(".j3-gauge-row").getBoundingClientRect();
        const bar = el.querySelector(".j3-gauge-bar-col").getBoundingClientRect();
        const capEl = el.querySelector(".j3-gauge-mark-cap");
        const cap = capEl.getBoundingClientRect();
        const cs = getComputedStyle(capEl);
        return {
          rowTop: row.top,
          rowBottom: row.bottom,
          barLeft: bar.left,
          barRight: bar.right,
          capTop: cap.top,
          capBottom: cap.bottom,
          capLeft: cap.left,
          capRight: cap.right,
          scrollWidth: capEl.scrollWidth,
          clientWidth: capEl.clientWidth,
          overflowX: cs.overflowX,
          overflowY: cs.overflowY,
          textOverflow: cs.textOverflow,
          whiteSpace: cs.whiteSpace,
        };
      });
      expect(endCapBounds.capLeft, `end markerLabel left at ${width}px 200%`).toBeGreaterThanOrEqual(endCapBounds.barLeft - 0.5);
      expect(endCapBounds.capRight, `end markerLabel right at ${width}px 200%`).toBeLessThanOrEqual(endCapBounds.barRight + 0.5);
      expect(endCapBounds.capBottom, `end markerLabel bottom at ${width}px 200%`).toBeLessThanOrEqual(endCapBounds.rowBottom + 0.5);
      expect(endCapBounds.overflowX).toBe("visible");
      expect(endCapBounds.overflowY).toBe("visible");
      expect(endCapBounds.textOverflow).not.toBe("ellipsis");
      expect(endCapBounds.whiteSpace).toBe("normal");
      expect(endCapBounds.scrollWidth).toBeLessThanOrEqual(endCapBounds.clientWidth + 1);

      // Centered long markerLabel at marker=16, max=100 on 380 px bar wraps at word boundaries (zero mid-word breaks)
      // and stays strictly inside bar & row bounds (a4.1, a6.2, A123)
      const centerCapBounds = await root.locator("#gauge-center-cap").evaluate((el) => {
        const parent = el.parentElement;
        const next = el.nextSibling;
        const holder = document.createElement("div");
        holder.style.cssText = "position:absolute;width:380px";
        parent.appendChild(holder);
        holder.appendChild(el);
        const row = el.querySelector(".j3-gauge-row").getBoundingClientRect();
        const bar = el.querySelector(".j3-gauge-bar-col").getBoundingClientRect();
        const capEl = el.querySelector(".j3-gauge-mark-cap");
        const cap = capEl.getBoundingClientRect();
        const cs = getComputedStyle(capEl);
        const textNode = capEl.firstChild;
        const words = [];
        const re = /\S+/g;
        let match;
        while ((match = re.exec(textNode.data)) !== null) {
          const range = document.createRange();
          range.setStart(textNode, match.index);
          range.setEnd(textNode, match.index + match[0].length);
          const rects = [...range.getClientRects()].map((r) => ({ left: r.left, right: r.right }));
          words.push({ word: match[0], rects });
        }
        const res = {
          barWidth: bar.width,
          barLeft: bar.left,
          barRight: bar.right,
          rowBottom: row.bottom,
          capLeft: cap.left,
          capRight: cap.right,
          capBottom: cap.bottom,
          capHeight: cap.height,
          scrollWidth: capEl.scrollWidth,
          clientWidth: capEl.clientWidth,
          overflowX: cs.overflowX,
          overflowY: cs.overflowY,
          overflowWrap: cs.overflowWrap,
          wordBreak: cs.wordBreak,
          textOverflow: cs.textOverflow,
          whiteSpace: cs.whiteSpace,
          text: capEl.textContent,
          words,
        };
        parent.insertBefore(el, next);
        holder.remove();
        return res;
      });
      expect(centerCapBounds.barWidth).toBe(380);
      expect(centerCapBounds.capLeft, `center markerLabel left at ${width}px 200%`).toBeGreaterThanOrEqual(centerCapBounds.barLeft - 0.5);
      expect(centerCapBounds.capRight, `center markerLabel right at ${width}px 200%`).toBeLessThanOrEqual(centerCapBounds.barRight + 0.5);
      expect(centerCapBounds.capBottom, `center markerLabel bottom at ${width}px 200%`).toBeLessThanOrEqual(centerCapBounds.rowBottom + 0.5);
      expect(centerCapBounds.overflowX).toBe("visible");
      expect(centerCapBounds.overflowY).toBe("visible");
      expect(centerCapBounds.overflowWrap).toBe("normal");
      expect(centerCapBounds.wordBreak).toBe("normal");
      expect(centerCapBounds.textOverflow).not.toBe("ellipsis");
      expect(centerCapBounds.whiteSpace).toBe("normal");
      expect(centerCapBounds.scrollWidth).toBeLessThanOrEqual(centerCapBounds.clientWidth + 1);
      expect(centerCapBounds.text).toBe("Expected weekly allocation checkpoint label");
      expect(centerCapBounds.words.map((w) => w.word)).toEqual(["Expected", "weekly", "allocation", "checkpoint", "label"]);
      for (const entry of centerCapBounds.words) {
        expect(entry.rects, `word "${entry.word}" must not split mid-word at ${width}px 200%`).toHaveLength(1);
        expect(entry.rects[0].left, `word "${entry.word}" left inside bar at ${width}px 200%`).toBeGreaterThanOrEqual(centerCapBounds.barLeft - 0.5);
        expect(entry.rects[0].right, `word "${entry.word}" right inside bar at ${width}px 200%`).toBeLessThanOrEqual(centerCapBounds.barRight + 0.5);
      }

      // Narrow gauge row with centered markerLabel ("Now · day 5 of 7") clears vertically and never truncates at 200% text (a4.1, A123)
      const narrowAtBounds = await root.locator("#gauge-at").evaluate((el) => {
        const parent = el.parentElement;
        const next = el.nextSibling;
        const holder = document.createElement("div");
        holder.style.cssText = "position:absolute;width:349px";
        parent.appendChild(holder);
        holder.appendChild(el);
        const row = el.querySelector(".j3-gauge-row").getBoundingClientRect();
        const bar = el.querySelector(".j3-gauge-bar-col").getBoundingClientRect();
        const capEl = el.querySelector(".j3-gauge-mark-cap");
        const cap = capEl.getBoundingClientRect();
        const cs = getComputedStyle(capEl);
        const res = {
          barLeft: bar.left,
          barRight: bar.right,
          rowBottom: row.bottom,
          capLeft: cap.left,
          capRight: cap.right,
          capBottom: cap.bottom,
          scrollWidth: capEl.scrollWidth,
          clientWidth: capEl.clientWidth,
          overflowX: cs.overflowX,
          overflowY: cs.overflowY,
          textOverflow: cs.textOverflow,
          whiteSpace: cs.whiteSpace,
          text: capEl.textContent,
        };
        parent.insertBefore(el, next);
        holder.remove();
        return res;
      });
      expect(narrowAtBounds.capLeft, `narrow at-pace markerLabel left at ${width}px 200%`).toBeGreaterThanOrEqual(narrowAtBounds.barLeft - 0.5);
      expect(narrowAtBounds.capRight, `narrow at-pace markerLabel right at ${width}px 200%`).toBeLessThanOrEqual(narrowAtBounds.barRight + 0.5);
      expect(narrowAtBounds.capBottom, `narrow at-pace markerLabel bottom at ${width}px 200%`).toBeLessThanOrEqual(narrowAtBounds.rowBottom + 0.5);
      expect(narrowAtBounds.overflowX).toBe("visible");
      expect(narrowAtBounds.overflowY).toBe("visible");
      expect(narrowAtBounds.textOverflow).not.toBe("ellipsis");
      expect(narrowAtBounds.whiteSpace).toBe("normal");
      expect(narrowAtBounds.scrollWidth).toBeLessThanOrEqual(narrowAtBounds.clientWidth + 1);
      expect(narrowAtBounds.text).toBe("Now · day 5 of 7");
    }

    // Long legend label wraps and keeps label + value visible inside bounds at 412 px / 200% (a2.8)
    const longLegendCheck = await root.locator("#sb-long-legend").evaluate((el) => {
      const sb = el.getBoundingClientRect();
      const btn = el.querySelector(".j3-stack-bar-legend > .j3-button");
      const r = btn.getBoundingClientRect();
      return {
        sbRight: sb.right,
        btnRight: r.right,
        btnHeight: r.height,
        scrollWidth: btn.scrollWidth,
        clientWidth: btn.clientWidth,
        text: btn.textContent,
      };
    });
    expect(longLegendCheck.btnRight).toBeLessThanOrEqual(longLegendCheck.sbRight + 1);
    expect(longLegendCheck.scrollWidth).toBeLessThanOrEqual(longLegendCheck.clientWidth + 1);
    expect(longLegendCheck.btnHeight).toBeGreaterThan(26);
    expect(longLegendCheck.text).toContain("Enterprise compliance archive storage bucket snapshots");
    expect(longLegendCheck.text).toContain("48");

    await page.evaluate(() => {
      document.documentElement.style.fontSize = "";
    });
    await page.setViewportSize({ width: 1440, height: 900 });

    // RTL J3Gauge (dir="rtl", marker=70, markerLabel="Limit"): marker and caption stay inside bar bounds
    // and align at 70% from the right edge (a6.3)
    const rtlBounds = await root.locator("#gauge-rtl").evaluate((el) => {
      const bar = el.querySelector(".j3-gauge-bar-col").getBoundingClientRect();
      const marker = el.querySelector(".j3-gauge-marker").getBoundingClientRect();
      const cap = el.querySelector(".j3-gauge-mark-cap").getBoundingClientRect();
      return {
        barLeft: bar.left,
        barRight: bar.right,
        barWidth: bar.width,
        markerLeft: marker.left,
        markerRight: marker.right,
        markerCenter: (marker.left + marker.right) / 2,
        capLeft: cap.left,
        capRight: cap.right,
        capCenter: (cap.left + cap.right) / 2,
      };
    });
    const expectedRtlX = rtlBounds.barRight - 0.7 * rtlBounds.barWidth;
    expect(rtlBounds.markerLeft).toBeGreaterThanOrEqual(rtlBounds.barLeft - 1);
    expect(rtlBounds.markerRight).toBeLessThanOrEqual(rtlBounds.barRight + 1);
    expect(Math.abs(rtlBounds.markerCenter - expectedRtlX)).toBeLessThanOrEqual(1);
    expect(rtlBounds.capLeft).toBeGreaterThanOrEqual(rtlBounds.barLeft - 0.5);
    expect(rtlBounds.capRight).toBeLessThanOrEqual(rtlBounds.barRight + 0.5);
    expect(Math.abs(rtlBounds.capCenter - expectedRtlX)).toBeLessThanOrEqual(1);

    // Forced colors active (a2.9, a2.10)
    await page.emulateMedia({ forcedColors: "active" });
    await expect(root.locator("#sb-populated .j3-stack-bar-track")).toHaveCSS("border-top-width", "1px");
    await expect(root.locator("#gauge-under .j3-gauge-track")).toHaveCSS("border-top-width", "1px");

    const forcedStackBar = await root.locator("#sb-populated").evaluate((el) => {
      const segs = [...el.querySelectorAll(".j3-stack-bar-seg")].map((n) => {
        const s = getComputedStyle(n);
        return { series: n.getAttribute("data-series"), bg: s.backgroundColor, img: s.backgroundImage };
      });
      const dots = [...el.querySelectorAll(".j3-stack-bar-dot")].map((n) => {
        const s = getComputedStyle(n);
        return { series: n.getAttribute("data-series"), bg: s.backgroundColor, img: s.backgroundImage };
      });
      return { segs, dots };
    });
    expect(forcedStackBar.segs[0].bg).not.toBe(V138.accent);
    expect(forcedStackBar.dots[0].bg).toBe(forcedStackBar.segs[0].bg);
    for (const idx of [1, 2, 3]) {
      expect(forcedStackBar.segs[idx].img).toContain("repeating-linear-gradient");
      expect(forcedStackBar.dots[idx].img).toBe(forcedStackBar.segs[idx].img);
    }

    const forcedGaugeFills = await root.evaluate(() => {
      const under = getComputedStyle(document.querySelector("#gauge-under .j3-gauge-fill")).backgroundColor;
      const full = getComputedStyle(document.querySelector("#gauge-full .j3-gauge-fill")).backgroundColor;
      const ok = getComputedStyle(document.querySelector("#gauge-tone-ok .j3-gauge-fill")).backgroundColor;
      const warn = getComputedStyle(document.querySelector("#gauge-tone-warn .j3-gauge-fill")).backgroundColor;
      const danger = getComputedStyle(document.querySelector("#gauge-tone-danger .j3-gauge-fill")).backgroundColor;
      return { under, full, ok, warn, danger };
    });
    expect(forcedGaugeFills.under).not.toBe(V138.accent);
    expect(forcedGaugeFills.full).not.toBe(V138.danger);
    expect(forcedGaugeFills.full).toBe(forcedGaugeFills.under);
    expect(forcedGaugeFills.ok).not.toBe(V138.green);
    expect(forcedGaugeFills.ok).toBe(forcedGaugeFills.under);
    expect(forcedGaugeFills.warn).not.toBe(V138.gold);
    expect(forcedGaugeFills.warn).toBe(forcedGaugeFills.under);
    expect(forcedGaugeFills.danger).not.toBe(V138.danger);
    expect(forcedGaugeFills.danger).toBe(forcedGaugeFills.under);

    await page.emulateMedia({ forcedColors: "none" });

    // Axe-core accessibility & contrast audit
    const results = await new AxeBuilder({ page }).include("#status-charts").analyze();
    expect(results.violations).toEqual([]);
  },
);

test(
  "SSR renders and hydrates J3StackBar, J3Gauge, and J3Latency with zero mismatch warnings",
  verification({
    component: "j3stackbar",
    category: "rendering",
    states: ["ssr", "hydrated"],
    variants: ["j3stackbar", "j3gauge", "j3latency"],
    note: "Chromium real SSR via @vue/server-renderer renderToString followed by client hydration with zero console warnings or errors.",
  }),
  async ({ page }) => {
    const warnings = [];
    const errors = [];
    page.on("console", (msg) => {
      if (msg.type() === "warning") warnings.push(msg.text());
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(String(err)));

    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/status-charts-ssr.ts").then(() => undefined));
    const ssrHtml = await page.evaluate(() => window.ssrHtml);
    expect(ssrHtml).toContain('data-j3-cmp="J3StackBar"');
    expect(ssrHtml).toContain('data-j3-cmp="J3Gauge"');
    expect(ssrHtml).toContain('data-j3-cmp="J3Latency"');

    await page.evaluate(() => window.hydrate());
    await expect(page.locator("#ssr-sb-populated")).toBeVisible();
    await expect(page.locator("#ssr-gauge-ahead .j3-gauge-pace")).toBeVisible();
    await expect(page.locator("#ssr-latency .j3-gauge-val")).toHaveText("148 ms");
    expect(await page.evaluate(() => window.ssrHydrated)).toBe(true);
    expect(warnings).toEqual([]);
    expect(errors).toEqual([]);
  },
);
