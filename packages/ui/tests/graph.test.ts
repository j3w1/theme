import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, {
  J3Graph,
  J3NodeChip,
  J3Provider,
  J3Status,
  type J3GraphGroup,
  type J3GraphLink,
  type J3GraphMethods,
  type J3GraphNode,
} from "../src/index";
import {
  computeGraphCoords,
  computeGraphEdges,
  computeGraphRegions,
  contrastOnBlack,
  finalStraightRun,
  isStrictlyOrthogonal,
  lightenRgbTo,
  parseSafeColorLiteral,
  resolveGraphColor,
  resolveNodeColor,
  resolvePulseKindColor,
  resolveRegionColor,
  roundedPath,
  route,
  sampleComet,
  simplify,
  validateSerializedOrthogonalPath,
} from "../src/primitives/graph";

const SAMPLE_NODES: J3GraphNode[] = [
  { id: "plan", label: "Planner", role: "Lead", model: "Opus", state: "working", time: "14:15", counts: "2 open", x: 0, y: 20 },
  { id: "review", label: "Verifier", role: "Scout", model: "Neon", state: "review", time: "14:18", counts: "4 checks", x: 330, y: 20 },
  { id: "docs", label: "Docs", role: "Designer", model: "Astra", state: "queued", time: "14:20", counts: "1 revision", x: 330, y: 226 },
];

const SAMPLE_GROUPS: J3GraphGroup[] = [
  { id: "lead", label: "Routing", nodes: ["plan"] },
  { id: "work", label: "Workspace", nodes: ["review"] },
  { id: "design", label: "Documentation", parent: "work", nodes: ["docs"] },
];

