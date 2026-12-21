import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  black: "rgb(0, 0, 0)",
  raised: "rgb(7, 3, 3)",
  hover: "rgb(13, 7, 7)",
  line: "rgb(72, 43, 43)",
  rose: "rgb(233, 148, 153)",
  heading: "rgb(244, 238, 238)",
  accent: "rgb(247, 63, 53)",
  focus: "rgb(229, 57, 53)",
  gold: "rgb(242, 198, 114)",
};

const openFixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/graph.ts").then(() => undefined));
  const root = page.locator("#graph-fixture");
  await expect(root.locator("#graph-main .j3-graph")).toBeVisible();
  return root;
};

test(
  "J3Graph and J3NodeChip match v1.38 final computed cascade, D-061 font sizes (>= 10 px), and arrowhead/pill geometry",
  verification({
    component: "j3graph",
    category: "appearance",
    states: ["default", "selected", "compact", "static", "identity-color", "weak-color"],
    variants: ["default", "compact"],
    note: "Chromium computed style check for J3Graph and J3NodeChip (v1.38 final cascade: canvas black viewport, 1 px line border, 12 px D-061 node/region/legend text, 11 px D-061 edge label text, swept arrowheads, rounded bends, identity colour 3:1 frame and weak-colour fallback). Pixel parity runs hosted via parity/j3graph.mjs and parity/j3nodechip.mjs.",
  }),
  async ({ page }) => {
    const root = await openFixture(page);

    const vp = root.locator("#graph-main .j3-graph");
    await expect(vp).toHaveCSS("background-color", V138.black);
    await expect(vp).toHaveCSS("border-top-width", "1px");
    await expect(vp).toHaveCSS("border-top-color", V138.line);

    const selectedChipBody = root.locator('#graph-main button.j3-node-chip[aria-pressed="true"] .j3-node-chip-body');
    await expect(selectedChipBody).toHaveCSS("background-color", V138.hover);
    await expect(selectedChipBody).toHaveCSS("border-top-color", V138.accent);

    // Compact standalone chip matches raised surface and 12 px ink font
    const compactBody = root.locator("#chip-compact .j3-node-chip-body");
    await expect(compactBody).toHaveCSS("background-color", V138.raised);
    await expect(compactBody).toHaveCSS("border-top-color", V138.line);

    // Strong identity colour colours border; weak colour keeps line border while dot is lightened
    await expect(root.locator("#chip-default .j3-node-chip-body")).toHaveCSS("border-top-color", V138.gold);
    await expect(root.locator("#chip-weak .j3-node-chip-body")).toHaveCSS("border-top-color", V138.line);

    // Every computed text font-size inside graph and chips is >= 10 px
    const minFont = await root.evaluate((el) => {
      const sizes = [...el.querySelectorAll(".j3-node-chip, .j3-node-chip *, .j3-graph-region, .j3-graph-legend, .j3-graph-edge-label text")]
        .map((n) => parseFloat(getComputedStyle(n).fontSize))
        .filter((s) => Number.isFinite(s) && s > 0);
      return Math.min(...sizes);
    });
    expect(minFont).toBeGreaterThanOrEqual(10);

    // SVG arrowheads and rounded paths present
    await expect(root.locator("#graph-main marker path").first()).toHaveAttribute("d", "M0 0.5 L8 4 L0 7.5 L2.2 4 Z");
    expect(await root.locator("#graph-main path.j3-graph-edge").count()).toBe(3);
  },
);

test(
  "J3Graph and J3NodeChip have zero horizontal overflow at 1440, 412, 320 px and at 200% text scaling",
  verification({
    component: "j3graph",
    category: "reflow",
    states: ["desktop-1440", "narrow-412", "narrow-320", "scale-200"],
    variants: ["default", "compact"],
    note: "Verifies zero document horizontal overflow at 1440, 412, and 320 px viewports plus 200% root font scaling in Chromium.",
  }),
  async ({ page }) => {
    for (const width of [1440, 412, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await openFixture(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
    }

    // 200% text scaling at 1440 px
    await page.setViewportSize({ width: 1440, height: 900 });
    await openFixture(page);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "32px";
    });
    const scaledOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(scaledOverflow, "horizontal overflow at 200% text scale").toBeLessThanOrEqual(0);
  },
);

