import path from "node:path";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { createServer } from "vite";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const V138 = {
  black: "rgb(0, 0, 0)",
  raised: "rgb(0, 0, 0)",
  hover: "rgb(13, 7, 7)",
  selected: "rgb(20, 8, 8)",
  line: "rgb(72, 43, 43)",
  rose: "rgb(233, 148, 153)",
  heading: "rgb(244, 238, 238)",
  accent: "rgb(247, 63, 53)",
  focus: "rgb(229, 57, 53)",
  green: "rgb(130, 217, 160)",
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
    await expect(vp).toHaveCSS("border-top-width", "0px");
    await expect(vp).toHaveCSS("border-top-style", "none");

    const region = root.locator("#graph-main .j3-graph-region").first();
    await expect(region).toHaveCSS("border-top-width", "1px");
    await expect(region).toHaveCSS("border-top-color", V138.line);

    // A group's own colour paints its frame and its label in a compact graph too.
    const colouredRegion = root.locator("#graph-static .j3-graph-region");
    await expect(colouredRegion).toHaveCSS("border-top-color", V138.green);
    await expect(colouredRegion.locator("span")).toHaveCSS("color", V138.green);

    const selectedChipBody = root.locator('#graph-main button.j3-node-chip[aria-pressed="true"] .j3-node-chip-body');
    await expect(selectedChipBody).toHaveCSS("background-color", V138.hover);
    await expect(selectedChipBody).toHaveCSS("border-top-color", V138.accent);

    // Compact standalone chip matches raised surface and 12 px ink font
    const compactBody = root.locator("#chip-compact .j3-node-chip-body");
    await expect(compactBody).toHaveCSS("background-color", V138.raised);
    await expect(compactBody).toHaveCSS("border-top-color", V138.line);

    // Quiet resting border; identity colour paints the role icon (weak colour lightened >= 3:1 on black)
    await expect(root.locator("#chip-default .j3-node-chip-body")).toHaveCSS("border-top-color", V138.line);
    await expect(root.locator("#chip-default .j3-node-chip-glyph")).toHaveCSS("color", V138.green);
    await expect(root.locator("#chip-weak .j3-node-chip-body")).toHaveCSS("border-top-color", V138.line);

    // A120 edge-hot paint highlights all endpoints with selected fill (#140808, matching v1.38 foundations.css:1304 !important background),
    // while keeping v1.38 foundations.css:1309 accent border on selected [aria-pressed="true"] and heading border on unselected endpoints.
    const firstEdgeMain = root.locator("#graph-main g.j3-graph-edge-group").first();
    const unselectedEndpointBody = root.locator("#graph-main button.j3-node-chip").nth(1).locator(".j3-node-chip-body");
    await firstEdgeMain.focus();
    await expect(selectedChipBody).toHaveCSS("background-color", V138.selected);
    await expect(selectedChipBody).toHaveCSS("border-top-color", V138.accent);
    await expect(unselectedEndpointBody).toHaveCSS("background-color", V138.selected);
    await expect(unselectedEndpointBody).toHaveCSS("border-top-color", V138.heading);

    const staticEdge = root.locator("#graph-static g.j3-graph-edge-group").first();
    const identityBody = root.locator("#graph-static button.j3-node-chip").first().locator(".j3-node-chip-body");
    await expect(identityBody).toHaveCSS("border-top-color", V138.line);
    await expect(root.locator("#graph-static button.j3-node-chip").first().locator(".j3-node-chip-glyph")).toHaveCSS("color", V138.accent);
    await staticEdge.focus();
    await expect(identityBody).toHaveCSS("background-color", V138.selected);
    await expect(identityBody).toHaveCSS("border-top-color", V138.heading);

    // Compact chip inside graph measures clipped inner meta child for tooltip while keeping full aria-label
    const staticFirstChip = root.locator("#graph-static button.j3-node-chip").first();
    const compactTipText = await staticFirstChip.locator('[role="tooltip"]').textContent();
    expect(compactTipText).toContain("very-long-unbroken-clipped-metadata-segment-for-tooltip-check");
    const compactAriaLabel = await staticFirstChip.getAttribute("aria-label");
    expect(compactAriaLabel).toContain("Director");
    expect(compactAriaLabel).toContain("very-long-unbroken-clipped-metadata-segment-for-tooltip-check");

    // A legend with line keys has v1.38's 1.5 line height, like the control row; one with state chips only keeps its 16 px row.
    const lineLegend = await root.locator("#graph-static .j3-graph-legend").evaluate((el) => {
      const { fontSize, lineHeight } = getComputedStyle(el);
      return { ratio: parseFloat(lineHeight) / parseFloat(fontSize), height: el.getBoundingClientRect().height, line: parseFloat(lineHeight) };
    });
    expect(lineLegend.ratio).toBeCloseTo(1.5, 2);
    expect(lineLegend.height).toBeCloseTo(lineLegend.line, 1);
    const chipLegend = await root.locator("#graph-main .j3-graph-legend").evaluate((el) => el.getBoundingClientRect().height);
    expect(chipLegend).toBeCloseTo(16, 1);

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

    // 200% text scaling at 1440 px and 412 px: standalone compact chips (including long unbroken metadata/time/counts) fit cleanly
    for (const width of [1440, 412]) {
      await page.setViewportSize({ width, height: 900 });
      await openFixture(page);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "32px";
      });
      const scaledOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(scaledOverflow, `horizontal overflow at ${width}px 200% text scale`).toBeLessThanOrEqual(0);
      for (const chipId of ["#chip-compact", "#chip-compact-long"]) {
        const box = await page.locator(chipId).evaluate((el) => {
          const r = el.getBoundingClientRect();
          const body = el.querySelector(".j3-node-chip-body");
          return {
            right: r.right,
            width: r.width,
            bodyOverflow: body ? body.scrollWidth - body.clientWidth : 0,
            vw: document.documentElement.clientWidth,
          };
        });
        expect(box.right, `${chipId} fits within ${width}px at 200%`).toBeLessThanOrEqual(box.vw + 1);
        expect(box.width, `${chipId} stays <= 320px at ${width}px 200%`).toBeLessThanOrEqual(320.5);
        expect(box.bodyOverflow, `${chipId} body has zero inner overflow at ${width}px 200%`).toBeLessThanOrEqual(1);
      }
    }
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

    // Hover + focus separation: leaving pointer while edge stays focused keeps edge hot; tab-focusing clipped edge/node reveals it
    const firstEdge = root.locator("#graph-main g.j3-graph-edge-group").first();
    await firstEdge.focus();
    await firstEdge.hover({ force: true });
    await page.mouse.move(0, 0);
    await expect(firstEdge).toHaveClass(/j3-graph-edge-group--hot/);

    // Zoom in and pan away via keyboard/API, then focus an off-screen edge and verify viewport reveals it
    await page.evaluate(() => {
      const api = window.__graphApi();
      api.zoomIn();
      api.zoomIn();
      api.zoomIn();
    });
    await lastEdge.focus();
    const edgeInView = await page.evaluate(() => {
      const vp = document.querySelector("#graph-main .j3-graph").getBoundingClientRect();
      const eg = document.querySelectorAll("#graph-main g.j3-graph-edge-group")[2].getBoundingClientRect();
      return eg.right > vp.left && eg.left < vp.right && eg.bottom > vp.top && eg.top < vp.bottom;
    });
    expect(edgeInView).toBe(true);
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
    const forcedChecks = await root.evaluate(() => {
      const defaultBody = document.querySelector("#chip-default .j3-node-chip-body");
      const selectedBody = document.querySelector('#graph-main button.j3-node-chip[aria-pressed="true"] .j3-node-chip-body');
      const edgePath = document.querySelector("#graph-main path.j3-graph-edge");
      const markerPath = document.querySelector("#graph-main marker path");
      return {
        defaultBorderWidth: getComputedStyle(defaultBody).borderTopWidth,
        defaultBorderColor: getComputedStyle(defaultBody).borderTopColor,
        selectedBorderColor: getComputedStyle(selectedBody).borderTopColor,
        edgeStroke: getComputedStyle(edgePath).stroke,
        markerFill: getComputedStyle(markerPath).fill,
      };
    });
    expect(forcedChecks.defaultBorderWidth).toBe("1px");
    expect(forcedChecks.selectedBorderColor).not.toBe(forcedChecks.defaultBorderColor);
    expect(forcedChecks.edgeStroke).not.toBe("none");
    expect(forcedChecks.markerFill).not.toBe("none");

    // Keyboard focus and edge-hot states in forced-colors use distinct system highlight colour
    await root.locator("#chip-compact").focus();
    await page.keyboard.press("Tab");
    const focusedOutline = await root.locator("#chip-default").evaluate((el) => ({
      style: getComputedStyle(el).outlineStyle,
      color: getComputedStyle(el).outlineColor,
    }));
    expect(focusedOutline.style).toBe("solid");
    expect(focusedOutline.color).toBe(forcedChecks.selectedBorderColor);

    await root.locator("#graph-main g.j3-graph-edge-group").first().focus();
    await expect(root.locator("#graph-main path.j3-graph-edge").first()).toHaveCSS("stroke", forcedChecks.selectedBorderColor);
    await expect(
      root.locator("#graph-main button.j3-node-chip.j3-node-chip--edge-hot .j3-node-chip-body").first(),
    ).toHaveCSS("border-top-color", forcedChecks.selectedBorderColor);
  },
);

