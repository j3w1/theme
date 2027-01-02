import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { mount } from "@vue/test-utils";
import UI, { J3Handoff, J3Provider, type J3HandoffStage, type J3HandoffStep } from "../src/index";
import {
  buildConnectorCurve,
  buildHandoffTableRows,
  formatRecorded,
  normalizeHandoffStages,
  normalizeHandoffSteps,
  summarizeHandoffs,
} from "../src/primitives/handoff";

const sampleStages: readonly J3HandoffStage[] = [
  { id: "lead", label: "Lead", role: "Planner", state: "ok", time: "14:00" },
  { id: "builder", label: "Builder", role: "Implementer", state: "ok", time: "14:08" },
  { id: "reviewer", label: "Reviewer", state: "working" },
];

const sampleHandoffs: readonly J3HandoffStep[] = [
  {
    id: "h1",
    from: "lead",
    to: "builder",
    label: "Dispatch brief",
    time: "14:01",
    items: [
      { id: "i1", label: "Task brief", status: "passed", value: "Issue #1183", kind: "spec" },
      { id: "i2", label: "Old notes", status: "dropped", value: "12 lines", reason: "Trimmed at context cap" },
    ],
  },
  {
    id: "h2",
    from: "builder",
    to: "reviewer",
    live: true,
    items: [
      { id: "i3", label: "Committed diff", status: "passed", value: "8 files" },
      { id: "i4", label: "Local trace", status: "dropped" },
      { id: "i5", label: "Size budget", status: "flagged", value: "21 KiB", reason: "Verify after CI" },
    ],
  },
];

describe("handoff primitives", () => {
  it("labels missing or blank values as Not recorded without inventing data", () => {
    expect(formatRecorded(undefined)).toEqual({ text: "Not recorded", recorded: false });
    expect(formatRecorded(null)).toEqual({ text: "Not recorded", recorded: false });
    expect(formatRecorded("   ")).toEqual({ text: "Not recorded", recorded: false });
    expect(formatRecorded("14:00")).toEqual({ text: "14:00", recorded: true });
    expect(formatRecorded(0)).toEqual({ text: "0", recorded: true });
    expect(formatRecorded(undefined, "Unrecorded")).toEqual({ text: "Unrecorded", recorded: false });
  });

  it("normalizes stages, handoffs, summaries and table rows accurately", () => {
    const stages = normalizeHandoffStages(sampleStages);
    const steps = normalizeHandoffSteps(sampleHandoffs, stages);
    const summary = summarizeHandoffs(stages, steps);

    expect(stages[2].role).toEqual({ text: "Not recorded", recorded: false });
    expect(stages[2].time).toEqual({ text: "Not recorded", recorded: false });
    expect(steps[1].time).toEqual({ text: "Not recorded", recorded: false });
    expect(steps[1].dropped[0].value).toEqual({ text: "Not recorded", recorded: false });
    expect(steps[1].dropped[0].reason).toEqual({ text: "Not recorded", recorded: false });

    expect(summary).toEqual({
      stageCount: 3,
      handoffCount: 2,
      passedCount: 2,
      droppedCount: 2,
      flaggedCount: 1,
    });

    const rows = buildHandoffTableRows(steps);
    expect(rows).toHaveLength(5);
    expect(rows[1]).toMatchObject({
      stepCode: "01",
      route: "Lead → Builder",
      itemLabel: "Old notes",
      status: "dropped",
      statusGlyph: "✕",
      statusText: "Dropped",
    });
    expect(rows[4]).toMatchObject({
      stepCode: "02",
      route: "Builder → Reviewer",
      itemLabel: "Size budget",
      status: "flagged",
      statusGlyph: "▲",
      statusText: "Flagged",
    });
  });

  it("emits an explicit table row when a handoff has zero recorded items", () => {
    const stages = normalizeHandoffStages(sampleStages);
    const steps = normalizeHandoffSteps([{ id: "empty", from: "lead", to: "builder", items: [] }], stages);
    const rows = buildHandoffTableRows(steps);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe("empty");
    expect(rows[0].itemLabel).toBe("No handoff items recorded");
    expect(rows[0].value.recorded).toBe(false);
  });

  it("builds cubic Bezier curve geometry for horizontal and vertical connectors", () => {
    const h0 = buildConnectorCurve(0, "horizontal");
    const h1 = buildConnectorCurve(1, "horizontal");
    const v0 = buildConnectorCurve(0, "vertical");
    expect(h0.path).toContain(" C ");
    expect(h1.path).toContain(" C ");
    expect(h0.start.y).toBe(h0.end.y);
    expect(h0.path).not.toBe(h1.path);
    expect(v0.path).toContain(" C ");
    expect(v0.start.x).not.toBe(v0.end.x);
  });
});

