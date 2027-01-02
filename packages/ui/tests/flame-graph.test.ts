import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { J3FlameGraph, type J3FlameGraphItem } from "../src/index";
import {
  computeZoomWindow,
  flameAxisTicks,
  flameToneForState,
  formatFlameShare,
  formatFlameTime,
  normalizeFlameGraph,
  NOT_RECORDED,
} from "../src/primitives/flame-graph";

const SAMPLE_SPANS: J3FlameGraphItem[] = [
  { id: "run", label: "Deliver #1182", worker: "coordinator", start: 0, end: 10000, state: "ok", detail: "Full run" },
  { id: "scout", parentId: "run", label: "Inspect records", worker: "scout-fast", start: 200, end: 2200, state: "ok" },
  { id: "build", parentId: "run", label: "Implement", worker: "build-fast", start: 2400, end: 7400, state: "ok" },
  { id: "css", parentId: "build", label: "Write CSS", worker: "build-fast", start: 2600, end: 5100, state: "merged" },
  { id: "review", parentId: "run", label: "Review", worker: "review-fast", start: 7600, end: 9800, state: "review" },
  { id: "ci", parentId: "run", label: "Hosted CI", worker: "github-ci", start: 9200, end: null, state: "working" },
  { id: "merge", parentId: "run", label: "Merge gate", worker: "coordinator", start: null, end: null, state: "queued" },
];

describe("flame-graph primitives", () => {
  it("normalizes hierarchy, computes merged self duration, and never invents missing timing", () => {
    const graph = normalizeFlameGraph(SAMPLE_SPANS);
    expect(graph.runStart).toBe(0);
    expect(graph.runEnd).toBe(10000);
    expect(graph.runDuration).toBe(10000);
    expect(graph.timedRows).toHaveLength(3);
    expect(graph.timedRows[0]?.map((s) => s.id)).toEqual(["run"]);
    expect(graph.timedRows[1]?.map((s) => s.id)).toEqual(["scout", "build", "review"]);
    expect(graph.timedRows[2]?.map((s) => s.id)).toEqual(["css"]);

    // Unrecorded spans stay separate and keep null end/duration (never invented).
    expect(graph.unrecorded.map((s) => s.id)).toEqual(["ci", "merge"]);
    const ci = graph.byId.get("ci")!;
    expect(ci.timingRecorded).toBe(false);
    expect(ci.start).toBe(9200);
    expect(ci.end).toBeNull();
    expect(ci.duration).toBeNull();

    // Parent "run" has unrecorded children ("ci", "merge"), so selfDuration is not invented.
    expect(graph.byId.get("run")!.selfDuration).toBeNull();
    // Parent "build" has only timed child "css" (2500 ms inside 5000 ms), so selfDuration = 2500 ms.
    expect(graph.byId.get("build")!.selfDuration).toBe(2500);
  });

  it("handles cyclic parentId chains safely without infinite loops", () => {
    const graph = normalizeFlameGraph([
      { id: "a", parentId: "b", label: "A", start: 0, end: 100 },
      { id: "b", parentId: "a", label: "B", start: 0, end: 100 },
    ]);
    expect(graph.entries).toHaveLength(2);
    expect(graph.timedRows.length).toBeGreaterThan(0);
  });

  it("computes zoom window and ancestor breadcrumb chain", () => {
    const graph = normalizeFlameGraph(SAMPLE_SPANS);
    const zoomed = computeZoomWindow(graph, "css");
    expect(zoomed.zoomed?.id).toBe("css");
    expect(zoomed.ancestors.map((a) => a.id)).toEqual(["run", "build"]);
    expect(zoomed.windowStart).toBe(2600);
    expect(zoomed.windowEnd).toBe(5100);
    expect(zoomed.windowDuration).toBe(2500);

    // Attempting to zoom into an unrecorded span falls back to full run.
    const unrecordedZoom = computeZoomWindow(graph, "ci");
    expect(unrecordedZoom.zoomed).toBeNull();
    expect(unrecordedZoom.windowStart).toBe(0);
    expect(unrecordedZoom.windowEnd).toBe(10000);
  });

  it("formats durations, shares, axis ticks, and D-109 status tones cleanly", () => {
    expect(formatFlameTime(null, "ms")).toBe(NOT_RECORDED);
    expect(formatFlameTime(420, "ms")).toBe("420 ms");
    expect(formatFlameTime(2500, "ms")).toBe("2.5 s");
    expect(formatFlameTime(125000, "ms")).toBe("2m 5s");
    expect(formatFlameTime(2.5, "s")).toBe("2.5 s");
    expect(formatFlameShare(2500, 10000)).toBe("25%");
    expect(formatFlameShare(null, 10000)).toBe(NOT_RECORDED);
    expect(flameAxisTicks(0, 10000, "ms")).toHaveLength(5);

    expect(flameToneForState("working")).toBe("working");
    expect(flameToneForState("needs-you")).toBe("attention");
    expect(flameToneForState("waiting")).toBe("attention");
    expect(flameToneForState("merged")).toBe("merged");
    expect(flameToneForState("review")).toBe("review");
    expect(flameToneForState("queued")).toBe("queued");
    expect(flameToneForState("ok")).toBe("ok");
    expect(flameToneForState("failed")).toBe("danger");
    expect(flameToneForState(null)).toBe("default");
  });
});