test(
  "J3Graph and J3NodeChip hydrate from real Node-rendered SSR HTML with zero mismatch warnings under reduced-motion and post-mount CSS var lightening",
  verification({
    component: "j3graph",
    category: "rendering",
    states: ["ssr-hydration", "reduced-motion-hydration"],
    variants: ["default", "compact"],
    note: "Renders J3Graph (with a pulse: true link) and compact J3NodeChip in Node (no window/document/matchMedia, zero dist/ dependency via Vite ssrLoadModule), injects the exact server HTML into a reduced-motion Chromium client with dark :root and locally scoped CSS custom properties, and hydrates with zero warnings.",
  }),
  async ({ page }) => {
    // True server-side render in Node.js (window/document/matchMedia absent; loaded directly from src/ via Vite SSR)
    const vite = await createServer({
      configFile: path.join(pkgRoot, "vite.browser.config.ts"),
      server: { middlewareMode: true, hmr: false },
      appType: "custom",
      logLevel: "error",
    });
    let serverHtml;
    try {
      const { renderGraphSsr } = await vite.ssrLoadModule("/tests/browser/graph-ssr-tree.ts");
      serverHtml = await renderGraphSsr();
    } finally {
      await vite.close();
    }
    expect(serverHtml).toContain('stroke="var(--color-v5-edge)"');

    const warnings = [];
    page.on("console", (msg) => {
      if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
    });
    page.on("pageerror", (err) => warnings.push(err.message));

    // Hydrate into a prefers-reduced-motion: reduce client (a4.4): first client render must match Node SSR, then post-mount switches live pulse edge to bright
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/tests/browser/harness.html");
    await page.evaluate((html) => {
      document.documentElement.style.setProperty("--j3-ssr-dark", "#2a0a0a");
      window.initialSsrHtml = html;
    }, serverHtml);
    await page.evaluate(() => import("/tests/browser/graph-ssr.ts").then(() => undefined));
    await expect(page.locator("#graph-ssr [data-j3-cmp='J3Graph']")).toBeVisible();
    await page.evaluate(() => window.hydrate());
    await expect(page.locator("#ssr-chip-compact")).toBeVisible();

    expect(warnings.filter((w) => /hydration|mismatch|error/i.test(w))).toEqual([]);

    // Post-mount reduced-motion sync switches pulse: true edge stroke to bright and keeps zero comets
    await expect(page.locator("#graph-ssr path.j3-graph-edge").first()).toHaveAttribute("stroke", "var(--color-v5-bright)");
    await expect(page.locator("#graph-ssr .j3-graph-comet")).toHaveCount(0);

    // Post-mount CSS custom property resolution lightens both root-scoped and locally scoped dark variables
    await expect(page.locator("#ssr-chip-compact .j3-node-chip-body")).toHaveClass(/j3-node-chip-body--weak-color/);
    const regionFrame = await page.locator("#graph-ssr .j3-graph-region").first().evaluate((el) => el.style.getPropertyValue("--_j3-region-frame"));
    expect(regionFrame).toMatch(/^rgb\(/);
  },
);

test(
  "J3Graph settles at 412 px narrow width with data-j3-ready, stacked height, zero clipped overflow, and no edge crossing a node box (R07)",
  verification({
    component: "j3graph",
    category: "rendering",
    states: ["narrow-412"],
    variants: ["default"],
    note: "Verifies J3Graph reaches data-j3-ready='true' at 412 px with narrow vertical stacking, zero running animations, all node cards inside the .j3-graph viewport, and no edge crossing a node box (R07).",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 900 });
    const root = await openFixture(page);
    const graph = root.locator("#graph-main .j3-graph");
    await expect(graph).toHaveAttribute("data-j3-ready", "true");
    await page.waitForFunction(() => {
      const g = document.querySelector("#graph-main .j3-graph");
      if (!g || g.dataset.j3Ready !== "true") return false;
      return [...g.querySelectorAll(".j3-graph-plane, .j3-node-chip, .j3-graph-region, .j3-graph-edge, svg text")]
        .every((el) => !el.getAnimations().some((a) => a.playState === "running"));
    });

    const result = await graph.evaluate((g) => {
      const vr = g.getBoundingClientRect();
      const boxes = [...g.querySelectorAll(".j3-node-chip-body")].map((b) => b.getBoundingClientRect());
      const clipped = boxes.filter((b) => b.left < vr.left - 1 || b.right > vr.right + 1).length;
      const crossings = [];
      const edgeList = [...g.querySelectorAll("path.j3-graph-edge")];
      for (const edge of edgeList) {
        const len = edge.getTotalLength();
        const ctm = edge.getScreenCTM();
        if (!(len > 0) || !ctm) continue;
        for (let at = 0; at <= len; at += 2) {
          const pt = edge.getPointAtLength(at);
          const x = ctm.a * pt.x + ctm.c * pt.y + ctm.e;
          const y = ctm.b * pt.x + ctm.d * pt.y + ctm.f;
          if (boxes.some((b) => x > b.left + 1.01 && x < b.right - 1.01 && y > b.top + 1.01 && y < b.bottom - 1.01)) {
            crossings.push(edge.dataset.link ?? "");
            break;
          }
        }
      }
      return { height: g.clientHeight, nodeCount: boxes.length, edgeCount: edgeList.length, clipped, crossings };
    });

    expect(result.height).toBeGreaterThanOrEqual(3 * 184 + 76);
    expect(result.nodeCount).toBe(3);
    expect(result.edgeCount).toBe(3);
    expect(result.clipped).toBe(0);
    expect(result.crossings).toEqual([]);

    // Resizing back to desktop width still re-measures and settles (previousSignature refresh must not swallow resizes).
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect.poll(() => graph.evaluate((g) => g.clientHeight)).toBe(360);
    await expect(graph).toHaveAttribute("data-j3-ready", "true");
  },
);

