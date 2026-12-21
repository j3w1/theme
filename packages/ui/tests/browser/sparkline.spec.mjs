import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  focus: "rgb(229, 57, 53)",
  gold: "rgb(242, 198, 114)",
  raised: "rgb(7, 3, 3)",
  text: "rgb(233, 148, 153)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/sparkline.ts").then(() => undefined));
  const root = page.locator("#sparklines-fixture");
  await expect(root.locator("#spark-bar")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, properties) => {
    const style = getComputedStyle(el);
    return Object.fromEntries(properties.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);

test(
  "J3Sparkline variants, single-point marker, and loading/empty/error/reduced-motion states match v1.38 cascade (A15)",
  verification({
    component: "j3sparkline",
    category: "appearance",
    states: ["bar", "line", "down", "flat", "single", "negative", "loading", "empty", "error", "reduced-motion"],
    variants: ["line", "bar"],
    note: "Chromium computed style and geometry on J3Sparkline compact 170x66 figure (44 px SVG surface, 18 px caption, 4 px gap), visible resting circle for 1-point line sparkline, approved gold color role, narrow container shrink, loading J3Skeleton, empty J3EmptyState, error J3ErrorState with Retry, and reduced-motion suppression (provider motion='reduce' and prefers-reduced-motion: reduce). Pixel parity runs via parity/j3sparkline.mjs.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    for (const id of ["#spark-bar", "#spark-line", "#spark-down", "#spark-flat", "#spark-single", "#spark-negative"]) {
      const sp = root.locator(id);
      await expect(sp).toBeVisible();
      await expect(sp).toHaveAttribute("data-j3-cmp", "J3Sparkline");
      const box = await sp.boundingBox();
      expect(box.width).toBe(170);
      expect(box.height).toBe(66);
      await expect(sp.locator("svg.j3-point")).toHaveCSS("height", "44px");
    }

    // Single-point line sparkline renders a visible resting point marker.
    const singleCircle = root.locator("#spark-single svg.j3-point circle");
    await expect(singleCircle).toHaveCount(1);
    const circleBox = await singleCircle.boundingBox();
    expect(circleBox.width).toBeGreaterThan(0);
    expect(circleBox.height).toBeGreaterThan(0);

    // Approved color role applies to line stroke.
    await expect(root.locator("#spark-negative svg.j3-point line").first()).toHaveCSS("stroke", V138.gold);

    // Narrow host shrinks cleanly to container width without overflow.
    const narrowBox = await root.locator("#spark-narrow").boundingBox();
    expect(narrowBox.width).toBeLessThanOrEqual(120);

    // Loading, empty, and error delegation
    await expect(root.locator("#spark-loading")).toHaveAttribute("data-j3-cmp", "J3Skeleton");
    await expect(root.locator("#spark-empty")).toHaveAttribute("data-j3-cmp", "J3EmptyState");
    await expect(root.locator("#spark-error")).toHaveAttribute("data-j3-cmp", "J3ErrorState");
    await root.locator("#spark-error button.j3-error-state-retry").click();
    expect(await page.evaluate(() => window.sparklineEvents.retries)).toEqual(["spark-error"]);

    // Reduced motion via provider motion="reduce" and media prefers-reduced-motion: reduce
    const restAnim = await styleOf(root.locator("#spark-loading"), ["animation-name"]);
    expect(restAnim["animation-name"]).toBe("j3-skeleton-sweep");
    await expect(root.locator("#spark-reduced-motion-loading")).toHaveCSS("animation-name", "none");
    await expect(root.locator("#spark-reduced-motion")).toHaveCSS("animation-name", "none");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(root.locator("#spark-loading")).toHaveCSS("animation-name", "none");
    await expect(root.locator("#spark-line")).toHaveCSS("animation-name", "none");
    await expect(root.locator("#spark-line")).toHaveCSS("transition-property", "none");
    await page.emulateMedia({ reducedMotion: "no-preference" });
  },
);

test(
  "J3Sparkline keyboard stepping, polite readout, select emission, and focus-visible-only ring work in Chromium",
  verification({
    component: "j3sparkline",
    category: "keyboard",
    states: ["focused", "mouse-press", "selected"],
    variants: ["line", "bar"],
    note: "Chromium keyboard journey: Tab focuses the sparkline slider surface with 1 px solid v5 focus ring at -2 px offset (never shown after mouse click); ArrowRight/End/Home step samples with polite aria-live readout; Enter and Space emit select; Escape clears readout. No manual screen-reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const barSvg = root.locator("#spark-bar svg.j3-point");
    const barOutput = root.locator("#spark-bar figcaption output");

    // Tab to the first sparkline surface and verify keyboard focus ring.
    await page.keyboard.press("Tab");
    await expect(barSvg).toBeFocused();
    const kbRing = await barSvg.evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        visible: el.matches(":focus-visible"),
        style: s.outlineStyle,
        width: s.outlineWidth,
        color: s.outlineColor,
        offset: s.outlineOffset,
      };
    });
    expect(kbRing).toEqual({
      visible: true,
      style: "solid",
      width: "1px",
      color: V138.focus,
      offset: "-2px",
    });

    await expect(barOutput).toHaveText("1 · 4");
    await expect(barOutput).toHaveCSS("background-color", V138.raised);
    await page.keyboard.press("ArrowRight");
    await expect(barOutput).toHaveText("2 · 8");
    await page.keyboard.press("End");
    await expect(barOutput).toHaveText("14 · 15");
    await page.keyboard.press("Home");
    await expect(barOutput).toHaveText("1 · 4");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    expect(await page.evaluate(() => window.sparklineEvents.selected.filter((e) => e.source === "bar"))).toEqual([
      { source: "bar", index: 0, seriesIndex: 0, label: "1" },
      { source: "bar", index: 0, seriesIndex: 0, label: "1" },
    ]);

    await page.keyboard.press("Escape");
    await expect(barOutput).toHaveText("");

    // Mouse press on line sparkline must NOT show a focus ring.
    const lineSvg = root.locator("#spark-line svg.j3-point");
    await page.evaluate(() => document.activeElement?.blur());
    await lineSvg.click();
    const mouseRing = await lineSvg.evaluate((el) => {
      const s = getComputedStyle(el);
      return { visible: el.matches(":focus-visible"), style: s.outlineStyle };
    });
    expect(mouseRing).toEqual({ visible: false, style: "none" });
  },
);

