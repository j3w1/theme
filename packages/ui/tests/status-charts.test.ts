import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { describe, expect, it, vi } from "vitest";
import { resolveStackBarScale } from "../src/primitives/charts";
import UI, {
  J3Gauge,
  J3Latency,
  J3Provider,
  J3StackBar,
  type J3GaugeItem,
  type J3GaugeTone,
  type J3StackBarItem,
} from "../src/index";

const CAPACITY: J3StackBarItem[] = [
  { label: "Photos", value: 48 },
  { label: "Logs", value: 26 },
  { label: "Cache", value: 16 },
  { label: "Free", value: 10 },
];

describe("J3StackBar", () => {
  it("renders populated segments with warm palette roles, aria summary, and interactive legend buttons", async () => {
    const wrapper = mount(J3StackBar, {
      props: { label: "Capacity", items: CAPACITY },
    });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3StackBar");
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
    expect(wrapper.find(".j3-stack-bar-title").text()).toBe("Capacity");

    const track = wrapper.find(".j3-stack-bar-track");
    expect(track.attributes("role")).toBe("img");
    expect(track.attributes("aria-label")).toBe("Capacity: Photos 48, Logs 26, Cache 16, Free 10");

    const segs = wrapper.findAll(".j3-stack-bar-seg");
    expect(segs).toHaveLength(4);
    expect(segs[0]!.attributes("style")).toContain("width: 48%");
    expect(segs[0]!.attributes("style")).toContain("--_j3-seg-fill: var(--color-v5-accent)");
    expect(segs[0]!.attributes("style")).not.toContain("background-color");
    expect(segs[1]!.attributes("style")).toContain("width: 26%");
    expect(segs[1]!.attributes("style")).toContain("--_j3-seg-fill: var(--color-v5-gold)");
    expect(segs[2]!.attributes("style")).toContain("width: 16%");
    expect(segs[2]!.attributes("style")).toContain("--_j3-seg-fill: var(--color-v5-green)");
    expect(segs[3]!.attributes("style")).toContain("width: 10%");
    expect(segs[3]!.attributes("style")).toContain("--_j3-seg-fill: var(--color-v5-violet)");
    expect(segs.map((s) => s.attributes("data-series"))).toEqual(["0", "1", "2", "3"]);

    const dots = wrapper.findAll(".j3-stack-bar-dot");
    expect(dots).toHaveLength(4);
    expect(dots[0]!.attributes("style")).toContain("--_j3-seg-fill: var(--color-v5-accent)");
    expect(dots[0]!.attributes("style")).not.toContain("background-color");

    const buttons = wrapper.findAll(".j3-stack-bar-legend button.j3-button");
    expect(buttons).toHaveLength(4);
    expect(buttons[0]!.text()).toContain("Photos 48");
    expect(buttons[1]!.text()).toContain("Logs 26");

    await buttons[2]!.trigger("click");
    expect(wrapper.emitted("select")).toEqual([[CAPACITY[2]]]);
  });

  it("renders the resting 1 px hairline empty state when items are empty or zero-sum without positive max", () => {
    const empty = mount(J3StackBar, { props: { label: "Capacity", items: [] } });
    expect(empty.classes()).toContain("j3-stack-bar--empty");
    expect(empty.find(".j3-stack-bar-lbl").text()).toBe("Capacity");
    expect(empty.find(".j3-stack-bar-zero").text()).toBe("0");
    expect(empty.find(".j3-stack-bar-cap").text()).toBe("No allocation yet");
    const track = empty.find(".j3-stack-bar-track--empty");
    expect(track.attributes("role")).toBe("img");
    expect(track.attributes("aria-label")).toBe("Capacity: 0, No allocation yet");
    expect(empty.findAll("button")).toHaveLength(0);

    const custom = mount(J3StackBar, {
      props: { items: [{ label: "Zero", value: 0 }, { label: "Neg", value: -5 }], empty: "Nothing used" },
    });
    expect(custom.classes()).toContain("j3-stack-bar--empty");
    expect(custom.find(".j3-stack-bar-cap").text()).toBe("Nothing used");
    expect(custom.find(".j3-stack-bar-track--empty").attributes("aria-label")).toBe("0, Nothing used");
  });

  it("renders a one-line J3Skeleton when loading", () => {
    const wrapper = mount(J3StackBar, {
      props: { label: "Capacity", loading: true },
    });
    expect(wrapper.classes()).toContain("j3-stack-bar--loading");
    expect(wrapper.find(".j3-stack-bar-title").text()).toBe("Capacity");
    const skel = wrapper.find('[data-j3-cmp="J3Skeleton"]');
    expect(skel.exists()).toBe(true);
    expect(skel.findAll(".j3-skeleton-line")).toHaveLength(1);
    expect(skel.attributes("aria-label")).toBe("Capacity loading");
  });

  it("handles edge values (0, negative, NaN, Infinity, max, MAX_VALUE) and rejects raw hex colors", () => {
    const wrapper = mount(J3StackBar, {
      props: {
        label: "Edges",
        items: [
          { label: "Pos", value: 30, color: "green" },
          { label: "Zero", value: 0 },
          { label: "Neg", value: -12 },
          { label: "BadNaN", value: Number.NaN },
          { label: "BadInf", value: Number.POSITIVE_INFINITY },
          // @ts-expect-error raw CSS hex must be ignored and fall back to palette
          { label: "RawHex", value: 20, color: "#123456" },
        ],
        max: 100,
      },
    });
    const segs = wrapper.findAll(".j3-stack-bar-seg");
    expect(segs).toHaveLength(6);
    expect(segs[0]!.attributes("style")).toContain("width: 30%");
    expect(segs[0]!.attributes("style")).toContain("var(--color-v5-green)");
    expect(segs[1]!.attributes("data-zero")).toBe("true");
    expect(segs[2]!.attributes("data-zero")).toBe("true");
    expect(segs[3]!.attributes("data-zero")).toBe("true");
    expect(segs[4]!.attributes("data-zero")).toBe("true");
    expect(segs[5]!.attributes("style")).toContain("width: 20%");
    expect(segs[5]!.attributes("style")).not.toContain("#123456");
    expect(segs[5]!.attributes("style")).toContain("var(--color-v5-text)");

    // Overflow-safe with Number.MAX_VALUE
    const extreme = mount(J3StackBar, {
      props: {
        items: [
          { label: "A", value: Number.MAX_VALUE },
          { label: "B", value: Number.MAX_VALUE },
        ],
      },
    });
    const extremeSegs = extreme.findAll(".j3-stack-bar-seg");
    expect(extremeSegs[0]!.attributes("style")).toContain("width: 50%");
    expect(extremeSegs[1]!.attributes("style")).toContain("width: 50%");
  });

  it("supports custom legend slot, reactive updates, selectable forwarding, and large arrays without stack overflow", async () => {
    const wrapper = mount(J3StackBar, {
      props: {
        label: "Slot test",
        items: CAPACITY.slice(0, 2),
        selectable: "all",
      },
      slots: {
        legend: ({ item, index }) => h("span", { class: "custom-leg" }, `${index}:${typeof item === "number" ? item : item.label}`),
      },
    });
    expect(wrapper.attributes("data-j3-selectable")).toBe("all");
    expect(wrapper.findAll(".custom-leg").map((el) => el.text())).toEqual(["0:Photos", "1:Logs"]);

    await wrapper.setProps({ items: [] });
    expect(wrapper.classes()).toContain("j3-stack-bar--empty");

    await wrapper.setProps({ loading: true, selectable: false });
    expect(wrapper.classes()).toContain("j3-stack-bar--loading");
    expect(wrapper.attributes("data-j3-selectable")).toBe("false");
    expect(wrapper.find('[data-j3-cmp="J3Skeleton"]').attributes("data-j3-selectable")).toBe("false");

    // Prove stack-overflow immunity at 150,000 items (above V8's Math.max(...arr) argument-stack limit)
    // without instantiating 10,000+ Happy DOM J3Button instances that flake the 5,000 ms CI timeout (#506).
    const huge = Array.from({ length: 150_000 }, (_, i) => i + 1);
    expect(() => Math.max(...huge)).toThrow(RangeError);
    const scaled = resolveStackBarScale(huge);
    expect(scaled.entries).toHaveLength(150_000);
    expect(scaled.maxPositive).toBe(150_000);
    expect(scaled.scaledDenom).toBeCloseTo(75_000.5, 6);

    // Also prove full J3StackBar component SSR render (2,000 segments) and Happy DOM mount (250 segments with default J3Button legends).
    const ssrMany = Array.from({ length: 2_000 }, (_, i) => i + 1);
    const ssrHtml = await renderToString(
      createSSRApp({ render: () => h(J3StackBar, { items: ssrMany }, { legend: () => null }) }),
    );
    expect((ssrHtml.match(/class="j3-stack-bar-seg"/g) ?? []).length).toBe(2_000);

    const mountedMany = Array.from({ length: 250 }, (_, i) => i + 1);
    const manyWrap = mount(J3StackBar, { props: { items: mountedMany } });
    expect(manyWrap.findAll(".j3-stack-bar-seg")).toHaveLength(250);
    expect(manyWrap.findAll(".j3-stack-bar-legend button.j3-button")).toHaveLength(250);
    manyWrap.unmount();
  });

  it("skips sparse holes without phantom legend buttons, scales over-capacity totals proportionally, forwards selectable, and supports direction='out' (a2.3, a2.5, a2.11, a2.13)", async () => {
    // a2.3: sparse array holes skipped while preserving source index
    const sparse = new Array<J3StackBarItem>(2);
    sparse[1] = { label: "Photos", value: 15, direction: "out" };
    const sparseWrap = mount(J3StackBar, {
      props: { label: "Sparse", items: sparse, selectable: false },
    });
    const sparseSegs = sparseWrap.findAll(".j3-stack-bar-seg");
    expect(sparseSegs).toHaveLength(1);
    expect(sparseSegs[0]!.attributes("data-series")).toBe("1");
    expect(sparseSegs[0]!.attributes("style")).toContain("--_j3-seg-fill: var(--color-v5-money-out-fill)");
    const sparseBtns = sparseWrap.findAll(".j3-stack-bar-legend button.j3-button");
    expect(sparseBtns).toHaveLength(1);
    expect(sparseBtns[0]!.text()).toContain("Photos 15");
    expect(sparseBtns[0]!.attributes("data-j3-selectable")).toBe("false");
    await sparseBtns[0]!.trigger("click");
    expect(sparseWrap.emitted("select")).toEqual([[sparse[1]]]);

    const sparseSlotWrap = mount(J3StackBar, {
      props: { items: sparse },
      slots: {
        legend: ({ item, index }) => h("span", { class: "slot-entry" }, `${index}:${typeof item === "number" ? item : item.label}`),
      },
    });
    expect(sparseSlotWrap.findAll(".slot-entry").map((n) => n.text())).toEqual(["1:Photos"]);

    const sparseSsr = await renderToString(
      createSSRApp(() => h(J3Provider, null, () => h(J3StackBar, { label: "Sparse", items: sparse }))).use(UI),
    );
    expect(sparseSsr).toContain("Photos 15");
    expect(sparseSsr).not.toContain(">0<");

    // a2.5: over-capacity items preserve proportional 2:1 ratio and extreme overflow stays 100%
    const over = mount(J3StackBar, {
      props: { items: [200, 100], max: 100 },
    });
    const overSegs = over.findAll(".j3-stack-bar-seg");
    expect(overSegs).toHaveLength(2);
    expect(overSegs[0]!.attributes("style")).toContain("width: 66.6667%");
    expect(overSegs[1]!.attributes("style")).toContain("width: 33.3333%");

    const overflowBar = mount(J3StackBar, {
      props: { items: [1e308], max: 1 },
    });
    expect(overflowBar.find(".j3-stack-bar-seg").attributes("style")).toContain("width: 100%");

    const overSsr = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () => [
          h(J3StackBar, { items: [200, 100], max: 100 }),
          h(J3StackBar, { items: [1e308], max: 1 }),
        ]),
      ).use(UI),
    );
    expect(overSsr).toContain("width:66.6667%");
    expect(overSsr).toContain("width:33.3333%");
    expect(overSsr).toContain("width:100%");
  });
});