test(
  "J3Graph shared trunk holds for 30 top-level cards with card-edge endpoints at 1440, 768 and 412 px and fold/open stability (#1163)",
  verification({
    component: "j3graph",
    category: "rendering",
    states: ["desktop-1440", "tablet-768", "narrow-412", "zoomed", "folded"],
    variants: ["compact"],
    note: "Verifies shared trunk routing for 30 top-level cards under one parent: <= 2 bends, zero card interior overlap, exact card-edge endpoints at 1440/768/412 px and after zoom, bright selected path, and other cards staying in place on fold/open (#1163).",
  }),
  async ({ page }) => {
    for (const width of [1440, 768, 412]) {
      await page.setViewportSize({ width, height: 900 });
      const root = await openFixture(page);
      const graph = root.locator("#graph-trunk-30 .j3-graph");
      await expect(graph).toHaveAttribute("data-j3-ready", "true");

      const checkEndpoints = async (label) => {
        const report = await graph.evaluate((g) => {
          const bodies = [...g.querySelectorAll(".j3-node-chip-body")].map((b) => b.getBoundingClientRect());
          const rootBody = bodies[0];
          const childBodies = bodies.slice(2);
          const edges = [...g.querySelectorAll("path.j3-graph-edge")];
          const badEndpoints = [];
          const badBends = [];
          for (let i = 0; i < edges.length; i += 1) {
            const edge = edges[i];
            const pts = JSON.parse(edge.dataset.pts || "[]");
            if (Math.max(0, pts.length - 2) > 2) badBends.push(edge.dataset.link);
            const len = edge.getTotalLength();
            const ctm = edge.getScreenCTM();
            if (!(len > 0) || !ctm) {
              badEndpoints.push(edge.dataset.link);
              continue;
            }
            const toScreen = (pt) => ({ x: ctm.a * pt.x + ctm.c * pt.y + ctm.e, y: ctm.b * pt.x + ctm.d * pt.y + ctm.f });
            const start = toScreen(edge.getPointAtLength(0));
            const end = toScreen(edge.getPointAtLength(len));
            const onEdge = (p, b) => {
              const onH = (Math.abs(p.y - b.top) <= 1.01 || Math.abs(p.y - b.bottom) <= 1.01) && p.x >= b.left - 1.01 && p.x <= b.right + 1.01;
              const onV = (Math.abs(p.x - b.left) <= 1.01 || Math.abs(p.x - b.right) <= 1.01) && p.y >= b.top - 1.01 && p.y <= b.bottom + 1.01;
              return onH || onV;
            };
            const targetBody = childBodies[i];
            if (!rootBody || !targetBody || !onEdge(start, rootBody) || !onEdge(end, targetBody)) {
              badEndpoints.push(edge.dataset.link);
            }
          }
          const selectedStroke = g.querySelector('path.j3-graph-edge[data-link="tl5"]')?.getAttribute("stroke");
          const restingStroke = g.querySelector('path.j3-graph-edge[data-link="tl0"]')?.getAttribute("stroke");
          return { count: edges.length, badEndpoints, badBends, selectedStroke, restingStroke };
        });
        expect(report.count, `${label} has 30 trunk edges`).toBe(30);
        expect(report.badBends, `${label} <= 2 bends`).toEqual([]);
        expect(report.badEndpoints, `${label} endpoints sit on card edges`).toEqual([]);
        expect(report.selectedStroke, `${label} selected path is bright`).toBe("var(--color-v5-bright)");
        expect(report.restingStroke, `${label} resting line is visible`).toBe("var(--color-v5-edge)");
      };

      await checkEndpoints(`width=${width} fitted`);

      // Folding and opening the parent at fitted scale keeps the other card (Concierge) in the exact same place
      await page.evaluate(() => window.__trunkGraphApi().fit());
      const anchorBefore = await graph.locator(".j3-node-chip-body").nth(1).boundingBox();
      await page.evaluate(() => window.__setTrunkFolded(true));
      await expect(graph.locator("path.j3-graph-edge")).toHaveCount(0);
      const anchorFolded = await graph.locator(".j3-node-chip-body").nth(1).boundingBox();
      expect(anchorFolded).toEqual(anchorBefore);

      await page.evaluate(() => window.__setTrunkFolded(false));
      await expect(graph.locator("path.j3-graph-edge")).toHaveCount(30);
      const anchorOpened = await graph.locator(".j3-node-chip-body").nth(1).boundingBox();
      expect(anchorOpened).toEqual(anchorBefore);

      // Zoomed in: endpoints still sit on card edges, and opening brings parent + all children into view
      await page.evaluate(() => {
        window.__trunkGraphApi().zoomIn();
        window.__trunkGraphApi().zoomIn();
      });
      await checkEndpoints(`width=${width} zoomed-in`);

      await page.evaluate(() => window.__setTrunkFolded(true));
      await expect(graph.locator("path.j3-graph-edge")).toHaveCount(0);
      await page.evaluate(() => window.__setTrunkFolded(false));
      await expect(graph.locator("path.j3-graph-edge")).toHaveCount(30);
      await expect(graph).toHaveAttribute("data-j3-ready", "true");
      await page.waitForFunction(() => {
        const g = document.querySelector("#graph-trunk-30 .j3-graph");
        if (!g || g.dataset.j3Ready !== "true") return false;
        return [...g.querySelectorAll(".j3-graph-plane, .j3-node-chip")]
          .every((el) => !el.getAnimations().some((a) => a.playState === "running"));
      });
      const outOfView = await graph.evaluate((g) => {
        const vr = g.getBoundingClientRect();
        const bodies = [...g.querySelectorAll(".j3-node-chip-body")];
        // Parent (index 0) and all 30 children (indices 2..31) must be inside the viewport
        return [bodies[0], ...bodies.slice(2)].filter((b) => {
          const r = b.getBoundingClientRect();
          return r.left < vr.left - 1.5 || r.right > vr.right + 1.5 || r.top < vr.top - 1.5 || r.bottom > vr.bottom + 1.5;
        }).length;
      });
      expect(outOfView, `width=${width} opened parent and all 30 children brought into view`).toBe(0);
    }
  },
);