describe("J3FlameGraph", () => {
  it("renders delegated loading, empty, and error states", async () => {
    const loading = mount(J3FlameGraph, { props: { loading: true, label: "Run time" } });
    expect(loading.attributes("data-j3-state")).toBe("loading");
    expect(loading.findAll(".j3-skeleton-line")).toHaveLength(4);

    const empty = mount(J3FlameGraph, { props: { items: [] } });
    expect(empty.attributes("data-j3-state")).toBe("empty");
    expect(empty.text()).toContain("No observations");

    const err = mount(J3FlameGraph, { props: { error: "Trace unreadable" } });
    expect(err.attributes("data-j3-state")).toBe("error");
    expect(err.text()).toContain("Trace unreadable");
    await err.find("button.j3-error-state-retry").trigger("click");
    expect(err.emitted("retry")).toHaveLength(1);
  });

  it("renders timed spans on depth rows and lists unrecorded steps separately without inventing timing", () => {
    const wrapper = mount(J3FlameGraph, {
      props: { label: "Run time breakdown", items: SAMPLE_SPANS },
    });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3FlameGraph");
    expect(wrapper.attributes("data-j3-state")).toBe("populated");
    expect(wrapper.findAll(".j3-flame-graph-row")).toHaveLength(3);
    expect(wrapper.findAll(".j3-flame-graph-bar")).toHaveLength(5);
    expect(wrapper.find(".j3-flame-graph-unrecorded-head").text()).toBe("Timing not recorded (2)");
    expect(wrapper.findAll(".j3-flame-graph-unrecorded-item")).toHaveLength(2);
    expect(wrapper.find(".j3-flame-graph-unrecorded").text()).toContain("End not recorded");
    expect(wrapper.find(".j3-flame-graph-unrecorded").text()).toContain("Not recorded");
  });

  it("zooms into a clicked span, shows breadcrumb trail and Reset zoom, and resets cleanly", async () => {
    const wrapper = mount(J3FlameGraph, {
      props: { label: "Run time", items: SAMPLE_SPANS },
    });
    await wrapper.find('[data-span-id="build"]').trigger("click");
    expect(wrapper.emitted("select")).toHaveLength(1);
    expect(wrapper.emitted("zoom")?.[0]?.[0]).toMatchObject({ id: "build" });
    expect(wrapper.find(".j3-flame-graph-trail").text()).toContain("Deliver #1182");
    expect(wrapper.find(".j3-flame-graph-trail").text()).toContain("Implement");
    expect(wrapper.find("button.j3-flame-graph-reset").exists()).toBe(true);
    // Ancestor ("run") stays visible at 100% width with ancestor class; sibling ("scout") is outside zoom window.
    expect(wrapper.find('[data-span-id="run"].j3-flame-graph-bar--ancestor').exists()).toBe(true);
    expect(wrapper.find('[data-span-id="scout"]').exists()).toBe(false);
    expect(wrapper.find('[data-span-id="css"]').exists()).toBe(true);

    await wrapper.find("button.j3-flame-graph-reset").trigger("click");
    expect(wrapper.emitted("zoom")?.[1]).toEqual([null, null]);
    expect(wrapper.find(".j3-flame-graph-trail").exists()).toBe(false);
    expect(wrapper.find('[data-span-id="scout"]').exists()).toBe(true);
  });

  it("switches to accessible J3Table fallback showing Not recorded for missing values", async () => {
    const wrapper = mount(J3FlameGraph, {
      props: { label: "Run time", items: SAMPLE_SPANS },
    });
    await wrapper.find("button.j3-plot-toggle").trigger("click");
    expect(wrapper.attributes("data-j3-state")).toBe("table");
    expect(wrapper.find("button.j3-plot-toggle").text()).toBe("View as chart");
    const tableText = wrapper.find("table").text();
    expect(tableText).toContain("Deliver #1182");
    expect(tableText).toContain("Hosted CI");
    expect(tableText).toContain("Not recorded");
  });

  it("handles datasets where no step has recorded timing without inventing bars", () => {
    const wrapper = mount(J3FlameGraph, {
      props: {
        label: "Pending run",
        items: [
          { id: "a", label: "Queued step", worker: "coordinator", state: "queued" },
        ],
      },
    });
    expect(wrapper.findAll(".j3-flame-graph-bar")).toHaveLength(0);
    expect(wrapper.find(".j3-flame-graph-notice").text()).toContain("No step has recorded start and end times");
    expect(wrapper.findAll(".j3-flame-graph-unrecorded-item")).toHaveLength(1);
  });
});