describe("J3Gauge", () => {
  it("renders all four inventory states: under pace, at pace, ahead of pace (gold ⚠), and 100% (danger ✕)", () => {
    const under = mount(J3Gauge, {
      props: { label: "Disk storage", caption: "Resets monthly", value: 48, max: 100, marker: 70, markerLabel: "Limit" },
    });
    expect(under.attributes("data-j3-cmp")).toBe("J3Gauge");
    expect(under.find(".j3-gauge-pace").attributes("role")).toBe("status");
    expect(under.find(".j3-gauge-pace").classes()).toContain("j3-gauge-pace--empty");
    expect(under.find(".j3-gauge-pace").text()).toBe("");
    expect(under.find(".j3-gauge-row").attributes("data-gauge-state")).toBe("under-pace");
    expect(under.find(".j3-gauge-fill").attributes("style")).toContain("width: 48%");
    expect(under.find(".j3-gauge-marker").attributes("style")).toContain("inset-inline-start: 70%");
    expect(under.find(".j3-gauge-mark-cap").text()).toBe("Limit");
    expect(under.find(".j3-gauge-val").text()).toBe("48%");
    const underMeter = under.find('[role="meter"]');
    expect(underMeter.attributes("aria-valuenow")).toBe("48");
    expect(underMeter.attributes("aria-valuemax")).toBe("100");
    expect(underMeter.attributes("aria-valuetext")).toBe("48% used, expected 70% (Limit)");

    const atPace = mount(J3Gauge, {
      props: { label: "Worker quota", caption: "Resets Thu 04:00", value: 71, max: 100, marker: 71, markerLabel: "Now · day 5 of 7" },
    });
    expect(atPace.find(".j3-gauge-pace").classes()).toContain("j3-gauge-pace--empty");
    expect(atPace.find(".j3-gauge-pace").text()).toBe("");
    expect(atPace.find(".j3-gauge-row").attributes("data-gauge-state")).toBe("at-pace");

    const ahead = mount(J3Gauge, {
      props: {
        label: "Weekly compute",
        caption: "Resets Thu 04:00",
        value: 73,
        max: 100,
        marker: 71,
        markerLabel: "Now · day 5 of 7",
        paceWarning: "At this pace it runs out Wed 22:00",
      },
    });
    const pace = ahead.find(".j3-gauge-pace");
    expect(pace.exists()).toBe(true);
    expect(pace.classes()).not.toContain("j3-gauge-pace--empty");
    expect(pace.attributes("role")).toBe("status");
    expect(pace.text()).toContain("⚠");
    expect(pace.text()).toContain("At this pace it runs out Wed 22:00");
    expect(ahead.find(".j3-gauge-row").classes()).toContain("j3-gauge-row--ahead");

    const full = mount(J3Gauge, {
      props: { label: "Export cap", caption: "Limit reached", value: 100, max: 100, marker: 85 },
    });
    expect(full.find(".j3-gauge-pace").classes()).toContain("j3-gauge-pace--empty");
    expect(full.find(".j3-gauge-pace").text()).toBe("");
    expect(full.find(".j3-gauge-row").classes()).toContain("j3-gauge-row--danger");
    expect(full.find(".j3-gauge-val").classes()).toContain("j3-gauge-val--danger");
    expect(full.find(".j3-gauge-x").text()).toContain("✕");
    expect(full.find(".j3-gauge-val").text()).toContain("100%");
  });

  it("supports stacked items, forecast alias, auto ahead warning, marker alignment clamping, and edge inputs", async () => {
    const items: J3GaugeItem[] = [
      { label: "Early marker", value: 25, max: 100, forecast: 10, markerLabel: "Start" },
      { label: "Late marker", value: 50, max: 100, marker: 92, markerLabel: "End" },
      { label: "Missing", value: null, max: 100 },
      { label: "Negative", value: -20, max: 100 },
      { label: "Over", value: 150, max: 100, valueText: "150 / 100" },
      { label: "NaN", value: Number.NaN, max: Number.POSITIVE_INFINITY },
      { label: "ZeroMax", value: 10, max: 0 },
    ];
    const wrapper = mount(J3Gauge, { props: { items, selectable: "all" } });
    expect(wrapper.classes()).toContain("j3-gauge--stacked");
    expect(wrapper.attributes("data-j3-selectable")).toBe("all");
    expect(wrapper.find(".j3-gauge-pace").text()).toContain("Ahead of expected pace");

    const rows = wrapper.findAll(".j3-gauge-row");
    expect(rows).toHaveLength(items.length);

    // Start alignment clamping (< 16% -> capPos 12, align start, capMax 88%)
    expect(rows[0]!.find(".j3-gauge-mark-cap").classes()).toContain("j3-gauge-mark-cap--start");
    expect(rows[0]!.find(".j3-gauge-mark-cap").attributes("style")).toContain("--_j3-mark-pos: 12");
    expect(rows[0]!.find(".j3-gauge-bar-col").attributes("style")).toContain("--_j3-cap-max: 88%");

    // End alignment clamping (> 84% -> capPos 88, align end, capMax 88%)
    expect(rows[1]!.find(".j3-gauge-mark-cap").classes()).toContain("j3-gauge-mark-cap--end");
    expect(rows[1]!.find(".j3-gauge-mark-cap").attributes("style")).toContain("--_j3-mark-pos: 88");
    expect(rows[1]!.find(".j3-gauge-bar-col").attributes("style")).toContain("--_j3-cap-max: 88%");

    // Centered marker caption scopes multi-word wrapping to 2 * min(p, 100 - p)% without breaking whole words (a4.1, a6.2)
    const centerBounds = mount(J3Gauge, {
      props: {
        items: [
          { label: "Near start", value: 10, max: 100, marker: 16, markerLabel: "Long early checkpoint" },
          { label: "Near end", value: 50, max: 100, marker: 84, markerLabel: "Long late checkpoint" },
        ],
      },
    });
    const centerRows = centerBounds.findAll(".j3-gauge-row");
    const centerCaps = centerBounds.findAll(".j3-gauge-mark-cap");
    expect(centerCaps[0]!.classes()).toContain("j3-gauge-mark-cap--center");
    expect(centerCaps[0]!.attributes("style")).toContain("--_j3-mark-pos: 16");
    expect(centerRows[0]!.find(".j3-gauge-bar-col").attributes("style")).toContain("--_j3-cap-max: 32%");
    expect(centerCaps[1]!.classes()).toContain("j3-gauge-mark-cap--center");
    expect(centerCaps[1]!.attributes("style")).toContain("--_j3-mark-pos: 84");
    expect(centerRows[1]!.find(".j3-gauge-bar-col").attributes("style")).toContain("--_j3-cap-max: 32%");

    // Missing value -> No data
    expect(rows[2]!.find(".j3-gauge-val").text()).toBe("No data");
    expect(rows[2]!.find(".j3-gauge-fill").attributes("style")).toContain("width: 0%");

    // Negative clamped to 0% fill and valid ARIA valuenow 0
    expect(rows[3]!.find(".j3-gauge-fill").attributes("style")).toContain("width: 0%");
    expect(rows[3]!.find('[role="meter"]').attributes("aria-valuenow")).toBe("0");

    // Over 100% triggers danger and custom valueText
    expect(rows[4]!.classes()).toContain("j3-gauge-row--danger");
    expect(rows[4]!.find(".j3-gauge-val").text()).toContain("150 / 100");
    expect(rows[4]!.find('[role="meter"]').attributes("aria-valuenow")).toBe("100");

    // NaN / Infinity stay safe and zero max resolves consistently to positive domain 100 (a2.4)
    expect(rows[5]!.find(".j3-gauge-fill").attributes("style")).toContain("width: 0%");
    expect(rows[5]!.find(".j3-gauge-val").text()).toBe("No data");
    expect(rows[6]!.find(".j3-gauge-fill").attributes("style")).toContain("width: 10%");
    expect(rows[6]!.find('[role="meter"]').attributes("aria-valuemax")).toBe("100");
    expect(rows[6]!.find('[role="meter"]').attributes("aria-valuenow")).toBe("10");
    expect(rows[6]!.find('[role="meter"]').attributes("aria-valuetext")).toBe("10% of 100%");

    // Reactive update & live-region population (a2.15)
    await wrapper.setProps({ items: undefined, label: "Live", value: 20, max: 100, marker: 50 });
    expect(wrapper.classes()).not.toContain("j3-gauge--stacked");
    expect(wrapper.find(".j3-gauge-val").text()).toBe("20%");
    expect(wrapper.find(".j3-gauge-pace").text()).toBe("");
    await wrapper.setProps({ value: 65 });
    expect(wrapper.find(".j3-gauge-pace").text()).toContain("Ahead of expected pace");
  });

  it("skips sparse holes, falls back cleanly when no valid rows remain, and keeps domain/overflow math consistent (a2.1, a2.4)", async () => {
    // a2.1: sparse items with a hole
    const sparse = new Array<J3GaugeItem>(2);
    sparse[1] = { label: "Disk", value: 10 };
    const sparseWrap = mount(J3Gauge, { props: { items: sparse } });
    expect(sparseWrap.findAll(".j3-gauge-row")).toHaveLength(1);
    expect(sparseWrap.find(".j3-gauge-label").text()).toBe("Disk");
    expect(sparseWrap.find(".j3-gauge-val").text()).toBe("10%");

    // a2.1: all-hole sparse array falls back to single-row view
    const allHoles = new Array<J3GaugeItem>(2);
    const fallbackWrap = mount(J3Gauge, { props: { items: allHoles, label: "Fallback", value: 42 } });
    expect(fallbackWrap.findAll(".j3-gauge-row")).toHaveLength(1);
    expect(fallbackWrap.find(".j3-gauge-label").text()).toBe("Fallback");
    expect(fallbackWrap.find(".j3-gauge-val").text()).toBe("42%");

    // a2.4: invalid max=0 and float overflow value=1e308, max=1, marker=1e308
    const zeroMax = mount(J3Gauge, { props: { value: 10, max: 0 } });
    const zeroMeter = zeroMax.find('[role="meter"]');
    expect(zeroMeter.attributes("aria-valuemax")).toBe("100");
    expect(zeroMeter.attributes("aria-valuenow")).toBe("10");
    expect(zeroMeter.attributes("aria-valuetext")).toBe("10% of 100%");
    expect(zeroMax.find(".j3-gauge-fill").attributes("style")).toContain("width: 10%");

    const extreme = mount(J3Gauge, { props: { value: 1e308, max: 1, marker: 1e308 } });
    expect(extreme.find(".j3-gauge-row").attributes("data-gauge-state")).toBe("danger");
    expect(extreme.find(".j3-gauge-row").classes()).toContain("j3-gauge-row--danger");
    expect(extreme.find(".j3-gauge-fill").attributes("style")).toContain("width: 100%");
    expect(extreme.find(".j3-gauge-marker").attributes("style")).toContain("inset-inline-start: 100%");
    expect(extreme.find('[role="meter"]').attributes("aria-valuemax")).toBe("1");
    expect(extreme.find('[role="meter"]').attributes("aria-valuenow")).toBe("1");

    const ssrHtml = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () => [
          h(J3Gauge, { items: sparse }),
          h(J3Gauge, { value: 10, max: 0 }),
          h(J3Gauge, { value: 1e308, max: 1, marker: 1e308 }),
        ]),
      ).use(UI),
    );
    expect(ssrHtml).toContain("Disk");
    expect(ssrHtml).toContain('aria-valuetext="10% of 100%"');
    expect(ssrHtml).toContain('data-gauge-state="danger"');
    expect(ssrHtml).toContain("width:100%");
    expect(ssrHtml).toContain("inset-inline-start:100%");
  });

  it("supports optional tone (ok, warn, danger) on single and stacked gauges with glyphs, spoken state, and unchanged defaults", async () => {
    // Default (omitted tone) keeps no tone class, no glyph, and no data-gauge-tone
    const untoned = mount(J3Gauge, { props: { label: "Default", value: 48, max: 100 } });
    expect(untoned.find(".j3-gauge-row").attributes("data-gauge-tone")).toBeUndefined();
    expect(untoned.find(".j3-gauge-row").classes()).not.toContain("j3-gauge-row--ok");
    expect(untoned.find(".j3-gauge-row").classes()).not.toContain("j3-gauge-row--warn");
    expect(untoned.find(".j3-gauge-row").classes()).not.toContain("j3-gauge-row--danger");
    expect(untoned.find(".j3-gauge-tone-glyph").exists()).toBe(false);
    expect(untoned.find(".j3-gauge-x").exists()).toBe(false);
    expect(untoned.find('[role="meter"]').attributes("aria-valuetext")).toBe("48% of 100%");

    // Explicit tones: ok, warn, danger
    const cases: readonly { tone: J3GaugeTone; glyph: string; spoken: string; glyphSel: string }[] = [
      { tone: "ok", glyph: "✓", spoken: "good", glyphSel: ".j3-gauge-tone-glyph" },
      { tone: "warn", glyph: "⚠", spoken: "warning", glyphSel: ".j3-gauge-tone-glyph" },
      { tone: "danger", glyph: "✕", spoken: "danger", glyphSel: ".j3-gauge-x" },
    ];
    for (const c of cases) {
      const wrap = mount(J3Gauge, {
        props: { label: `Meter ${c.tone}`, value: 64, max: 100, tone: c.tone },
      });
      const row = wrap.find(".j3-gauge-row");
      expect(row.attributes("data-gauge-tone")).toBe(c.tone);
      expect(row.classes()).toContain(`j3-gauge-row--${c.tone}`);
      const val = wrap.find(".j3-gauge-val");
      expect(val.classes()).toContain(`j3-gauge-val--${c.tone}`);
      expect(wrap.find(c.glyphSel).attributes("aria-hidden")).toBe("true");
      expect(wrap.find(c.glyphSel).text()).toContain(c.glyph);
      expect(val.text()).toContain("64%");
      expect(wrap.find('[role="meter"]').attributes("aria-valuetext")).toBe(`64% of 100%, ${c.spoken}`);
    }

    // Explicit tone="ok" at 100% stays green/ok instead of forcing danger
    const fullOk = mount(J3Gauge, {
      props: { label: "Uptime", value: 100, max: 100, tone: "ok" },
    });
    expect(fullOk.find(".j3-gauge-row").attributes("data-gauge-state")).toBe("full");
    expect(fullOk.find(".j3-gauge-row").attributes("data-gauge-tone")).toBe("ok");
    expect(fullOk.find(".j3-gauge-row").classes()).toContain("j3-gauge-row--ok");
    expect(fullOk.find(".j3-gauge-row").classes()).not.toContain("j3-gauge-row--danger");
    expect(fullOk.find(".j3-gauge-val").classes()).toContain("j3-gauge-val--ok");
    expect(fullOk.find(".j3-gauge-val").classes()).not.toContain("j3-gauge-val--danger");
    expect(fullOk.find(".j3-gauge-tone-glyph").text()).toContain("✓");
    expect(fullOk.find('[role="meter"]').attributes("aria-valuetext")).toBe("100% of 100%, good");

    // Empty reading ("No data") does not apply tone styling or spoken state
    const emptyToned = mount(J3Gauge, {
      props: { label: "Pending", value: null, max: 100, tone: "ok" },
    });
    expect(emptyToned.find(".j3-gauge-row").attributes("data-gauge-tone")).toBeUndefined();
    expect(emptyToned.find(".j3-gauge-row").classes()).not.toContain("j3-gauge-row--ok");
    expect(emptyToned.find(".j3-gauge-tone-glyph").exists()).toBe(false);
    expect(emptyToned.find('[role="meter"]').attributes("aria-valuetext")).toBe("No data");

    // Stacked items support per-row tone, top-level fallback tone, marker + spoken tone, and ariaValuetext override
    const stacked = mount(J3Gauge, {
      props: {
        tone: "warn",
        items: [
          { label: "Healthy", value: 30, max: 100, tone: "ok" },
          { label: "Inherited", value: 65, max: 100, marker: 70, markerLabel: "Cap" },
          { label: "Critical", value: 88, max: 100, tone: "danger", ariaValuetext: "Custom critical readout" },
        ],
      },
    });
    const rows = stacked.findAll(".j3-gauge-row");
    expect(rows).toHaveLength(3);
    expect(rows[0]!.attributes("data-gauge-tone")).toBe("ok");
    expect(rows[0]!.classes()).toContain("j3-gauge-row--ok");
    expect(rows[0]!.find('[role="meter"]').attributes("aria-valuetext")).toBe("30% of 100%, good");
    expect(rows[1]!.attributes("data-gauge-tone")).toBe("warn");
    expect(rows[1]!.classes()).toContain("j3-gauge-row--warn");
    expect(rows[1]!.find('[role="meter"]').attributes("aria-valuetext")).toBe("65% used, expected 70% (Cap), warning");
    expect(rows[2]!.attributes("data-gauge-tone")).toBe("danger");
    expect(rows[2]!.classes()).toContain("j3-gauge-row--danger");
    expect(rows[2]!.find('[role="meter"]').attributes("aria-valuetext")).toBe("Custom critical readout");

    // Unknown runtime tone fails closed to default look
    const invalid = mount(J3Gauge, {
      props: {
        label: "Unknown",
        value: 50,
        max: 100,
        // @ts-expect-error invalid runtime tone must be ignored
        tone: "bogus",
      },
    });
    expect(invalid.find(".j3-gauge-row").attributes("data-gauge-tone")).toBeUndefined();
    expect(invalid.find(".j3-gauge-tone-glyph").exists()).toBe(false);
    expect(invalid.find('[role="meter"]').attributes("aria-valuetext")).toBe("50% of 100%");

    // SSR output includes tone classes, glyphs, and spoken state
    const ssrHtml = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () => [
          h(J3Gauge, { label: "Headroom", value: 38, max: 100, tone: "ok" }),
          h(J3Gauge, { label: "Pressure", value: 76, max: 100, tone: "warn" }),
          h(J3Gauge, { label: "Budget", value: 92, max: 100, tone: "danger" }),
        ]),
      ).use(UI),
    );
    expect(ssrHtml).toContain("j3-gauge-row--ok");
    expect(ssrHtml).toContain("j3-gauge-row--warn");
    expect(ssrHtml).toContain("j3-gauge-row--danger");
    expect(ssrHtml).toContain('aria-valuetext="38% of 100%, good"');
    expect(ssrHtml).toContain('aria-valuetext="76% of 100%, warning"');
    expect(ssrHtml).toContain('aria-valuetext="92% of 100%, danger"');
  });
});