test(
  "J3Graph 30-agent fleet map: top-down lead, indented worker list (+N more), phone list, shared working clock, handoff pulse, reduced motion and forced colours (#1177)",
  verification({
    component: "j3graph",
    category: "rendering",
    states: ["desktop-1440", "narrow-412", "expanded-fleet", "handoff-pulse", "reduced-motion", "forced-colors"],
    variants: ["compact"],
    note: "Verifies 30-agent top-down fleet map: opened lead on top with nothing above it, orchestrators on shared trunk with zero crossing or line behind any card, indented worker fleets capped at 3 + '+N more', quieter node cards with role icon in its colour and top-right status, shared-clock working marks, one-shot handoff pulse, phone indented list at 412 px, reduced motion, and forced colours (#1177).",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference", forcedColors: "none" });
    const root = await openFixture(page);
    const graph = root.locator("#graph-fleet-30 .j3-graph");
    await expect(graph).toHaveAttribute("data-j3-ready", "true");

    // 1. Top-down lead: nothing sits above the opened lead; 4 orchestrators in a row below it; zero edge crossing any card
    const desktopReport = await graph.evaluate((g) => {
      const topCards = [...g.querySelectorAll(".j3-graph-plane > .j3-node-chip .j3-node-chip-body")].map((b) => b.getBoundingClientRect());
      const allCards = [...g.querySelectorAll(".j3-node-chip-body")].map((b) => b.getBoundingClientRect());
      const lead = topCards[0];
      const aboveLead = allCards.filter((b) => b.top < lead.top - 1).length;
      const fleets = [...g.querySelectorAll(".j3-graph-fleet")];
      const visiblePerFleet = fleets.map((f) => f.querySelectorAll(".j3-graph-fleet-chip").length);
      const moreTexts = fleets.map((f) => f.querySelector(".j3-graph-fleet-more")?.textContent?.trim() ?? "");

      // Check zero edge crossing or running behind any card (including fleet cards)
      const edges = [...g.querySelectorAll("path.j3-graph-edge")];
      const crossings = [];
      for (const edge of edges) {
        const len = edge.getTotalLength();
        const ctm = edge.getScreenCTM();
        if (!(len > 0) || !ctm) continue;
        for (let at = 2; at <= len - 2; at += 2) {
          const pt = edge.getPointAtLength(at);
          const x = ctm.a * pt.x + ctm.c * pt.y + ctm.e;
          const y = ctm.b * pt.x + ctm.d * pt.y + ctm.f;
          if (allCards.some((b) => x > b.left + 1.01 && x < b.right - 1.01 && y > b.top + 1.01 && y < b.bottom - 1.01)) {
            crossings.push(edge.dataset.link ?? "");
            break;
          }
        }
      }

      // Check quiet resting border on lead card (accent role icon, quiet line border) and status at top right
      const leadBody = g.querySelector(".j3-graph-plane > .j3-node-chip .j3-node-chip-body");
      const leadGlyph = leadBody?.querySelector(".j3-node-chip-glyph");
      const leadStatus = leadBody?.querySelector(".j3-status");
      const leadTitle = leadBody?.querySelector("strong");
      const leadBorder = leadBody ? getComputedStyle(leadBody).borderTopColor : "";
      const leadGlyphColor = leadGlyph ? getComputedStyle(leadGlyph).color : "";
      const statusAtRight = Boolean(
        leadBody && leadStatus && leadTitle &&
        leadStatus.getBoundingClientRect().left >= leadTitle.getBoundingClientRect().right - 1 &&
        leadStatus.getBoundingClientRect().right >= leadBody.getBoundingClientRect().right - 14,
      );

      // Shared clock: every working dot animation has startTime === 0
      const workingStartTimes = [...g.querySelectorAll(".j3-status-dot")]
        .flatMap((dot) => dot.getAnimations())
        .filter((a) => a.animationName === "j3-status-working")
        .map((a) => a.startTime);

      // Nothing else moves at rest: zero comets before handoff
      const cometsAtRest = g.querySelectorAll(".j3-graph-comet").length;

      return {
        topCount: topCards.length,
        aboveLead,
        visiblePerFleet,
        moreTexts,
        crossings,
        leadBorder,
        leadGlyphColor,
        statusAtRight,
        workingCount: workingStartTimes.length,
        allSharedClock: workingStartTimes.length > 0 && workingStartTimes.every((t) => t === 0),
        cometsAtRest,
      };
    });

    expect(desktopReport.topCount).toBe(5);
    expect(desktopReport.aboveLead).toBe(0);
    expect(desktopReport.visiblePerFleet).toEqual([3, 3, 3, 3]);
    expect(desktopReport.moreTexts).toEqual(["+5 more", "+3 more", "+3 more", "+2 more"]);
    expect(desktopReport.crossings).toEqual([]);
    expect(desktopReport.leadBorder).toBe(V138.line);
    expect(desktopReport.leadGlyphColor).toBe(V138.accent);
    expect(desktopReport.statusAtRight).toBe(true);
    expect(desktopReport.allSharedClock).toBe(true);
    expect(desktopReport.cometsAtRest).toBe(0);

    // 2. Expanding "+5 more" reveals all 8 workers under the first orchestrator; fleet chips keep 36 px min-height and never get -50% FLIP transforms (a2.2, a2.3)
    const fleetMinHeight = await graph.locator(".j3-graph-fleet .j3-node-chip-body").first().evaluate((el) => getComputedStyle(el).minHeight);
    expect(fleetMinHeight).toBe("36px");
    await graph.locator('.j3-graph-fleet[data-fleet-parent="co-1177"] .j3-graph-fleet-more').click();
    await expect(graph.locator('.j3-graph-fleet[data-fleet-parent="co-1177"] .j3-graph-fleet-chip')).toHaveCount(8);
    const fleetFlipAnimations = await graph.evaluate((g) =>
      [...g.querySelectorAll(".j3-graph-fleet .j3-node-chip")].flatMap((el) => el.getAnimations()).length,
    );
    expect(fleetFlipAnimations).toBe(0);

    // 3. One-shot handoff pulse runs a short light along the line
    const pulsed = await page.evaluate(() => window.__fleetGraphApi().pulse("handoff-1177", { dist: 32 }));
    expect(pulsed).toBe(true);
    await expect(graph.locator('.j3-graph-comet[data-link="handoff-1177"]')).toHaveCount(1);

    // 4. Reduced motion stops comets and stills working marks
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await page.evaluate(() => window.__fleetGraphApi().pulse("handoff-1177", { dist: 32 }))).toBe(false);
    await expect(graph.locator(".j3-graph-comet")).toHaveCount(0);
    const reducedWorkingAnims = await graph.evaluate((g) =>
      [...g.querySelectorAll(".j3-status-dot")].flatMap((d) => d.getAnimations()).filter((a) => a.playState === "running").length,
    );
    expect(reducedWorkingAnims).toBe(0);

    // 5. Forced colours keeps borders, thin left fleet lines, and "+N more" legible
    await page.emulateMedia({ reducedMotion: "no-preference", forcedColors: "active" });
    const forcedFleet = await graph.evaluate((g) => {
      const fleet = g.querySelector(".j3-graph-fleet");
      const more = g.querySelector(".j3-graph-fleet-more");
      return {
        fleetBorderWidth: fleet ? getComputedStyle(fleet).borderLeftWidth : "",
        moreBorderWidth: more ? getComputedStyle(more).borderTopWidth : "",
      };
    });
    expect(forcedFleet.fleetBorderWidth).toBe("1px");
    expect(forcedFleet.moreBorderWidth).toBe("1px");

    // 6. Phone 412 px: the whole hierarchy is an indented list with zero horizontal overflow
    await page.emulateMedia({ forcedColors: "none" });
    await page.setViewportSize({ width: 412, height: 900 });
    await expect(graph).toHaveAttribute("data-j3-phone-list", "true");
    await expect(graph.locator(".j3-graph-phone-list")).toBeVisible();
    await expect(graph.locator("path.j3-graph-edge")).toHaveCount(0);
    const phoneReport = await page.evaluate(() => {
      const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      const g = document.querySelector("#graph-fleet-30 .j3-graph");
      const leadBranch = g?.querySelector('.j3-graph-phone-branch[data-depth="0"]');
      const leadWidth = leadBranch?.querySelector(".j3-node-chip")?.getBoundingClientRect().width ?? 0;
      const listWidth = g?.querySelector(".j3-graph-phone-list")?.getBoundingClientRect().width ?? 0;
      const orchBranches = g?.querySelectorAll('.j3-graph-phone-branch[data-depth="1"]').length ?? 0;
      return { overflow, hasLead: Boolean(leadBranch), leadWidth, listWidth, orchBranches };
    });
    expect(phoneReport.overflow).toBeLessThanOrEqual(0);
    expect(phoneReport.hasLead).toBe(true);
    expect(phoneReport.orchBranches).toBe(4);
    // Regression a2.2: phone-list cards span the full column width instead of being capped at 320 px
    expect(phoneReport.leadWidth).toBeGreaterThan(340);
    expect(Math.abs(phoneReport.listWidth - phoneReport.leadWidth)).toBeLessThanOrEqual(2);
    // Regression a2.5: pulse() returns false in phone-list mode
    expect(await page.evaluate(() => window.__fleetGraphApi().pulse("handoff-1177", { dist: 32 }))).toBe(false);
    // Regression a2.1: ArrowDown / ArrowUp navigate continuously through fleet workers and +N more buttons
    const phoneButtons = graph.locator(".j3-graph-phone-list button.j3-node-chip, .j3-graph-phone-list button.j3-graph-fleet-more");
    await phoneButtons.nth(0).focus();
    await page.keyboard.press("ArrowDown"); // orchestrator 1
    await page.keyboard.press("ArrowDown"); // worker 1 (fleet chip)
    await expect(phoneButtons.nth(2)).toBeFocused();
    await page.keyboard.press("ArrowDown"); // worker 2 (must still move from fleet chip!)
    await expect(phoneButtons.nth(3)).toBeFocused();
    await page.keyboard.press("End");
    await expect(phoneButtons.last()).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(phoneButtons.nth((await phoneButtons.count()) - 2)).toBeFocused();
  },
);

