import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, { J3Provider, J3Timeline } from "../src/index";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe("J3Timeline", () => {
  it("renders an ordered timeline with strings, times, labels, status chips and meta lines", () => {
    const wrapper = mount(J3Timeline, {
      props: {
        items: [
          { id: "tokens", time: "08:30", label: "Tokens generated", state: "ok", stateLabel: "done", meta: "j3w1 · Mon 11:10" },
          { id: "review", time: "10:00", title: "Components in review", state: "info", stateLabel: "in review", meta: "Ana · Tue 14:20" },
          { id: "release", name: "Release 5.0.0", state: "idle", stateLabel: "open", meta: "Scheduled · Fri 16:00" },
          "Post-release check",
        ],
        current: "review",
      },
    });

    expect(wrapper.element.tagName).toBe("OL");
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3Timeline");
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
    expect(wrapper.classes()).toContain("j3-timeline");
    expect(wrapper.classes()).not.toContain("j3-timeline--progress-nodes");
    expect(wrapper.classes()).not.toContain("j3-timeline--steps");
    expect(wrapper.classes()).not.toContain("j3-timeline--day");

    const rows = wrapper.findAll(":scope > li.j3-timeline-item");
    expect(rows).toHaveLength(4);
    expect(rows[0].find("small.j3-timeline-time").text()).toBe("08:30");
    expect(rows[0].find("span.j3-timeline-label").text()).toBe("Tokens generated");
    expect(rows[0].find('[data-j3-cmp="J3Status"]').text()).toBe("done");
    expect(rows[0].find("small.j3-timeline-meta").text()).toBe("j3w1 · Mon 11:10");
    expect(rows[0].attributes("aria-current")).toBeUndefined();

    expect(rows[1].find("span.j3-timeline-label").text()).toBe("Components in review");
    expect(rows[1].attributes("aria-current")).toBe("step");
    expect(rows[1].find('[data-j3-cmp="J3Status"]').text()).toBe("in review");

    expect(rows[2].find("span.j3-timeline-label").text()).toBe("Release 5.0.0");
    expect(rows[3].find("span.j3-timeline-label").text()).toBe("Post-release check");
  });

  it("covers all inventory progress-node states (Done node, Current node, Pending node) and derives nodes from current", () => {
    const stateItems = [
      { id: "Published", label: "Published", node: "done" as const },
      { id: "Verifying", label: "Verifying" },
      { id: "Notify", label: "Notify", node: "pending" as const },
    ];

    const doneCard = mount(J3Timeline, { props: { progress: true, items: [stateItems[0]], current: "Verifying" } });
    expect(doneCard.classes()).toContain("j3-timeline--progress-nodes");
    expect(doneCard.get("li").classes()).toContain("j3-timeline-item--done");
    expect(doneCard.get("li").attributes("aria-current")).toBeUndefined();

    const currentCard = mount(J3Timeline, { props: { progress: true, items: [stateItems[1]], current: "Verifying" } });
    expect(currentCard.get("li").classes()).toContain("j3-timeline-item--current");
    expect(currentCard.get("li").attributes("aria-current")).toBe("step");

    const pendingCard = mount(J3Timeline, { props: { progress: true, items: [stateItems[2]], current: "Verifying" } });
    expect(pendingCard.get("li").classes()).toContain("j3-timeline-item--pending");
    expect(pendingCard.get("li").attributes("aria-current")).toBeUndefined();

    // Multi-item derivation from current when explicit node is omitted.
    const sequence = mount(J3Timeline, {
      props: {
        progress: true,
        items: [{ id: "draft", label: "Draft" }, { id: "review", label: "Review" }, { id: "ship", label: "Ship" }],
        current: "review",
      },
    });
    const rows = sequence.findAll("li");
    expect(rows[0].classes()).toContain("j3-timeline-item--done");
    expect(rows[1].classes()).toContain("j3-timeline-item--current");
    expect(rows[1].attributes("aria-current")).toBe("step");
    expect(rows[2].classes()).toContain("j3-timeline-item--pending");

    // When current is unmatched, items without explicit node fall back to pending.
    const unmatched = mount(J3Timeline, {
      props: { progress: true, items: [{ id: "a", label: "Alpha" }, { id: "b", label: "Beta" }], current: "missing" },
    });
    expect(unmatched.findAll("li").map(li => li.classes().includes("j3-timeline-item--pending"))).toEqual([true, true]);

    // Duplicate primitive labels and duplicate object keys resolve to a single aria-current="step" matching progress current.
    const repeatedPrimitives = mount(J3Timeline, {
      props: { progress: true, items: ["Draft", "Verify", "Verify", "Ship"], current: "Verify" },
    });
    const primRows = repeatedPrimitives.findAll("li");
    expect(primRows.map(li => li.attributes("aria-current"))).toEqual([undefined, "step", undefined, undefined]);
    expect(primRows.map(li => li.classes().includes("j3-timeline-item--current"))).toEqual([false, true, false, false]);

    const repeatedKeys = mount(J3Timeline, {
      props: {
        progress: true,
        items: [
          { id: "step", label: "First step" },
          { id: "step", label: "Second step" },
          { id: "done", label: "Done" },
        ],
        current: "step",
      },
    });
    const keyRows = repeatedKeys.findAll("li");
    expect(keyRows.map(li => li.attributes("aria-current"))).toEqual(["step", undefined, undefined]);
    expect(keyRows.map(li => li.classes().includes("j3-timeline-item--current"))).toEqual([true, false, false]);
  });

  it("aligns aria-current=\"step\" and visual current state when explicit node overrides conflict with current", () => {
    const overrideConflict = mount(J3Timeline, {
      props: {
        progress: true,
        current: "a",
        items: [
          { id: "a", label: "A", node: "pending" },
          { id: "b", label: "B", node: "current" },
          { id: "c", label: "C", node: "done" },
        ],
      },
    });
    const rows = overrideConflict.findAll("li");
    expect(rows[0].classes()).toContain("j3-timeline-item--pending");
    expect(rows[0].attributes("aria-current")).toBeUndefined();
    expect(rows[1].classes()).toContain("j3-timeline-item--current");
    expect(rows[1].attributes("aria-current")).toBe("step");
    expect(rows[2].classes()).toContain("j3-timeline-item--done");
    expect(rows[2].attributes("aria-current")).toBeUndefined();

    // When current matches an item explicitly overridden to pending/done and no item is current, nothing gets aria-current.
    const suppressedCurrent = mount(J3Timeline, {
      props: {
        progress: true,
        current: "a",
        items: [
          { id: "a", label: "A", node: "pending" },
          { id: "b", label: "B" },
        ],
      },
    });
    const suppressedRows = suppressedCurrent.findAll("li");
    expect(suppressedRows[0].classes()).toContain("j3-timeline-item--pending");
    expect(suppressedRows[0].attributes("aria-current")).toBeUndefined();
    expect(suppressedRows[1].classes()).toContain("j3-timeline-item--pending");
    expect(suppressedRows[1].attributes("aria-current")).toBeUndefined();

    // Multiple explicit node: "current" items resolve to one single active step for both DOM and visual dot.
    const multiCurrent = mount(J3Timeline, {
      props: {
        progress: true,
        items: [
          { id: "a", label: "A", node: "current" },
          { id: "b", label: "B", node: "current" },
          { id: "c", label: "C" },
        ],
      },
    });
    const multiRows = multiCurrent.findAll("li");
    expect(multiRows.map(li => li.attributes("aria-current"))).toEqual(["step", undefined, undefined]);
    expect(multiRows.map(li => li.classes().includes("j3-timeline-item--current"))).toEqual([true, false, false]);
    expect(multiRows[1].classes()).toContain("j3-timeline-item--pending");

    // Horizontal stepper obeys the same unified active-step resolution.
    const stepperConflict = mount(J3Timeline, {
      props: {
        stepper: true,
        current: "a",
        items: [
          { id: "a", label: "A", node: "done" },
          { id: "b", label: "B", node: "current" },
        ],
      },
    });
    const stepperRows = stepperConflict.findAll("li");
    expect(stepperRows[0].classes()).toContain("j3-timeline-item--done");
    expect(stepperRows[0].attributes("aria-current")).toBeUndefined();
    expect(stepperRows[1].classes()).toContain("j3-timeline-item--current");
    expect(stepperRows[1].attributes("aria-current")).toBe("step");
  });

  it("renders horizontal stepper mode with progress-node classes and connector siblings", () => {
    const wrapper = mount(J3Timeline, {
      props: {
        stepper: true,
        items: [{ id: "pack", label: "Pack" }, { id: "verify", label: "Verify" }, { id: "dispatch", label: "Dispatch" }],
        current: "verify",
      },
    });
    expect(wrapper.classes()).toContain("j3-timeline--steps");
    expect(wrapper.classes()).toContain("j3-timeline--progress-nodes");
    const rows = wrapper.findAll("li.j3-timeline-item");
    expect(rows).toHaveLength(3);
    expect(rows[0].classes()).toContain("j3-timeline-item--done");
    expect(rows[1].classes()).toContain("j3-timeline-item--current");
    expect(rows[1].attributes("aria-current")).toBe("step");
    expect(rows[2].classes()).toContain("j3-timeline-item--pending");
  });

  it("renders bounded 0–24h day lanes and clamps out-of-range or inverted hours", () => {
    const wrapper = mount(J3Timeline, {
      props: {
        day: true,
        items: [
          { id: "am", time: "06:00", label: "Morning", start: 6, end: 12 },
          { id: "clamp", time: "22:00", label: "Late", start: 22, end: 30 },
          { id: "neg", time: "00:00", label: "Early", start: -4, end: 6 },
          { id: "inv", time: "14:00", label: "Inverted", start: 15, end: 10 },
        ],
      },
    });
    expect(wrapper.classes()).toContain("j3-timeline--day");
    const bars = wrapper.findAll(".j3-timeline-day-lane > i.j3-timeline-day-bar");
    expect(bars).toHaveLength(4);
    expect(bars[0].attributes("style")).toContain("left: 25%");
    expect(bars[0].attributes("style")).toContain("width: 25%");
    expect(bars[1].attributes("style")).toMatch(/left: 91\.66/);
    expect(bars[1].attributes("style")).toMatch(/width: 8\.33/);
    expect(bars[2].attributes("style")).toContain("left: 0%");
    expect(bars[2].attributes("style")).toContain("width: 25%");
    expect(bars[3].attributes("style")).toContain("left: 62.5%");
    expect(bars[3].attributes("style")).toContain("width: 0%");
  });

  it("supports the #item scoped slot and selectable prop/provider inheritance", () => {
    const slotted = mount(J3Timeline, {
      props: { items: [{ id: "1", label: "Draft" }, { id: "2", label: "Ship" }] },
      slots: {
        item: ({ item }) => h("em", { class: "custom-step" }, `Step: ${typeof item === "object" && item ? item.label : item}`),
      },
    });
    expect(slotted.findAll("em.custom-step").map(el => el.text())).toEqual(["Step: Draft", "Step: Ship"]);
    expect(slotted.find(".j3-timeline-label").exists()).toBe(false);

    const inherited = mount(J3Provider, {
      props: { selectable: false },
      slots: { default: () => h(J3Timeline, { items: [{ id: "one", label: "One", state: "ok", stateLabel: "done" }] }) },
    });
    expect(inherited.get('[data-j3-cmp="J3Timeline"]').attributes("data-j3-selectable")).toBe("false");
    expect(inherited.get('[data-j3-cmp="J3Status"]').attributes("data-j3-selectable")).toBe("false");

    const override = mount(J3Provider, {
      props: { selectable: false },
      slots: { default: () => h(J3Timeline, { items: [{ id: "one", label: "One", state: "ok", stateLabel: "done" }], selectable: "all" }) },
    });
    expect(override.get('[data-j3-cmp="J3Timeline"]').attributes("data-j3-selectable")).toBe("all");
    expect(override.get('[data-j3-cmp="J3Status"]').attributes("data-j3-selectable")).toBe("all");
  });

  it("renders on the server and hydrates cleanly without mismatch warnings", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const renderTree = () => h(J3Provider, null, () => [
      h(J3Timeline, {
        progress: true,
        current: "verify",
        items: [
          { id: "pack", time: "09:00", label: "Pack", state: "ok", stateLabel: "done", meta: "Ana · 09:00" },
          { id: "verify", time: "10:30", label: "Verify", state: "info", stateLabel: "in review", meta: "Lin · 10:30" },
          { id: "ship", label: "Ship" },
        ],
      }),
      h(J3Timeline, {
        stepper: true,
        current: "verify",
        items: [{ id: "pack", label: "Pack" }, { id: "verify", label: "Verify" }, { id: "ship", label: "Ship" }],
      }),
      h(J3Timeline, {
        day: true,
        items: [{ id: "a", time: "08:00", label: "Shift", start: 8, end: 16 }],
      }),
    ]);

    const serverApp = createSSRApp(renderTree).use(UI);
    const html = await renderToString(serverApp);
    expect(html).toContain("data-j3-cmp=\"J3Timeline\"");
    expect(html).toContain("aria-current=\"step\"");

    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);

    const clientApp = createSSRApp(renderTree).use(UI);
    clientApp.mount(host);
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    clientApp.unmount();
  });

  it("enforces split CSS, .j3- prefixing, zero colour literals, selectable base rule and rem-only typography", () => {
    const cssPath = path.join(pkgRoot, "src/styles/components/j3timeline.css");
    expect(existsSync(cssPath)).toBe(true);
    const css = readFileSync(cssPath, "utf8");
    expect(css).toContain("@layer j3.components");
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
    expect(css).not.toMatch(/(?:font-size|line-height)\s*:\s*[^;]*\b\d+(?:\.\d+)?px\b/i);

    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@layer\s+[^{;]+/g, "");
    const classes = [...stripped.matchAll(/\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g)].map(m => m[1]);
    expect(classes.length).toBeGreaterThan(0);
    expect(classes.filter(name => !name.startsWith("j3-"))).toEqual([]);

    const baseCss = readFileSync(path.join(pkgRoot, "src/styles/base.css"), "utf8");
    expect(baseCss).toContain(".j3-timeline");
  });
});