describe("J3Latency", () => {
  it("composes J3Gauge in milliseconds with compact J3Chart sparkline and forwards selectable", async () => {
    const wrapper = mount(J3Latency, {
      props: {
        label: "Sync API",
        value: 148,
        max: 500,
        items: [122, 135, 181, 115, 152, 142, 148],
        selectable: false,
      },
    });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3Latency");
    expect(wrapper.attributes("data-j3-selectable")).toBe("false");

    const gauge = wrapper.find('[data-j3-cmp="J3Gauge"]');
    expect(gauge.exists()).toBe(true);
    expect(gauge.attributes("data-j3-selectable")).toBe("false");
    expect(gauge.find(".j3-gauge-label").text()).toBe("Sync API");
    expect(gauge.find(".j3-gauge-val").text()).toBe("148 ms");

    const spark = wrapper.find('[data-j3-cmp="J3Chart"]');
    expect(spark.exists()).toBe(true);
    expect(spark.classes()).toContain("j3-chart--compact");
    expect(spark.attributes("data-j3-selectable")).toBe("false");

    // Keyboard interaction on the inner sparkline slider works (with ms unit, a2.14)
    const slider = spark.find('svg.j3-point[role="slider"]');
    expect(slider.exists()).toBe(true);
    expect(slider.attributes("aria-label")).toBe("Last 7 samples");
    await slider.trigger("focus");
    await slider.trigger("keydown", { key: "ArrowRight" });
    expect(spark.find("figcaption output").text()).toContain("135 ms");

    // Reactive removal of items hides the sparkline cleanly
    await wrapper.setProps({ items: [], label: undefined, value: null });
    expect(wrapper.find('[data-j3-cmp="J3Chart"]').exists()).toBe(false);
    expect(wrapper.find(".j3-gauge-label").text()).toBe("Latency");
    expect(wrapper.find(".j3-gauge-val").text()).toBe("No data");
  });

  it("handles edge inputs (0, negative, NaN, Infinity), sparse items, dynamic counts, and all-non-finite suppression (a2.2, a2.14)", async () => {
    const wrapper = mount(J3Latency, {
      props: { value: Number.NaN, max: -10, items: [0, -5, Number.NaN, Number.POSITIVE_INFINITY, 120] },
    });
    expect(wrapper.find(".j3-gauge-val").text()).toBe("No data");
    expect(wrapper.find('[data-j3-cmp="J3Chart"]').exists()).toBe(true);
    expect(wrapper.find('svg.j3-point[role="slider"]').attributes("aria-label")).toBe("Last 5 samples");

    // a2.14: all non-finite entries suppress the interactive slider
    const nonFinite = mount(J3Latency, {
      props: { value: 90, items: [Number.NaN, Number.POSITIVE_INFINITY, null] },
    });
    expect(nonFinite.find('[data-j3-cmp="J3Chart"]').exists()).toBe(false);

    // a2.2: sparse array densified cleanly for both mount and SSR
    const sparse = new Array<number>(2);
    sparse[1] = 70;
    const sparseWrap = mount(J3Latency, {
      props: { label: "Sparse API", value: 70, items: sparse },
    });
    expect(sparseWrap.find('[data-j3-cmp="J3Chart"]').exists()).toBe(true);
    expect(sparseWrap.find('svg.j3-point[role="slider"]').attributes("aria-label")).toBe("Last 2 samples");

    const sparseSsr = await renderToString(
      createSSRApp(() => h(J3Provider, null, () => h(J3Latency, { label: "Sparse API", value: 70, items: sparse }))).use(UI),
    );
    expect(sparseSsr).toContain('data-j3-cmp="J3Latency"');
    expect(sparseSsr).toContain('data-j3-cmp="J3Chart"');
    expect(sparseSsr).toContain("Last 2 samples");
  });
});