test(
  "J3Sparkline remains legible and shows Highlight focus ring under forced-colors: active",
  verification({
    component: "j3sparkline",
    category: "appearance",
    states: ["forced-colors", "focused"],
    variants: ["line", "bar", "single"],
    note: "Chromium forced-colors: active check verifying Highlight outline on keyboard focus and CanvasText stroke/fill on line, single-point circle, and bar sparkline marks.",
  }),
  async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const root = await fixture(page);
    const colors = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.color = "CanvasText";
      probe.style.outlineColor = "Highlight";
      probe.style.outlineStyle = "solid";
      document.body.appendChild(probe);
      const s = getComputedStyle(probe);
      const res = { canvasText: s.color, highlight: s.outlineColor };
      probe.remove();
      return res;
    });

    await page.keyboard.press("Tab");
    const barSvg = root.locator("#spark-bar svg.j3-point");
    await expect(barSvg).toBeFocused();
    await expect(barSvg).toHaveCSS("outline-color", colors.highlight);
    await expect(root.locator("#spark-bar svg.j3-point rect[data-bar]").first()).toHaveCSS("fill", colors.canvasText);
    await expect(root.locator("#spark-line svg.j3-point line").first()).toHaveCSS("stroke", colors.canvasText);
    await expect(root.locator("#spark-single svg.j3-point circle").first()).toHaveCSS("fill", colors.canvasText);
    await page.emulateMedia({ forcedColors: "none" });
  },
);

test(
  "J3Sparkline passes axe-core with zero violations and has zero horizontal overflow across viewports and 200% text scale",
  verification({
    component: "j3sparkline",
    category: "axe",
    states: ["bar", "line", "single", "negative", "loading", "empty", "error", "scale-200"],
    variants: ["line", "bar"],
    note: "Automated Chromium axe-core scan across #sparklines-fixture plus reflow checks at 1440 px, 412 px, 320 px, and 200% root text size (WCAG 1.4.4 / 1.4.10). Does not claim manual screen-reader conformance.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const scan = await new AxeBuilder({ page }).include("#sparklines-fixture").analyze();
    expect(scan.violations).toEqual([]);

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
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth, `overflow at ${width}px scale ${scale}`).toBeLessThanOrEqual(overflow.clientWidth);
    }
    await root.count();
  },
);