const SAMPLE_LINKS: J3GraphLink[] = [
  { id: "review", from: "plan", to: "review", label: "Review" },
  { id: "publish", from: "review", to: "docs", label: "Check" },
  { id: "draft", from: "plan", to: "docs", label: "Draft", pulse: true },
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("graph primitives: strict colour validation and contrast", () => {
  it("resolves approved v5 role keys and strict custom properties without arbitrary CSS injection", () => {
    expect(resolveGraphColor("accent")).toEqual({ css: "var(--color-v5-accent)", rgb: [247, 63, 53] });
    expect(resolveGraphColor("green")).toEqual({ css: "var(--color-v5-green)", rgb: [130, 217, 160] });
    expect(resolveGraphColor("var(--color-v5-violet)")).toEqual({ css: "var(--color-v5-violet)", rgb: [217, 166, 255] });
    expect(resolveGraphColor("var(--accent)")).toEqual({ css: "var(--color-v5-accent)", rgb: [247, 63, 53] });
    expect(resolveGraphColor("var(--j3-lane-alpha)")?.css).toBe("var(--j3-lane-alpha)");

    // Validated app identity colour literals (colour.identity-exceptions) are parsed purely in JS and canonically formatted
    expect(parseSafeColorLiteral("#f2c672")).toEqual([242, 198, 114]);
    expect(parseSafeColorLiteral("#abc")).toEqual([170, 187, 204]);
    expect(parseSafeColorLiteral("rgb(126, 227, 168)")).toEqual([126, 227, 168]);
    expect(parseSafeColorLiteral("hsl(120, 50%, 50%)")).toEqual([64, 191, 64]);
    expect(resolveGraphColor("#7ee3a8")?.css).toBe("rgb(126 227 168)");

    // Rejects arbitrary CSS injection, out-of-range values, fallback injection, url(), and unknown identifiers
    const attacks = [
      "red; position: fixed",
      "url(javascript:alert(1))",
      "expression(alert(1))",
      "var(--color-v5-accent, red)",
      "var(--evil-token)",
      "rgb(999, 0, 0)",
      "hsl(120, 150%, 50%)",
      "#gggggg",
      "rebeccapurple",
      "red\nbackground:blue",
      "#7ee3a8\n",
      "\r\naccent",
      "\"#fff\"",
      "",
    ];
    for (const attack of attacks) {
      expect(resolveGraphColor(attack), `must reject ${attack}`).toBeNull();
    }
    expect(parseSafeColorLiteral("#7ee3a8\n")).toBeNull();
    expect(parseSafeColorLiteral("\r#7ee3a8")).toBeNull();
  });

  it("enforces WCAG 3:1 node frame threshold, 3:1 weak dot lightening, 4.5:1 region label contrast, and 5-50 & 190-250 degree hue bans", () => {
    const strong = resolveNodeColor("#7ee3a8");
    expect(strong).toEqual({ css: "rgb(126 227 168)", weak: false, dotCss: undefined });

    const weak = resolveNodeColor("#3a1010");
    expect(weak?.weak).toBe(true);
    expect(weak?.dotCss).toMatch(/^rgb\(\d+ \d+ \d+\)$/);
    const dotRgb = parseSafeColorLiteral(weak!.dotCss!);
    expect(contrastOnBlack(dotRgb!)).toBeGreaterThanOrEqual(3);

    const darkRegion = resolveRegionColor("#3a1010");
    expect(darkRegion?.lightened).toBe(true);
    expect(contrastOnBlack(parseSafeColorLiteral(darkRegion!.frame)!)).toBeGreaterThanOrEqual(3);

    // Orange/peach/salmon (5-50 deg) and blue (190-250 deg) redirect to v5 rose across ALL identity paint
    for (const banned of ["#e07020", "#ffab91", "hsl(25, 80%, 55%)", "#3b82f6", "hsl(210, 80%, 60%)", "sky", "var(--color-v5-sky)"]) {
      expect(resolveGraphColor(banned)?.css, `edge/identity ${banned}`).toBe("var(--color-v5-rose)");
      expect(resolveNodeColor(banned)?.css, `node ${banned}`).toBe("var(--color-v5-rose)");
      const reg = resolveRegionColor(banned);
      expect(reg?.frame, `region frame ${banned}`).toBe("var(--color-v5-rose)");
      expect(reg?.ink, `region ink ${banned}`).toBe("var(--color-v5-rose)");
    }

    // Semantic question pulse gold remains untouched
    expect(resolvePulseKindColor("question")).toBe("var(--color-v5-gold)");
    expect(resolvePulseKindColor("error")).toBe("var(--color-v5-danger)");

    const lightened = lightenRgbTo([30, 10, 10], 4.5);
    expect(contrastOnBlack(lightened)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps CSS custom property resolution deterministic before mount and resolves against mounted host", () => {
    // Without a mounted host, --j3-* resolves lexically (matching SSR) even if documentElement defines a dark value
    document.documentElement.style.setProperty("--j3-test-dark", "#2a0a0a");
    try {
      expect(resolveNodeColor("var(--j3-test-dark)", null)).toEqual({
        css: "var(--j3-test-dark)",
        weak: false,
        dotCss: undefined,
      });
      const preMountRegion = resolveRegionColor("var(--j3-test-dark)", null);
      expect(preMountRegion?.lightened).toBe(false);
      expect(preMountRegion?.resolvedOnHost).toBe(false);

      const host = document.createElement("div");
      host.style.setProperty("--j3-test-dark", "#2a0a0a");
      document.body.appendChild(host);
      try {
        const mountedNode = resolveNodeColor("var(--j3-test-dark)", host);
        expect(mountedNode?.weak).toBe(true);
        expect(mountedNode?.dotCss).toMatch(/^rgb\(/);
        const mountedRegion = resolveRegionColor("var(--j3-test-dark)", host);
        expect(mountedRegion?.lightened).toBe(true);
        expect(mountedRegion?.resolvedOnHost).toBe(true);
      } finally {
        host.remove();
      }
    } finally {
      document.documentElement.style.removeProperty("--j3-test-dark");
    }
  });

  it("enforces 5-50 & 190-250 hue exclusions on mounted host var(--j3-...) resolving to blue or rgba(51, 120, 204, 1) (a4.5)", async () => {
    expect(parseSafeColorLiteral("rgba(51, 120, 204, 1)")).toEqual([51, 120, 204]);
    expect(parseSafeColorLiteral("rgba(51, 120, 204)")).toEqual([51, 120, 204]);
    expect(parseSafeColorLiteral("rgba(126, 227, 168, 1)")).toEqual([126, 227, 168]);

    for (const computedValue of ["blue", "rgba(51, 120, 204, 1)", "rgba(224, 112, 32, 1)"]) {
      const host = document.createElement("div");
      const getComputedStyleSpy = vi.spyOn(window, "getComputedStyle").mockReturnValue({
        getPropertyValue: (prop: string) => (prop === "--j3-id" ? computedValue : ""),
      } as CSSStyleDeclaration);

      try {
        expect(resolveGraphColor("var(--j3-id)", host)?.css, `edge ${computedValue}`).toBe("var(--color-v5-rose)");
        expect(resolveNodeColor("var(--j3-id)", host)?.css, `node ${computedValue}`).toBe("var(--color-v5-rose)");
        const region = resolveRegionColor("var(--j3-id)", host);
        expect(region?.frame, `region frame ${computedValue}`).toBe("var(--color-v5-rose)");
        expect(region?.ink, `region ink ${computedValue}`).toBe("var(--color-v5-rose)");

        const chip = mount(J3NodeChip, {
          props: { label: "Blue var node", state: "working", color: "var(--j3-id)" },
        });
        await nextTick();
        expect(chip.find(".j3-node-chip-body").attributes("style")).toContain("--_j3-node-color: var(--color-v5-rose)");
        expect(chip.find('[data-j3-cmp="J3Status"]').exists()).toBe(true);
        chip.unmount();

        const graph = mount(J3Graph, {
          props: {
            nodes: [
              { id: "a", label: "Alpha", state: "working", x: 0, y: 0, color: "var(--j3-id)" },
              { id: "b", label: "Beta", state: "ok", x: 320, y: 0 },
            ],
            groups: [{ id: "g", label: "Group", nodes: ["a"], color: "var(--j3-id)" }],
            links: [{ id: "l", from: "a", to: "b", label: "Edge", color: "var(--j3-id)" }],
            layout: "fixed",
          },
        });
        await nextTick();
        await nextTick();
        expect(graph.find(".j3-graph-region").attributes("style")).toContain("--_j3-region-frame: var(--color-v5-rose)");
        expect(graph.find(".j3-graph-region").attributes("style")).toContain("--_j3-region-ink: var(--color-v5-rose)");
        expect(graph.find("path.j3-graph-edge").attributes("stroke")).toBe("var(--color-v5-rose)");
        expect(graph.find(".j3-node-chip-body").attributes("style")).toContain("--_j3-node-color: var(--color-v5-rose)");
        graph.unmount();
      } finally {
        getComputedStyleSpy.mockRestore();
      }
    }

    // Valid non-banned rgba(--j3-id) on mounted host passes through with contrast checks intact
    const validSpy = vi.spyOn(window, "getComputedStyle").mockReturnValue({
      getPropertyValue: (prop: string) => (prop === "--j3-id" ? "rgba(126, 227, 168, 1)" : ""),
    } as CSSStyleDeclaration);
    try {
      const host = document.createElement("div");
      expect(resolveGraphColor("var(--j3-id)", host)?.css).toBe("var(--j3-id)");
      expect(resolveNodeColor("var(--j3-id)", host)).toEqual({
        css: "var(--j3-id)",
        weak: false,
        dotCss: undefined,
      });
    } finally {
      validSpy.mockRestore();
    }
  });
});

describe("graph primitives: rectilinear routing and coordinate guards", () => {
  it("routes straight, L-bend, and rounded 8 px paths cleanly and handles cycles, self-loops, and NaN coordinates", () => {
    const a = { x: 0, y: 0, w: 200, h: 60 };
    const b = { x: 320, y: 0, w: 200, h: 60 };
    const straight = route(a, b, [a, b]);
    expect(straight).toHaveLength(2);
    expect(roundedPath(straight, 8)).toBe("M200 30 L320 30");

    // Self-loop routes cleanly without crashing or zero-length NaN paths
    const loop = route(a, a, [a]);
    expect(loop.length).toBeGreaterThanOrEqual(4);
    const loopD = roundedPath(loop, 8);
    expect(loopD).toContain("Q");
    expect(loopD).not.toContain("NaN");

    // Simplifier drops non-finite points and collinear intermediates
    expect(simplify([[0, 0], [50, 0], [100, 0], [Number.NaN, 0]])).toEqual([[0, 0], [100, 0]]);

    // Extreme / NaN / negative coordinates are clamped and never produce NaN
    const guarded = computeGraphCoords({
      nodes: [
        { id: "nan", label: "NaN", x: Number.NaN, y: Number.POSITIVE_INFINITY, width: -50 },
        { id: "huge", label: "Huge", x: 9_999_999, y: -9_999_999, width: 99_999 },
      ],
      groups: [],
      nodePlacements: new Map(),
      groupPlacements: new Map(),
      dimensions: [Number.NaN, -10],
      compact: false,
      fixed: true,
      custom: false,
      narrow: false,
      coarse: false,
    });
    for (const c of guarded) {
      expect(Number.isFinite(c.x)).toBe(true);
      expect(Number.isFinite(c.y)).toBe(true);
      expect(c.w).toBeGreaterThanOrEqual(44);
      expect(c.w).toBeLessThanOrEqual(4000);
      expect(c.h).toBeGreaterThanOrEqual(24);
    }

    // Bidirectional cycle assigns distinct non-overlapping ports on shared sides
    const cyclicCoords = computeGraphCoords({
      nodes: [
        { id: "a", label: "A", x: 0, y: 0 },
        { id: "b", label: "B", x: 320, y: 0 },
      ],
      groups: [],
      nodePlacements: new Map(),
      groupPlacements: new Map(),
      dimensions: [60, 60],
      compact: false,
      fixed: true,
      custom: false,
      narrow: false,
      coarse: false,
    });
    const cyclicEdges = computeGraphEdges(
      [
        { id: "ab", from: "a", to: "b", label: "Forward" },
        { id: "ba", from: "b", to: "a", label: "Back" },
      ],
      cyclicCoords,
      [],
    );
    expect(cyclicEdges).toHaveLength(2);
    expect(cyclicEdges[0].path).not.toBe(cyclicEdges[1].path);
    expect(cyclicEdges[0].path).not.toContain("NaN");
    expect(cyclicEdges[1].path).not.toContain("NaN");
  });

  it("never produces diagonal edges on 4-target fanout port shifting (a2.3)", () => {
    const coords = computeGraphCoords({
      nodes: [
        { id: "src", label: "Src", x: 0, y: 0 },
        { id: "t0", label: "T0", x: 400, y: 0 },
        { id: "t1", label: "T1", x: 400, y: 140 },
        { id: "t2", label: "T2", x: 400, y: 290 },
        { id: "t3", label: "T3", x: 400, y: 450 },
      ],
      groups: [],
      nodePlacements: new Map(),
      groupPlacements: new Map(),
      dimensions: [60, 60, 60, 60, 60],
      compact: false,
      fixed: true,
      custom: false,
      narrow: false,
      coarse: false,
    });
    const fanout = computeGraphEdges(
      [
        { id: "e0", from: "src", to: "t0" },
        { id: "e1", from: "src", to: "t1" },
        { id: "e2", from: "src", to: "t2" },
        { id: "e3", from: "src", to: "t3" },
      ],
      coords,
      [],
    );
    expect(fanout).toHaveLength(4);
    for (const edge of fanout) {
      expect(isStrictlyOrthogonal(edge.pts), `edge ${edge.id} must be strictly orthogonal: ${edge.path}`).toBe(true);
      expect(finalStraightRun(edge.pts, 8), `edge ${edge.id} final run >= 16`).toBeGreaterThanOrEqual(16);
    }
  });

  it("enforces 12 px clearance and post-rounding >= 16 px final run on straight edges, A* bends, and self-loops (a2.4)", () => {
    // 1. Straight edge 6 px from a third frame must NOT pass straight through at y=30
    const a = { x: 0, y: 0, w: 224, h: 60 };
    const b = { x: 400, y: 0, w: 224, h: 60 };
    const thirdClose = { x: 260, y: 36, w: 100, h: 60 }; // top at y=36, 6 px from y=30
    const aroundThird = route(a, b, [a, b, thirdClose]);
    expect(aroundThird.length).toBeGreaterThan(2);
    expect(isStrictlyOrthogonal(aroundThird)).toBe(true);
    expect(finalStraightRun(aroundThird, 8)).toBeGreaterThanOrEqual(16);

    // 2. 8 px gap must NOT emit M224 30 L232 30; any emitted route has >= 16 px post-rounding final run
    const closeB = { x: 232, y: 0, w: 224, h: 60 };
    const gapRoute = route(a, closeB, [a, closeB]);
    expect(roundedPath(gapRoute, 8)).not.toBe("M224 30 L232 30");
    if (gapRoute.length) {
      expect(finalStraightRun(gapRoute, 8)).toBeGreaterThanOrEqual(16);
    }

    // 3. A* route around an obstacle must leave >= 16 px straight run after 8 px bend rounding (no 7 px stub)
    const blocker = { x: 250, y: 0, w: 100, h: 100 };
    const astarRoute = route(a, b, [a, b, blocker]);
    expect(astarRoute.length).toBeGreaterThan(2);
    expect(isStrictlyOrthogonal(astarRoute)).toBe(true);
    expect(finalStraightRun(astarRoute, 8)).toBeGreaterThanOrEqual(16);

    // 4. Self-loop avoids a card just above its node, and returns [] when completely boxed in
    const cardAbove = { x: 0, y: -70, w: 224, h: 60 }; // bottom at y=-10, blocking top loop at y=-24
    const safeLoop = route(a, a, [a, cardAbove]);
    expect(safeLoop.length).toBeGreaterThanOrEqual(4);
    expect(isStrictlyOrthogonal(safeLoop)).toBe(true);
    expect(finalStraightRun(safeLoop, 8)).toBeGreaterThanOrEqual(16);
    expect(safeLoop.every((pt) => pt[1] >= a.y)).toBe(true);

    const boxedIn = [
      a,
      { x: -100, y: -60, w: 424, h: 56 }, // top wall 4 px away
      { x: -100, y: 64, w: 424, h: 56 },  // bottom wall 4 px away
      { x: -60, y: -60, w: 56, h: 180 },  // left wall 4 px away
      { x: 228, y: -60, w: 56, h: 180 },  // right wall 4 px away
    ];
    expect(route(a, a, boxedIn)).toEqual([]);
  });

  it("routes fractional coordinates consistently around obstacles in the visibility grid (a2.5)", () => {
    const a = { x: 0.25, y: 0.25, w: 224, h: 60 };
    const b = { x: 385.25, y: 20.25, w: 224, h: 60 };
    const obstacle = { x: 255, y: 0, w: 100, h: 100 };
    const pts = route(a, b, [a, b, obstacle]);
    expect(pts.length).toBeGreaterThanOrEqual(3);
    expect(isStrictlyOrthogonal(pts)).toBe(true);
    expect(finalStraightRun(pts, 8)).toBeGreaterThanOrEqual(16);
    expect(validateSerializedOrthogonalPath(roundedPath(pts, 8), 16)).toBe(true);
  });

  it("preserves exact shared axes in roundedPath and validates rendered SVG geometry for (0.006, 0) -> (136.006, 200.006) (a4.1)", () => {
    const a = { x: 0.006, y: 0, w: 224, h: 60 };
    const b = { x: 136.006, y: 200.006, w: 224, h: 60 };
    const pts = route(a, b, [a, b]);
    expect(pts.length).toBeGreaterThanOrEqual(3);
    const d = roundedPath(pts, 8);
    expect(d).toBe("M112.006 60 L112.006 222.006 Q112.006 230.006 120.006 230.006 L136.006 230.006");
    expect(validateSerializedOrthogonalPath(d, 16)).toBe(true);
    // Reject diagonal or short serialized paths
    expect(validateSerializedOrthogonalPath("M112.006 60 L112.01 222.01 Q112.006 230.006 120.01 230.01 L136.006 230.006", 16)).toBe(false);
    expect(validateSerializedOrthogonalPath("M0 0 L0 10 Q0 18 8 18 L23.99 18", 16)).toBe(false);
  });

  it("supports valid same-side self-loops when top and bottom are blocked (a4.2)", () => {
    const card = { x: 0, y: 0, w: 224, h: 60 };
    const topBlocker = { x: -40, y: -85, w: 304, h: 67 };
    const bottomBlocker = { x: -40, y: 78, w: 304, h: 67 };
    const pts = route(card, card, [card, topBlocker, bottomBlocker]);
    expect(pts).toEqual([
      [224, 18],
      [248, 18],
      [248, 42],
      [224, 42],
    ]);
    expect(isStrictlyOrthogonal(pts)).toBe(true);
    expect(finalStraightRun(pts, 8)).toBeGreaterThanOrEqual(16);
    expect(validateSerializedOrthogonalPath(roundedPath(pts, 8), 16)).toBe(true);

    // Same-side self-loop also survives computeGraphEdges port spacing without collapsing ports
    const coords = computeGraphCoords({
      nodes: [
        { id: "self", label: "Self", x: 0, y: 0, width: 224 },
        { id: "top", label: "Top", x: -40, y: -85, width: 304 },
        { id: "bot", label: "Bot", x: -40, y: 78, width: 304 },
      ],
      groups: [],
      nodePlacements: new Map(),
      groupPlacements: new Map(),
      dimensions: [60, 67, 67],
      compact: false,
      fixed: true,
      custom: false,
      narrow: false,
      coarse: false,
    });
    const edges = computeGraphEdges([{ id: "loop", from: "self", to: "self", label: "Retry" }], coords, []);
    expect(edges).toHaveLength(1);
    expect(edges[0].pts).toEqual([
      [224, 18],
      [248, 18],
      [248, 42],
      [224, 42],
    ]);
    expect(validateSerializedOrthogonalPath(edges[0].path, 16)).toBe(true);
  });

  it("samples comet head and tapered tail segments along a mock SVG path", () => {
    const fakePath = {
      getPointAtLength: (d: number) => ({ x: d, y: 20 }) as DOMPoint,
    };
    const frame = sampleComet(fakePath, 40, 100, "var(--color-v5-accent)");
    expect(frame).not.toBeNull();
    expect(frame!.hx).toBe(40);
    expect(frame!.hy).toBe(20);
    expect(frame!.segs.length).toBeGreaterThan(0);
    expect(frame!.color).toBe("var(--color-v5-accent)");
    expect(sampleComet(fakePath, -5, 100, "var(--color-v5-accent)")).toBeNull();
    expect(sampleComet(fakePath, 140, 100, "var(--color-v5-accent)")).toBeNull();
  });

  it("computes nested parent/child group regions safely", () => {
    const coords = computeGraphCoords({
      nodes: SAMPLE_NODES,
      groups: SAMPLE_GROUPS,
      nodePlacements: new Map(),
      groupPlacements: new Map(),
      dimensions: [60, 60, 60],
      compact: false,
      fixed: true,
      custom: false,
      narrow: false,
      coarse: false,
    });
    const regions = computeGraphRegions({
      groups: SAMPLE_GROUPS,
      coords,
      groupPlacements: new Map(),
      compact: false,
      fixed: true,
      custom: false,
    });
    expect(regions).toHaveLength(3);
    const work = regions.find((r) => r.id === "work")!;
    const design = regions.find((r) => r.id === "design")!;
    expect(work.x).toBeLessThanOrEqual(design.x);
    expect(work.y).toBeLessThanOrEqual(design.y);
    expect(work.x + work.w).toBeGreaterThanOrEqual(design.x + design.w);
    expect(work.y + work.h).toBeGreaterThanOrEqual(design.y + design.h);
  });
});

describe("J3NodeChip", () => {
  it("renders default and compact densities with non-colour status glyphs, slots, and selection", async () => {
    const wrapper = mount(J3NodeChip, {
      props: {
        label: "Verifier",
        role: "Scout",
        model: "Neon",
        state: "review",
        time: "14:18",
        counts: "4 checks",
        selected: false,
      },
    });

    const btn = wrapper.find("button.j3-node-chip");
    expect(btn.exists()).toBe(true);
    expect(btn.attributes("data-j3-cmp")).toBe("J3NodeChip");
    expect(btn.attributes("aria-pressed")).toBe("false");
    expect(btn.attributes("data-j3-selectable")).toBe("true");
    expect(btn.text()).toContain("Verifier");
    expect(btn.text()).toContain("Scout · Neon");
    expect(btn.text()).toContain("4 checks");
    expect(btn.text()).toContain("14:18");
    expect(wrapper.find('[data-j3-cmp="J3Status"]').exists()).toBe(true);

    await btn.trigger("click");
    expect(wrapper.emitted("select")).toHaveLength(1);

    await wrapper.setProps({ selected: true, density: "compact", selectable: false });
    expect(btn.classes()).toContain("j3-node-chip--compact");
    expect(btn.attributes("aria-pressed")).toBe("true");
    expect(btn.attributes("data-j3-selectable")).toBe("false");
    expect(wrapper.find('[data-j3-cmp="J3Tooltip"]').exists()).toBe(true);
    expect(wrapper.find('[role="tooltip"]').text()).toContain("Verifier");
    wrapper.unmount();
  });

  it("applies approved identity colour roles, flags weak colours, and rejects CSS injection", async () => {
    const wrapper = mount(J3NodeChip, {
      props: { label: "Director", state: "working", color: "accent" },
    });
    expect(wrapper.find(".j3-node-chip-body").classes()).toContain("j3-node-chip-body--has-color");
    expect(wrapper.find(".j3-node-chip-body").classes()).not.toContain("j3-node-chip-body--weak-color");
    expect(wrapper.find(".j3-node-chip-dot").exists()).toBe(true);

    await wrapper.setProps({ color: "line" });
    expect(wrapper.find(".j3-node-chip-body").classes()).toContain("j3-node-chip-body--weak-color");
    expect(wrapper.find(".j3-node-chip-dot").attributes("style")).toContain("background-color:");

    // Injection string is ignored completely
    await wrapper.setProps({ color: "red; background-image: url(evil)" });
    expect(wrapper.find(".j3-node-chip-body").classes()).not.toContain("j3-node-chip-body--has-color");
    expect(wrapper.find(".j3-node-chip-dot").exists()).toBe(false);
    wrapper.unmount();
  });

  it("renders all named slots cleanly", () => {
    const wrapper = mount(J3NodeChip, {
      props: { density: "compact", state: "working" },
      slots: {
        title: () => "Documentation reviewer",
        state: () => h(J3Status, { state: "working" }),
        time: () => "14:15",
        meta: () => "Local preview · high",
        counts: () => "2 requests · 4 checks",
      },
    });
    expect(wrapper.text()).toContain("Documentation reviewer");
    expect(wrapper.text()).toContain("Local preview · high");
    expect(wrapper.text()).toContain("2 requests · 4 checks");
    expect(wrapper.text()).toContain("14:15");
    wrapper.unmount();
  });

  it("clears measured aria-label when compact title slot becomes empty while preserving label prop fallback (a4.7)", async () => {
    const titleText = ref("Old title");
    const labelProp = ref<string | undefined>(undefined);
    const Host = defineComponent({
      render() {
        return h(
          J3NodeChip,
          { density: "compact", label: labelProp.value },
          {
            title: () => titleText.value,
            state: () => "",
          },
        );
      },
    });
    const wrapper = mount(Host);
    await nextTick();
    await nextTick();
    expect(wrapper.find("button.j3-node-chip").attributes("aria-label")).toBe("Old title");

    // Clearing title slot to empty clears stale aria-label
    titleText.value = "";
    await nextTick();
    await nextTick();
    expect(wrapper.find("button.j3-node-chip").attributes("aria-label")).toBeUndefined();

    // Caller label prop fallback applies when slot is empty
    labelProp.value = "Caller label";
    await nextTick();
    await nextTick();
    expect(wrapper.find("button.j3-node-chip").attributes("aria-label")).toBe("Caller label");
    wrapper.unmount();
  });
});

describe("J3Graph", () => {
  it("renders nodes, regions, routed edges with arrowheads and pills, legend, and toolbar controls", () => {
    const wrapper = mount(J3Graph, {
      props: {
        label: "Review handoffs",
        nodes: SAMPLE_NODES,
        groups: SAMPLE_GROUPS,
        links: SAMPLE_LINKS,
        modelValue: "plan",
        height: 520,
      },
    });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3Graph");
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
    expect(wrapper.find('.j3-graph[role="group"]').attributes("aria-label")).toBe("Review handoffs");
    expect(wrapper.findAll(".j3-graph-region")).toHaveLength(3);
    expect(wrapper.findAll(".j3-node-chip")).toHaveLength(3);
    expect(wrapper.findAll(".j3-graph-edge")).toHaveLength(3);
    expect(wrapper.findAll("marker path").length).toBeGreaterThan(0);
    expect(wrapper.findAll(".j3-graph-edge-pill")).toHaveLength(3);
    expect(wrapper.find(".j3-graph-controls").exists()).toBe(true);
    expect(wrapper.find(".j3-graph-legend").exists()).toBe(true);
    expect(wrapper.findAll(".j3-graph-legend .j3-status")).toHaveLength(3);

    // Selected node chip reflects modelValue
    const chips = wrapper.findAll("button.j3-node-chip");
    expect(chips[0].attributes("aria-pressed")).toBe("true");
    expect(chips[1].attributes("aria-pressed")).toBe("false");
    wrapper.unmount();
  });

  it("supports keyboard navigation (Arrow/Home/End/Enter/Space/Escape/F), selection, and hover events", async () => {
    const wrapper = mount(J3Graph, {
      attachTo: document.body,
      props: {
        nodes: SAMPLE_NODES,
        links: SAMPLE_LINKS,
        modelValue: "plan",
      },
    });

    const chips = wrapper.findAll("button.j3-node-chip");
    expect(chips[0].attributes("tabindex")).toBe("0");
    expect(chips[1].attributes("tabindex")).toBe("-1");

    await chips[0].trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    expect(chips[1].attributes("tabindex")).toBe("0");
    expect(document.activeElement).toBe(chips[1].element);

    await chips[1].trigger("keydown", { key: "End" });
    await nextTick();
    expect(chips[2].attributes("tabindex")).toBe("0");

    await chips[2].trigger("keydown", { key: "Home" });
    await nextTick();
    expect(chips[0].attributes("tabindex")).toBe("0");

    await chips[1].trigger("click");
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual(["review"]);
    expect(wrapper.emitted("select")?.[0]?.[0]).toMatchObject({ id: "review" });

    // Edge hover/focus marks endpoints as edge-hot; Escape clears hover
    const edgeGroup = wrapper.find(".j3-graph-edge-group");
    await edgeGroup.trigger("mouseenter");
    expect(edgeGroup.classes()).toContain("j3-graph-edge-group--hot");
    expect(chips[0].classes()).toContain("j3-node-chip--edge-hot");
    await wrapper.trigger("keydown", { key: "Escape" });
    expect(edgeGroup.classes()).not.toContain("j3-graph-edge-group--hot");

    // Node hover emits hover id and null (ArrowRight earlier also emitted focus hover for "review")
    await chips[0].trigger("mouseenter");
    expect(wrapper.emitted("hover")?.at(-1)).toEqual(["plan"]);
    await chips[0].trigger("mouseleave");
    expect(wrapper.emitted("hover")?.at(-1)).toEqual([null]);

    wrapper.unmount();
  });

  it("handles empty, disconnected, cyclic, self-loop, missing-endpoint links, and layout errors safely", async () => {
    const empty = mount(J3Graph, { props: { nodes: [], links: [] } });
    expect(empty.find(".j3-graph").exists()).toBe(true);
    expect(empty.findAll(".j3-node-chip")).toHaveLength(0);
    expect(empty.findAll(".j3-graph-edge")).toHaveLength(0);
    empty.unmount();

    const broken = mount(J3Graph, {
      props: {
        nodes: [
          { id: "a", label: "Alpha", x: 0, y: 0 },
          { id: "b", label: "Beta", x: 300, y: 0 },
          { id: "iso", label: "Isolated", x: 0, y: 200 },
        ],
        links: [
          { id: "ok", from: "a", to: "b", label: "OK" },
          { id: "back", from: "b", to: "a", label: "Cycle" },
          { id: "self", from: "a", to: "a", label: "Loop" },
          { id: "missing", from: "a", to: "ghost", label: "Broken" },
        ],
        layout: "fixed",
      },
    });
    await nextTick();
    await nextTick();
    expect(broken.findAll(".j3-graph-edge")).toHaveLength(3);
    expect(broken.emitted("route-failed")?.[0]).toEqual([["missing"]]);
    broken.unmount();

    // Custom layout error emits layout-error without crashing
    const layoutErr = mount(J3Graph, {
      props: {
        nodes: SAMPLE_NODES,
        layout: () => {
          throw new Error("boom");
        },
      },
    });
    // Force clientWidth/clientHeight so measure runs
    const vp = layoutErr.find(".j3-graph").element as HTMLElement;
    Object.defineProperty(vp, "clientWidth", { value: 600, configurable: true });
    Object.defineProperty(vp, "clientHeight", { value: 400, configurable: true });
    await layoutErr.setProps({ density: "compact" });
    await nextTick();
    await nextTick();
    expect(layoutErr.emitted("layout-error")?.length).toBeGreaterThanOrEqual(1);
    layoutErr.unmount();
  });

  it("stops comets cleanly under J3Provider motion='reduce' and returns false from pulse()", async () => {
    const Host = defineComponent({
      setup() {
        const graphRef = ref<J3GraphMethods | null>(null);
        return { graphRef };
      },
      render() {
        return h(J3Provider, { motion: "reduce" }, () =>
          h(J3Graph, {
            ref: "graphRef",
            nodes: SAMPLE_NODES,
            links: SAMPLE_LINKS,
            height: 360,
          }),
        );
      },
    });
    const wrapper = mount(Host);
    await nextTick();
    const vm = wrapper.vm as unknown as { graphRef: J3GraphMethods };
    expect(vm.graphRef.pulse("review")).toBe(false);
    expect(wrapper.findAll(".j3-graph-comet")).toHaveLength(0);
    wrapper.unmount();
  });

  it("supports controls modes (true, external, false), highlight dimming, and selectable forwarding", async () => {
    const wrapper = mount(J3Graph, {
      props: {
        nodes: SAMPLE_NODES,
        links: SAMPLE_LINKS,
        highlight: ["plan"],
        controls: "external",
        selectable: false,
      },
    });
    expect(wrapper.find(".j3-graph-controls").exists()).toBe(false);
    expect(wrapper.find(".j3-graph").classes()).not.toContain("j3-graph--static");
    expect(wrapper.attributes("data-j3-selectable")).toBe("false");
    expect(wrapper.find("button.j3-node-chip").attributes("data-j3-selectable")).toBe("false");

    const chips = wrapper.findAll("button.j3-node-chip");
    expect(chips[0].classes()).not.toContain("j3-node-chip--dim");
    expect(chips[1].classes()).toContain("j3-node-chip--dim");

    await wrapper.setProps({ controls: false });
    expect(wrapper.find(".j3-graph").classes()).toContain("j3-graph--static");
    wrapper.unmount();
  });

  it("renders SSR HTML cleanly for both J3Graph and J3NodeChip with zero warnings", async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () => [
          h(J3Graph, {
            label: "SSR handoffs",
            nodes: SAMPLE_NODES,
            groups: SAMPLE_GROUPS,
            links: SAMPLE_LINKS,
            modelValue: "plan",
          }),
          h(J3NodeChip, {
            label: "Verifier",
            role: "Scout",
            model: "Neon",
            state: "review",
            density: "compact",
            selected: true,
          }),
        ]),
      ).use(UI),
    );
    expect(html).toContain('data-j3-cmp="J3Graph"');
    expect(html).toContain('data-j3-cmp="J3NodeChip"');
    expect(html).toContain("Review");
    expect(html).toContain("Planner");
    expect(html).toContain("Verifier");
  });

  it("handles sparse arrays across nodes, links, groups, legend, and holes-only highlight in SSR and mount (a2.2)", async () => {
    const sparseNodes: J3GraphNode[] = [];
    sparseNodes[1] = { id: "n1", label: "One", state: "working", x: 0, y: 0 };
    sparseNodes[3] = { id: "n2", label: "Two", state: "ok", x: 320, y: 0 };

    const sparseLinks: J3GraphLink[] = [];
    sparseLinks[2] = { id: "l1", from: "n1", to: "n2", label: "Go" };

    const sparseGroups: J3GraphGroup[] = [];
    sparseGroups[1] = { id: "g1", label: "Team", nodes: ["n1"] };

    const sparseLegend: { state?: string; label?: string }[] = [];
    sparseLegend[2] = { state: "working", label: "Working" };

    const sparseHighlight = new Array<string>(3); // holes only

    const ssrHtml = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () =>
          h(J3Graph, {
            nodes: sparseNodes,
            links: sparseLinks,
            groups: sparseGroups,
            legend: sparseLegend,
            highlight: sparseHighlight,
            layout: "fixed",
          }),
        ),
      ).use(UI),
    );
    expect(ssrHtml).toContain("One");
    expect(ssrHtml).toContain("Two");
    expect(ssrHtml).not.toContain("j3-node-chip--dim");

    const wrapper = mount(J3Graph, {
      props: {
        nodes: sparseNodes,
        links: sparseLinks,
        groups: sparseGroups,
        legend: sparseLegend,
        highlight: sparseHighlight,
        layout: "fixed",
      },
    });
    await nextTick();
    await nextTick();
    expect(wrapper.findAll(".j3-node-chip")).toHaveLength(2);
    expect(wrapper.findAll(".j3-graph-edge")).toHaveLength(1);
    expect(wrapper.findAll(".j3-node-chip--dim")).toHaveLength(0);
    wrapper.unmount();
  });

  it("keeps hovered vs focused edge state independent and exposes readonly zoom on proxy (a2.7, a2.14, a2.16)", async () => {
    const wrapper = mount(J3Graph, {
      attachTo: document.body,
      props: {
        nodes: [
          { id: 1, label: "Numeric One", x: 0, y: 0 },
          { id: "1", label: "String One", x: 320, y: 0 },
        ],
        links: [
          { id: 1, from: 1, to: "1", label: "Num link" },
          { id: "1", from: "1", to: 1, label: "Str link" },
        ],
        layout: "fixed",
      },
    });
    const vm = wrapper.vm as unknown as J3GraphMethods;
    expect(typeof vm.zoom).toBe("number");
    expect(vm.zoom).toBe(1);

    const edgeGroups = wrapper.findAll(".j3-graph-edge-group");
    expect(edgeGroups).toHaveLength(2);

    // Focus + hover edge 0: mouseleave must NOT clear hot while focused; blur while hovered must NOT clear hot
    await edgeGroups[0].trigger("focus");
    await edgeGroups[0].trigger("mouseenter");
    await edgeGroups[0].trigger("mouseleave");
    expect(edgeGroups[0].classes()).toContain("j3-graph-edge-group--hot");

    await edgeGroups[0].trigger("mouseenter");
    await edgeGroups[0].trigger("blur");
    expect(edgeGroups[0].classes()).toContain("j3-graph-edge-group--hot");

    // Escape clears both
    await wrapper.trigger("keydown", { key: "Escape" });
    expect(edgeGroups[0].classes()).not.toContain("j3-graph-edge-group--hot");
    wrapper.unmount();
  });

  it("invalidates custom layout on node data changes and preserves prior placement on throw (a2.10)", async () => {
    let shouldThrow = false;
    const calls: string[] = [];
    const customLayout = ({ nodes }: { nodes: readonly J3GraphNode[] }) => {
      const state = nodes[0]?.state ?? "";
      calls.push(state);
      if (shouldThrow) throw new Error("transient layout error");
      return {
        nodes: [
          { id: "a", x: state === "working" ? 10 : 250, y: 20 },
          { id: "b", x: 520, y: 20 },
        ],
      };
    };

    const wrapper = mount(J3Graph, {
      props: {
        nodes: [
          { id: "a", label: "Alpha", state: "working" },
          { id: "b", label: "Beta", state: "ok" },
        ],
        layout: customLayout,
      },
    });
    const vp = wrapper.find(".j3-graph").element as HTMLElement;
    Object.defineProperty(vp, "clientWidth", { value: 800, configurable: true });
    Object.defineProperty(vp, "clientHeight", { value: 400, configurable: true });
    await nextTick();
    await nextTick();
    await nextTick();
    expect(calls).toContain("working");
    const firstLeft = (wrapper.findAll(".j3-node-chip")[0].element as HTMLElement).style.left;

    // Changing only node.state (dimensions unchanged) MUST re-run custom layout
    await wrapper.setProps({
      nodes: [
        { id: "a", label: "Alpha", state: "ok" },
        { id: "b", label: "Beta", state: "ok" },
      ],
    });
    await nextTick();
    await nextTick();
    await nextTick();
    expect(calls).toContain("ok");
    const movedLeft = (wrapper.findAll(".j3-node-chip")[0].element as HTMLElement).style.left;
    expect(movedLeft).not.toBe(firstLeft);

    // Subsequent throw emits layout-error AND preserves prior placement
    shouldThrow = true;
    await wrapper.setProps({
      nodes: [
        { id: "a", label: "Alpha", state: "failed" },
        { id: "b", label: "Beta", state: "ok" },
      ],
    });
    await nextTick();
    await nextTick();
    await nextTick();
    expect(wrapper.emitted("layout-error")?.length).toBeGreaterThanOrEqual(1);
    expect((wrapper.findAll(".j3-node-chip")[0].element as HTMLElement).style.left).toBe(movedLeft);
    wrapper.unmount();
  });

  it("reconciles live pulse runs, enforces single RAF owner, and cancels motion on reduced-motion (a2.11)", async () => {
    let nextRafId = 1;
    const queued = new Map<number, FrameRequestCallback>();
    vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb: FrameRequestCallback) => {
      const id = nextRafId++;
      queued.set(id, cb);
      return id;
    });
    vi.spyOn(globalThis, "cancelAnimationFrame").mockImplementation((id: number) => {
      queued.delete(id);
    });

    const motionMode = ref<"auto" | "reduce">("auto");
    const linksRef = ref<J3GraphLink[]>([
      { id: "l1", from: "plan", to: "review", label: "Review", pulse: true },
    ]);
    const graphRef = ref<J3GraphMethods | null>(null);

    const Host = defineComponent({
      render() {
        return h(J3Provider, { motion: motionMode.value }, () =>
          h(J3Graph, {
            ref: graphRef,
            nodes: SAMPLE_NODES.slice(0, 2),
            links: linksRef.value,
            layout: "fixed",
            controls: false,
          }),
        );
      },
    });

    const wrapper = mount(Host);
    // Provide mock SVG geometry methods so comet sampling works in jsdom
    const edgeEl = wrapper.find("path.j3-graph-edge").element as unknown as {
      getTotalLength?: () => number;
      getPointAtLength?: (d: number) => { x: number; y: number };
    };
    edgeEl.getTotalLength = () => 100;
    edgeEl.getPointAtLength = (d: number) => ({ x: d, y: 20 });

    await nextTick();
    await nextTick();
    // Single RAF queued for live pulse: true
    expect(queued.size).toBe(1);

    // Calling frozen pulse while RAF is already queued must NOT queue a second RAF
    expect(graphRef.value?.pulse("l1", { dist: 36 })).toBe(true);
    await nextTick();
    expect(queued.size).toBe(1);
    expect(wrapper.findAll(".j3-graph-comet")).toHaveLength(1);

    // Turning pulse: true -> false reconciles live run and cancels RAF when no animated runs remain
    linksRef.value = [{ id: "l1", from: "plan", to: "review", label: "Review", pulse: false }];
    await nextTick();
    await nextTick();
    expect(queued.size).toBe(0);

    // Re-enabling live pulse queues one RAF, and switching provider to motion='reduce' cancels it cleanly
    linksRef.value = [{ id: "l1", from: "plan", to: "review", label: "Review", pulse: true }];
    await nextTick();
    await nextTick();
    expect(queued.size).toBe(1);

    motionMode.value = "reduce";
    await nextTick();
    await nextTick();
    expect(queued.size).toBe(0);
    expect(wrapper.findAll(".j3-graph-comet")).toHaveLength(0);

    // Unmount leaves zero queued RAFs even if animated run was active
    motionMode.value = "auto";
    await nextTick();
    await nextTick();
    expect(queued.size).toBe(1);
    wrapper.unmount();
    expect(queued.size).toBe(0);
  });

  it("observes ancestor [data-j3-motion='reduce'] reactively to cancel active layout animations & comets and restart live pulses (a4.6)", async () => {
    let nextRafId = 1;
    const queued = new Map<number, FrameRequestCallback>();
    vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb: FrameRequestCallback) => {
      const id = nextRafId++;
      queued.set(id, cb);
      return id;
    });
    vi.spyOn(globalThis, "cancelAnimationFrame").mockImplementation((id: number) => {
      queued.delete(id);
    });

    const cancelSpy = vi.fn();
    const origAnimate = Element.prototype.animate;
    Element.prototype.animate = vi.fn(
      () =>
        ({
          cancel: cancelSpy,
          finished: Promise.resolve(),
          onfinish: null,
          oncancel: null,
        }) as unknown as Animation,
    );

    const ancestor = document.createElement("div");
    document.body.appendChild(ancestor);

    const nodesRef = ref<J3GraphNode[]>([
      { id: "plan", label: "Planner", x: 0, y: 20 },
      { id: "review", label: "Verifier", x: 330, y: 20 },
    ]);

    const Host = defineComponent({
      render() {
        return h(J3Graph, {
          nodes: nodesRef.value,
          links: [{ id: "l1", from: "plan", to: "review", label: "Review", pulse: true }],
          layout: "fixed",
          controls: false,
        });
      },
    });

    const wrapper = mount(Host, { attachTo: ancestor });
    try {
      const vp = wrapper.find(".j3-graph").element as HTMLElement;
      Object.defineProperty(vp, "clientWidth", { value: 700, configurable: true });
      Object.defineProperty(vp, "clientHeight", { value: 400, configurable: true });
      const edgeEl = wrapper.find("path.j3-graph-edge").element as unknown as {
        getTotalLength?: () => number;
        getPointAtLength?: (d: number) => { x: number; y: number };
      };
      edgeEl.getTotalLength = () => 100;
      edgeEl.getPointAtLength = (d: number) => ({ x: d, y: 20 });

      await nextTick();
      await nextTick();
      await nextTick();

      // Trigger a second measure so ready === true and flip() starts an active layout animation
      nodesRef.value = [
        { id: "plan", label: "Planner", x: 40, y: 20 },
        { id: "review", label: "Verifier", x: 380, y: 20 },
      ];
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();
      expect(queued.size).toBe(1);
      expect(Element.prototype.animate).toHaveBeenCalled();

      // Adding [data-j3-motion="reduce"] on ancestor cancels running layout animations & comet RAF reactively
      ancestor.setAttribute("data-j3-motion", "reduce");
      await nextTick();
      await Promise.resolve();
      await nextTick();
      expect(cancelSpy).toHaveBeenCalled();
      expect(queued.size).toBe(0);
      expect(wrapper.find("path.j3-graph-edge").attributes("stroke")).toBe("var(--color-v5-bright)");

      // Removing [data-j3-motion] restarts live pulse RAF and restores edge stroke
      ancestor.removeAttribute("data-j3-motion");
      await nextTick();
      await Promise.resolve();
      await nextTick();
      expect(queued.size).toBe(1);
      expect(wrapper.find("path.j3-graph-edge").attributes("stroke")).toBe("var(--color-v5-edge)");
    } finally {
      wrapper.unmount();
      ancestor.remove();
      Element.prototype.animate = origAnimate;
    }
  });

  it("re-runs fitPlane after document.fonts.ready even when node heights are unchanged (a6)", async () => {
    let resolveFonts!: () => void;
    const fontsReady = new Promise<void>((resolve) => {
      resolveFonts = resolve;
    });
    const origFonts = Object.getOwnPropertyDescriptor(document, "fonts");
    Object.defineProperty(document, "fonts", {
      value: { ready: fontsReady },
      configurable: true,
    });

    const wrapper = mount(J3Graph, {
      attachTo: document.body,
      props: {
        nodes: SAMPLE_NODES,
        groups: SAMPLE_GROUPS,
        links: SAMPLE_LINKS,
        modelValue: "plan",
        height: 520,
      },
    });
    try {
      const vp = wrapper.find(".j3-graph").element as HTMLElement;
      Object.defineProperty(vp, "clientWidth", { value: 362, configurable: true });
      Object.defineProperty(vp, "clientHeight", { value: 628, configurable: true });
      for (const body of wrapper.findAll(".j3-node-chip-body")) {
        Object.defineProperty(body.element, "offsetHeight", { value: 73, configurable: true });
      }

      // First measure runs before web fonts finish loading (simulate narrower fallback Draft label bbox)
      let draftWidth = 25.65625;
      const texts = wrapper.findAll("svg text");
      const draftText = texts.find((t) => t.text() === "Draft")!;
      (draftText.element as unknown as { getBBox: () => DOMRect }).getBBox = () =>
        ({ x: -32 - draftWidth / 2, y: 200, width: draftWidth, height: 14 }) as DOMRect;

      await nextTick();
      await nextTick();
      await nextTick();
      const beforeTransform = wrapper.find(".j3-graph-plane").attributes("style");
      expect(beforeTransform).toContain("translate(79.4140625px,");

      // Web font loads: SVG text widens to 35 px while node offsetHeight stays 73 px
      draftWidth = 35;
      resolveFonts();
      await fontsReady;
      await nextTick();
      await nextTick();
      await nextTick();
      const afterTransform = wrapper.find(".j3-graph-plane").attributes("style");
      expect(afterTransform).toContain("translate(81.75px,");
    } finally {
      wrapper.unmount();
      if (origFonts) Object.defineProperty(document, "fonts", origFonts);
      else delete (document as unknown as { fonts?: unknown }).fonts;
    }
  });
});
