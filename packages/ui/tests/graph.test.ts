import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import paths from "../src/icons/paths.json";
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
  countBends,
  curvedTrunkPath,
  finalStraightRun,
  isStrictlyOrthogonal,
  lightenRgbTo,
  orthogonalSegmentsCross,
  parseSafeColorLiteral,
  resolveGraphColor,
  resolveNodeColor,
  resolvePulseKindColor,
  resolveRegionColor,
  roundedPath,
  route,
  sampleComet,
  simplify,
  TRUNK_CURVE_RADIUS,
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

  it("draws the agents map's links that have no route between side middles, and moves no other route (#783, A344)", () => {
    const nodes: J3GraphNode[] = [
      { id: "director", label: "Director", x: 496, y: 19, width: 252 },
      { id: "concierge", label: "Concierge", x: 764, y: 20, width: 180 },
      { id: "an-ren", label: "dev-renovation", x: 173, y: 58, width: 283, group: "analysts" },
      { id: "des-ren", label: "Design previews", x: 189, y: 126, width: 267, group: "analysts" },
      { id: "sc-prov", label: "Provider colours", x: 189, y: 176, width: 267, group: "analysts" },
      { id: "an-ch", label: "Supplier sourcing", x: 173, y: 228, width: 283, group: "analysts" },
      { id: "ch-ord", label: "NP-1124 packing", x: 518, y: 145, width: 220, group: "desk" },
      { id: "ch-tb", label: "Taobao sign-in", x: 518, y: 215, width: 220, group: "desk" },
      { id: "sc-orca", label: "Orca 1.10 notes", x: 996, y: 58, width: 283, group: "scouts" },
      { id: "sc-edge", label: "Edge link probe", x: 996, y: 128, width: 283, group: "scouts" },
      { id: "ld-dev", label: "platform-core", x: 119.8, y: 336, width: 625.6, group: "repo-ld-dev" },
      { id: "co-750", label: "#750 One top-bar style", x: 131.8, y: 412, width: 294.8, group: "team-co-750" },
      { id: "wk-750b", label: "Top bar CSS", x: 147.8, y: 486, width: 136.4, group: "team-co-750" },
      { id: "wk-755r", label: "Diff markers", x: 290.2, y: 486, width: 136.4, group: "team-co-750" },
      { id: "co-745", label: "#745 Waiting flicker", x: 450.6, y: 412, width: 294.8, group: "team-co-745" },
      { id: "wk-745b", label: "Cap height", x: 466.6, y: 480, width: 278.8, group: "team-co-745" },
      { id: "ld-pod", label: "pod", x: 779.4, y: 336, width: 306.8, group: "repo-ld-pod" },
      { id: "co-669", label: "#669 Seat recovery", x: 791.4, y: 412, width: 294.8, group: "team-co-669" },
      { id: "wk-741", label: "Orphan parenting", x: 807.4, y: 480, width: 278.8, group: "team-co-669" },
      { id: "ld-shn", label: "web-portal", x: 1124.2, y: 336, width: 206, group: "repo-ld-shn" },
      { id: "ld-meta", label: "meta-ops", x: 1124.2, y: 392, width: 206, group: "repo-ld-meta" },
    ];
    const groups: J3GraphGroup[] = [
      { id: "analysts", label: "Analysts · 4", x: 151, y: 12, width: 315, height: 288 },
      { id: "desk", label: "Trade desk · 2 · desk since 08:30", x: 496, y: 99, width: 252, height: 188 },
      { id: "scouts", label: "Scouts · 2", x: 974, y: 12, width: 315, height: 188 },
      { id: "repo-ld-dev", label: "", x: 110, y: 326, width: 646, height: 214 },
      { id: "team-co-750", label: "", x: 125, y: 392, width: 309, height: 145, parent: "repo-ld-dev" },
      { id: "team-co-745", label: "", x: 444, y: 392, width: 308, height: 145, parent: "repo-ld-dev" },
      { id: "repo-ld-pod", label: "", x: 769, y: 326, width: 327, height: 208 },
      { id: "team-co-669", label: "", x: 785, y: 392, width: 307, height: 145 },
      { id: "repo-ld-shn", label: "", x: 1115, y: 328, width: 224, height: 56 },
      { id: "repo-ld-meta", label: "", x: 1115, y: 386, width: 224, height: 56 },
    ];
    const links: J3GraphLink[] = [
      ["concierge", "director", "concierge"],
      ["an-ren", "director", "an-ren"],
      ["des-ren", "an-ren", "des-ren"],
      ["sc-prov", "an-ren", "sc-prov"],
      ["an-ch", "director", "an-ch"],
      ["ch-ord", "director", "ch-ord"],
      ["ch-tb", "ch-tb", "director"],
      ["sc-orca", "director", "sc-orca"],
      ["sc-edge", "director", "sc-edge"],
      ["ld-dev", "director", "ld-dev"],
      ["co-750", "ld-dev", "co-750"],
      ["wk-750b", "wk-750b", "co-750"],
      ["wk-755r", "co-750", "wk-755r"],
      ["co-745", "ld-dev", "co-745"],
      ["wk-745b", "wk-745b", "co-745"],
      ["ld-pod", "director", "ld-pod"],
      ["co-669", "ld-pod", "co-669"],
      ["wk-741", "wk-741", "co-669"],
      ["ld-shn", "director", "ld-shn"],
      ["ld-meta", "director", "ld-meta"],
    ].map(([id, from, to]) => ({ id, from, to }));
    const none = new Map();
    const coords = computeGraphCoords({
      nodes, groups, nodePlacements: none, groupPlacements: none, dimensions: nodes.map(() => 44),
      compact: true, fixed: true, custom: false, narrow: false, coarse: false,
    });
    const regions = computeGraphRegions({ groups, coords, groupPlacements: none, compact: true, fixed: true, custom: false });
    const edges = computeGraphEdges(links, coords, regions);

    // ld-meta's frame stands 2 px from the next one, so no line can keep 12 px room there.
    expect(links.map((link) => link.id).filter((id) => !edges.some((edge) => edge.id === id))).toEqual(["ld-meta"]);
    expect(Object.fromEntries(edges.map((edge) => [edge.id, edge.path]))).toEqual({
      "concierge": "M748 41 L764 41",
      "an-ren": "M496 41 L492 41 Q480 41 480 53 L480 68 Q480 80 468 80 L456 80",
      "des-ren": "M173 80 L171 80 Q162 80 162 89 L162 136 Q162 148 174 148 L189 148",
      "sc-prov": "M173 80 L171 80 Q162 80 162 89 L162 186 Q162 198 174 198 L189 198",
      "an-ch": "M496 41 L492 41 Q480 41 480 53 L480 238 Q480 250 468 250 L456 250",
      "ch-ord": "M622 63 L622 81 Q622 89 614 89 L496 89 Q488 89 488 97 L488 159 Q488 167 496 167 L518 167",
      "ch-tb": "M738 237 L753 237 Q761 237 761 229 L761 97 Q761 89 753 89 L726 89 Q718 89 718 81 L718 63",
      "sc-orca": "M748 41 L750 41 Q753 41 753 44 L753 68 Q753 80 765 80 L996 80",
      "sc-edge": "M748 41 L750 41 Q753 41 753 44 L753 138 Q753 150 765 150 L996 150",
      "ld-dev": "M526 19 L526 6 Q526 -2 518 -2 L146 -2 Q138 -2 138 6 L138 308.7 Q138 312 141.3 312 L141.3 312 Q144.6 312 144.6 315.3 L144.6 336",
      "co-750": "M432.6 380 L432.6 382 Q432.6 388 426.6 388 L291.2 388 Q279.2 388 279.2 400 L279.2 412",
      "wk-750b": "M147.8 508 L113.8 508 Q105.8 508 105.8 500 L105.8 442 Q105.8 434 113.8 434 L131.8 434",
      "wk-755r": "M358.4 456 L358.4 486",
      "co-745": "M432.6 380 L432.6 382 Q432.6 388 438.6 388 L586 388 Q598 388 598 400 L598 412",
      "wk-745b": "M606 480 L606 456",
      "ld-pod": "M622 19 L622 12.5 Q622 6 628.5 6 L950 6 Q958 6 958 14 L958 226 Q958 234 950 234 L940.8 234 Q932.8 234 932.8 242 L932.8 336",
      "co-669": "M938.8 380 L938.8 412",
      "wk-741": "M946.8 480 L946.8 456",
      "ld-shn": "M718 19 L718 6 Q718 -2 726 -2 L1295 -2 Q1303 -2 1303 6 L1303 316.1 Q1303 318 1301.1 318 L1301.1 318 Q1299.2 318 1299.2 319.9 L1299.2 336",
    });
  });

  describe("links without a route between side middles (#783, A344)", () => {
    const card = (id: string, x: number, y: number, w: number, h: number) => ({ node: { id, label: id }, id, index: 0, x, y, w, h });
    // Close neighbours block all four side middles of card a.
    const walls = [card("a", 0, 100, 300, 44), card("top", 140, 60, 20, 24), card("bottom", 140, 164, 20, 24), card("left", -40, 100, 24, 44), card("right", 316, 100, 24, 44)];
    const link = [{ id: "link", from: "a", to: "b" }];

    it("draws one straight line where the two cards face each other, as near to the middle as fits", () => {
      const [edge] = computeGraphEdges(link, [...walls, card("b", 0, 400, 300, 44)], []);
      expect(edge.path).toBe("M126 144 L126 400");
    });

    it("keeps the order of the links and leaves the other line as it was", () => {
      const cards = [...walls, card("b", 0, 400, 300, 44), card("c", 600, 100, 200, 44), card("d", 600, 400, 200, 44)];
      const other = { id: "other", from: "c", to: "d", label: "Check" };
      const [alone] = computeGraphEdges([other], cards, []);
      const both = computeGraphEdges([{ ...link[0], label: "Late" }, other], cards, []);
      expect(both.map((edge) => edge.id)).toEqual(["link", "other"]);
      expect(both[1]).toEqual(alone);
    });

    it("starts and ends at a free place on the sides when the cards do not face each other", () => {
      const [edge] = computeGraphEdges(link, [...walls, card("b", 500, 400, 300, 44)], []);
      expect(edge.path).toBe("M270 144 L270 414 Q270 422 278 422 L500 422");
    });

    const frame = (id: string, x: number, y: number, w: number, h: number) => ({ group: { id, label: "" }, id, x, y, w, h });

    it("does not run along the frame of one of its own cards (A392)", () => {
      const [edge] = computeGraphEdges(link, [...walls, card("b", 500, 400, 300, 44)], [frame("own", 270, 200, 560, 280)]);
      expect(edge.pts).toEqual([[246, 144], [246, 422], [500, 422]]);
    });

    it("goes round a frame that holds neither of its cards (A392)", () => {
      const [edge] = computeGraphEdges(link, [...walls, card("b", 500, 400, 300, 44)], [frame("other", 200, 250, 140, 60)]);
      expect(edge.pts).toEqual([[270, 144], [270, 236], [530, 236], [530, 400]]);
    });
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
    expect(wrapper.find(".j3-node-chip-glyph").exists()).toBe(true);
    expect(wrapper.find(".j3-node-chip-body").attributes("style")).toContain("--_j3-node-icon-color: var(--color-v5-accent)");

    await wrapper.setProps({ color: "line" });
    expect(wrapper.find(".j3-node-chip-body").classes()).toContain("j3-node-chip-body--weak-color");
    expect(wrapper.find(".j3-node-chip-body").attributes("style")).toContain("--_j3-node-icon-color: rgb(");

    // Injection string is ignored completely
    await wrapper.setProps({ color: "red; background-image: url(evil)" });
    expect(wrapper.find(".j3-node-chip-body").classes()).not.toContain("j3-node-chip-body--has-color");
    expect(wrapper.find(".j3-node-chip-body").attributes("style") ?? "").not.toContain("--_j3-node-icon-color");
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

  it("maps all seven roles (and coordinator alias) to distinct role icons without currency or fallback grid (#1199)", () => {
    const cases = [
      ["director", paths.director, "currentColor"],
      ["lead", paths.lead, undefined],
      ["orchestrator", paths.orchestrator, undefined],
      ["coordinator", paths.orchestrator, undefined],
      ["reviewer", paths.reviewer, undefined],
      ["scout", paths.scout, undefined],
      ["analyst", paths.analyst, undefined],
      ["challenger", paths.challenger, undefined],
    ] as const;
    const distinctSeven = new Set<string>();
    for (const [role, expectedPath, expectedFill] of cases) {
      const wrapper = mount(J3NodeChip, { props: { label: role, role: `  ${role.toUpperCase()}  `, state: "working" } });
      const svg = wrapper.get(".j3-node-chip-glyph svg");
      const pathEl = wrapper.get(".j3-node-chip-glyph path");
      const d = pathEl.attributes("d")!;
      expect(svg.attributes("viewBox"), role).toBe("0 0 24 24");
      expect(svg.attributes("stroke-width"), role).toBe("1.8");
      expect(d, role).toBe(expectedPath);
      expect(d, `${role} must not draw sol`).not.toBe(paths.sol);
      expect(d, `${role} must not draw grid`).not.toBe(paths.grid);
      expect(pathEl.attributes("fill"), role).toBe(expectedFill);
      if (role !== "coordinator") distinctSeven.add(d);
      wrapper.unmount();
    }
    expect(distinctSeven.size).toBe(7);

    // Unknown role still falls back to grid.
    const unknown = mount(J3NodeChip, { props: { label: "Other", role: "unknown-role", state: "idle" } });
    expect(unknown.get(".j3-node-chip-glyph path").attributes("d")).toBe(paths.grid);
    unknown.unmount();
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

describe("J3Graph shared trunk for parent and children (#1163)", () => {
  const onCardEdge = (pt: readonly [number, number], box: { x: number; y: number; w: number; h: number }): boolean => {
    const [x, y] = pt;
    const onH = (Math.abs(y - box.y) < 0.5 || Math.abs(y - (box.y + box.h)) < 0.5) && x >= box.x - 0.5 && x <= box.x + box.w + 0.5;
    const onV = (Math.abs(x - box.x) < 0.5 || Math.abs(x - (box.x + box.w)) < 0.5) && y >= box.y - 0.5 && y <= box.y + box.h + 0.5;
    return onH || onV;
  };

  const segmentOverlapsBoxInterior = (
    p: readonly [number, number],
    q: readonly [number, number],
    box: { x: number; y: number; w: number; h: number },
  ): boolean => {
    const minX = Math.min(p[0], q[0]);
    const maxX = Math.max(p[0], q[0]);
    const minY = Math.min(p[1], q[1]);
    const maxY = Math.max(p[1], q[1]);
    if (Math.abs(p[1] - q[1]) < 0.5) {
      return p[1] > box.y + 0.5 && p[1] < box.y + box.h - 0.5 && maxX > box.x + 0.5 && minX < box.x + box.w - 0.5;
    }
    return p[0] > box.x + 0.5 && p[0] < box.x + box.w - 0.5 && maxY > box.y + 0.5 && minY < box.y + box.h - 0.5;
  };

  it("draws one shared trunk with <= 2 bends, zero crossings, zero card overlap, and exact card-edge endpoints for 2 and 30 top-level cards", () => {
    for (const childCount of [2, 30]) {
      const cardW = 180;
      const gapX = 24;
      const totalW = childCount * cardW + (childCount - 1) * gapX;
      const nodes: J3GraphNode[] = [
        { id: "root", label: "Director", x: (totalW - cardW) / 2, y: 0, width: cardW },
        ...Array.from({ length: childCount }, (_, i) => ({
          id: `c${i}`,
          label: `Card ${i + 1}`,
          x: i * (cardW + gapX),
          y: 120,
          width: cardW,
        })),
      ];
      const links: J3GraphLink[] = Array.from({ length: childCount }, (_, i) => ({
        id: `l${i}`,
        from: "root",
        to: `c${i}`,
      }));
      const coords = computeGraphCoords({
        nodes,
        groups: [],
        nodePlacements: new Map(),
        groupPlacements: new Map(),
        dimensions: nodes.map(() => 48),
        compact: true,
        fixed: true,
        custom: false,
        narrow: false,
        coarse: false,
      });
      const edges = computeGraphEdges(links, coords, []);
      expect(edges).toHaveLength(childCount);

      const byId = new Map(coords.map((c) => [c.id, c]));
      const rootStart = edges[0].pts[0];
      const busY = edges[0].pts[1][1];

      const allSegs: [readonly [number, number], readonly [number, number]][] = [];
      for (const edge of edges) {
        expect(edge.trunk, `edge ${edge.id} uses shared trunk`).toBe(true);
        expect(isStrictlyOrthogonal(edge.pts), `edge ${edge.id} orthogonal`).toBe(true);
        expect(countBends(edge.pts), `edge ${edge.id} <= 2 bends`).toBeLessThanOrEqual(2);
        expect(edge.pts[0], `edge ${edge.id} shares parent port`).toEqual(rootStart);
        if (edge.pts.length >= 3) {
          expect(edge.pts[1][1], `edge ${edge.id} shares horizontal bus`).toBe(busY);
        }
        const a = byId.get(edge.link.from)!;
        const b = byId.get(edge.link.to)!;
        expect(onCardEdge(edge.pts[0], a), `edge ${edge.id} start on parent edge`).toBe(true);
        expect(onCardEdge(edge.pts[edge.pts.length - 1], b), `edge ${edge.id} end on child edge`).toBe(true);

        for (let i = 1; i < edge.pts.length; i += 1) {
          const p = edge.pts[i - 1];
          const q = edge.pts[i];
          for (const box of coords) {
            expect(segmentOverlapsBoxInterior(p, q, box), `edge ${edge.id} does not overlap ${box.id}`).toBe(false);
          }
          allSegs.push([p, q]);
        }
      }

      for (let i = 0; i < allSegs.length; i += 1) {
        for (let j = i + 1; j < allSegs.length; j += 1) {
          expect(
            orthogonalSegmentsCross(
              [allSegs[i][0][0], allSegs[i][0][1]],
              [allSegs[i][1][0], allSegs[i][1][1]],
              [allSegs[j][0][0], allSegs[j][0][1]],
              [allSegs[j][1][0], allSegs[j][1][1]],
            ),
            "no sibling branches cross",
          ).toBe(false);
        }
      }
    }
  });

  it("draws a shared vertical spine with <= 2 bends for stacked children below a parent and keeps non-trunk links independent", () => {
    const nodes: J3GraphNode[] = [
      { id: "p", label: "Parent", x: 100, y: 0, width: 220 },
      { id: "c1", label: "Child 1", x: 100, y: 90, width: 220 },
      { id: "c2", label: "Child 2", x: 100, y: 180, width: 220 },
      { id: "c3", label: "Child 3", x: 100, y: 270, width: 220 },
      { id: "solo", label: "Solo", x: 460, y: 0, width: 180 },
      { id: "soloTarget", label: "Solo Target", x: 460, y: 140, width: 180 },
    ];
    const links: J3GraphLink[] = [
      { id: "pc1", from: "p", to: "c1" },
      { id: "pc2", from: "p", to: "c2" },
      { id: "pc3", from: "p", to: "c3" },
      { id: "s1", from: "solo", to: "soloTarget" },
    ];
    const coords = computeGraphCoords({
      nodes,
      groups: [],
      nodePlacements: new Map(),
      groupPlacements: new Map(),
      dimensions: nodes.map(() => 50),
      compact: false,
      fixed: true,
      custom: false,
      narrow: false,
      coarse: false,
    });
    const edges = computeGraphEdges(links, coords, []);
    expect(edges).toHaveLength(4);
    const trunkEdges = edges.filter((e) => e.link.from === "p");
    expect(trunkEdges).toHaveLength(3);
    const sharedStart = trunkEdges[0].pts[0];
    const sharedSpineX = trunkEdges[0].pts[1][0];
    const byId = new Map(coords.map((c) => [c.id, c]));
    for (const e of trunkEdges) {
      expect(e.trunk).toBe(true);
      expect(countBends(e.pts)).toBeLessThanOrEqual(2);
      expect(e.pts[0]).toEqual(sharedStart);
      expect(e.pts[1][0]).toBe(sharedSpineX);
      expect(onCardEdge(e.pts[0], byId.get("p")!)).toBe(true);
      expect(onCardEdge(e.pts[e.pts.length - 1], byId.get(e.link.to)!)).toBe(true);
      for (let i = 1; i < e.pts.length; i += 1) {
        for (const box of coords) {
          expect(segmentOverlapsBoxInterior(e.pts[i - 1], e.pts[i], box)).toBe(false);
        }
      }
    }
    const soloEdge = edges.find((e) => e.id === "s1")!;
    expect(soloEdge.trunk).toBeUndefined();
    expect(soloEdge.pts).toEqual([[550, 50], [550, 140]]);
  });

  it("brightens the selected path, keeps resting lines visible, and routes moving signals along trunk and branch", async () => {
    const graphRef = ref<J3GraphMethods | null>(null);
    const selected = ref<string | number>("c2");
    const Host = defineComponent({
      render() {
        return h(J3Graph, {
          ref: graphRef,
          modelValue: selected.value,
          layout: "fixed",
          controls: false,
          nodes: [
            { id: "root", label: "Root", x: 180, y: 0, width: 180 },
            { id: "c1", label: "One", x: 0, y: 120, width: 160 },
            { id: "c2", label: "Two", x: 190, y: 120, width: 160 },
            { id: "c3", label: "Three", x: 380, y: 120, width: 160 },
          ],
          links: [
            { id: "e1", from: "root", to: "c1" },
            { id: "e2", from: "root", to: "c2" },
            { id: "e3", from: "root", to: "c3" },
          ],
        });
      },
    });
    const wrapper = mount(Host);
    await nextTick();
    await nextTick();

    const edge1 = wrapper.find('path.j3-graph-edge[data-link="e1"]');
    const edge2 = wrapper.find('path.j3-graph-edge[data-link="e2"]');
    const edge3 = wrapper.find('path.j3-graph-edge[data-link="e3"]');
    expect(edge1.attributes("data-trunk")).toBe("true");
    expect(edge1.attributes("stroke")).toBe("var(--color-v5-edge)");
    expect(edge1.attributes("stroke-width")).toBe("1");
    expect(edge2.attributes("stroke")).toBe("var(--color-v5-bright)");
    expect(edge2.attributes("stroke-width")).toBe("1.5");
    expect(edge3.attributes("stroke")).toBe("var(--color-v5-edge)");
    expect(wrapper.findAll(".j3-graph-edge-active-path")).toHaveLength(1);

    // Moving signal follows trunk and branch path
    const edge2El = edge2.element as unknown as {
      getTotalLength?: () => number;
      getPointAtLength?: (d: number) => { x: number; y: number };
    };
    edge2El.getTotalLength = () => 120;
    edge2El.getPointAtLength = (d: number) => ({ x: 270, y: 60 + d / 2 });
    expect(graphRef.value?.pulse("e2", { dist: 48 })).toBe(true);
    await nextTick();
    expect(wrapper.find('.j3-graph-comet[data-link="e2"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it("keeps other cards in place when folding and opening a parent", async () => {
    const folded = ref(false);
    const Host = defineComponent({
      render() {
        const nodes: J3GraphNode[] = [
          { id: "p1", label: "Parent 1", x: 0, y: 0, width: 180 },
          { id: "p2", label: "Parent 2", x: 420, y: 0, width: 180 },
          ...(folded.value
            ? []
            : [
                { id: "c1", label: "Child 1", x: 0, y: 120, width: 180 },
                { id: "c2", label: "Child 2", x: 210, y: 120, width: 180 },
              ]),
        ];
        const links: J3GraphLink[] = folded.value
          ? []
          : [
              { id: "l1", from: "p1", to: "c1" },
              { id: "l2", from: "p1", to: "c2" },
            ];
        return h(J3Graph, { nodes, links, layout: "fixed", height: 360 });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const vp = wrapper.find(".j3-graph").element as HTMLElement;
      Object.defineProperty(vp, "clientWidth", { value: 800, configurable: true });
      Object.defineProperty(vp, "clientHeight", { value: 360, configurable: true });
      for (const body of wrapper.findAll(".j3-node-chip-body")) {
        Object.defineProperty(body.element, "offsetHeight", { value: 60, configurable: true });
      }
      await nextTick();
      await nextTick();
      await nextTick();

      const planeBefore = wrapper.find(".j3-graph-plane").attributes("style");
      const p2Before = (wrapper.findAll(".j3-node-chip")[1].element as HTMLElement).style.cssText;

      // Fold parent 1
      folded.value = true;
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wrapper.find(".j3-graph-plane").attributes("style")).toBe(planeBefore);
      expect((wrapper.findAll(".j3-node-chip")[1].element as HTMLElement).style.cssText).toBe(p2Before);

      // Open parent 1 again
      folded.value = false;
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wrapper.find(".j3-graph-plane").attributes("style")).toBe(planeBefore);
      expect((wrapper.findAll(".j3-node-chip")[1].element as HTMLElement).style.cssText).toBe(p2Before);
    } finally {
      wrapper.unmount();
    }
  });

  it("draws multi-row horizontal buses on one shared vertical trunk (top-down and bottom-up) with <= 2 bends and zero crossings", () => {
    // 2 rows of 4 children above parent (like expanded os lead in approved map)
    const nodes: J3GraphNode[] = [
      { id: "os", label: "os", x: 310, y: 240, width: 180 },
      // Row 1 above os (gap between col 1 and col 2 at x=400 where os center sits)
      { id: "r1c0", label: "R1C0", x: 0, y: 120, width: 180 },
      { id: "r1c1", label: "R1C1", x: 200, y: 120, width: 180 },
      { id: "r1c2", label: "R1C2", x: 420, y: 120, width: 180 },
      { id: "r1c3", label: "R1C3", x: 620, y: 120, width: 180 },
      // Row 2 above Row 1
      { id: "r2c0", label: "R2C0", x: 0, y: 0, width: 180 },
      { id: "r2c1", label: "R2C1", x: 200, y: 0, width: 180 },
      { id: "r2c2", label: "R2C2", x: 420, y: 0, width: 180 },
      { id: "r2c3", label: "R2C3", x: 620, y: 0, width: 180 },
    ];
    const links: J3GraphLink[] = nodes.slice(1).map((n) => ({ id: `l-${n.id}`, from: "os", to: n.id! }));
    const coords = computeGraphCoords({
      nodes,
      groups: [],
      nodePlacements: new Map(),
      groupPlacements: new Map(),
      dimensions: nodes.map(() => 50),
      compact: true,
      fixed: true,
      custom: false,
      narrow: false,
      coarse: false,
    });
    const edges = computeGraphEdges(links, coords, []);
    expect(edges).toHaveLength(8);
    const byId = new Map(coords.map((c) => [c.id, c]));
    const sharedStart = edges[0].pts[0];
    expect(sharedStart).toEqual([400, 240]);
    for (const edge of edges) {
      expect(edge.trunk).toBe(true);
      expect(countBends(edge.pts)).toBeLessThanOrEqual(2);
      expect(edge.pts[0]).toEqual(sharedStart);
      expect(edge.pts[1][0]).toBe(400);
      expect(onCardEdge(edge.pts[0], byId.get("os")!)).toBe(true);
      expect(onCardEdge(edge.pts[edge.pts.length - 1], byId.get(edge.link.to)!)).toBe(true);
      for (let i = 1; i < edge.pts.length; i += 1) {
        for (const box of coords) {
          expect(segmentOverlapsBoxInterior(edge.pts[i - 1], edge.pts[i], box)).toBe(false);
        }
      }
    }
  });

  it("brings an opened parent and all its newly shown children into view when they appear outside the viewport", async () => {
    const opened = ref(false);
    const Host = defineComponent({
      render() {
        const nodes: J3GraphNode[] = [
          { id: "p", label: "Parent", x: 100, y: 20, width: 180 },
          { id: "other", label: "Other", x: 340, y: 20, width: 180 },
          ...(opened.value
            ? [
                { id: "c1", label: "Child 1", x: 0, y: -220, width: 180 },
                { id: "c2", label: "Child 2", x: 220, y: -220, width: 180 },
              ]
            : []),
        ];
        const links: J3GraphLink[] = opened.value
          ? [
              { id: "l1", from: "p", to: "c1" },
              { id: "l2", from: "p", to: "c2" },
            ]
          : [];
        return h(J3Graph, { nodes, links, layout: "fixed", height: 320 });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const vp = wrapper.find(".j3-graph").element as HTMLElement;
      Object.defineProperty(vp, "clientWidth", { value: 640, configurable: true });
      Object.defineProperty(vp, "clientHeight", { value: 320, configurable: true });
      for (const body of wrapper.findAll(".j3-node-chip-body")) {
        Object.defineProperty(body.element, "offsetHeight", { value: 50, configurable: true });
      }
      await nextTick();
      await nextTick();
      await nextTick();

      opened.value = true;
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();

      const style = wrapper.find(".j3-graph-plane").attributes("style") ?? "";
      const match = style.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*scale\(([-\d.]+)\)/);
      expect(match).not.toBeNull();
      const dx = Number(match![1]);
      const dy = Number(match![2]);
      const z = Number(match![3]);
      // Parent (y=20..70) and both children (y=-220..-170) must all sit inside [0..640, 0..320]
      for (const box of [
        { x: 100, y: 20, w: 180, h: 50 },
        { x: 0, y: -220, w: 180, h: 50 },
        { x: 220, y: -220, w: 180, h: 50 },
      ]) {
        expect(dx + box.x * z).toBeGreaterThanOrEqual(0);
        expect(dx + (box.x + box.w) * z).toBeLessThanOrEqual(640);
        expect(dy + box.y * z).toBeGreaterThanOrEqual(0);
        expect(dy + (box.y + box.h) * z).toBeLessThanOrEqual(320);
      }
    } finally {
      wrapper.unmount();
    }
  });

  it("does not cascade bringNodesIntoView to grandparents when child links precede parent incoming links (a3.2)", async () => {
    const opened = ref(false);
    const Host = defineComponent({
      render() {
        const nodes: J3GraphNode[] = [
          { id: "left", label: "Left", x: -200, y: 20, width: 140 },
          { id: "gp", label: "Grandparent", x: 530, y: 20, width: 140 },
          { id: "uncle", label: "Distant Uncle", x: 1260, y: 20, width: 140 },
          { id: "p", label: "Parent", x: 530, y: 120, width: 140 },
          ...(opened.value
            ? [
                { id: "c1", label: "Child 1", x: 460, y: 210, width: 120 },
                { id: "c2", label: "Child 2", x: 620, y: 210, width: 120 },
              ]
            : []),
        ];
        // Child links intentionally placed BEFORE gp -> p and gp -> uncle
        const links: J3GraphLink[] = [
          ...(opened.value
            ? [
                { id: "pc1", from: "p", to: "c1" },
                { id: "pc2", from: "p", to: "c2" },
              ]
            : []),
          { id: "gp-p", from: "gp", to: "p" },
          { id: "gp-uncle", from: "gp", to: "uncle" },
        ];
        return h(J3Graph, { nodes, links, layout: "fixed", height: 360 });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const vp = wrapper.find(".j3-graph").element as HTMLElement;
      Object.defineProperty(vp, "clientWidth", { value: 640, configurable: true });
      Object.defineProperty(vp, "clientHeight", { value: 360, configurable: true });
      for (const body of wrapper.findAll(".j3-node-chip-body")) {
        Object.defineProperty(body.element, "offsetHeight", { value: 44, configurable: true });
      }
      await nextTick();
      await nextTick();
      await nextTick();

      // Zoom in on gp + p area so p and its children fit, while uncle (x=1400) is off-screen
      const vm = wrapper.findComponent(J3Graph).vm as unknown as J3GraphMethods;
      vm.zoomIn();
      vm.zoomIn();
      await nextTick();
      const beforeStyle = wrapper.find(".j3-graph-plane").attributes("style");

      opened.value = true;
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wrapper.find(".j3-graph-plane").attributes("style")).toBe(beforeStyle);
    } finally {
      wrapper.unmount();
    }
  });

  it("retains pending forceFit across post-mount height-correction retries (a3.1)", async () => {
    const density = ref<"default" | "compact">("default");
    const Host = defineComponent({
      render() {
        return h(J3Graph, {
          density: density.value,
          layout: "fixed",
          height: 300,
          nodes: [
            { id: "a", label: "Alpha", x: 0, y: 0, width: 200 },
            { id: "b", label: "Beta", x: 400, y: 0, width: 200 },
          ],
          links: [{ id: "ab", from: "a", to: "b" }],
        });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const vp = wrapper.find(".j3-graph").element as HTMLElement;
      Object.defineProperty(vp, "clientWidth", { value: 400, configurable: true });
      Object.defineProperty(vp, "clientHeight", { value: 300, configurable: true });
      let heightReads = 0;
      const setHeights = (initial: number, afterRetry: number) => {
        heightReads = 0;
        for (const body of wrapper.findAll(".j3-node-chip-body")) {
          Object.defineProperty(body.element, "offsetHeight", {
            get: () => (heightReads++ < 2 ? initial : afterRetry),
            configurable: true,
          });
        }
      };
      setHeights(60, 60);
      await nextTick();
      await nextTick();
      await nextTick();

      // Zoom in away from fit, then switch density while simulating a height change on the first read (triggers retry)
      const vm = wrapper.findComponent(J3Graph).vm as unknown as J3GraphMethods;
      vm.zoomIn();
      vm.zoomIn();
      await nextTick();
      const zoomedZoom = vm.zoom;
      expect(zoomedZoom).toBeGreaterThan(0.8);

      setHeights(60, 44);
      density.value = "compact";
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();
      // fitPlane() must have executed on the retry pass, restoring fitted zoom (< zoomedZoom)
      expect(vm.zoom).toBeLessThan(zoomedZoom);
    } finally {
      wrapper.unmount();
    }
  });

  it("draws shared-trunk turns with 10-12 px rounded corners and renders one small ring port per parent exit (#1163)", async () => {
    const nodes: J3GraphNode[] = [
      { id: "p", label: "Director", x: 200, y: 12, width: 200 },
      { id: "c1", label: "Worker 1", x: 20, y: 112, width: 160 },
      { id: "c2", label: "Worker 2", x: 220, y: 112, width: 160 },
      { id: "c3", label: "Worker 3", x: 420, y: 112, width: 160 },
    ];
    const links: J3GraphLink[] = [
      { id: "e1", from: "p", to: "c1" },
      { id: "e2", from: "p", to: "c2" },
      { id: "e3", from: "p", to: "c3" },
    ];
    const none = new Map();
    const coords = computeGraphCoords({
      nodes, groups: [], nodePlacements: none, groupPlacements: none, dimensions: nodes.map(() => 54),
      compact: true, fixed: true, custom: false, narrow: false, coarse: false,
    });
    const edges = computeGraphEdges(links, coords, []);
    expect(edges).toHaveLength(3);
    for (const edge of edges) {
      expect(edge.trunk).toBe(true);
      expect(edge.path).toBe(curvedTrunkPath(edge.pts));
      expect(validateSerializedOrthogonalPath(edge.path, 2)).toBe(true);
    }
    const leftEdge = edges.find((e) => e.id === "e1")!;
    const rightEdge = edges.find((e) => e.id === "e3")!;
    // Both outer branches curve smoothly with generous Q bends (> 8 px, up to TRUNK_CURVE_RADIUS)
    expect(leftEdge.path).toContain(" Q");
    expect(rightEdge.path).toContain(" Q");
    const qMatches = [...leftEdge.path.matchAll(/Q([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+)/g)];
    expect(qMatches).toHaveLength(2);
    const firstTurnRadius = Math.hypot(Number(qMatches[0][3]) - Number(qMatches[0][1]), Number(qMatches[0][4]) - Number(qMatches[0][2]));
    expect(firstTurnRadius).toBeGreaterThanOrEqual(10);
    expect(firstTurnRadius).toBeLessThanOrEqual(TRUNK_CURVE_RADIUS);

    // Mounted J3Graph renders one deduplicated small round port where the shared trunk leaves the parent
    const wrapper = mount(J3Graph, {
      props: { nodes, links, layout: "fixed", modelValue: "c1" },
      attachTo: document.body,
    });
    try {
      await nextTick();
      await nextTick();
      const ports = wrapper.findAll("circle.j3-graph-port");
      expect(ports).toHaveLength(1);
      expect(ports[0].attributes("data-node")).toBe("p");
      expect(Number(ports[0].attributes("r"))).toBe(3);
      expect(ports[0].classes()).toContain("j3-graph-port--active");
    } finally {
      wrapper.unmount();
    }
  });

  it("renders J3NodeChip context and tokens only from real data and never invents values (#1177)", () => {
    const withRealData = mount(J3NodeChip, {
      props: {
        label: "Fleet builder",
        role: "builder",
        color: "green",
        state: "working",
        meta: "Checking fleet spine",
        context: 42,
        tokens: "12.4k",
        density: "compact",
      },
    });
    expect(withRealData.find(".j3-node-chip-line--counts").exists()).toBe(true);
    expect(withRealData.find(".j3-node-chip-line--counts").text()).toContain("42% ctx · 12.4k");
    expect(withRealData.find(".j3-node-chip-body").attributes("style")).toContain("--_j3-node-icon-color: var(--color-v5-green)");
    withRealData.unmount();

    const withoutUsage = mount(J3NodeChip, {
      props: {
        label: "Idle reviewer",
        role: "reviewer",
        state: "idle",
        meta: "Waiting on push",
        counts: Number.NaN,
        context: Number.NaN,
        tokens: "",
        density: "compact",
      },
    });
    expect(withoutUsage.find(".j3-node-chip-line--counts").exists()).toBe(false);
    withoutUsage.unmount();
  });

  it("renders 30-agent top-down fleet with <= 3 workers then +N more, shared-trunk selection, and phone indented list (#1177)", async () => {
    const makeWorkers = (prefix: string, count: number): J3GraphNode[] =>
      Array.from({ length: count }, (_, i) => ({
        id: `${prefix}-w${i + 1}`,
        label: `Worker ${prefix}-${i + 1}`,
        role: i % 2 === 0 ? "builder" : "reviewer",
        color: i % 2 === 0 ? "green" : "violet",
        state: i === 0 ? "working" : "ok",
        meta: `Step ${i + 1}`,
        ...(i === 0 ? { context: 35, tokens: "8.2k" } : {}),
      }));

    const fleetNodes: J3GraphNode[] = [
      { id: "lead", label: "theme lead", role: "lead", color: "accent", state: "working", meta: "Leading fleet", x: 492, y: 12, width: 276 },
      { id: "o1", label: "Orch 1", role: "orchestrator", color: "gold", state: "working", meta: "Fleet map", x: 16, y: 120, width: 292, children: makeWorkers("o1", 8) },
      { id: "o2", label: "Orch 2", role: "orchestrator", color: "violet", state: "working", meta: "Flame graph", x: 328, y: 120, width: 292, children: makeWorkers("o2", 6) },
      { id: "o3", label: "Orch 3", role: "orchestrator", color: "green", state: "review", meta: "Handoff view", x: 640, y: 120, width: 292, children: makeWorkers("o3", 6) },
      { id: "o4", label: "Orch 4", role: "orchestrator", color: "bright", state: "queued", meta: "Mobile zoom", x: 952, y: 120, width: 292, children: makeWorkers("o4", 5) },
    ];
    const fleetLinks: J3GraphLink[] = [
      { id: "h1", from: "lead", to: "o1" },
      { id: "h2", from: "lead", to: "o2" },
      { id: "h3", from: "lead", to: "o3" },
      { id: "h4", from: "lead", to: "o4" },
    ];

    const wrapper = mount(J3Graph, {
      props: { nodes: fleetNodes, links: fleetLinks, layout: "fixed", density: "compact", modelValue: "o1-w1" },
      attachTo: document.body,
    });
    try {
      await nextTick();
      await nextTick();
      // 4 orchestrator fleets, each showing at most 3 workers initially plus "+N more"
      const fleets = wrapper.findAll(".j3-graph-fleet");
      expect(fleets).toHaveLength(4);
      expect(fleets[0].findAll(".j3-graph-fleet-chip")).toHaveLength(3);
      expect(fleets[0].find(".j3-graph-fleet-more").text()).toBe("+5 more");
      expect(fleets[1].find(".j3-graph-fleet-more").text()).toBe("+3 more");
      expect(fleets[3].find(".j3-graph-fleet-more").text()).toBe("+2 more");

      // Selecting a worker highlights its parent orchestrator's trunk edge
      const selectedEdge = wrapper.find('path.j3-graph-edge[data-link="h1"]');
      expect(selectedEdge.attributes("stroke")).toBe("var(--color-v5-bright)");

      // Clicking "+5 more" expands all 8 workers and switches label to "Show fewer"
      await fleets[0].find(".j3-graph-fleet-more").trigger("click");
      await nextTick();
      expect(fleets[0].findAll(".j3-graph-fleet-chip")).toHaveLength(8);
      expect(fleets[0].find(".j3-graph-fleet-more").text()).toBe("Show fewer");
      await fleets[0].find(".j3-graph-fleet-more").trigger("click");
      await nextTick();
      expect(fleets[0].findAll(".j3-graph-fleet-chip")).toHaveLength(3);
    } finally {
      wrapper.unmount();
    }
  });

  it("syncs J3Status working mark animations to document timeline startTime = 0 (one shared clock, #1177)", async () => {
    const fakeAnim = { animationName: "j3-status-working", startTime: 420 } as unknown as Animation;
    const origGetAnimations = SVGElement.prototype.getAnimations;
    SVGElement.prototype.getAnimations = vi.fn(() => [fakeAnim]);
    try {
      const status = mount(J3Status, { props: { state: "working" } });
      await nextTick();
      expect(fakeAnim.startTime).toBe(0);
      status.unmount();
    } finally {
      SVGElement.prototype.getAnimations = origGetAnimations;
    }
  });
});

describe("J3Graph readable initial zoom on narrow viewports (#1185)", () => {
  const wideNodes: J3GraphNode[] = [
    { id: "director", label: "Director", x: 460, y: 12, width: 240 },
    { id: "left", label: "Left lead", x: 20, y: 120, width: 240 },
    { id: "mid", label: "Mid lead", x: 460, y: 120, width: 240 },
    { id: "right", label: "Right lead", x: 900, y: 120, width: 240 },
  ];
  const wideLinks: J3GraphLink[] = [
    { id: "l1", from: "director", to: "left" },
    { id: "l2", from: "director", to: "mid" },
    { id: "l3", from: "director", to: "right" },
  ];

  const mountSized = async (
    props: Record<string, unknown>,
    viewportWidth: number,
    viewportHeight = 460,
  ) => {
    const wrapper = mount(J3Graph, {
      attachTo: document.body,
      props,
    });
    const vp = wrapper.find(".j3-graph").element as HTMLElement;
    Object.defineProperty(vp, "clientWidth", { value: viewportWidth, configurable: true });
    Object.defineProperty(vp, "clientHeight", { value: viewportHeight, configurable: true });
    for (const body of wrapper.findAll(".j3-node-chip-body")) {
      Object.defineProperty(body.element, "offsetHeight", { value: 60, configurable: true });
    }
    await nextTick();
    await nextTick();
    await nextTick();
    return wrapper;
  };

  it("opens a wide fixed-layout map at readable zoom centered on the root card on a phone viewport, and fits on demand", async () => {
    const wrapper = await mountSized(
      { nodes: wideNodes, links: wideLinks, layout: "fixed", density: "compact", modelValue: "left", height: 460 },
      380,
      460,
    );
    try {
      const vm = wrapper.vm as unknown as J3GraphMethods;
      const vp = wrapper.find(".j3-graph");
      // Whole-map fit would be (380 - 20) / 1120 = 0.321; phone opens at readable 80% with pan enabled.
      expect(vm.zoom).toBeCloseTo(0.8, 3);
      expect(vp.classes()).toContain("j3-graph--zoomed");
      expect(wrapper.find(".j3-graph-zoom-output").text()).toBe("80%");

      // Root card (director: x=460..700, center=580) is centered horizontally in the 380 px viewport.
      const style = wrapper.find(".j3-graph-plane").attributes("style") ?? "";
      const m = style.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
      expect(m).not.toBeNull();
      const dx = Number(m![1]);
      const dy = Number(m![2]);
      const rootLeft = dx + 460 * vm.zoom;
      const rootRight = dx + 700 * vm.zoom;
      const rootTop = dy + 12 * vm.zoom;
      const rootBottom = dy + 72 * vm.zoom;
      expect(rootLeft).toBeGreaterThanOrEqual(0);
      expect(rootRight).toBeLessThanOrEqual(380);
      expect(rootTop).toBeGreaterThanOrEqual(0);
      expect(rootBottom).toBeLessThanOrEqual(460);

      // Fit to view button zooms out to the whole map and clears zoomed pan lock.
      await wrapper.find(".j3-graph-fit").trigger("click");
      await nextTick();
      expect(vm.zoom).toBeLessThan(0.4);
      expect(vp.classes()).not.toContain("j3-graph--zoomed");
    } finally {
      wrapper.unmount();
    }
  });

  it("keeps whole-map fitPlane on wide desktop viewports and on static (controls: false) narrow maps", async () => {
    const desktop = await mountSized(
      { nodes: wideNodes, links: wideLinks, layout: "fixed", density: "compact", height: 460 },
      1200,
      460,
    );
    try {
      const vm = desktop.vm as unknown as J3GraphMethods;
      expect(vm.zoom).toBeCloseTo(1, 3);
      expect(desktop.find(".j3-graph").classes()).not.toContain("j3-graph--zoomed");
    } finally {
      desktop.unmount();
    }

    const staticPhone = await mountSized(
      { nodes: wideNodes, links: wideLinks, layout: "fixed", density: "compact", controls: false, height: 460 },
      380,
      460,
    );
    try {
      const vm = staticPhone.vm as unknown as J3GraphMethods;
      expect(vm.zoom).toBeLessThan(0.4);
      expect(staticPhone.find(".j3-graph").classes()).not.toContain("j3-graph--zoomed");
    } finally {
      staticPhone.unmount();
    }
  });

  it("centers on modelValue on narrow wide maps without a root hierarchy, and clamps zoom for oversized cards", async () => {
    const linklessNodes: J3GraphNode[] = [
      { id: "n1", label: "First", x: 0, y: 12, width: 200 },
      { id: "n2", label: "Second", x: 500, y: 12, width: 200 },
      { id: "n3", label: "Third", x: 1000, y: 12, width: 200 },
    ];
    const wrapper = await mountSized(
      { nodes: linklessNodes, links: [], layout: "fixed", density: "compact", modelValue: "n2", height: 300 },
      360,
      300,
    );
    try {
      const vm = wrapper.vm as unknown as J3GraphMethods;
      expect(vm.zoom).toBeCloseTo(0.8, 3);
      const style = wrapper.find(".j3-graph-plane").attributes("style") ?? "";
      const m = style.match(/translate\(([-\d.]+)px,/);
      const dx = Number(m![1]);
      // n2 center is 600 -> screen x = dx + 600 * 0.8 should sit near viewport center 180.
      expect(dx + 600 * vm.zoom).toBeCloseTo(180, 1);
    } finally {
      wrapper.unmount();
    }

    const oversizedNodes: J3GraphNode[] = [
      { id: "big", label: "Wide card", x: 0, y: 12, width: 500 },
      { id: "other", label: "Other", x: 700, y: 12, width: 500 },
    ];
    const clamped = await mountSized(
      { nodes: oversizedNodes, links: [{ id: "e1", from: "big", to: "other" }], layout: "fixed", density: "compact", height: 300 },
      320,
      300,
    );
    try {
      const vm = clamped.vm as unknown as J3GraphMethods;
      // Card width 500 clamped to (320 - 32) / 500 = 0.576 so the root card itself fits inside the viewport.
      expect(vm.zoom).toBeCloseTo((320 - 32) / 500, 3);
      expect(clamped.find(".j3-graph").classes()).toContain("j3-graph--zoomed");
    } finally {
      clamped.unmount();
    }
  });
});
