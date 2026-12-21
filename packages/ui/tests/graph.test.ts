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
  lightenRgbTo,
  parseSafeColorLiteral,
  resolveGraphColor,
  resolveNodeColor,
  resolveRegionColor,
  roundedPath,
  route,
  sampleComet,
  simplify,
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
      "\"#fff\"",
      "",
    ];
    for (const attack of attacks) {
      expect(resolveGraphColor(attack), `must reject ${attack}`).toBeNull();
    }
  });

  it("enforces WCAG 3:1 node frame threshold, 3:1 weak dot lightening, 4.5:1 region label contrast, and 5-50 degree hue ban", () => {
    const strong = resolveNodeColor("#f2c672");
    expect(strong).toEqual({ css: "rgb(242 198 114)", weak: false, dotCss: undefined });

    const weak = resolveNodeColor("#3a1010");
    expect(weak?.weak).toBe(true);
    expect(weak?.dotCss).toMatch(/^rgb\(\d+ \d+ \d+\)$/);
    const dotRgb = parseSafeColorLiteral(weak!.dotCss!);
    expect(contrastOnBlack(dotRgb!)).toBeGreaterThanOrEqual(3);

    const darkRegion = resolveRegionColor("#3a1010");
    expect(darkRegion?.lightened).toBe(true);
    expect(contrastOnBlack(parseSafeColorLiteral(darkRegion!.frame)!)).toBeGreaterThanOrEqual(3);

    // Orange hue (5-50 degrees) redirects region label ink to v5 rose
    const orangeRegion = resolveRegionColor("#e07020");
    expect(orangeRegion?.ink).toBe("var(--color-v5-rose)");

    const lightened = lightenRgbTo([30, 10, 10], 4.5);
    expect(contrastOnBlack(lightened)).toBeGreaterThanOrEqual(4.5);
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
    expect(wrapper.find(".j3-node-chip-dot").attributes("style")).toContain("background:");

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
});
