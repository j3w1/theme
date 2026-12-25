import { describe, expect, it, vi } from "vitest";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import { mount } from "@vue/test-utils";
import UI, {
  J3Provider,
  J3Sparkline,
  components,
  type J3ChartItem,
} from "../src/index";
import { CHART_COLOR_ROLES, SPARKLINE_RUNTIME_TOKENS } from "../src/metadata/charts";
import { computeCoreExtents, normalizePlotData } from "../src/primitives/charts";

describe("J3Sparkline (C3-05b)", () => {
  it("exports J3Sparkline from @j3w1/ui and registers it globally", () => {
    expect(components.J3Sparkline).toBe(J3Sparkline);
    const app = createSSRApp({ render: () => null }).use(UI);
    expect(app.component("J3Sparkline")).toBe(J3Sparkline);
    for (const token of SPARKLINE_RUNTIME_TOKENS) {
      expect(token).toMatch(/^--color-v5-/);
      expect(token).not.toMatch(/blue|sky|cyan/i);
    }
  });

  it("renders compact line (up, down, flat) and bar sparklines with exact ARIA slider contract", () => {
    for (const [label, items] of [
      ["Orders up", [4, 7, 9, 12, 15]],
      ["Errors down", [15, 12, 8, 5, 2]],
      ["Steady", [8, 8, 8, 8, 8]],
    ] as const) {
      const w = mount(J3Sparkline, { props: { label, items } });
      expect(w.attributes("data-j3-cmp")).toBe("J3Sparkline");
      expect(w.classes()).toContain("j3-sparkline");
      expect(w.classes()).toContain("j3-chart--compact");
      const svg = w.find("svg.j3-point");
      expect(svg.exists()).toBe(true);
      expect(svg.attributes("role")).toBe("slider");
      expect(svg.attributes("tabindex")).toBe("0");
      expect(svg.attributes("aria-label")).toBe(label);
      expect(svg.attributes("aria-valuemin")).toBe("1");
      expect(svg.attributes("aria-valuemax")).toBe(String(items.length));
      expect(w.findAll("svg.j3-point line")).toHaveLength(items.length - 1);
      expect(w.find("button.j3-plot-toggle").exists()).toBe(false);
      expect(w.find(".j3-axis").exists()).toBe(false);
      w.unmount();
    }

    const bar = mount(J3Sparkline, {
      props: { label: "Orders bar", type: "bar", items: [4, 8, 6, 10, 13] },
    });
    expect(bar.attributes("data-j3-cmp")).toBe("J3Sparkline");
    expect(bar.classes()).toContain("j3-sparkline");
    expect(bar.findAll("svg.j3-point rect[data-bar]")).toHaveLength(5);
    expect(bar.findAll("svg.j3-point line")).toHaveLength(0);
    bar.unmount();
  });

  it("renders a visible resting point marker for single-point and isolated line sparklines (never an empty SVG)", () => {
    for (const items of [[42], [0], [-5]]) {
      const single = mount(J3Sparkline, { props: { label: "Single point", items } });
      const circles = single.findAll("svg.j3-point circle");
      expect(circles).toHaveLength(1);
      const cx = Number(circles[0]!.attributes("cx"));
      const cy = Number(circles[0]!.attributes("cy"));
      const r = Number(circles[0]!.attributes("r"));
      expect(Number.isFinite(cx) && cx > 0).toBe(true);
      expect(Number.isFinite(cy) && cy > 0).toBe(true);
      expect(r).toBeGreaterThan(0);
      single.unmount();
    }

    // Isolated finite sample surrounded by missing values also gets a resting circle marker.
    const isolated = mount(J3Sparkline, {
      props: { label: "Isolated", items: [null, 15, Number.NaN] },
    });
    expect(isolated.findAll("svg.j3-point circle")).toHaveLength(1);
    expect(isolated.findAll("svg.j3-point text")).toHaveLength(2);
    expect(isolated.html()).not.toMatch(/NaN|Infinity/);
    isolated.unmount();

    const singleBar = mount(J3Sparkline, {
      props: { label: "Single bar", type: "bar", items: [42] },
    });
    expect(singleBar.findAll("svg.j3-point rect[data-bar]")).toHaveLength(1);
    singleBar.unmount();
  });

  it("handles negative, mixed, zero, NaN, Infinity, and Number.MAX_VALUE series safely without NaN SVG coordinates", () => {
    // Negative line series maps distinct values to distinct vertical coordinates.
    const negLine = mount(J3Sparkline, {
      props: { label: "Negative trend", items: [-1, -9, -3] },
    });
    const lines = negLine.findAll("svg.j3-point line");
    expect(lines).toHaveLength(2);
    const ys = [
      Number(lines[0]!.attributes("y1")),
      Number(lines[0]!.attributes("y2")),
      Number(lines[1]!.attributes("y2")),
    ];
    expect(ys.every(Number.isFinite)).toBe(true);
    expect(ys[0]).toBeLessThan(ys[1]!);
    expect(ys[2]).toBeLessThan(ys[1]!);
    expect(ys[0]).toBeLessThan(ys[2]!);
    negLine.unmount();

    // Negative and mixed bar series stay finite with positive bar heights.
    for (const items of [
      [-1, -9, -3],
      [-10, 0, 10],
      [0, 0, 0],
      [Number.NaN, 12, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, 24],
      [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, null],
      [-Number.MAX_VALUE, 0, Number.MAX_VALUE],
      [Number.MAX_VALUE, Number.MAX_VALUE / 2],
    ] as const) {
      for (const type of ["line", "bar"] as const) {
        const w = mount(J3Sparkline, { props: { label: `Edge ${type}`, type, items } });
        const html = w.html();
        expect(html).not.toMatch(/NaN|Infinity/);
        for (const el of w.findAll("svg.j3-point line, svg.j3-point circle, svg.j3-point rect")) {
          for (const attr of ["x", "y", "x1", "x2", "y1", "y2", "cx", "cy", "width", "height"]) {
            const raw = el.attributes(attr);
            if (raw !== undefined) {
              expect(Number.isFinite(Number(raw)), `${type} ${attr}=${raw}`).toBe(true);
            }
          }
        }
        w.unmount();
      }
    }
  });

  it("handles 70,000-point series without stack overflow in shared primitives and renders 200-point DOM mount cleanly", () => {
    const huge = Array.from({ length: 70_000 }, (_, i) => (i % 100) - 50);
    const norm = normalizePlotData({ items: huge, type: "sparkline" });
    expect(norm.bars).toHaveLength(70_000);
    const cells = norm.bars.map((row, i) => ({ v: huge[i]!, num: row[0] ?? null }));
    const extents = computeCoreExtents(cells);
    expect(extents.minVal).toBe(-50);
    expect(extents.maxVal).toBe(49);

    const medium = Array.from({ length: 200 }, (_, i) => (i % 25) + 1);
    const w = mount(J3Sparkline, { props: { label: "Large sparkline", items: medium } });
    expect(w.findAll("svg.j3-point line")).toHaveLength(199);
    expect(w.html()).not.toMatch(/NaN|Infinity/);
    w.unmount();
  });

  it("restricts color prop and item overrides to approved v5 roles and ignores arbitrary CSS colours", () => {
    // Approved color prop on line sparkline
    const goldLine = mount(J3Sparkline, {
      props: { label: "Gold line", color: "gold", items: [4, 8, 6] },
    });
    for (const ln of goldLine.findAll("svg.j3-point line")) {
      expect(ln.attributes("stroke")).toBe(CHART_COLOR_ROLES.gold);
    }
    goldLine.unmount();

    // Approved color prop on single-point line sparkline
    const greenSingle = mount(J3Sparkline, {
      props: { label: "Green point", color: "green", items: [12] },
    });
    expect(greenSingle.find("svg.j3-point circle").attributes("fill")).toBe(CHART_COLOR_ROLES.green);
    greenSingle.unmount();

    // Approved color prop on bar sparkline + item override precedence
    const goldBars = mount(J3Sparkline, {
      props: {
        label: "Gold bars",
        type: "bar",
        color: "gold",
        items: [{ value: 4 }, { value: 9, color: "green" }, { value: 6, color: "blue" as unknown as "gold" }],
      },
    });
    const rects = goldBars.findAll("svg.j3-point rect[data-bar]");
    expect(rects).toHaveLength(3);
    expect(rects[0]!.attributes("fill")).toBe(CHART_COLOR_ROLES.gold);
    expect(rects[1]!.attributes("fill")).toBe(CHART_COLOR_ROLES.green);
    expect(rects[2]!.attributes("fill")).toBe(CHART_COLOR_ROLES.gold);
    goldBars.unmount();

    // Invalid arbitrary CSS colour strings are rejected on both prop and items
    for (const bad of ["blue", "#0000ff", "rgb(0, 0, 255)", "cornflowerblue"]) {
      const badLine = mount(J3Sparkline, {
        props: {
          label: "Bad colour line",
          color: bad as unknown as "accent",
          items: [
            { value: 4, color: bad as unknown as "accent" },
            { value: 8, color: bad as unknown as "accent" },
          ],
        },
      });
      for (const ln of badLine.findAll("svg.j3-point line")) {
        expect(ln.attributes("stroke")).toBe("var(--color-v5-accent)");
      }
      expect(badLine.html()).not.toContain(bad);
      badLine.unmount();

      const badBar = mount(J3Sparkline, {
        props: {
          label: "Bad colour bar",
          type: "bar",
          color: bad as unknown as "accent",
          items: [{ value: 5, color: bad as unknown as "accent" }],
        },
      });
      expect(badBar.find("svg.j3-point rect[data-bar]").attributes("fill")).toBe("var(--color-v5-accent)");
      expect(badBar.html()).not.toContain(bad);
      badBar.unmount();
    }
  });

  it("delegates loading, empty, and error states cleanly and forwards retry and selectable to composed children", async () => {
    // Empty state
    const empty = mount(J3Sparkline, {
      props: { label: "Empty", items: [], selectable: false },
    });
    expect(empty.attributes("data-j3-cmp")).toBe("J3EmptyState");
    expect(empty.classes()).not.toContain("j3-sparkline");
    expect(empty.attributes("data-j3-selectable")).toBe("false");
    empty.unmount();

    // Loading state takes precedence over error and items
    const loading = mount(J3Sparkline, {
      props: { label: "Orders", items: [1, 2, 3], loading: true, error: "Ignored", selectable: "all" },
    });
    expect(loading.attributes("data-j3-cmp")).toBe("J3Skeleton");
    expect(loading.classes()).not.toContain("j3-sparkline");
    expect(loading.attributes("data-j3-selectable")).toBe("all");
    loading.unmount();

    // Error state takes precedence over items and forwards retry + selectable
    const err = mount(J3Sparkline, {
      props: { label: "Orders", items: [1, 2, 3], error: "Feed timed out", selectable: false },
    });
    expect(err.attributes("data-j3-cmp")).toBe("J3ErrorState");
    expect(err.classes()).not.toContain("j3-sparkline");
    expect(err.attributes("data-j3-selectable")).toBe("false");
    expect(err.text()).toContain("Feed timed out");
    await err.find("button.j3-error-state-retry").trigger("click");
    expect(err.emitted("retry")).toHaveLength(1);
    err.unmount();

    // Provider selectable inheritance and explicit override on populated sparkline
    const provided = mount(J3Provider, {
      props: { selectable: false },
      slots: {
        default: () => [
          h(J3Sparkline, { id: "inherited", label: "Inherited", items: [2, 4, 6] }),
          h(J3Sparkline, { id: "overridden", label: "Overridden", items: [2, 4, 6], selectable: "all" }),
        ],
      },
    });
    expect(provided.find("#inherited").attributes("data-j3-selectable")).toBe("false");
    expect(provided.find("#overridden").attributes("data-j3-selectable")).toBe("all");
    provided.unmount();
  });

  it("supports keyboard stepping, polite live readouts, Enter/Space select emission, and Escape/blur reset", async () => {
    const items: J3ChartItem[] = [
      { label: "Mon", value: 4 },
      { label: "Tue", value: 9 },
      { label: "Wed", value: 6 },
    ];
    const w = mount(J3Sparkline, { props: { label: "Orders", items } });
    const svg = w.find("svg.j3-point");
    const output = w.find("figcaption output");
    expect(output.attributes("aria-live")).toBe("polite");
    expect(output.text()).toBe("");

    await svg.trigger("focus");
    expect(output.text()).toBe("Mon · 4");
    expect(svg.attributes("aria-valuenow")).toBe("1");

    await svg.trigger("keydown", { key: "ArrowRight" });
    expect(output.text()).toBe("Tue · 9");
    expect(svg.attributes("aria-valuenow")).toBe("2");

    await svg.trigger("keydown", { key: "End" });
    expect(output.text()).toBe("Wed · 6");
    expect(svg.attributes("aria-valuenow")).toBe("3");

    await svg.trigger("keydown", { key: "Home" });
    expect(output.text()).toBe("Mon · 4");

    await svg.trigger("keydown", { key: "Enter" });
    await svg.trigger("keydown", { key: " " });
    const emitted = w.emitted("select");
    expect(emitted).toHaveLength(2);
    expect(emitted![0]).toEqual([items[0], 0, 0]);
    expect(emitted![0]![0]).toBe(items[0]);

    await svg.trigger("keydown", { key: "Escape" });
    expect(output.text()).toBe("");

    await svg.trigger("focus");
    expect(output.text()).toBe("Mon · 4");
    await svg.trigger("blur");
    expect(output.text()).toBe("");
    w.unmount();
  });

  it("disconnects ResizeObserver on unmount and hydrates SSR markup without mismatches", async () => {
    const disconnect = vi.fn();
    const observe = vi.fn();
    const savedRO = globalThis.ResizeObserver;
    class MockRO {
      observe = observe;
      disconnect = disconnect;
      unobserve = vi.fn();
    }
    vi.stubGlobal("ResizeObserver", MockRO);
    try {
      const w = mount(J3Sparkline, { props: { label: "Latency", items: [7, 11, 10, 6, 9] } });
      await nextTick();
      expect(observe).toHaveBeenCalled();
      w.unmount();
      expect(disconnect).toHaveBeenCalled();
    } finally {
      vi.stubGlobal("ResizeObserver", savedRO);
    }

    // SSR without ResizeObserver
    vi.stubGlobal("ResizeObserver", undefined);
    let html = "";
    const tree = () =>
      h(J3Provider, null, () => [
        h(J3Sparkline, { label: "Orders", type: "bar", items: [4, 8, 6, 10] }),
        h(J3Sparkline, { label: "Latency", items: [7, 11, 10, 6, 9] }),
        h(J3Sparkline, { label: "Single", items: [42] }),
        h(J3Sparkline, { label: "Loading", loading: true }),
        h(J3Sparkline, { label: "Error", error: "Unavailable" }),
        h(J3Sparkline, { label: "Empty", items: [] }),
      ]);
    try {
      html = await renderToString(createSSRApp(tree).use(UI));
      expect(html).toContain("j3-sparkline");
      expect(html).toContain('data-j3-cmp="J3Sparkline"');
      expect(html).not.toMatch(/NaN|Infinity/);
    } finally {
      vi.stubGlobal("ResizeObserver", savedRO);
    }

    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    const app = createSSRApp(tree).use(UI);
    app.mount(host);
    const hydrationWarnings = warn.mock.calls.filter((call) =>
      call.some((arg) => typeof arg === "string" && /hydrat/i.test(arg)),
    );
    expect(hydrationWarnings).toEqual([]);
    app.unmount();
    host.remove();
    warn.mockRestore();
  });

  it("densifies sparse items arrays cleanly in both DOM mount and Node SSR without throwing (a2.2)", async () => {
    const allHoles = new Array<number>(2);
    // eslint-disable-next-line no-sparse-arrays
    const withHole = [1, , 3] as unknown as readonly number[];

    for (const type of ["line", "bar"] as const) {
      const holesDom = mount(J3Sparkline, { props: { label: `Holes ${type}`, type, items: allHoles } });
      expect(holesDom.attributes("data-j3-cmp")).toBe("J3Sparkline");
      expect(holesDom.findAll("svg.j3-point text").map((n) => n.text())).toEqual(["—", "—"]);
      expect(holesDom.html()).not.toMatch(/NaN|Infinity/);
      holesDom.unmount();

      const holesSsr = await renderToString(
        createSSRApp(() => h(J3Sparkline, { label: `Holes SSR ${type}`, type, items: allHoles })).use(UI),
      );
      expect(holesSsr).toContain('data-j3-cmp="J3Sparkline"');
      expect(holesSsr).toContain("—");
      expect(holesSsr).not.toMatch(/NaN|Infinity/);

      const mixedDom = mount(J3Sparkline, { props: { label: `Sparse ${type}`, type, items: withHole } });
      expect(mixedDom.findAll("svg.j3-point text").map((n) => n.text())).toEqual(["—"]);
      if (type === "line") {
        // Indices 0 and 2 are isolated around the missing index 1, so each renders a resting marker.
        expect(mixedDom.findAll("svg.j3-point circle")).toHaveLength(2);
        expect(mixedDom.findAll("svg.j3-point line")).toHaveLength(0);
      } else {
        const bars = mixedDom.findAll("svg.j3-point rect[data-bar]");
        expect(bars).toHaveLength(2);
        expect(bars[0]!.attributes("data-bar")).toBe("0-0");
        expect(bars[1]!.attributes("data-bar")).toBe("2-0");
      }
      expect(mixedDom.html()).not.toMatch(/NaN|Infinity/);
      mixedDom.unmount();

      const mixedSsr = await renderToString(
        createSSRApp(() => h(J3Sparkline, { label: `Sparse SSR ${type}`, type, items: withHole })).use(UI),
      );
      expect(mixedSsr).toContain('data-j3-cmp="J3Sparkline"');
      expect(mixedSsr).toContain("—");
      expect(mixedSsr).not.toMatch(/NaN|Infinity/);
    }
  });

  it("blocks undeclared J3Chart props from fallthrough while forwarding safe root DOM attrs (a2.3)", async () => {
    const clicked = vi.fn();
    const attrs = {
      id: "spark-guarded",
      class: "custom-spark",
      style: "margin-inline: 2px",
      "data-testid": "orders-spark",
      "data-j3-cmp": "SpoofedCmp",
      "aria-describedby": "spark-note",
      title: "Orders trend",
      dir: "ltr",
      lang: "en",
      onClick: clicked,
      compact: false,
      height: 240,
      axis: true,
      grouped: true,
      series: [{ color: "green" }],
      values: "all",
      showValues: true,
      legend: true,
      table: true,
    } as Record<string, unknown>;

    const w = mount(J3Sparkline, {
      props: { label: "Guarded bar", type: "bar", items: [4, 8, 6] },
      attrs,
    });
    expect(w.element.tagName).toBe("FIGURE");
    expect(w.attributes("id")).toBe("spark-guarded");
    expect(w.classes()).toContain("j3-sparkline");
    expect(w.classes()).toContain("j3-chart--compact");
    expect(w.classes()).toContain("custom-spark");
    expect(w.attributes("data-testid")).toBe("orders-spark");
    expect(w.attributes("data-j3-cmp")).toBe("J3Sparkline");
    expect(w.attributes("aria-describedby")).toBe("spark-note");
    expect(w.attributes("title")).toBe("Orders trend");
    expect(w.find(".j3-plot").exists()).toBe(false);
    expect(w.find("button.j3-plot-toggle").exists()).toBe(false);
    expect(w.find(".j3-axis").exists()).toBe(false);
    expect(w.find("svg.j3-point").attributes("style")).toContain("height: 44px");
    // Undeclared series attr must NOT override color filtering (default accent fill remains).
    for (const bar of w.findAll("svg.j3-point rect[data-bar]")) {
      expect(bar.attributes("fill")).toBe("var(--color-v5-accent)");
    }
    await w.trigger("click");
    expect(clicked).toHaveBeenCalledTimes(1);
    w.unmount();

    // Node SSR check: undeclared :compact="false" and :series cannot expand or recolour J3Sparkline.
    const ssrHtml = await renderToString(
      createSSRApp(() =>
        h(J3Sparkline, {
          label: "Guarded bar SSR",
          type: "bar",
          items: [4, 8, 6],
          ...attrs,
        }),
      ).use(UI),
    );
    expect(ssrHtml).toContain("j3-sparkline");
    expect(ssrHtml).toContain("j3-chart--compact");
    expect(ssrHtml).toContain("custom-spark");
    expect(ssrHtml).toContain('data-j3-cmp="J3Sparkline"');
    expect(ssrHtml).toContain('data-testid="orders-spark"');
    expect(ssrHtml).toContain("height:44px");
    expect(ssrHtml).not.toContain("j3-plot-toggle");
    expect(ssrHtml).not.toContain("height:160px");
    expect(ssrHtml).not.toContain("height:240px");
    expect(ssrHtml).not.toContain("var(--color-v5-green)");
    expect(ssrHtml).not.toContain("SpoofedCmp");

    // Undeclared series attr also cannot bypass invalid color filtering on line sparklines.
    const badColorLine = mount(J3Sparkline, {
      props: { label: "Bad color line", color: "blue" as unknown as "accent", items: [4, 9, 6] },
      attrs: { series: [{ color: "green" }], compact: false } as Record<string, unknown>,
    });
    for (const ln of badColorLine.findAll("svg.j3-point line")) {
      expect(ln.attributes("stroke")).toBe("var(--color-v5-accent)");
    }
    expect(badColorLine.classes()).toContain("j3-chart--compact");
    badColorLine.unmount();
  });
});