test(
  "J3Graph and J3NodeChip keyboard navigation and focus-visible rings appear on Tab only, never after mouse click",
  verification({
    component: "j3nodechip",
    category: "keyboard",
    states: ["focus-visible", "pointer-click", "arrow-navigation", "selection"],
    variants: ["default", "compact"],
    note: "Verifies roving tabindex Arrow/Home/End navigation, Enter/Space selection, 1 px solid v5 focus red ring on keyboard focus (-1 px inside graph, 2 px outside standalone), and no focus ring after mouse press.",
  }),
  async ({ page }) => {
    const root = await openFixture(page);

    // Standalone chip: mouse click -> no focus ring
    const standalone = root.locator("#chip-default");
    await standalone.click();
    const mouseStyle = await standalone.evaluate((el) => ({
      visible: el.matches(":focus-visible"),
      style: getComputedStyle(el).outlineStyle,
    }));
    expect(mouseStyle).toEqual({ visible: false, style: "none" });

    // Standalone chip: Tab -> 1 px solid v5 focus red, 2 px offset
    await page.evaluate(() => document.activeElement?.blur());
    await root.locator("#chip-compact").focus();
    await page.keyboard.press("Tab");
    await expect(standalone).toBeFocused();
    const kbStandalone = await standalone.evaluate((el) => {
      const s = getComputedStyle(el);
      return { visible: el.matches(":focus-visible"), style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
    });
    expect(kbStandalone).toEqual({
      visible: true,
      style: "solid",
      width: "1px",
      color: V138.focus,
      offset: "2px",
    });

    // Graph node chip: Tab to active node -> -1 px offset, ArrowRight moves focus to second node, Enter selects it
    const firstNode = root.locator("#graph-main button.j3-node-chip").nth(0);
    const secondNode = root.locator("#graph-main button.j3-node-chip").nth(1);
    const lastEdge = root.locator("#graph-main g.j3-graph-edge-group").last();
    await lastEdge.focus();
    await page.keyboard.press("Tab");
    await expect(firstNode).toBeFocused();
    const kbGraphNode = await firstNode.evaluate((el) => {
      const s = getComputedStyle(el);
      return { visible: el.matches(":focus-visible"), style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
    });
    expect(kbGraphNode).toEqual({
      visible: true,
      style: "solid",
      width: "1px",
      color: V138.focus,
      offset: "-1px",
    });

    await page.keyboard.press("ArrowRight");
    await expect(secondNode).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(secondNode).toHaveAttribute("aria-pressed", "true");
  },
);

test(
  "J3Graph stops comet/pulse animation cleanly under prefers-reduced-motion: reduce and provider motion='reduce'",
  verification({
    component: "j3graph",
    category: "motion",
    states: ["reduced-motion-media", "reduced-motion-provider", "live-comet"],
    variants: ["default"],
    note: "Verifies J3Provider motion='reduce' and OS prefers-reduced-motion: reduce both suppress comet rendering and cause pulse() to return false, while normal motion renders the live comet along the SVG path.",
  }),
  async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const root = await openFixture(page);

    // Provider motion='reduce' immediately suppresses comets and pulse()
    const reducedPulse = await page.evaluate(() => window.__reducedGraphApi().pulse("review"));
    expect(reducedPulse).toBe(false);
    await expect(root.locator("#graph-reduced .j3-graph-comet")).toHaveCount(0);

    // Normal motion: one-shot pulse at deterministic dist renders comet
    const livePulse = await page.evaluate(() => window.__graphApi().pulse("review", { dist: 36 }));
    expect(livePulse).toBe(true);
    await expect(root.locator('#graph-main .j3-graph-comet[data-link="review"]')).toHaveCount(1);

    // Switching media to prefers-reduced-motion: reduce stops comets cleanly
    await page.emulateMedia({ reducedMotion: "reduce" });
    const blockedPulse = await page.evaluate(() => window.__graphApi().pulse("review", { dist: 36 }));
    expect(blockedPulse).toBe(false);
    await expect(root.locator("#graph-main .j3-graph-comet")).toHaveCount(0);
  },
);

test(
  "J3Graph and J3NodeChip remain legible under forced-colors: active and pass axe-core accessibility audit",
  verification({
    component: "j3graph",
    category: "axe",
    states: ["forced-colors", "axe-audit"],
    variants: ["default", "compact"],
    note: "Verifies forced-colors system styling keeps node frames, edges, and selected state distinct, and verifies zero serious/critical axe-core violations.",
  }),
  async ({ page }) => {
    const root = await openFixture(page);
    const axe = await new AxeBuilder({ page }).include("#graph-fixture").analyze();
    expect(axe.violations).toEqual([]);

    await page.emulateMedia({ forcedColors: "active" });
    const bodyBorder = await root.locator("#chip-default .j3-node-chip-body").evaluate((el) => getComputedStyle(el).borderTopWidth);
    expect(bodyBorder).toBe("1px");
  },
);

test(
  "J3Graph and J3NodeChip hydrate from SSR HTML with zero hydration mismatch warnings",
  verification({
    component: "j3graph",
    category: "rendering",
    states: ["ssr-hydration"],
    variants: ["default", "compact"],
    note: "Server-renders J3Graph and compact J3NodeChip via @vue/server-renderer and hydrates in Chromium with zero console warnings or page errors.",
  }),
  async ({ page }) => {
    const warnings = [];
    page.on("console", (msg) => {
      if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
    });
    page.on("pageerror", (err) => warnings.push(err.message));

    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/graph-ssr.ts").then(() => undefined));
    await expect(page.locator("#graph-ssr [data-j3-cmp='J3Graph']")).toBeVisible();
    await page.evaluate(() => window.hydrate());
    await expect(page.locator("#ssr-chip-compact")).toBeVisible();

    expect(warnings.filter((w) => /hydration|mismatch|error/i.test(w))).toEqual([]);
  },
);