describe("SSR and hydration (J3StackBar, J3Gauge, J3Latency)", () => {
  it("renders on the server and hydrates cleanly with zero Vue warnings", async () => {
    const Root = defineComponent({
      setup() {
        const count = ref(73);
        return () =>
          h(J3Provider, null, () => [
            h(J3StackBar, { label: "Capacity", items: CAPACITY }),
            h(J3StackBar, { label: "Empty", items: [] }),
            h(J3StackBar, { label: "Loading", loading: true }),
            h(J3Gauge, {
              label: "Weekly compute",
              caption: "Resets Thu 04:00",
              value: count.value,
              max: 100,
              marker: 71,
              markerLabel: "Now · day 5 of 7",
              paceWarning: "At this pace it runs out Wed 22:00",
            }),
            h(J3Gauge, { label: "Export cap", value: 100, max: 100, marker: 85 }),
            h(J3Latency, {
              label: "Sync API",
              value: 148,
              max: 500,
              items: [122, 135, 181, 115, 152, 142, 148],
            }),
          ]);
      },
    });

    const html = await renderToString(createSSRApp(Root).use(UI));
    expect(html).toContain('data-j3-cmp="J3StackBar"');
    expect(html).toContain('data-j3-cmp="J3Gauge"');
    expect(html).toContain('data-j3-cmp="J3Latency"');
    expect(html).toContain("width:73%");

    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const clientApp = createSSRApp(Root).use(UI);
    clientApp.mount(host);
    await nextTick();

    expect(warnSpy).not.toHaveBeenCalled();
    expect(errSpy).not.toHaveBeenCalled();

    clientApp.unmount();
    host.remove();
    warnSpy.mockRestore();
    errSpy.mockRestore();
  });
});

