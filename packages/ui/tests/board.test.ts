import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, ref, shallowRef } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, { J3Board, J3Fieldset, J3Provider, type J3BoardColumn, type J3BoardTask } from "../src/index";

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

  it("isolates a single active drag, hit-tests live column rects on pointerup, and cancels immediately on any mid-drag columns update", async () => {
    const alpha: J3BoardTask = { id: "A", label: "Alpha" };
    const beta: J3BoardTask = { id: "B", label: "Beta" };
    const initialColumns: J3BoardColumn[] = [
      { label: "Queue", limit: 4, items: [alpha, beta] },
      { label: "Review", limit: 2, items: [] },
      { label: "Done", limit: 4, items: [] },
    ];
    const wrapper = mount(J3Board, {
      props: { columns: initialColumns },
    });
    const mockRects = () => {
      const cols = wrapper.findAll("section.j3-board-column");
      vi.spyOn(cols[0].element, "getBoundingClientRect").mockReturnValue({
        left: 0, right: 200, top: 0, bottom: 200, width: 200, height: 200, x: 0, y: 0, toJSON: () => ({}),
      });
      vi.spyOn(cols[1].element, "getBoundingClientRect").mockReturnValue({
        left: 220, right: 420, top: 0, bottom: 200, width: 200, height: 200, x: 220, y: 0, toJSON: () => ({}),
      });
      vi.spyOn(cols[2].element, "getBoundingClientRect").mockReturnValue({
        left: 440, right: 640, top: 0, bottom: 200, width: 200, height: 200, x: 440, y: 0, toJSON: () => ({}),
      });
      return cols;
    };
    const cols = mockRects();

    // (a) Single-pointer isolation + live pointerup hit-testing (pointermove over Review, pointerup over Done without prop mutation).
    const alphaBtn = wrapper.get('button[data-task="A"]').element as HTMLButtonElement;
    const betaBtn = wrapper.get('button[data-task="B"]').element as HTMLButtonElement;
    alphaBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 10, clientX: 50, clientY: 50 }));
    // Second pointer on Beta while Alpha drag is active must be ignored and must not steal drop target.
    betaBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 11, clientX: 50, clientY: 80 }));
    betaBtn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 11, clientX: 500, clientY: 50 }));
    await nextTick();
    expect(cols[2].classes()).not.toContain("j3-board-column--target");

    alphaBtn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 10, clientX: 300, clientY: 50 }));
    await nextTick();
    expect(cols[1].classes()).toContain("j3-board-column--target");

    alphaBtn.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 10, clientX: 500, clientY: 50 }));
    await nextTick();

    const moveEvents = wrapper.emitted("move");
    expect(moveEvents).toHaveLength(1);
    expect(moveEvents![0][0]).toEqual({ item: alpha, from: 0, to: 2 });
    expect(wrapper.findAll("section.j3-board-column")[0].findAll("button.j3-board-task").map(b => b.get(".j3-board-task-label").text())).toEqual(["Beta"]);
    expect(wrapper.findAll("section.j3-board-column")[2].findAll("button.j3-board-task").map(b => b.get(".j3-board-task-label").text())).toEqual(["Alpha"]);

    // (b) Mid-drag in-column reorder ([alpha, beta] -> [beta, alpha]) cancels immediately on setProps.
    const resetCols: J3BoardColumn[] = [
      { label: "Queue", limit: 4, items: [alpha, beta] },
      { label: "Review", limit: 2, items: [] },
      { label: "Done", limit: 4, items: [] },
    ];
    await wrapper.setProps({ columns: resetCols });
    mockRects();

    const alphaReorderBtn = wrapper.get('button[data-task="A"]').element as HTMLButtonElement;
    alphaReorderBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 12, clientX: 50, clientY: 50 }));
    alphaReorderBtn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 12, clientX: 300, clientY: 50 }));
    await nextTick();
    expect(wrapper.findAll("section.j3-board-column")[1].classes()).toContain("j3-board-column--target");

    const reorderedCols: J3BoardColumn[] = [
      { label: "Queue", limit: 4, items: [beta, alpha] },
      { label: "Review", limit: 2, items: [] },
      { label: "Done", limit: 4, items: [] },
    ];
    await wrapper.setProps({ columns: reorderedCols });
    mockRects();
    for (const col of wrapper.findAll("section.j3-board-column")) {
      expect(col.classes()).not.toContain("j3-board-column--target");
    }

    alphaReorderBtn.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 12, clientX: 500, clientY: 50 }));
    await nextTick();
    expect(wrapper.emitted("move")).toHaveLength(1);
    expect(wrapper.findAll("section.j3-board-column")[0].findAll("button.j3-board-task").map(b => b.get(".j3-board-task-label").text())).toEqual(["Beta", "Alpha"]);
    expect(wrapper.findAll("section.j3-board-column")[2].findAll("button.j3-board-task")).toHaveLength(0);

    // (c) Replacing the dragged task with a distinct object carrying the exact same id and label cancels immediately on setProps.
    const alphaCloneTargetBtn = wrapper.get('button[data-task="A"]').element as HTMLButtonElement;
    alphaCloneTargetBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 13, clientX: 50, clientY: 50 }));
    alphaCloneTargetBtn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 13, clientX: 300, clientY: 50 }));
    await nextTick();
    expect(wrapper.findAll("section.j3-board-column")[1].classes()).toContain("j3-board-column--target");

    const replacedTaskCols: J3BoardColumn[] = [
      { label: "Queue", limit: 4, items: [beta, { id: "A", label: "Alpha" }] },
      { label: "Review", limit: 2, items: [] },
      { label: "Done", limit: 4, items: [] },
    ];
    await wrapper.setProps({ columns: replacedTaskCols });
    mockRects();
    for (const col of wrapper.findAll("section.j3-board-column")) {
      expect(col.classes()).not.toContain("j3-board-column--target");
    }

    alphaCloneTargetBtn.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 13, clientX: 500, clientY: 50 }));
    await nextTick();
    expect(wrapper.emitted("move")).toHaveLength(1);
    expect(wrapper.findAll("section.j3-board-column")[0].findAll("button.j3-board-task").map(b => b.get(".j3-board-task-label").text())).toEqual(["Beta", "Alpha"]);
    expect(wrapper.findAll("section.j3-board-column")[2].findAll("button.j3-board-task")).toHaveLength(0);

    // (d) Two-step immutable column update + swap of same-label/same-limit columns sharing a task cancels immediately.
    const shared: J3BoardTask = { id: "SH1", label: "Shared task" };
    const queueA: J3BoardColumn = { label: "Queue", limit: 4, items: [shared] };
    const queueAPrime: J3BoardColumn = { label: "Queue", limit: 4, items: [shared] };
    const queueB: J3BoardColumn = { label: "Queue", limit: 4, items: [shared] };
    const doneCol: J3BoardColumn = { label: "Done", limit: 4, items: [] };
    await wrapper.setProps({ columns: [queueA, queueB, doneCol] });
    const sharedCols = mockRects();

    const queueABtn = sharedCols[0].get("button.j3-board-task").element as HTMLButtonElement;
    queueABtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 14, clientX: 50, clientY: 50 }));
    queueABtn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 14, clientX: 500, clientY: 50 }));
    await nextTick();
    expect(sharedCols[2].classes()).toContain("j3-board-column--target");

    // Step 1: replace Queue A with immutable copy Queue A' -> drag cancels immediately before swap.
    await wrapper.setProps({ columns: [queueAPrime, queueB, doneCol] });
    mockRects();
    for (const col of wrapper.findAll("section.j3-board-column")) {
      expect(col.classes()).not.toContain("j3-board-column--target");
    }

    // Step 2: swap Queue A' with same-label/same-limit Queue B, then release over Done -> no move emitted.
    await wrapper.setProps({ columns: [queueB, queueAPrime, doneCol] });
    mockRects();
    for (const col of wrapper.findAll("section.j3-board-column")) {
      expect(col.classes()).not.toContain("j3-board-column--target");
    }

    queueABtn.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 14, clientX: 500, clientY: 50 }));
    await nextTick();
    expect(wrapper.emitted("move")).toHaveLength(1);
    expect(wrapper.findAll("section.j3-board-column")[0].findAll("button.j3-board-task")).toHaveLength(1);
    expect(wrapper.findAll("section.j3-board-column")[1].findAll("button.j3-board-task")).toHaveLength(1);
    expect(wrapper.findAll("section.j3-board-column")[2].findAll("button.j3-board-task")).toHaveLength(0);
  });

  it("cancels an active drag cleanly when columns reorder mid-drag and allows subsequent drags", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const alpha = { id: "A", label: "Alpha" };
    const beta = { id: "B", label: "Beta" };
    const queue = { label: "Queue", limit: 4, items: [alpha] };
    const review = { label: "Review", limit: 2, items: [beta] };
    const done = { label: "Done", limit: 4, items: [] };
    const wrapper = mount(J3Board, {
      attachTo: host,
      props: { columns: [queue, review, done] },
    });

    const mockRects = () => {
      const cols = wrapper.findAll("section.j3-board-column");
      vi.spyOn(cols[0].element, "getBoundingClientRect").mockReturnValue({
        left: 0, right: 200, top: 0, bottom: 200, width: 200, height: 200, x: 0, y: 0, toJSON: () => ({}),
      });
      vi.spyOn(cols[1].element, "getBoundingClientRect").mockReturnValue({
        left: 220, right: 420, top: 0, bottom: 200, width: 200, height: 200, x: 220, y: 0, toJSON: () => ({}),
      });
      vi.spyOn(cols[2].element, "getBoundingClientRect").mockReturnValue({
        left: 440, right: 640, top: 0, bottom: 200, width: 200, height: 200, x: 440, y: 0, toJSON: () => ({}),
      });
      return cols;
    };

    const colsBefore = mockRects();
    const alphaBtn = wrapper.get('button[data-task="A"]').element as HTMLButtonElement;
    alphaBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 20, clientX: 50, clientY: 50 }));
    alphaBtn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 20, clientX: 500, clientY: 50 }));
    await nextTick();
    expect(colsBefore[2].classes()).toContain("j3-board-column--target");

    // Swap Queue and Review mid-drag (remounts the captured Queue task button).
    await wrapper.setProps({ columns: [review, queue, done] });
    await nextTick();
    const colsAfter = mockRects();

    // Drag cancels immediately on prop update before any lostpointercapture or pointerup arrives.
    for (const col of colsAfter) {
      expect(col.classes()).not.toContain("j3-board-column--target");
    }

    // Browser delivers lostpointercapture to document when captured node detaches, then pointerup lands over Done.
    document.dispatchEvent(new PointerEvent("lostpointercapture", { bubbles: true, pointerId: 20 }));
    colsAfter[2].element.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 20, clientX: 500, clientY: 50 }));
    await nextTick();

    for (const col of colsAfter) {
      expect(col.classes()).not.toContain("j3-board-column--target");
    }
    expect(wrapper.emitted("move")).toBeUndefined();

    // Subsequent drag on the remounted Alpha button (now in column 1) must succeed cleanly.
    const nextAlphaBtn = wrapper.get('button[data-task="A"]').element as HTMLButtonElement;
    nextAlphaBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 21, clientX: 300, clientY: 50 }));
    nextAlphaBtn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 21, clientX: 500, clientY: 50 }));
    await nextTick();
    expect(colsAfter[2].classes()).toContain("j3-board-column--target");

    nextAlphaBtn.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 21, clientX: 500, clientY: 50 }));
    await nextTick();
    expect(colsAfter[2].classes()).not.toContain("j3-board-column--target");
    expect(wrapper.emitted("move")).toHaveLength(1);
    expect(wrapper.emitted("move")![0][0]).toEqual({ item: alpha, from: 1, to: 2 });

    wrapper.unmount();
  });

  it("cancels an active drag immediately when same-label columns with a shared task swap mid-drag", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const shared = { id: "SH1", label: "Shared task" };
    const queueA: J3BoardColumn = { label: "Queue", limit: 4, items: [shared] };
    const queueB: J3BoardColumn = { label: "Queue", limit: 2, items: [shared] };
    const done: J3BoardColumn = { label: "Done", limit: 4, items: [] };
    const wrapper = mount(J3Board, {
      attachTo: host,
      props: { columns: [queueA, queueB, done] },
    });

    const mockRects = () => {
      const cols = wrapper.findAll("section.j3-board-column");
      vi.spyOn(cols[0].element, "getBoundingClientRect").mockReturnValue({
        left: 0, right: 200, top: 0, bottom: 200, width: 200, height: 200, x: 0, y: 0, toJSON: () => ({}),
      });
      vi.spyOn(cols[1].element, "getBoundingClientRect").mockReturnValue({
        left: 220, right: 420, top: 0, bottom: 200, width: 200, height: 200, x: 220, y: 0, toJSON: () => ({}),
      });
      vi.spyOn(cols[2].element, "getBoundingClientRect").mockReturnValue({
        left: 440, right: 640, top: 0, bottom: 200, width: 200, height: 200, x: 440, y: 0, toJSON: () => ({}),
      });
      return cols;
    };

    const colsBefore = mockRects();
    const firstQueueBtn = colsBefore[0].get("button.j3-board-task").element as HTMLButtonElement;
    firstQueueBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 30, clientX: 50, clientY: 50 }));
    firstQueueBtn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 30, clientX: 500, clientY: 50 }));
    await nextTick();
    expect(colsBefore[2].classes()).toContain("j3-board-column--target");

    // Swap the two same-label columns mid-drag; button stays in slot 0 so drag must cancel on source identity/limit change.
    await wrapper.setProps({ columns: [queueB, queueA, done] });
    await nextTick();
    const colsAfter = mockRects();

    for (const col of colsAfter) {
      expect(col.classes()).not.toContain("j3-board-column--target");
    }

    firstQueueBtn.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 30, clientX: 500, clientY: 50 }));
    await nextTick();

    expect(wrapper.emitted("move")).toBeUndefined();
    expect(colsAfter[0].findAll("button.j3-board-task")).toHaveLength(1);
    expect(colsAfter[1].findAll("button.j3-board-task")).toHaveLength(1);
    expect(colsAfter[2].findAll("button.j3-board-task")).toHaveLength(0);
    wrapper.unmount();
  });

  it("restores focus to the moved button under controlled shallowRef v-model:columns", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const ShallowHost = defineComponent({
      setup() {
        const columns = shallowRef<J3BoardColumn[]>([
          { label: "Queue", limit: 4, items: [{ id: "Q14", label: "Inspect slow queries" }] },
          { label: "Review", limit: 2, items: [] },
        ]);
        return () => h(J3Board, {
          columns: columns.value,
          "onUpdate:columns": (next: J3BoardColumn[]) => {
            columns.value = next;
          },
        });
      },
    });
    const wrapper = mount(ShallowHost, { attachTo: host });
    const btn = wrapper.get('button[data-task="Q14"]');
    (btn.element as HTMLButtonElement).focus();
    await btn.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();

    const moved = wrapper.findAll("section.j3-board-column")[1].get('button[data-task="Q14"]');
    expect(document.activeElement).toBe(moved.element);
    wrapper.unmount();
  });

  it("restores focus to the moved button when a controlled parent shallow-copies columns and tasks", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const CloningHost = defineComponent({
      setup() {
        const columns = ref<J3BoardColumn[]>([
          { label: "Queue", limit: 4, items: [{ id: "Q14", label: "Inspect slow queries" }] },
          { label: "Review", limit: 2, items: [] },
        ]);
        return () => h(J3Board, {
          columns: columns.value,
          "onUpdate:columns": (next: J3BoardColumn[]) => {
            columns.value = next.map(c => ({ ...c, items: c.items.map(t => ({ ...t })) }));
          },
        });
      },
    });
    const wrapper = mount(CloningHost, { attachTo: host });
    const btn = wrapper.get('button[data-task="Q14"]');
    (btn.element as HTMLButtonElement).focus();
    await btn.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();

    const moved = wrapper.findAll("section.j3-board-column")[1].get('button[data-task="Q14"]');
    expect(document.activeElement).toBe(moved.element);
    wrapper.unmount();
  });

  it("restores focus to the moved button and preserves distinct entry keys when the same task object appears twice", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const shared = { id: "SH1", label: "Shared task" };
    const SharedRefHost = defineComponent({
      setup() {
        const columns = ref<J3BoardColumn[]>([
          { label: "Queue", limit: 4, items: [shared, shared] },
          { label: "Review", limit: 4, items: [] },
        ]);
        return () => h(J3Board, {
          columns: columns.value,
          "onUpdate:columns": (next: J3BoardColumn[]) => {
            columns.value = next;
          },
        });
      },
    });
    const wrapper = mount(SharedRefHost, { attachTo: host });
    const initialButtons = wrapper.findAll("section.j3-board-column")[0].findAll("button.j3-board-task");
    expect(initialButtons).toHaveLength(2);
    expect(initialButtons[0].attributes("data-j3-board-entry")).not.toBe(initialButtons[1].attributes("data-j3-board-entry"));

    (initialButtons[0].element as HTMLButtonElement).focus();
    await initialButtons[0].trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();

    const remainingInQueue = wrapper.findAll("section.j3-board-column")[0].findAll("button.j3-board-task");
    const movedToReview = wrapper.findAll("section.j3-board-column")[1].findAll("button.j3-board-task");
    expect(remainingInQueue).toHaveLength(1);
    expect(movedToReview).toHaveLength(1);
    expect(document.activeElement).toBe(movedToReview[0].element);
    expect(document.activeElement).not.toBe(remainingInQueue[0].element);
    expect(remainingInQueue[0].attributes("data-j3-board-entry")).toBeTruthy();
    expect(movedToReview[0].attributes("data-j3-board-entry")).toBeTruthy();
    expect(remainingInQueue[0].attributes("data-j3-board-entry")).not.toBe(movedToReview[0].attributes("data-j3-board-entry"));
    wrapper.unmount();
  });

  it("restores focus to the moved task when a controlled parent sorts the destination (same-identity and shallow-cloned)", async () => {
    // (a) Distinct A and B with identical id/label; controlled parent sorts Review into [A, B] after moving A.
    const hostA = document.createElement("div");
    document.body.appendChild(hostA);
    const taskA = { id: "DUP", label: "Same task" };
    const taskB = { id: "DUP", label: "Same task" };
    const SameIdSortedHost = defineComponent({
      setup() {
        const columns = ref<J3BoardColumn[]>([
          { label: "Queue", limit: 4, items: [taskA] },
          { label: "Review", limit: 4, items: [taskB] },
        ]);
        return () => h(J3Board, {
          columns: columns.value,
          "onUpdate:columns": (next: J3BoardColumn[]) => {
            columns.value = [
              next[0],
              { ...next[1], items: [taskA, taskB] },
            ];
          },
        });
      },
    });
    const wrapperA = mount(SameIdSortedHost, { attachTo: hostA });
    const queueBtnA = wrapperA.findAll("section.j3-board-column")[0].get("button.j3-board-task");
    const reviewBtnB = wrapperA.findAll("section.j3-board-column")[1].get("button.j3-board-task");
    const keyA = queueBtnA.attributes("data-j3-board-entry");
    const keyB = reviewBtnB.attributes("data-j3-board-entry");

    (queueBtnA.element as HTMLButtonElement).focus();
    await queueBtnA.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();

    const reviewButtonsA = wrapperA.findAll("section.j3-board-column")[1].findAll("button.j3-board-task");
    expect(reviewButtonsA).toHaveLength(2);
    expect(reviewButtonsA[0].attributes("data-j3-board-entry")).toBe(keyA);
    expect(reviewButtonsA[1].attributes("data-j3-board-entry")).toBe(keyB);
    expect(document.activeElement).toBe(reviewButtonsA[0].element);
    expect(document.activeElement).not.toBe(reviewButtonsA[1].element);
    wrapperA.unmount();

    // (b) Distinct tasks where controlled parent shallow-clones AND sorts destination so the moved clone lands at index 0.
    const hostB = document.createElement("div");
    document.body.appendChild(hostB);
    const ClonedSortedHost = defineComponent({
      setup() {
        const columns = ref<J3BoardColumn[]>([
          { label: "Queue", limit: 4, items: [{ id: "Q01", label: "Alpha" }] },
          { label: "Review", limit: 4, items: [{ id: "Q02", label: "Beta" }] },
        ]);
        return () => h(J3Board, {
          columns: columns.value,
          "onUpdate:columns": (next: J3BoardColumn[]) => {
            columns.value = next.map((col, idx) => ({
              ...col,
              items: (idx === 1
                ? [...col.items].sort((a, b) => a.id.localeCompare(b.id))
                : col.items
              ).map(t => ({ ...t })),
            }));
          },
        });
      },
    });
    const wrapperB = mount(ClonedSortedHost, { attachTo: hostB });
    const alphaBtn = wrapperB.findAll("section.j3-board-column")[0].get('button[data-task="Q01"]');
    (alphaBtn.element as HTMLButtonElement).focus();
    await alphaBtn.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();

    const reviewButtonsB = wrapperB.findAll("section.j3-board-column")[1].findAll("button.j3-board-task");
    expect(reviewButtonsB.map(b => b.attributes("data-task"))).toEqual(["Q01", "Q02"]);
    expect(document.activeElement).toBe(reviewButtonsB[0].element);
    expect(document.activeElement).not.toBe(reviewButtonsB[1].element);
    wrapperB.unmount();
  });

  it("keeps moved shared-task entry key, DOM element and focus stable across unrelated shallowRef column updates", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const shared = { id: "SH1", label: "Shared task" };
    const columns = shallowRef<J3BoardColumn[]>([
      { label: "Queue", limit: 4, items: [shared, shared] },
      { label: "Review", limit: 4, items: [] },
      { label: "Done", limit: 4, items: [] },
    ]);
    const ShallowSharedHost = defineComponent({
      setup() {
        return () => h(J3Board, {
          columns: columns.value,
          "onUpdate:columns": (next: J3BoardColumn[]) => {
            columns.value = next;
          },
        });
      },
    });
    const wrapper = mount(ShallowSharedHost, { attachTo: host });

    const initialQueueButtons = wrapper.findAll("section.j3-board-column")[0].findAll("button.j3-board-task");
    expect(initialQueueButtons).toHaveLength(2);
    (initialQueueButtons[0].element as HTMLButtonElement).focus();
    await initialQueueButtons[0].trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();

    const reviewBtnBefore = wrapper.findAll("section.j3-board-column")[1].get("button.j3-board-task");
    const reviewElementBefore = reviewBtnBefore.element;
    const reviewKeyBefore = reviewBtnBefore.attributes("data-j3-board-entry");
    expect(reviewKeyBefore).toBeTruthy();
    expect(document.activeElement).toBe(reviewElementBefore);

    // Update unrelated Done column without moving anything in Queue or Review.
    columns.value = [
      columns.value[0],
      columns.value[1],
      { ...columns.value[2], items: [{ id: "D1", label: "Done item" }] },
    ];
    await nextTick();
    await nextTick();

    const reviewBtnAfter = wrapper.findAll("section.j3-board-column")[1].get("button.j3-board-task");
    const queueBtnAfter = wrapper.findAll("section.j3-board-column")[0].get("button.j3-board-task");
    expect(reviewBtnAfter.attributes("data-j3-board-entry")).toBe(reviewKeyBefore);
    expect(reviewBtnAfter.attributes("data-j3-board-entry")).not.toBe(queueBtnAfter.attributes("data-j3-board-entry"));
    expect(reviewBtnAfter.element).toBe(reviewElementBefore);
    expect(document.activeElement).toBe(reviewElementBefore);
    wrapper.unmount();
  });

  it("keeps entry keys, DOM elements and focus in the source column when a controlled parent rejects moving a shared task", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const shared: J3BoardTask = { id: "SH1", label: "Shared task" };
    const queue: J3BoardColumn = { label: "Queue", limit: 4, items: [shared] };
    const review: J3BoardColumn = { label: "Review", limit: 4, items: [shared] };
    const RejectingHost = defineComponent({
      setup() {
        const columns = ref<J3BoardColumn[]>([queue, review]);
        return () => h(J3Board, {
          columns: columns.value,
          "onUpdate:columns": () => {
            columns.value = [
              { ...queue, items: [shared] },
              { ...review, items: [shared] },
            ];
          },
        });
      },
    });
    const wrapper = mount(RejectingHost, { attachTo: host });

    const queueBtnBefore = wrapper.findAll("section.j3-board-column")[0].get("button.j3-board-task");
    const reviewBtnBefore = wrapper.findAll("section.j3-board-column")[1].get("button.j3-board-task");
    const queueKeyBefore = queueBtnBefore.attributes("data-j3-board-entry");
    const reviewKeyBefore = reviewBtnBefore.attributes("data-j3-board-entry");
    const queueElBefore = queueBtnBefore.element;
    const reviewElBefore = reviewBtnBefore.element;
    expect(queueKeyBefore).toBeTruthy();
    expect(reviewKeyBefore).toBeTruthy();
    expect(queueKeyBefore).not.toBe(reviewKeyBefore);

    (queueElBefore as HTMLButtonElement).focus();
    await queueBtnBefore.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();

    const queueBtnAfter = wrapper.findAll("section.j3-board-column")[0].get("button.j3-board-task");
    const reviewBtnAfter = wrapper.findAll("section.j3-board-column")[1].get("button.j3-board-task");
    expect(queueBtnAfter.attributes("data-j3-board-entry")).toBe(queueKeyBefore);
    expect(reviewBtnAfter.attributes("data-j3-board-entry")).toBe(reviewKeyBefore);
    expect(queueBtnAfter.element).toBe(queueElBefore);
    expect(reviewBtnAfter.element).toBe(reviewElBefore);
    expect(document.activeElement).toBe(queueElBefore);
    expect(document.activeElement).not.toBe(reviewElBefore);
    wrapper.unmount();
  });

  it("restores focus to the moved task when a controlled parent shallow-clones and sorts tasks with identical id and label by extra properties", async () => {
    interface RankedTask extends J3BoardTask {
      rank: number;
    }
    const host = document.createElement("div");
    document.body.appendChild(host);
    const taskA: RankedTask = { id: "T1", label: "Task", rank: 1 };
    const taskB: RankedTask = { id: "T1", label: "Task", rank: 2 };
    const RankedHost = defineComponent({
      setup() {
        const columns = ref<J3BoardColumn[]>([
          { label: "Queue", limit: 4, items: [taskA] },
          { label: "Review", limit: 4, items: [taskB] },
        ]);
        return () => h(J3Board, {
          columns: columns.value,
          "onUpdate:columns": (next: J3BoardColumn[]) => {
            columns.value = next.map((col, idx) => ({
              ...col,
              items: (idx === 1
                ? [...(col.items as readonly RankedTask[])].sort((a, b) => a.rank - b.rank)
                : (col.items as readonly RankedTask[])
              ).map((t) => ({ ...t })),
            }));
          },
        });
      },
    });
    const wrapper = mount(RankedHost, { attachTo: host });

    const queueBtnA = wrapper.findAll("section.j3-board-column")[0].get("button.j3-board-task");
    const reviewBtnB = wrapper.findAll("section.j3-board-column")[1].get("button.j3-board-task");
    const keyA = queueBtnA.attributes("data-j3-board-entry");
    const keyB = reviewBtnB.attributes("data-j3-board-entry");
    expect(keyA).toBeTruthy();
    expect(keyB).toBeTruthy();
    expect(keyA).not.toBe(keyB);

    (queueBtnA.element as HTMLButtonElement).focus();
    await queueBtnA.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();

    const reviewButtons = wrapper.findAll("section.j3-board-column")[1].findAll("button.j3-board-task");
    expect(reviewButtons).toHaveLength(2);
    expect(reviewButtons[0].attributes("data-j3-board-entry")).toBe(keyA);
    expect(reviewButtons[1].attributes("data-j3-board-entry")).toBe(keyB);
    expect(document.activeElement).toBe(reviewButtons[0].element);
    expect(document.activeElement).not.toBe(reviewButtons[1].element);
    wrapper.unmount();
  });

  it("announces drag cancellation and returns focus to the dragged card or origin column when columns update mid-drag", async () => {
    // (a) Card kept on mid-drag props.columns change: announces "Move cancelled." and focuses the dragged card button.
    const hostKept = document.createElement("div");
    document.body.appendChild(hostKept);
    const alpha: J3BoardTask = { id: "A", label: "Alpha" };
    const beta: J3BoardTask = { id: "B", label: "Beta" };
    const keptWrapper = mount(J3Board, {
      attachTo: hostKept,
      props: {
        columns: [
          { label: "Queue", limit: 4, items: [alpha, beta] },
          { label: "Review", limit: 2, items: [] },
        ] satisfies J3BoardColumn[],
      },
    });
    const keptCols = keptWrapper.findAll("section.j3-board-column");
    vi.spyOn(keptCols[0].element, "getBoundingClientRect").mockReturnValue({
      left: 0, right: 200, top: 0, bottom: 200, width: 200, height: 200, x: 0, y: 0, toJSON: () => ({}),
    });
    vi.spyOn(keptCols[1].element, "getBoundingClientRect").mockReturnValue({
      left: 220, right: 420, top: 0, bottom: 200, width: 200, height: 200, x: 220, y: 0, toJSON: () => ({}),
    });

    expect(keptWrapper.get('small[role="status"]').text()).toBe("Drag a task or use ← and → to move it.");
    const alphaBtn = keptWrapper.get('button[data-task="A"]').element as HTMLButtonElement;
    const betaBtn = keptWrapper.get('button[data-task="B"]').element as HTMLButtonElement;
    betaBtn.focus();
    alphaBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 40, clientX: 50, clientY: 50 }));
    alphaBtn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 40, clientX: 300, clientY: 50 }));
    await nextTick();
    expect(keptCols[1].classes()).toContain("j3-board-column--target");

    const reorderedKept: J3BoardColumn[] = [
      { label: "Queue", limit: 4, items: [beta, alpha] },
      { label: "Review", limit: 2, items: [] },
    ];
    await keptWrapper.setProps({ columns: reorderedKept });
    await nextTick();

    expect(keptWrapper.get('small[role="status"]').text()).toBe("Move cancelled.");
    expect(document.activeElement).toBe(keptWrapper.get('button[data-task="A"]').element);
    keptWrapper.unmount();

    // (b) Card removed on mid-drag props.columns change: announces "Move cancelled." and focuses the origin column section.
    const hostRemoved = document.createElement("div");
    document.body.appendChild(hostRemoved);
    const gamma: J3BoardTask = { id: "C", label: "Gamma" };
    const removedWrapper = mount(J3Board, {
      attachTo: hostRemoved,
      props: {
        columns: [
          { label: "Queue", limit: 4, items: [alpha] },
          { label: "Review", limit: 2, items: [gamma] },
        ] satisfies J3BoardColumn[],
      },
    });
    const removedCols = removedWrapper.findAll("section.j3-board-column");
    vi.spyOn(removedCols[0].element, "getBoundingClientRect").mockReturnValue({
      left: 0, right: 200, top: 0, bottom: 200, width: 200, height: 200, x: 0, y: 0, toJSON: () => ({}),
    });
    vi.spyOn(removedCols[1].element, "getBoundingClientRect").mockReturnValue({
      left: 220, right: 420, top: 0, bottom: 200, width: 200, height: 200, x: 220, y: 0, toJSON: () => ({}),
    });

    const gammaBtn = removedWrapper.get('button[data-task="C"]').element as HTMLButtonElement;
    gammaBtn.focus();
    gammaBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 41, clientX: 300, clientY: 50 }));
    gammaBtn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 41, clientX: 50, clientY: 50 }));
    await nextTick();
    expect(removedCols[0].classes()).toContain("j3-board-column--target");

    const afterRemoval: J3BoardColumn[] = [
      { label: "Queue", limit: 4, items: [alpha] },
      { label: "Review", limit: 2, items: [] },
    ];
    await removedWrapper.setProps({ columns: afterRemoval });
    await nextTick();

    const originSection = removedWrapper.findAll("section.j3-board-column")[1].element;
    expect(originSection.getAttribute("tabindex")).toBe("-1");
    expect(removedWrapper.get('small[role="status"]').text()).toBe("Move cancelled.");
    expect(document.activeElement).toBe(originSection);

    // (c) Card and its origin column removed mid-drag: falls back to focusing the first remaining column section.
    const afterColReset: J3BoardColumn[] = [
      { label: "Queue", limit: 4, items: [] },
      { label: "Review", limit: 2, items: [gamma] },
    ];
    await removedWrapper.setProps({ columns: afterColReset });
    await nextTick();
    const reviewGamma = removedWrapper.get('button[data-task="C"]').element as HTMLButtonElement;
    reviewGamma.focus();
    reviewGamma.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 42, clientX: 300, clientY: 50 }));
    const onlyQueueCols: J3BoardColumn[] = [{ label: "Queue", limit: 4, items: [] }];
    await removedWrapper.setProps({ columns: onlyQueueCols });
    await nextTick();
    await nextTick();

    expect(removedWrapper.get('small[role="status"]').text()).toBe("Move cancelled.");
    expect(document.activeElement).toBe(removedWrapper.findAll("section.j3-board-column")[0].element);
    removedWrapper.unmount();
  });

  it("preserves entry key and restores focus when a controlled parent accepts a move and updates the task label while keeping its id", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const LabelUpdatingHost = defineComponent({
      setup() {
        const columns = ref<J3BoardColumn[]>([
          { label: "Queue", limit: 4, items: [{ id: "Q14", label: "Inspect slow queries" }] },
          { label: "Review", limit: 4, items: [{ id: "Q07", label: "Test offline export" }] },
        ]);
        return () => h(J3Board, {
          columns: columns.value,
          "onUpdate:columns": (next: J3BoardColumn[]) => {
            columns.value = next.map((col, colIdx) => ({
              ...col,
              items: col.items.map((task) =>
                colIdx === 1 && task.id === "Q14"
                  ? { ...task, label: "Inspect slow queries (in review)" }
                  : { ...task },
              ),
            }));
          },
        });
      },
    });
    const wrapper = mount(LabelUpdatingHost, { attachTo: host });

    const queueBtn = wrapper.findAll("section.j3-board-column")[0].get('button[data-task="Q14"]');
    const keyBefore = queueBtn.attributes("data-j3-board-entry");
    expect(keyBefore).toBeTruthy();

    (queueBtn.element as HTMLButtonElement).focus();
    await queueBtn.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();

    const movedBtn = wrapper.findAll("section.j3-board-column")[1].get('button[data-task="Q14"]');
    expect(movedBtn.get(".j3-board-task-label").text()).toBe("Inspect slow queries (in review)");
    expect(movedBtn.attributes("data-j3-board-entry")).toBe(keyBefore);
    expect(document.activeElement).toBe(movedBtn.element);
    wrapper.unmount();
  });

  it("resolves cancel focus to the surviving cloned card after mid-drag column reorder", async () => {
    const hostA = document.createElement("div");
    document.body.appendChild(hostA);
    const alphaA: J3BoardTask = { id: "A", label: "Alpha" };
    const betaA: J3BoardTask = { id: "B", label: "Beta" };
    const wrapperA = mount(J3Board, {
      attachTo: hostA,
      props: {
        columns: [
          { label: "Queue", limit: 4, items: [alphaA] },
          { label: "Review", limit: 2, items: [betaA] },
          { label: "Done", limit: 4, items: [] },
        ] satisfies J3BoardColumn[],
      },
    });
    const alphaBtnA = wrapperA.get('button[data-task="A"]').element as HTMLButtonElement;
    alphaBtnA.focus();
    alphaBtnA.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 50, clientX: 50, clientY: 50 }));
    await wrapperA.setProps({
      columns: [
        { label: "Review", limit: 2, items: [betaA] },
        { label: "Queue", limit: 4, items: [{ ...alphaA }] },
        { label: "Done", limit: 4, items: [] },
      ],
    });
    await nextTick();
    await nextTick();

    const reorderedColsA = wrapperA.findAll("section.j3-board-column");
    const clonedAlphaInQueue = reorderedColsA[1].get('button[data-task="A"]').element;
    expect(document.activeElement).toBe(clonedAlphaInQueue);
    expect(document.activeElement).not.toBe(reorderedColsA[0].element);
    wrapperA.unmount();
  });

  it("resolves cancel focus to the surviving origin column after removing the card and reordering columns", async () => {
    const hostB = document.createElement("div");
    document.body.appendChild(hostB);
    const alphaB: J3BoardTask = { id: "A", label: "Alpha" };
    const betaB: J3BoardTask = { id: "B", label: "Beta" };
    const wrapperB = mount(J3Board, {
      attachTo: hostB,
      props: {
        columns: [
          { label: "Queue", limit: 4, items: [alphaB] },
          { label: "Review", limit: 2, items: [betaB] },
          { label: "Done", limit: 4, items: [] },
        ] satisfies J3BoardColumn[],
      },
    });
    const alphaBtnB = wrapperB.get('button[data-task="A"]').element as HTMLButtonElement;
    alphaBtnB.focus();
    alphaBtnB.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 51, clientX: 50, clientY: 50 }));
    await wrapperB.setProps({
      columns: [
        { label: "Review", limit: 2, items: [betaB] },
        { label: "Queue", limit: 4, items: [] },
        { label: "Done", limit: 4, items: [] },
      ],
    });
    await nextTick();
    await nextTick();

    const reorderedColsB = wrapperB.findAll("section.j3-board-column");
    expect(reorderedColsB[1].get(".j3-board-title").text()).toBe("Queue");
    expect(document.activeElement).toBe(reorderedColsB[1].element);
    expect(document.activeElement).not.toBe(reorderedColsB[0].element);
    wrapperB.unmount();
  });

  it("falls back cancel focus to the first remaining column when the origin column is removed and another shifts into its index", async () => {
    const hostC = document.createElement("div");
    document.body.appendChild(hostC);
    const alphaC: J3BoardTask = { id: "A", label: "Alpha" };
    const betaC: J3BoardTask = { id: "B", label: "Beta" };
    const gammaC: J3BoardTask = { id: "C", label: "Gamma" };
    const wrapperC = mount(J3Board, {
      attachTo: hostC,
      props: {
        columns: [
          { label: "Queue", limit: 4, items: [alphaC] },
          { label: "Review", limit: 2, items: [betaC] },
          { label: "Done", limit: 4, items: [gammaC] },
        ] satisfies J3BoardColumn[],
      },
    });
    const betaBtnC = wrapperC.get('button[data-task="B"]').element as HTMLButtonElement;
    betaBtnC.focus();
    betaBtnC.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 52, clientX: 300, clientY: 50 }));
    await wrapperC.setProps({
      columns: [
        { label: "Queue", limit: 4, items: [alphaC] },
        { label: "Done", limit: 4, items: [gammaC] },
      ],
    });
    await nextTick();
    await nextTick();

    const remainingColsC = wrapperC.findAll("section.j3-board-column");
    expect(remainingColsC).toHaveLength(2);
    expect(remainingColsC[0].get(".j3-board-title").text()).toBe("Queue");
    expect(remainingColsC[1].get(".j3-board-title").text()).toBe("Done");
    expect(document.activeElement).toBe(remainingColsC[0].element);
    expect(document.activeElement).not.toBe(remainingColsC[1].element);
    wrapperC.unmount();
  });

  it("mutates the live status region on repeated identical drag cancellations", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const alpha: J3BoardTask = { id: "A", label: "Alpha" };
    const wrapper = mount(J3Board, {
      attachTo: host,
      props: {
        columns: [
          { label: "Queue", limit: 4, items: [alpha] },
          { label: "Review", limit: 2, items: [] },
        ] satisfies J3BoardColumn[],
      },
    });

    const statusEl = wrapper.get('small[role="status"]').element;
    const records: MutationRecord[] = [];
    const observer = new MutationObserver((batch) => {
      records.push(...batch);
    });
    observer.observe(statusEl, { childList: true, characterData: true, subtree: true });

    // First prop-driven cancel.
    const btn1 = wrapper.get('button[data-task="A"]').element as HTMLButtonElement;
    btn1.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 60, clientX: 50, clientY: 50 }));
    await wrapper.setProps({
      columns: [
        { label: "Queue", limit: 4, items: [{ ...alpha }] },
        { label: "Review", limit: 2, items: [] },
      ],
    });
    await nextTick();
    await nextTick();
    expect(statusEl.textContent).toBe("Move cancelled.");

    // Clear observer records before the second identical cancellation.
    observer.takeRecords();
    records.length = 0;

    // Second prop-driven cancel.
    const btn2 = wrapper.get('button[data-task="A"]').element as HTMLButtonElement;
    btn2.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 61, clientX: 50, clientY: 50 }));
    await wrapper.setProps({
      columns: [
        { label: "Queue", limit: 4, items: [{ ...alpha }] },
        { label: "Review", limit: 2, items: [] },
      ],
    });
    await nextTick();
    await nextTick();
    records.push(...observer.takeRecords());

    expect(records.length).toBeGreaterThan(0);
    expect(statusEl.textContent).toBe("Move cancelled.");

    observer.disconnect();
    wrapper.unmount();
  });

  it("distinguishes spread-cloned tasks with identical id and label by enumerable own symbol properties", async () => {
    const rankSym = Symbol("rank");
    interface SymbolRankedTask extends J3BoardTask {
      [rankSym]: number;
    }
    const host = document.createElement("div");
    document.body.appendChild(host);
    const taskA: SymbolRankedTask = { id: "T1", label: "Task", [rankSym]: 1 };
    const taskB: SymbolRankedTask = { id: "T1", label: "Task", [rankSym]: 2 };
    const SymbolRankedHost = defineComponent({
      setup() {
        const columns = ref<J3BoardColumn[]>([
          { label: "Queue", limit: 4, items: [taskA] },
          { label: "Review", limit: 4, items: [taskB] },
        ]);
        return () => h(J3Board, {
          columns: columns.value,
          "onUpdate:columns": (next: J3BoardColumn[]) => {
            columns.value = next.map((col, idx) => ({
              ...col,
              items: (idx === 1
                ? [...(col.items as readonly SymbolRankedTask[])].sort((a, b) => a[rankSym] - b[rankSym])
                : (col.items as readonly SymbolRankedTask[])
              ).map((t) => ({ ...t })),
            }));
          },
        });
      },
    });
    const wrapper = mount(SymbolRankedHost, { attachTo: host });

    const queueBtnA = wrapper.findAll("section.j3-board-column")[0].get("button.j3-board-task");
    const reviewBtnB = wrapper.findAll("section.j3-board-column")[1].get("button.j3-board-task");
    const keyA = queueBtnA.attributes("data-j3-board-entry");
    const keyB = reviewBtnB.attributes("data-j3-board-entry");
    expect(keyA).toBeTruthy();
    expect(keyB).toBeTruthy();
    expect(keyA).not.toBe(keyB);

    (queueBtnA.element as HTMLButtonElement).focus();
    await queueBtnA.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();

    const reviewButtons = wrapper.findAll("section.j3-board-column")[1].findAll("button.j3-board-task");
    expect(reviewButtons).toHaveLength(2);
    expect(reviewButtons[0].attributes("data-j3-board-entry")).toBe(keyA);
    expect(reviewButtons[1].attributes("data-j3-board-entry")).toBe(keyB);
    expect(document.activeElement).toBe(reviewButtons[0].element);
    expect(document.activeElement).not.toBe(reviewButtons[1].element);
    wrapper.unmount();
  });

  it("warns once per duplicate non-empty task id in development and does not warn for unique ids", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    const uniqueCols: J3BoardColumn[] = [
      { label: "Queue", limit: 4, items: [{ id: "U1", label: "One" }, { id: "U2", label: "Two" }] },
      { label: "Review", limit: 4, items: [{ id: "U3", label: "Three" }] },
    ];
    const uniqueWrapper = mount(J3Board, { props: { columns: uniqueCols } });
    const nextUniqueCols: J3BoardColumn[] = [
      { label: "Queue", limit: 4, items: [{ id: "U1", label: "One" }] },
      { label: "Review", limit: 4, items: [{ id: "U2", label: "Two" }, { id: "U3", label: "Three" }] },
    ];
    await uniqueWrapper.setProps({ columns: nextUniqueCols });
    expect(warnSpy).not.toHaveBeenCalled();
    uniqueWrapper.unmount();

    const dupCols: J3BoardColumn[] = [
      { label: "Queue", limit: 4, items: [{ id: "D1", label: "First" }, { id: "D1", label: "Second" }, { id: "D2", label: "Cross A" }] },
      { label: "Review", limit: 4, items: [{ id: "D2", label: "Cross B" }, { id: "", label: "Empty A" }, { id: "", label: "Empty B" }] },
    ];
    const dupWrapper = mount(J3Board, { props: { columns: dupCols } });
    const dupMessages = () => warnSpy.mock.calls.map((args) => String(args[0]));
    expect(dupMessages().filter((msg) => msg.includes('J3Board: duplicate task id "D1".'))).toHaveLength(1);
    expect(dupMessages().filter((msg) => msg.includes('J3Board: duplicate task id "D2".'))).toHaveLength(1);
    expect(dupMessages().filter((msg) => msg.includes('duplicate task id ""'))).toHaveLength(0);
    expect(dupMessages()[0]).toContain(
      "Focus after a move follows the card by its id. Give every task a unique id (or keep the same object when you re-sort); two tasks with the same id can't be told apart.",
    );

    const updatedDupCols: J3BoardColumn[] = [
      { label: "Queue", limit: 4, items: [{ id: "D1", label: "First" }, { id: "D1", label: "Second" }, { id: "D3", label: "New A" }] },
      { label: "Review", limit: 4, items: [{ id: "D2", label: "Cross B" }, { id: "D2", label: "Cross C" }, { id: "D3", label: "New B" }] },
    ];
    await dupWrapper.setProps({ columns: updatedDupCols });
    expect(dupMessages().filter((msg) => msg.includes('J3Board: duplicate task id "D1".'))).toHaveLength(1);
    expect(dupMessages().filter((msg) => msg.includes('J3Board: duplicate task id "D2".'))).toHaveLength(1);
    expect(dupMessages().filter((msg) => msg.includes('J3Board: duplicate task id "D3".'))).toHaveLength(1);
    dupWrapper.unmount();
  });

  it("restores focus to the exact moved task when ids are duplicated or missing", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const dup1 = { id: "DUP", label: "First duplicate" };
    const dup2 = { id: "DUP", label: "Second duplicate" };
    const missingId = { id: undefined as unknown as string, label: "Untitled task" };
    const wrapper = mount(J3Board, {
      attachTo: host,
      props: {
        columns: [
          { label: "Queue", limit: 4, items: [dup1, dup2, missingId] },
          { label: "Review", limit: 4, items: [] },
        ],
      },
    });

    // Move the second duplicate (dup2) to Review; focus must land on the button in Review, not dup1 in Queue.
    const initialTasks = wrapper.findAll("button.j3-board-task");
    (initialTasks[1].element as HTMLButtonElement).focus();
    await initialTasks[1].trigger("keydown", { key: "ArrowRight" });
    await nextTick();

    const reviewCol = wrapper.findAll("section.j3-board-column")[1];
    const movedDup2 = reviewCol.findAll("button.j3-board-task")[0];
    expect(movedDup2.text()).toContain("Second duplicate");
    expect(document.activeElement).toBe(movedDup2.element);

    // Move the task with an undefined id to Review; focus must land on that exact moved button.
    const queueTasks = wrapper.findAll("section.j3-board-column")[0].findAll("button.j3-board-task");
    const missingBtn = queueTasks[1];
    expect(missingBtn.text()).toContain("Untitled task");
    (missingBtn.element as HTMLButtonElement).focus();
    await missingBtn.trigger("keydown", { key: "ArrowRight" });
    await nextTick();

    const movedMissing = wrapper.findAll("section.j3-board-column")[1].findAll("button.j3-board-task")[1];
    expect(movedMissing.text()).toContain("Untitled task");
    expect(document.activeElement).toBe(movedMissing.element);

    wrapper.unmount();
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
    for (const status of inherited.findAll('[data-j3-cmp="J3Status"]')) {
      expect(status.attributes("data-j3-selectable")).toBe("false");
    }
    for (const task of inherited.findAll("button.j3-board-task")) {
      expect(task.attributes("data-j3-selectable")).toBe("false");
    }
    for (const move of inherited.findAll("button.j3-board-move")) {
      expect(move.attributes("data-j3-selectable")).toBe("false");
    }

    mockMatchMedia(true);
    const override = mount(J3Provider, {
      props: { selectable: false },
      slots: { default: () => h(J3Board, { columns: sampleColumns(), selectable: "all" }) },
    });
    await nextTick();
    expect(override.get('[data-j3-cmp="J3Board"]').attributes("data-j3-selectable")).toBe("all");
    expect(override.get('[data-j3-cmp="J3ScrollArea"]').attributes("data-j3-selectable")).toBe("all");
    for (const status of override.findAll('[data-j3-cmp="J3Status"]')) {
      expect(status.attributes("data-j3-selectable")).toBe("all");
    }
    for (const task of override.findAll("button.j3-board-task")) {
      expect(task.attributes("data-j3-selectable")).toBe("all");
    }
    for (const move of override.findAll("button.j3-board-move")) {
      expect(move.attributes("data-j3-selectable")).toBe("all");
    }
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