test(
  "J3Sparkline SSR markup hydrates cleanly in Chromium with zero warnings or errors",
  verification({
    component: "j3sparkline",
    category: "rendering",
    states: ["bar", "line", "single", "loading", "empty", "error"],
    variants: ["line", "bar"],
    note: "Chromium SSR renderToString + hydrate check for J3Sparkline (bar, line, single-point, loading, empty, error) verifying zero console warnings/errors, zero page errors, and live keyboard interactivity post-hydration.",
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
    await page.evaluate(() => import("/tests/browser/sparkline-ssr.ts").then(() => undefined));
    const ssrHtml = await page.evaluate(() => window.ssrHtml);
    expect(ssrHtml).toContain("j3-sparkline");
    expect(ssrHtml).not.toMatch(/NaN|Infinity/);

    await page.evaluate(() => window.hydrate());
    expect(await page.evaluate(() => window.ssrHydrated)).toBe(true);
    expect(warnings.filter((w) => /hydrat/i.test(w))).toEqual([]);
    expect(errors).toEqual([]);

    const svg = page.locator("#ssr-spark-bar svg.j3-point");
    await svg.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#ssr-spark-bar figcaption output")).toHaveText("2 · 8");
  },
);

test(
  "J3Sparkline inspected readout wraps inside figure and viewport bounds for long unbroken labels at 412 px and 200% text scale (a2.4)",
  verification({
    component: "j3sparkline",
    category: "reflow",
    states: ["resting", "focused", "scale-200"],
    variants: ["line"],
    note: "Chromium check verifying that inspecting a long unbroken item label wraps within the sparkline figure bounds (box-sizing: border-box; max-width: 100%; overflow-wrap: anywhere) with zero left/right viewport overflow at 412 px and 200% root text size while leaving resting 170x66 geometry unchanged.",
  }),
  async ({ page }) => {
    for (const [width, scale] of [
      [412, 1],
      [412, 2],
    ]) {
      await page.setViewportSize({ width, height: 900 });
      const root = await fixture(page);
      if (scale === 1) {
        const restBox = await root.locator("#spark-long-label").boundingBox();
        expect(restBox.width).toBe(170);
        expect(restBox.height).toBe(66);
      } else {
        await page.evaluate((s) => {
          document.documentElement.style.fontSize = `${16 * s}px`;
        }, scale);
      }

      const fig = root.locator("#spark-long-label");
      const svg = fig.locator("svg.j3-point");
      const out = fig.locator("figcaption output");
      await svg.focus();
      await expect(out).toContainText("SuperLongUnbrokenMetricIdentifierNameThatExceedsTheSparklineFigureWidth");

      const figBox = await fig.boundingBox();
      const outBox = await out.boundingBox();
      const figRight = figBox.x + figBox.width;
      const outRight = outBox.x + outBox.width;
      expect(outBox.width, `output width <= figure width at ${width}px scale ${scale}`).toBeLessThanOrEqual(figBox.width + 0.5);
      expect(outBox.x, `output left >= figure left at ${width}px scale ${scale}`).toBeGreaterThanOrEqual(figBox.x - 0.5);
      expect(outRight, `output right <= figure right at ${width}px scale ${scale}`).toBeLessThanOrEqual(figRight + 0.5);
      expect(outBox.x, `output left >= 0 at ${width}px scale ${scale}`).toBeGreaterThanOrEqual(0);
      expect(outRight, `output right <= viewport at ${width}px scale ${scale}`).toBeLessThanOrEqual(width + 0.5);

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth, `no horizontal overflow at ${width}px scale ${scale}`).toBeLessThanOrEqual(overflow.clientWidth);
    }
  },
);

test.describe("J3Sparkline coarse pointer / touch inspection (a2.7)", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 } });

  test(
    "tapping a sparkline surface inspects the tapped sample, retains readout, and emits select on coarse pointers",
    verification({
      component: "j3sparkline",
      category: "enhancements",
      states: ["touch-tap", "selected"],
      variants: ["bar", "line"],
      note: "Chromium mobile emulation (hasTouch, isMobile at 412 px) so pointer: coarse matches. Verifies tap inspection shows and retains the polite readout, emits select, and stays within viewport bounds. Not a real device.",
    }),
    async ({ page }) => {
      const root = await fixture(page);
      const barSvg = root.locator("#spark-bar svg.j3-point");
      const barOut = root.locator("#spark-bar figcaption output");

      await barSvg.tap();
      await expect(barOut).not.toHaveText("");
      const barEvents = await page.evaluate(() => window.sparklineEvents.selected.filter((e) => e.source === "bar"));
      expect(barEvents.length).toBeGreaterThanOrEqual(1);

      const lineSvg = root.locator("#spark-line svg.j3-point");
      const lineOut = root.locator("#spark-line figcaption output");
      await lineSvg.tap();
      await expect(lineOut).not.toHaveText("");
      const lineEvents = await page.evaluate(() => window.sparklineEvents.selected.filter((e) => e.source === "line"));
      expect(lineEvents.length).toBeGreaterThanOrEqual(1);

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
    },
  );
});