test(
  "J3Graph opens wide fixed-layout maps at readable zoom on phones with root card in view and Fit to view restores whole-map scale (#1185)",
  verification({
    component: "j3graph",
    category: "reflow",
    states: ["narrow-412", "desktop-1440", "zoomed", "fitted"],
    variants: ["compact"],
    note: "Verifies wide fixed-layout J3Graph opens at readable zoom (~80%) centered on the root card with pan enabled at 412 px, restores whole-map fit via Fit to view / F shortcut, and keeps whole-map fit on 1440 px desktop (#1185).",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 900 });
    const root = await openFixture(page);
    const graphRoot = root.locator("#graph-trunk-30");
    const graph = graphRoot.locator(".j3-graph");
    await expect(graph).toHaveAttribute("data-j3-ready", "true");

    // Wide fixed-layout map opens at readable zoom (~80%) with pan enabled and root card (Director) inside the viewport.
    const initialZoom = await page.evaluate(() => window.__trunkGraphApi().zoom);
    expect(initialZoom).toBeGreaterThanOrEqual(0.75);
    await expect(graph).toHaveClass(/j3-graph--zoomed/);
    await expect(graph).toHaveCSS("touch-action", "none");
    await expect(graphRoot.locator(".j3-graph-zoom-output")).toHaveText("80%");

    const rootInView = await graph.evaluate((g) => {
      const vr = g.getBoundingClientRect();
      const rootBody = g.querySelector(".j3-node-chip-body").getBoundingClientRect();
      return {
        inside: rootBody.left >= vr.left - 1 && rootBody.right <= vr.right + 1 && rootBody.top >= vr.top - 1 && rootBody.bottom <= vr.bottom + 1,
        width: rootBody.width,
      };
    });
    expect(rootInView.inside, "root card is completely inside the 412 px viewport").toBe(true);
    expect(rootInView.width, "root card renders at readable width (~128 px at 80%)").toBeGreaterThan(100);

    // Fit to view button zooms out to the whole map and restores pan-y page scroll at fitted scale.
    await graphRoot.getByRole("button", { name: "Fit to view" }).click();
    const fittedZoom = await page.evaluate(() => window.__trunkGraphApi().zoom);
    expect(fittedZoom).toBeLessThan(0.2);
    await expect(graph).not.toHaveClass(/j3-graph--zoomed/);
    await expect(graph).toHaveCSS("touch-action", "pan-y");

    // Resizing to wide desktop keeps whole-map fitPlane behavior (not zoomed).
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(graph).toHaveAttribute("data-j3-ready", "true");
    await expect(graph).not.toHaveClass(/j3-graph--zoomed/);
  },
);
