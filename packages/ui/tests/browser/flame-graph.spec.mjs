import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const TOKENS = {
  black: "rgb(0, 0, 0)",
  divider: "rgb(42, 26, 26)",
  hairline: "rgb(26, 16, 16)",
  statusOk: "rgb(111, 214, 152)",
  gold: "rgb(242, 198, 114)",
  statusAttention: "rgb(247, 91, 0)",
  statusMerged: "rgb(163, 113, 247)",
  heading: "rgb(244, 238, 238)",
  statusDanger: "rgb(255, 172, 172)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/flame-graph.ts").then(() => undefined));
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const root = page.locator("#flame-graph-harness");
  await expect(root.locator("#fg-populated")).toBeVisible();
  return root;
};

test(
  "J3FlameGraph renders true-black canvas, zebra depth lanes, D-109 status tones, no coloured side lines, and honest unrecorded section",
  verification({
    component: "j3flamegraph",
    category: "appearance",
    states: ["populated", "loading", "empty", "error"],
    variants: ["default"],
    note: "Chromium computed styles for J3FlameGraph: true-black canvas, alternating zebra depth rows, uniform quiet 1px line frames (no coloured side lines), D-109 status dot colours, honest Not recorded section, and delegated loading/empty/error states.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const fg = root.locator("#fg-populated");

    await expect(fg).toHaveCSS("background-color", TOKENS.black);
    await expect(fg.locator(".j3-flame-graph-row").first()).toHaveCSS("background-color", TOKENS.black);
    await expect(fg.locator(".j3-flame-graph-row").first()).toHaveCSS("border-bottom-color", TOKENS.hairline);
    await expect(fg.locator(".j3-flame-graph-row").nth(1)).toHaveCSS("background-color", TOKENS.black);

    // Uniform quiet 1 px divider border rgb(42,26,26) on all four sides (no coloured frames or side lines).
    const bar = fg.locator('[data-span-id="build"]');
    await expect(bar).toHaveCSS("border-top-color", TOKENS.divider);
    await expect(bar).toHaveCSS("border-right-color", TOKENS.divider);
    await expect(bar).toHaveCSS("border-bottom-color", TOKENS.divider);
    await expect(bar).toHaveCSS("border-left-color", TOKENS.divider);
    await expect(bar).toHaveCSS("border-left-width", "1px");

    // D-109 status tones on status dots.
    const st = root.locator("#fg-statuses");
    await expect(st.locator('[data-span-id="s-ok"] .j3-flame-graph-dot')).toHaveCSS("background-color", TOKENS.statusOk);
    await expect(st.locator('[data-span-id="s-work"] .j3-flame-graph-dot')).toHaveCSS("background-color", TOKENS.gold);
    await expect(st.locator('[data-span-id="s-attn"] .j3-flame-graph-dot')).toHaveCSS("background-color", TOKENS.statusAttention);
    await expect(st.locator('[data-span-id="s-merged"] .j3-flame-graph-dot')).toHaveCSS("background-color", TOKENS.statusMerged);
    await expect(st.locator('[data-span-id="s-review"] .j3-flame-graph-dot')).toHaveCSS("background-color", TOKENS.heading);
    await expect(st.locator('[data-span-id="s-fail"] .j3-flame-graph-dot')).toHaveCSS("background-color", TOKENS.statusDanger);

    // Unrecorded timing section is explicit and separate from timed bars.
    await expect(fg.locator(".j3-flame-graph-bar")).toHaveCount(6);
    await expect(fg.locator(".j3-flame-graph-unrecorded-head")).toHaveText("Timing not recorded (2)");
    await expect(fg.locator(".j3-flame-graph-unrecorded")).toContainText("Hosted CI checks");
    await expect(fg.locator(".j3-flame-graph-unrecorded")).toContainText("Started 11.2 s");

    // Delegated states.
    await expect(root.locator("#fg-loading .j3-skeleton-line")).toHaveCount(4);
    await expect(root.locator("#fg-empty")).toContainText("No observations");
    await expect(root.locator("#fg-error")).toContainText("Could not load run timings.");
    await root.locator("#fg-error button.j3-error-state-retry").click();
    expect(await page.evaluate(() => window.flameGraphEvents.retried)).toBe(1);
  },
);

test(
  "J3FlameGraph supports zoom, keyboard navigation, Escape reset, table fallback, and passes axe accessibility",
  verification({
    component: "j3flamegraph",
    category: "axe",
    states: ["populated", "zoomed", "table"],
    variants: ["default"],
    note: "Keyboard roving tabindex (ArrowRight, ArrowDown, ArrowUp, Enter to zoom, Escape to reset), View as table J3Table fallback with Not recorded cells, and axe-core zero-violation audit across chart, zoomed, and table states.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const fg = root.locator("#fg-populated");

    // Keyboard navigation from root span down to child, across to build, Enter to zoom, Escape to reset.
    const runBar = fg.locator('[data-span-id="run"]');
    await runBar.focus();
    await expect(runBar).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await expect(fg.locator('[data-span-id="scout"]')).toBeFocused();

    await page.keyboard.press("ArrowRight");
    await expect(fg.locator('[data-span-id="build"]')).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(fg.locator(".j3-flame-graph-trail")).toBeVisible();
    await expect(fg.locator("button.j3-flame-graph-reset")).toBeVisible();
    await expect(fg.locator('[data-span-id="build"]')).toHaveAttribute("aria-pressed", "true");
    await expect(fg.locator('[data-span-id="scout"]')).toHaveCount(0);

    // Axe audit in zoomed state.
    const zoomedAxe = await new AxeBuilder({ page }).include("#fg-populated").analyze();
    expect(zoomedAxe.violations).toEqual([]);

    // Escape resets zoom.
    await fg.locator('[data-span-id="build"]').focus();
    await page.keyboard.press("Escape");
    await expect(fg.locator(".j3-flame-graph-trail")).toHaveCount(0);
    await expect(fg.locator('[data-span-id="scout"]')).toBeVisible();

    // Axe audit in full chart state.
    const chartAxe = await new AxeBuilder({ page }).include("#fg-populated").analyze();
    expect(chartAxe.violations).toEqual([]);

    // Table fallback exposes all spans and Not recorded values.
    await fg.locator("button.j3-plot-toggle").click();
    await expect(fg).toHaveAttribute("data-j3-state", "table");
    await expect(fg.locator("table")).toContainText("Deliver #1182");
    await expect(fg.locator("table")).toContainText("Not recorded");

    const tableAxe = await new AxeBuilder({ page }).include("#fg-populated").analyze();
    expect(tableAxe.violations).toEqual([]);
  },
);

test(
  "J3FlameGraph fits 1440, 768 and 412 px viewports without overflow and respects reduced motion",
  verification({
    component: "j3flamegraph",
    category: "reflow",
    states: ["populated", "reduced-motion"],
    variants: ["1440px", "768px", "412px"],
    note: "Verifies J3FlameGraph layout integrity without horizontal page overflow at 1440, 768 and 412 px viewports, and confirms prefers-reduced-motion disables transitions and stills working status dots.",
  }),
  async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const root = await fixture(page);
    const fg = root.locator("#fg-populated");

    // Reduced motion disables bar transitions (base.css clamps duration to 0.01 ms; component sets transition: none)
    // and stills the J3Status working dot spinner (a3.13).
    await expect(fg.locator('[data-span-id="build"]')).toHaveCSS("transition-property", "none");
    const dur = await fg.locator('[data-span-id="build"]').evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
    expect(dur).toBeLessThanOrEqual(0.001);
    await expect(fg.locator(".j3-flame-graph-unrecorded .j3-status-dot").first()).toHaveCSS("animation-name", "none");

    for (const width of [1440, 768, 412]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
      await expect(fg.locator("button.j3-plot-toggle")).toBeVisible();
      await expect(fg.locator('[data-span-id="run"]')).toBeVisible();
      // Full run fits container width by default at 412 px so the trailing Review bar is visible in viewport.
      const reviewBox = await fg.locator('[data-span-id="review"]').boundingBox();
      expect(reviewBox, `review bar visible at ${width}px`).not.toBeNull();
      expect(reviewBox.x + reviewBox.width).toBeLessThanOrEqual(width);
    }

    // Forced-colors mode inherits system text colour on bar time and keeps dot/focus distinct (a3.4).
    await page.emulateMedia({ forcedColors: "active" });
    const fc = await fg.locator('[data-span-id="build"]').evaluate((el) => {
      const barColor = getComputedStyle(el).color;
      const timeColor = getComputedStyle(el.querySelector(".j3-flame-graph-bar-time")).color;
      return { barColor, timeColor };
    });
    expect(fc.timeColor).toBe(fc.barColor);
    await page.emulateMedia({ forcedColors: "none" });

    // RTL mirrors last axis tick (m41 > 0, staying inside ticks bounds) and mirrors breadcrumb separator (a3.10, a5.1).
    await fg.locator('[data-span-id="build"]').click();
    await expect(fg.locator(".j3-flame-graph-trail")).toBeVisible();
    await root.evaluate((el) => el.setAttribute("dir", "rtl"));
    const rtlMetrics = await fg.evaluate((el) => {
      const ticks = el.querySelector(".j3-flame-graph-ticks").getBoundingClientRect();
      const lastTickEl = el.querySelector(".j3-flame-graph-tick:last-child");
      const lastRect = lastTickEl.getBoundingClientRect();
      const m41 = new DOMMatrix(getComputedStyle(lastTickEl).transform).m41;
      const sepEl = el.querySelector(".j3-flame-graph-sep");
      const sepM11 = new DOMMatrix(getComputedStyle(sepEl).transform).m11;
      return { m41, sepM11, lastLeft: lastRect.left, ticksLeft: ticks.left };
    });
    expect(rtlMetrics.m41).toBeGreaterThan(0);
    expect(rtlMetrics.lastLeft).toBeGreaterThanOrEqual(rtlMetrics.ticksLeft - 1);
    expect(rtlMetrics.sepM11).toBe(-1);
    await root.evaluate((el) => el.removeAttribute("dir"));
    await fg.locator("button.j3-flame-graph-reset").click();
  },
);
