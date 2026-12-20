import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, { J3Board, J3Fieldset, J3Provider } from "../src/index";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const sampleColumns = () => [
  { label: "Queue", limit: 4, items: [{ id: "Q14", label: "Inspect slow queries" }, { id: "Q17", label: "Document retries" }] },
  { label: "Building", limit: 2, items: [{ id: "Q08", label: "Batch imports" }, { id: "Q09", label: "Align date filters" }] },
  { label: "Review", limit: 2, items: [{ id: "Q07", label: "Test offline export" }] },
];

function mockMatchMedia(coarse: boolean) {
  const listeners: Array<(e: { matches: boolean }) => void> = [];
  const mql = {
    matches: coarse,
    media: "(pointer: coarse)",
    addEventListener: (_: string, fn: (e: { matches: boolean }) => void) => listeners.push(fn),
    removeEventListener: (_: string, fn: (e: { matches: boolean }) => void) => {
      const idx = listeners.indexOf(fn);
      if (idx >= 0) listeners.splice(idx, 1);
    },
  };
  vi.stubGlobal("matchMedia", vi.fn(() => mql));
  return {
    setCoarse(next: boolean) {
      mql.matches = next;
      for (const fn of [...listeners]) fn({ matches: next });
    },
  };
}

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("J3Board", () => {
  it("renders group landmark, column headers with formatted J3Status counts, empty column note and live hint", () => {
    const wrapper = mount(J3Board, {
      props: {
        label: "Release work",
        columns: [
          { label: "Building", limit: 2, items: [{ id: "Q08", label: "Batch imports" }, { id: "Q09", label: "Align date filters" }] },
          { label: "Review", limit: 2, items: [{ id: "Q07", label: "Test offline export" }] },
          { label: "Done", items: [] },
        ],
      },
    });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3Board");
    expect(wrapper.attributes("role")).toBe("group");
    expect(wrapper.attributes("aria-label")).toBe("Release work");
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
    expect(wrapper.classes()).toContain("j3-board");

    const columns = wrapper.findAll("section.j3-board-column");
    expect(columns).toHaveLength(3);

    // At capacity (2 / 2) uses warning status; under limit (1 / 2) and unlimited (0) use idle.
    const status0 = columns[0].get('[data-j3-cmp="J3Status"]');
    expect(status0.text()).toBe("2 / 2");
    expect(status0.classes()).toContain("j3-status--warn");

    const status1 = columns[1].get('[data-j3-cmp="J3Status"]');
    expect(status1.text()).toBe("1 / 2");
    expect(status1.classes()).toContain("j3-status--quiet");

    const status2 = columns[2].get('[data-j3-cmp="J3Status"]');
    expect(status2.text()).toBe("0");
    expect(status2.classes()).toContain("j3-status--quiet");
    expect(columns[2].find("small.j3-board-empty").text()).toBe("No tasks");

    expect(wrapper.get('small[role="status"]').text()).toBe("Drag a task or use ← and → to move it.");
  });

  it("moves tasks with ArrowRight / ArrowLeft, enforces capacity limits, emits events and restores focus", async () => {
    const initial = sampleColumns();
    const host = document.createElement("div");
    document.body.appendChild(host);
    const wrapper = mount(J3Board, {
      attachTo: host,
      props: { columns: initial },
    });

    // Moving from Queue (col 0) into Building (col 1, limit 2, already 2 items) is refused.
    const q14 = wrapper.get('button[data-task="Q14"]');
    await q14.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    expect(wrapper.emitted("move")).toBeUndefined();
    expect(wrapper.emitted("update:columns")).toBeUndefined();
    expect(wrapper.get('small[role="status"]').text()).toBe("Building is at its limit.");

    // Moving from Building (col 1) into Review (col 2, 1/2) succeeds and restores focus to Q08.
    const q08 = wrapper.get('button[data-task="Q08"]');
    (q08.element as HTMLButtonElement).focus();
    await q08.trigger("keydown", { key: "ArrowRight" });
    await nextTick();

    const moveEvents = wrapper.emitted("move");
    expect(moveEvents).toHaveLength(1);
    expect(moveEvents![0][0]).toEqual({ item: { id: "Q08", label: "Batch imports" }, from: 1, to: 2 });
    const updateEvents = wrapper.emitted("update:columns");
    expect(updateEvents).toHaveLength(1);
    const nextCols = updateEvents![0][0] as Array<{ label: string; items: readonly { id: string }[] }>;
    expect(nextCols[1].items.map(x => x.id)).toEqual(["Q09"]);
    expect(nextCols[2].items.map(x => x.id)).toEqual(["Q07", "Q08"]);
    // Original caller prop array was not mutated.
    expect(initial[1].items.map(x => x.id)).toEqual(["Q08", "Q09"]);
    expect(wrapper.get('small[role="status"]').text()).toBe("Batch imports moved to Review.");
    expect((document.activeElement as HTMLElement | null)?.dataset.task).toBe("Q08");

    // ArrowLeft from first column is a no-op.
    await wrapper.get('button[data-task="Q14"]').trigger("keydown", { key: "ArrowLeft" });
    expect(wrapper.emitted("move")).toHaveLength(1);

    // ArrowLeft from Building (col 1) to Queue (col 0, 2/4) moves Q09 left.
    await wrapper.get('button[data-task="Q09"]').trigger("keydown", { key: "ArrowLeft" });
    await nextTick();
    expect(wrapper.emitted("move")).toHaveLength(2);
    expect(wrapper.get('small[role="status"]').text()).toBe("Align date filters moved to Queue.");
    expect(wrapper.findAll("section.j3-board-column")[1].find("small.j3-board-empty").text()).toBe("No tasks");

    wrapper.unmount();
  });

  it("supports pointer drag with drop-target highlight and cancels cleanly on Escape or pointercancel", async () => {
    const wrapper = mount(J3Board, {
      props: {
        columns: [
          { label: "Queue", limit: 4, items: [{ id: "Q14", label: "Inspect slow queries" }] },
          { label: "Review", limit: 2, items: [] },
        ],
      },
    });
    const cols = wrapper.findAll("section.j3-board-column");
    vi.spyOn(cols[0].element, "getBoundingClientRect").mockReturnValue({
      left: 0, right: 200, top: 0, bottom: 200, width: 200, height: 200, x: 0, y: 0, toJSON: () => ({}),
    });
    vi.spyOn(cols[1].element, "getBoundingClientRect").mockReturnValue({
      left: 220, right: 420, top: 0, bottom: 200, width: 200, height: 200, x: 220, y: 0, toJSON: () => ({}),
    });

    const taskBtn = wrapper.get('button[data-task="Q14"]').element as HTMLButtonElement;

    // Escape cancels drag without committing move.
    taskBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 1, clientX: 50, clientY: 50 }));
    taskBtn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 1, clientX: 300, clientY: 50 }));
    await nextTick();
    expect(cols[1].classes()).toContain("j3-board-column--target");

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(cols[1].classes()).not.toContain("j3-board-column--target");
    expect(wrapper.emitted("move")).toBeUndefined();

    // pointercancel also cancels drag cleanly.
    taskBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 2, clientX: 50, clientY: 50 }));
    taskBtn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 2, clientX: 300, clientY: 50 }));
    await nextTick();
    expect(cols[1].classes()).toContain("j3-board-column--target");
    taskBtn.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: 2 }));
    await nextTick();
    expect(cols[1].classes()).not.toContain("j3-board-column--target");
    expect(wrapper.emitted("move")).toBeUndefined();

    // Non-primary button does not start drag.
    taskBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 2, pointerId: 3, clientX: 50, clientY: 50 }));
    taskBtn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 3, clientX: 300, clientY: 50 }));
    await nextTick();
    expect(cols[1].classes()).not.toContain("j3-board-column--target");

    // Primary drag + pointerup over Review commits the move.
    taskBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 4, clientX: 50, clientY: 50 }));
    taskBtn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 4, clientX: 300, clientY: 50 }));
    await nextTick();
    expect(cols[1].classes()).toContain("j3-board-column--target");
    taskBtn.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 4, clientX: 300, clientY: 50 }));
    await nextTick();
    expect(cols[1].classes()).not.toContain("j3-board-column--target");
    expect(wrapper.emitted("move")).toHaveLength(1);
    expect(wrapper.get('small[role="status"]').text()).toBe("Inspect slow queries moved to Review.");
  });

  it("wraps columns in J3ScrollArea on coarse pointers and moves tasks via accessible move buttons", async () => {
    mockMatchMedia(true);
    const wrapper = mount(J3Board, {
      props: {
        label: "Work board",
        columns: [
          { label: "Queue", limit: 4, items: [{ id: "Q14", label: "Inspect slow queries" }] },
          { label: "Review", limit: 2, items: [] },
        ],
      },
    });
    await nextTick();

    expect(wrapper.find('[data-j3-cmp="J3ScrollArea"].j3-board-scroll').exists()).toBe(true);
    const prevBtn = wrapper.get('button[aria-label="Move Inspect slow queries to previous column"]');
    const nextBtn = wrapper.get('button[aria-label="Move Inspect slow queries to next column"]');
    expect(prevBtn.attributes("disabled")).toBeDefined();
    expect(nextBtn.attributes("disabled")).toBeUndefined();

    await nextBtn.trigger("click");
    await nextTick();
    expect(wrapper.emitted("move")).toHaveLength(1);
    expect(wrapper.get('small[role="status"]').text()).toBe("Inspect slow queries moved to Review.");

    // Now in last column: next button disabled, previous button enabled.
    expect(wrapper.get('button[aria-label="Move Inspect slow queries to next column"]').attributes("disabled")).toBeDefined();
    expect(wrapper.get('button[aria-label="Move Inspect slow queries to previous column"]').attributes("disabled")).toBeUndefined();
  });

  it("respects disabled prop, J3Fieldset disabled and native fieldset disabled", async () => {
    const readOnly = mount(J3Board, {
      props: { columns: sampleColumns().slice(0, 1), disabled: true },
    });
    for (const btn of readOnly.findAll("button.j3-board-task")) {
      expect(btn.attributes("disabled")).toBeDefined();
    }
    await readOnly.get('button[data-task="Q14"]').trigger("keydown", { key: "ArrowRight" });
    expect(readOnly.emitted("move")).toBeUndefined();

    const insideJ3Fieldset = mount(J3Fieldset, {
      props: { legend: "Locked", disabled: true },
      slots: {
        default: () => h(J3Board, {
          columns: [
            { label: "Queue", limit: 4, items: [{ id: "Q14", label: "Inspect slow queries" }] },
            { label: "Review", limit: 2, items: [] },
          ],
        }),
      },
    });
    const boardInFieldset = insideJ3Fieldset.findComponent(J3Board);
    expect(boardInFieldset.get('button[data-task="Q14"]').attributes("disabled")).toBeDefined();
    await boardInFieldset.get('button[data-task="Q14"]').trigger("keydown", { key: "ArrowRight" });
    expect(boardInFieldset.emitted("move")).toBeUndefined();

    const insideNativeFieldset = mount({
      render() {
        return h("fieldset", { disabled: true }, [
          h(J3Board, {
            columns: [
              { label: "Queue", limit: 4, items: [{ id: "Q14", label: "Inspect slow queries" }] },
              { label: "Review", limit: 2, items: [] },
            ],
          }),
        ]);
      },
    });
    const boardInNative = insideNativeFieldset.findComponent(J3Board);
    await boardInNative.get('button[data-task="Q14"]').trigger("keydown", { key: "ArrowRight" });
    expect(boardInNative.emitted("move")).toBeUndefined();
  });

  it("syncs with updated columns prop and inherits selectable from J3Provider", async () => {
    const wrapper = mount(J3Board, {
      props: { columns: [{ label: "Queue", items: [{ id: "Q1", label: "First" }] }] },
    });
    expect(wrapper.findAll("button.j3-board-task")).toHaveLength(1);
    await wrapper.setProps({ columns: [{ label: "Queue", items: [{ id: "Q1", label: "First" }, { id: "Q2", label: "Second" }] }] });
    expect(wrapper.findAll("button.j3-board-task")).toHaveLength(2);

    const inherited = mount(J3Provider, {
      props: { selectable: false },
      slots: { default: () => h(J3Board, { columns: sampleColumns() }) },
    });
    expect(inherited.get('[data-j3-cmp="J3Board"]').attributes("data-j3-selectable")).toBe("false");

    const override = mount(J3Provider, {
      props: { selectable: false },
      slots: { default: () => h(J3Board, { columns: sampleColumns(), selectable: "all" }) },
    });
    expect(override.get('[data-j3-cmp="J3Board"]').attributes("data-j3-selectable")).toBe("all");
  });

  it("renders on the server and hydrates cleanly without mismatch warnings", async () => {
    mockMatchMedia(false);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const renderTree = () => h(J3Provider, null, () => [
      h(J3Board, { label: "At capacity", columns: sampleColumns().slice(1) }),
      h(J3Board, { label: "Read only", columns: sampleColumns().slice(0, 1), disabled: true }),
    ]);

    const serverApp = createSSRApp(renderTree).use(UI);
    const html = await renderToString(serverApp);
    expect(html).toContain("data-j3-cmp=\"J3Board\"");
    expect(html).toContain("Drag a task or use ← and → to move it.");

    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);

    const clientApp = createSSRApp(renderTree).use(UI);
    clientApp.mount(host);
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    clientApp.unmount();
  });

  it("enforces split CSS, .j3- prefixing (zero unprefixed .board-*), zero colour literals, selectable base rule and rem-only typography", () => {
    const cssPath = path.join(pkgRoot, "src/styles/components/j3board.css");
    expect(existsSync(cssPath)).toBe(true);
    const css = readFileSync(cssPath, "utf8");
    expect(css).toContain("@layer j3.components");
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
    expect(css).not.toMatch(/(?:font-size|line-height)\s*:\s*[^;]*\b\d+(?:\.\d+)?px\b/i);
    expect(css).toContain("touch-action: pan-x pan-y pinch-zoom");

    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@layer\s+[^{;]+/g, "");
    const classes = [...stripped.matchAll(/\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g)].map(m => m[1]);
    expect(classes.length).toBeGreaterThan(0);
    expect(classes.filter(name => !name.startsWith("j3-"))).toEqual([]);

    const baseCss = readFileSync(path.join(pkgRoot, "src/styles/base.css"), "utf8");
    expect(baseCss).toContain(".j3-board");
  });
});