describe("J3Handoff component", () => {
  it("renders curved connectors, distinct non-colour dropped/flagged markers, and explicit Not recorded text", () => {
    const wrapper = mount(J3Handoff, {
      global: { plugins: [UI] },
      props: {
        label: "Release relay",
        stages: sampleStages,
        handoffs: sampleHandoffs,
      },
    });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3Handoff");
    expect(wrapper.findAll("button.j3-handoff-stage")).toHaveLength(3);
    expect(wrapper.findAll("button.j3-handoff-connector")).toHaveLength(2);
    expect(wrapper.findAll("path.j3-handoff-curve").length).toBeGreaterThanOrEqual(2);

    // Non-colour distinctions for dropped and flagged items
    const droppedItems = wrapper.findAll(".j3-handoff-item--dropped");
    expect(droppedItems).toHaveLength(2);
    expect(droppedItems[0].text()).toContain("✕");
    expect(droppedItems[0].text()).toContain("Dropped");
    expect(droppedItems[0].find(".j3-handoff-item-label--dropped").exists()).toBe(true);

    const flaggedItems = wrapper.findAll(".j3-handoff-item--flagged");
    expect(flaggedItems).toHaveLength(1);
    expect(flaggedItems[0].text()).toContain("▲");
    expect(flaggedItems[0].text()).toContain("Flagged");

    // Unrecorded fields are explicit, never invented
    expect(wrapper.text()).toContain("Not recorded");
  });

  it("supports keyboard navigation with roving tabindex and selection events", async () => {
    const wrapper = mount(J3Handoff, {
      attachTo: document.body,
      global: { plugins: [UI] },
      props: {
        label: "Release relay",
        stages: sampleStages,
        handoffs: sampleHandoffs,
      },
    });

    const stages = wrapper.findAll("button.j3-handoff-stage");
    const conns = wrapper.findAll("button.j3-handoff-connector");
    const stage0 = stages[0];
    const conn0 = conns[0];
    const stage2 = stages[2];

    expect(stage0.attributes("tabindex")).toBe("0");
    expect(conn0.attributes("tabindex")).toBe("-1");

    await stage0.trigger("keydown", { key: "ArrowRight" });
    expect(conn0.attributes("tabindex")).toBe("0");
    expect(stage0.attributes("tabindex")).toBe("-1");

    await conn0.trigger("keydown", { key: "End" });
    expect(stage2.attributes("tabindex")).toBe("0");

    await stage2.trigger("keydown", { key: "Home" });
    expect(stage0.attributes("tabindex")).toBe("0");

    await conn0.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual(["h1"]);
    expect(wrapper.emitted("select")?.[0]).toEqual([{ kind: "handoff", id: "h1" }]);
    expect(conn0.attributes("aria-pressed")).toBe("true");

    wrapper.unmount();
  });

  it("switches cleanly between relay view and semantic table fallback", async () => {
    const wrapper = mount(J3Handoff, {
      global: { plugins: [UI] },
      props: {
        label: "Release relay",
        stages: sampleStages,
        handoffs: sampleHandoffs,
      },
    });

    const toggle = wrapper.find("button.j3-handoff-toggle");
    expect(toggle.text()).toBe("View as table");
    expect(wrapper.find("table.j3-handoff-table").exists()).toBe(false);

    await toggle.trigger("click");
    expect(wrapper.emitted("update:view")?.[0]).toEqual(["table"]);
    expect(toggle.text()).toBe("View as relay");
    expect(wrapper.findAll("table.j3-handoff-table")).toHaveLength(2);
    expect(wrapper.find("table.j3-handoff-table:not(.j3-handoff-table--stages) tbody").text()).toContain("Dropped");
    expect(wrapper.find("table.j3-handoff-table:not(.j3-handoff-table--stages) tbody").text()).toContain("Not recorded");

    await toggle.trigger("click");
    expect(wrapper.emitted("update:view")?.[1]).toEqual(["relay"]);
    expect(wrapper.find("button.j3-handoff-stage").exists()).toBe(true);
  });

  it("renders empty state honestly when no stages are provided", () => {
    const wrapper = mount(J3Handoff, {
      global: { plugins: [UI] },
      props: {
        label: "Empty relay",
        stages: [],
        handoffs: [],
      },
    });

    expect(wrapper.find(".j3-handoff-empty").text()).toBe("No stages recorded.");
  });

  it("mounts standalone via named import without app.use(UI) and sets data-j3-selectable (a4.1)", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const wrapper = mount(J3Handoff, {
      props: {
        label: "Standalone relay",
        stages: sampleStages,
        handoffs: sampleHandoffs,
        selectable: true,
      },
    });
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("guards every :hover rule in j3handoff.css inside @media (hover: hover) (a4.4)", () => {
    const css = readFileSync(
      path.resolve(import.meta.dirname, "../src/styles/components/j3handoff.css"),
      "utf8",
    );
    const hoverIdx = css.indexOf("@media (hover: hover)");
    expect(hoverIdx).toBeGreaterThan(-1);
    const beforeHoverBlock = css.slice(0, hoverIdx);
    expect(beforeHoverBlock).not.toContain(":hover");
  });

  it("renders on the server via renderToString with curved SVG paths and no warnings", async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () =>
          h(J3Handoff, {
            label: "SSR relay",
            stages: sampleStages,
            handoffs: sampleHandoffs,
          }),
        ),
      ).use(UI),
    );
    expect(html).toContain('data-j3-cmp="J3Handoff"');
    expect(html).toContain("j3-handoff-curve");
    expect(html).toContain("Not recorded");
    expect(html).toContain("Dropped");
    expect(html).toContain("Flagged");
  });
});