describe("J3Gauge Used/Remaining toggle, countdown, freshness and unavailable copy (#1209)", () => {
  it("switches Used and Remaining, renders reset countdown and freshness, triggers refresh, and never fakes 0% when unavailable", async () => {
    const mode = ref<"used" | "remaining">("used");
    const refreshed = vi.fn();
    const now = Date.UTC(2027, 0, 2, 12, 0, 0);
    const resetAt = now + (2 * 60 + 14) * 60_000;
    const updatedAt = now - 5 * 60_000;

    const wrapper = mount(
      defineComponent(() => () =>
        h(J3Provider, null, () =>
          h(J3Gauge, {
            mode: mode.value,
            modeToggle: true,
            updatedAt,
            now,
            refreshable: true,
            items: [
              { label: "5-hour window", value: 72, max: 100, resetAt },
              { label: "Offline provider", value: null, max: 100, unavailable: "Unavailable" },
            ],
            "onUpdate:mode": (next: "used" | "remaining") => {
              mode.value = next;
            },
            onRefresh: refreshed,
          }),
        ),
      ),
    );

    expect(wrapper.find(".j3-gauge-freshness").text()).toBe("Updated 5m ago");
    expect(wrapper.findAll(".j3-gauge-cap")[0]!.text()).toBe("Resets in 2h 14m");
    expect(wrapper.findAll(".j3-gauge-val")[0]!.text()).toBe("72%");
    expect(wrapper.findAll(".j3-gauge-fill")[0]!.attributes("style")).toContain("width: 72%");
    expect(wrapper.findAll(".j3-gauge-val")[1]!.text()).toBe("Unavailable");
    expect(wrapper.findAll(".j3-gauge-fill")[1]!.attributes("style")).toContain("width: 0%");

    // Switch to Remaining via segmented toggle.
    const buttons = wrapper.findAll(".j3-gauge-mode button");
    expect(buttons.map((b) => b.text())).toEqual(["Used", "Remaining"]);
    await buttons[1]!.trigger("click");
    await nextTick();
    expect(mode.value).toBe("remaining");
    expect(wrapper.findAll(".j3-gauge-val")[0]!.text()).toBe("28% left");
    expect(wrapper.findAll(".j3-gauge-fill")[0]!.attributes("style")).toContain("width: 28%");
    expect(wrapper.findAll('[role="meter"]')[0]!.attributes("aria-valuetext")).toBe("28% remaining of 100%");
    // Unavailable row never fakes 0% or 100% remaining.
    expect(wrapper.findAll(".j3-gauge-val")[1]!.text()).toBe("Unavailable");
    expect(wrapper.findAll(".j3-gauge-fill")[1]!.attributes("style")).toContain("width: 0%");

    // Manual refresh button emits refresh.
    await wrapper.find(".j3-gauge-refresh").trigger("click");
    expect(refreshed).toHaveBeenCalledTimes(1);
  });

  it("renders Used/Remaining gauge cleanly in SSR with deterministic now", async () => {
    const now = Date.UTC(2027, 0, 2, 12, 0, 0);
    const html = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () =>
          h(J3Gauge, {
            label: "Weekly quota",
            value: 65,
            max: 100,
            mode: "remaining",
            modeToggle: true,
            resetAt: now + 90 * 60_000,
            updatedAt: now - 2 * 60_000,
            now,
            refreshable: true,
          }),
        ),
      ).use(UI),
    );
    expect(html).toContain("Updated 2m ago");
    expect(html).toContain("Resets in 1h 30m");
    expect(html).toContain("35% left");
    expect(html).toContain("width:35%");
  });
});
