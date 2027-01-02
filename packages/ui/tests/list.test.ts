import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, { J3List, J3Provider } from "../src/index";
import { listItemKey, listItemLabel, listItemRenderKeys } from "../src/primitives/drag";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

afterEach(() => {
  vi.restoreAllMocks();
});

describe("J3List item helpers", () => {
  it("extracts display labels and namespaced stable keys safely", () => {
    expect(listItemLabel({ label: "Default" })).toBe("Default");
    expect(listItemLabel({ title: "Fallback title" })).toBe("Fallback title");
    expect(listItemLabel({ name: "Fallback name" })).toBe("Fallback name");
    expect(listItemLabel("plain")).toBe("plain");
    expect(listItemLabel(42)).toBe("42");
    expect(listItemLabel(null)).toBe("");
    expect(listItemLabel(undefined)).toBe("");

    expect(listItemKey({ id: "1" }, 0)).toBe("id:string:1");
    expect(listItemKey({ id: 1 }, 0)).toBe("id:number:1");
    expect(listItemKey({ id: Number.NaN }, 2)).toBe("idx:2");
    expect(listItemKey({ key: "k" }, 0)).toBe("key:string:k");
    expect(listItemKey("raw", 3)).toBe("idx:3");

    expect(
      listItemRenderKeys([
        { id: "dup", label: "B" },
        { id: "dup", label: "C" },
        { id: "dup#0", label: "Adversarial" },
        { id: 1, label: "Num" },
        { id: "1", label: "Str" },
        "raw",
      ]),
    ).toEqual([
      "id:string:dup#0",
      "id:string:dup#1",
      "id:string:dup#0#0",
      "id:number:1#0",
      "id:string:1#0",
      "idx:5#0",
    ]);
  });
});

describe("J3List rendering, slots, empty state, and sparse arrays", () => {
  const items = [
    { id: "a", label: "default", meta: "in use", interactive: true, active: true },
    { id: "b", label: "extended", meta: "two more colours", interactive: true },
    { id: "c", label: "print", disabled: true, interactive: true },
  ];

  it("renders items with default J3ListRow, emits select, and delegates empty state to J3EmptyState", async () => {
    const wrapper = mount(J3List, { props: { items } });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3List");
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
    const rows = wrapper.findAll('[data-j3-cmp="J3ListRow"]');
    expect(rows).toHaveLength(3);
    expect(rows[0].classes()).toContain("j3-list-row--active");
    expect(rows[2].attributes("aria-disabled")).toBe("true");

    await rows[1].find(".j3-row-action").trigger("click");
    expect(wrapper.emitted("select")).toEqual([[items[1]]]);

    const empty = mount(J3List, { props: { items: [], empty: "Nothing queued", selectable: false } });
    expect(empty.find('[data-j3-cmp="J3EmptyState"]').text()).toContain("Nothing queued");
    expect(empty.find('[data-j3-cmp="J3EmptyState"]').attributes("data-j3-selectable")).toBe("false");

    const defaultEmpty = mount(J3List, { props: { items: [] } });
    expect(defaultEmpty.find('[data-j3-cmp="J3EmptyState"]').text()).toContain("No items");

    const customEmpty = mount(J3List, {
      props: { items: [] },
      slots: { empty: () => h("p", { class: "j3-custom-empty" }, "Custom empty") },
    });
    expect(customEmpty.find(".j3-custom-empty").text()).toBe("Custom empty");

    const customDefault = mount(J3List, {
      props: { items: [] },
      slots: { default: () => h("div", { class: "j3-manual-child" }, "Manual rows") },
    });
    expect(customDefault.find(".j3-manual-child").text()).toBe("Manual rows");
    expect(customDefault.find('[data-j3-cmp="J3EmptyState"]').exists()).toBe(false);
  });

  it("forwards explicit selectable prop to default-rendered child J3ListRow instances", () => {
    const off = mount(J3List, { props: { items: ["Alpha", "Beta"], selectable: false } });
    for (const row of off.findAll('[data-j3-cmp="J3ListRow"]')) {
      expect(row.attributes("data-j3-selectable")).toBe("false");
    }
    const all = mount(J3List, { props: { items: ["Alpha"], selectable: "all" } });
    expect(all.find('[data-j3-cmp="J3ListRow"]').attributes("data-j3-selectable")).toBe("all");
  });

  it("skips sparse array holes cleanly on mount and SSR without throwing", async () => {
    // eslint-disable-next-line no-sparse-arrays
    const sparse = [, { id: "a", label: "Only real item" }, , "Tail"];
    const wrapper = mount(J3List, { props: { items: sparse, sortable: true } });
    const rows = wrapper.findAll('[data-j3-cmp="J3ListRow"]');
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.text())).toEqual(["Only real item", "Tail"]);

    // eslint-disable-next-line no-sparse-arrays
    const allHoles = [, ,];
    const emptySparse = mount(J3List, { props: { items: allHoles, empty: "No entries" } });
    expect(emptySparse.find('[data-j3-cmp="J3EmptyState"]').text()).toContain("No entries");

    const html = await renderToString(
      createSSRApp(() => h(J3Provider, null, () => h(J3List, { items: sparse, sortable: true }))).use(UI),
    );
    expect(html).toContain("Only real item");
    expect(html).toContain("Tail");
    expect(html).toContain('data-j3-cmp="J3List"');
  });

  it("forwards safe root attrs with inheritAttrs: false while protecting internal data attributes", () => {
    const wrapper = mount(J3List, {
      props: { items: ["One"] },
      attrs: {
        id: "my-list",
        class: "custom-list",
        style: "max-width: 300px",
        role: "list",
        "aria-label": "Profiles",
        "data-testid": "profiles-list",
        "data-j3-cmp": "Spoofed",
        "data-j3-selectable": "spoofed",
      },
    });
    expect(wrapper.attributes("id")).toBe("my-list");
    expect(wrapper.classes()).toEqual(expect.arrayContaining(["j3-list", "custom-list"]));
    expect(wrapper.attributes("style")).toContain("max-width: 300px");
    expect(wrapper.attributes("role")).toBe("list");
    expect(wrapper.attributes("aria-label")).toBe("Profiles");
    expect(wrapper.attributes("data-testid")).toBe("profiles-list");
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3List");
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  });
});

describe("J3List keyboard reorder (direct arrows + Space/Enter grab/drop + Escape cancel + live region)", () => {
  const items = [
    { id: "a", label: "Alpha" },
    { id: "b", label: "Beta" },
    { id: "c", label: "Gamma" },
  ];

  it("reorders directly via ArrowUp/ArrowDown with bounds clamping and polite live-region announcements", async () => {
    const wrapper = mount(J3List, { props: { items, sortable: true } });
    const grips = wrapper.findAll(".j3-sort-grip");
    expect(grips).toHaveLength(3);
    expect(grips[0].attributes("aria-label")).toBe("Move Alpha");

    // Clamped at top bound: no emit.
    await grips[0].trigger("keydown", { key: "ArrowUp" });
    expect(wrapper.emitted("reorder")).toBeUndefined();

    // Move first item down to index 1.
    await grips[0].trigger("keydown", { key: "ArrowDown" });
    const reorderEvents = wrapper.emitted("reorder") as Array<[{ from: number; to: number; items: unknown[] }]>;
    expect(reorderEvents).toHaveLength(1);
    expect(reorderEvents[0][0].from).toBe(0);
    expect(reorderEvents[0][0].to).toBe(1);
    expect((reorderEvents[0][0].items as typeof items).map((x) => x.id)).toEqual(["b", "a", "c"]);
    expect(wrapper.emitted("update:items")).toHaveLength(1);
    expect(wrapper.find(".j3-list-live").text()).toContain("Moved Alpha to position 2 of 3.");

    // Clamped at bottom bound: no emit.
    await grips[2].trigger("keydown", { key: "ArrowDown" });
    expect(wrapper.emitted("reorder")).toHaveLength(1);
  });

  it("supports Space/Enter grab, ArrowUp/ArrowDown target move, Space/Enter drop, and Escape cancel with live announcements", async () => {
    const Host = defineComponent({
      setup() {
        const list = ref(items.slice());
        const reorders = ref<Array<{ from: number; to: number }>>([]);
        return { list, reorders };
      },
      render() {
        return h(J3List, {
          items: this.list,
          sortable: true,
          "onUpdate:items": (next: unknown[]) => {
            this.list = next as typeof items;
          },
          onReorder: (payload: { from: number; to: number }) => {
            this.reorders.push({ from: payload.from, to: payload.to });
          },
        });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const grip0 = wrapper.findAll(".j3-sort-grip")[0];
      (grip0.element as HTMLElement).focus();

      // Grab with Space.
      await grip0.trigger("keydown", { key: " " });
      expect(grip0.attributes("aria-pressed")).toBe("true");
      expect(wrapper.findAll(".j3-sort-row")[0].classes()).toContain("j3-sort-row--target");
      expect(wrapper.find(".j3-list-live").text()).toContain("Grabbed Alpha");

      // Move target down twice (0 -> 1 -> 2): does not emit reorder yet.
      await grip0.trigger("keydown", { key: "ArrowDown" });
      expect(wrapper.findAll(".j3-sort-row")[1].classes()).toContain("j3-sort-row--target");
      expect(wrapper.vm.reorders).toEqual([]);
      expect(wrapper.find(".j3-list-live").text()).toContain("target position 2 of 3");

      await grip0.trigger("keydown", { key: "ArrowDown" });
      expect(wrapper.findAll(".j3-sort-row")[2].classes()).toContain("j3-sort-row--target");
      expect(wrapper.vm.reorders).toEqual([]);

      // Cancel with Escape: zero emits, highlight cleared, announcement posted.
      await grip0.trigger("keydown", { key: "Escape" });
      expect(wrapper.vm.reorders).toEqual([]);
      expect(wrapper.vm.list.map((x) => x.id)).toEqual(["a", "b", "c"]);
      expect(wrapper.find(".j3-sort-row--target").exists()).toBe(false);
      expect(wrapper.find(".j3-list-live").text()).toContain("Cancelled moving Alpha.");

      // Grab again with Enter, move down 2 slots, drop with Enter.
      await grip0.trigger("keydown", { key: "Enter" });
      await grip0.trigger("keydown", { key: "ArrowDown" });
      await grip0.trigger("keydown", { key: "ArrowDown" });
      await grip0.trigger("keydown", { key: "Enter" });
      await nextTick();
      expect(wrapper.vm.reorders).toEqual([{ from: 0, to: 2 }]);
      expect(wrapper.vm.list.map((x) => x.id)).toEqual(["b", "c", "a"]);
      expect(wrapper.find(".j3-list-live").text()).toContain("Dropped Alpha at position 3 of 3.");
      expect(document.activeElement).toBe(wrapper.findAll(".j3-sort-grip")[2].element);
    } finally {
      wrapper.unmount();
    }
  });

  it("cancels keyboard grab cleanly if items mutate externally mid-grab", async () => {
    const list = ref(items.slice());
    const reorders: unknown[] = [];
    const Host = defineComponent({
      render: () =>
        h(J3List, {
          items: list.value,
          sortable: true,
          onReorder: (payload: unknown) => reorders.push(payload),
        }),
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const grip0 = wrapper.findAll(".j3-sort-grip")[0];
      await grip0.trigger("keydown", { key: " " });
      await grip0.trigger("keydown", { key: "ArrowDown" });
      expect(wrapper.findAll(".j3-sort-row")[1].classes()).toContain("j3-sort-row--target");

      // External mutation mid-grab cancels grab immediately.
      list.value = [{ id: "z", label: "Zeta" }, ...items];
      await nextTick();
      expect(wrapper.find(".j3-sort-row--target").exists()).toBe(false);
      expect(wrapper.find(".j3-list-live").text()).toContain("Cancelled moving Alpha.");

      // Pressing Enter now grabs the new item rather than dropping the stale grab.
      await wrapper.findAll(".j3-sort-grip")[0].trigger("keydown", { key: "Enter" });
      expect(reorders).toEqual([]);
    } finally {
      wrapper.unmount();
    }
  });

  it("preserves grip focus after ArrowDown/ArrowUp for index-keyed string arrays and in-place splice mutations", async () => {
    const Host = defineComponent({
      setup() {
        const list = ref(["Alpha", "Beta", "Gamma"]);
        return { list };
      },
      render() {
        return h(J3List, {
          items: this.list,
          sortable: true,
          onReorder: ({ from, to }: { from: number; to: number }) => {
            const [moved] = this.list.splice(from, 1);
            this.list.splice(to, 0, moved);
          },
        });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const grip0 = wrapper.findAll(".j3-sort-grip")[0];
      (grip0.element as HTMLElement).focus();
      await grip0.trigger("keydown", { key: "ArrowDown" });
      await nextTick();
      expect(wrapper.vm.list).toEqual(["Beta", "Alpha", "Gamma"]);
      expect(document.activeElement).toBe(wrapper.findAll(".j3-sort-grip")[1].element);
    } finally {
      wrapper.unmount();
    }
  });

  it("does not jump grip focus when parent rejects swap or when unkeyed items share a label or numeric id", async () => {
    const keyedRejected = mount(
      defineComponent({
        render: () =>
          h(J3List, {
            items: [
              { id: "first", label: "Same" },
              { id: "second", label: "Same" },
            ],
            sortable: true,
          }),
      }),
      { attachTo: document.body },
    );
    try {
      const grips = keyedRejected.findAll(".j3-sort-grip");
      (grips[0].element as HTMLElement).focus();
      await grips[0].trigger("keydown", { key: "ArrowDown" });
      await nextTick();
      expect(document.activeElement).toBe(grips[0].element);
    } finally {
      keyedRejected.unmount();
    }

    const unkeyed = ref<Array<Record<string, unknown>>>([{ label: "Same" }, { label: "Same" }]);
    const unkeyedHost = mount(
      defineComponent({
        render: () =>
          h(J3List, {
            items: unkeyed.value,
            sortable: true,
            onReorder: () => {
              // Parent replaces array with distinct objects in-place without actually moving index 0.
              unkeyed.value = [{ label: "Same" }, { label: "Same" }];
            },
          }),
      }),
      { attachTo: document.body },
    );
    try {
      const grips = unkeyedHost.findAll(".j3-sort-grip");
      (grips[0].element as HTMLElement).focus();
      await grips[0].trigger("keydown", { key: "ArrowDown" });
      await nextTick();
      expect(document.activeElement).toBe(unkeyedHost.findAll(".j3-sort-grip")[0].element);
    } finally {
      unkeyedHost.unmount();
    }
  });
});

describe("J3List pointer drag reorder & mid-drag mutation cancellation", () => {
  const items = [
    { id: "a", label: "Alpha" },
    { id: "b", label: "Beta" },
    { id: "c", label: "Gamma" },
  ];

  function mockRowRects(wrapper: ReturnType<typeof mount>): void {
    wrapper.findAll(".j3-sort-row").forEach((row, idx) => {
      vi.spyOn(row.element, "getBoundingClientRect").mockReturnValue({
        top: idx * 30,
        bottom: (idx + 1) * 30,
        left: 0,
        right: 200,
        width: 200,
        height: 30,
        x: 0,
        y: idx * 30,
        toJSON: () => ({}),
      });
    });
  }

  it("reorders sortable items via pointer drag and cancels cleanly on Escape", async () => {
    const wrapper = mount(J3List, { props: { items, sortable: true }, attachTo: document.body });
    try {
      mockRowRects(wrapper);
      const grip = wrapper.findAll(".j3-sort-grip")[0].element as HTMLElement;
      let hasCapture = false;
      const setPointerCapture = vi.fn(() => {
        hasCapture = true;
      });
      const releasePointerCapture = vi.fn(() => {
        hasCapture = false;
      });
      grip.setPointerCapture = setPointerCapture;
      grip.hasPointerCapture = vi.fn(() => hasCapture);
      grip.releasePointerCapture = releasePointerCapture;

      grip.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, bubbles: true }));
      expect(setPointerCapture).toHaveBeenCalledWith(1);
      grip.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientY: 75, bubbles: true }));
      await nextTick();
      expect(wrapper.findAll(".j3-sort-row")[2].classes()).toContain("j3-sort-row--target");

      grip.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, bubbles: true }));
      await nextTick();
      expect(releasePointerCapture).toHaveBeenCalledWith(1);
      const reorderEvents = wrapper.emitted("reorder") as Array<[{ from: number; to: number; items: typeof items }]>;
      expect(reorderEvents).toHaveLength(1);
      expect(reorderEvents[0][0].from).toBe(0);
      expect(reorderEvents[0][0].to).toBe(2);
      expect(reorderEvents[0][0].items.map((x) => x.id)).toEqual(["b", "c", "a"]);

      // Start second drag and cancel with Escape.
      grip.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 2, bubbles: true }));
      grip.dispatchEvent(new PointerEvent("pointermove", { pointerId: 2, clientY: 75, bubbles: true }));
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
      grip.dispatchEvent(new PointerEvent("pointerup", { pointerId: 2, bubbles: true }));
      await nextTick();
      expect(wrapper.emitted("reorder")).toHaveLength(1);
      expect(wrapper.find(".j3-sort-row--target").exists()).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it("latches mid-drag mutation cancellation, releases pointer capture immediately, and handles NaN items", async () => {
    const list = ref<unknown[]>([Number.NaN, "Beta", "Gamma"]);
    const reorders: unknown[] = [];
    const Host = defineComponent({
      render: () =>
        h(J3List, {
          items: list.value,
          sortable: true,
          onReorder: (payload: unknown) => reorders.push(payload),
        }),
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      mockRowRects(wrapper);
      const grip = wrapper.findAll(".j3-sort-grip")[0].element as HTMLElement;
      let hasCapture = false;
      const setPointerCapture = vi.fn(() => {
        hasCapture = true;
      });
      const releasePointerCapture = vi.fn(() => {
        hasCapture = false;
      });
      grip.setPointerCapture = setPointerCapture;
      grip.hasPointerCapture = vi.fn(() => hasCapture);
      grip.releasePointerCapture = releasePointerCapture;

      grip.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 7, bubbles: true }));
      expect(setPointerCapture).toHaveBeenCalledWith(7);
      grip.dispatchEvent(new PointerEvent("pointermove", { pointerId: 7, clientY: 75, bubbles: true }));
      await nextTick();
      expect(wrapper.findAll(".j3-sort-row")[2].classes()).toContain("j3-sort-row--target");

      // Mutate in place and immediately restore original order in the same tick with no pointermove in between.
      list.value.reverse();
      list.value.reverse();
      await nextTick();

      // Pointer capture must ALREADY be released and target cleared.
      expect(releasePointerCapture).toHaveBeenCalledWith(7);
      expect(hasCapture).toBe(false);
      expect(wrapper.find(".j3-sort-row--target").exists()).toBe(false);

      // Subsequent pointerup must NOT emit reorder.
      grip.dispatchEvent(new PointerEvent("pointerup", { pointerId: 7, bubbles: true }));
      await nextTick();
      expect(reorders).toEqual([]);

      // Also verify prop-array replacement followed by restore (with no pointermove in between).
      grip.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 8, bubbles: true }));
      expect(setPointerCapture).toHaveBeenCalledWith(8);
      list.value = ["Beta", Number.NaN, "Gamma"];
      await nextTick();
      list.value = [Number.NaN, "Beta", "Gamma"];
      await nextTick();
      expect(releasePointerCapture).toHaveBeenCalledWith(8);
      grip.dispatchEvent(new PointerEvent("pointerup", { pointerId: 8, bubbles: true }));
      await nextTick();
      expect(reorders).toEqual([]);
    } finally {
      wrapper.unmount();
    }
  });

  it("ignores secondary overlapping pointer drag", async () => {
    const wrapper = mount(J3List, { props: { items, sortable: true }, attachTo: document.body });
    try {
      mockRowRects(wrapper);
      const grips = wrapper.findAll(".j3-sort-grip");
      const grip0 = grips[0].element as HTMLElement;
      const grip1 = grips[1].element as HTMLElement;
      grip0.setPointerCapture = vi.fn();
      grip0.hasPointerCapture = vi.fn(() => true);
      grip0.releasePointerCapture = vi.fn();
      grip1.setPointerCapture = vi.fn();
      grip1.hasPointerCapture = vi.fn(() => true);
      grip1.releasePointerCapture = vi.fn();

      grip0.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 10, bubbles: true }));
      grip1.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 11, bubbles: true }));
      expect(grip1.setPointerCapture).not.toHaveBeenCalled();

      grip1.dispatchEvent(new PointerEvent("pointermove", { pointerId: 11, clientY: 75, bubbles: true }));
      grip1.dispatchEvent(new PointerEvent("pointerup", { pointerId: 11, bubbles: true }));
      expect(wrapper.emitted("reorder")).toBeUndefined();

      grip0.dispatchEvent(new PointerEvent("pointermove", { pointerId: 10, clientY: 75, bubbles: true }));
      grip0.dispatchEvent(new PointerEvent("pointerup", { pointerId: 10, bubbles: true }));
      expect(wrapper.emitted("reorder")).toHaveLength(1);
    } finally {
      wrapper.unmount();
    }
  });
});

describe("J3List SSR, CSS token contract, and zero module-scope allocations", () => {
  it("renders J3List via SSR and hydrates without warnings", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const App = defineComponent({
      render: () =>
        h(J3Provider, null, () =>
          h(J3List, {
            sortable: true,
            items: [
              { id: "default", label: "default", meta: "in use", interactive: true, active: true },
              { id: "extended", label: "extended", interactive: true },
            ],
          }),
        ),
    });
    const html = await renderToString(createSSRApp(App).use(UI));
    expect(html).toContain('data-j3-cmp="J3List"');
    expect(html).toContain("j3-sort-grip");
    expect(html).toContain("j3-list-live");

    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    const app = createSSRApp(App).use(UI);
    app.mount(host);
    await nextTick();
    app.unmount();
    host.remove();
    expect(warn).not.toHaveBeenCalled();
    expect(err).not.toHaveBeenCalled();
  });

  it("includes forced-colors legibility rules in j3list.css", () => {
    const css = readFileSync(path.join(pkgRoot, "src/styles/components/j3list.css"), "utf8");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toContain("HighlightText");
    expect(css).toContain("ButtonBorder");
    expect(css).toContain("var(--color-v5-disabled-border)");
    expect(css).toContain("var(--v5-state-disabled-opacity)");
  });

  it("has zero module-scope side-effecting allocations in J3List.vue and primitives/drag.ts", () => {
    const dragSrc = readFileSync(path.join(pkgRoot, "src/primitives/drag.ts"), "utf8");
    const listSrc = readFileSync(path.join(pkgRoot, "src/components/J3List.vue"), "utf8");
    const metaSrc = readFileSync(path.join(pkgRoot, "src/metadata/lists.ts"), "utf8");
    expect(dragSrc).not.toMatch(/^(?:export\s+)?(?:const|let|var)\s+\w+\s*=\s*(?:new\s+(?:Map|Set|WeakMap|WeakSet|Intl\.)|ref\()/m);
    expect(listSrc).not.toMatch(/default:\s*\w+Defaults\./);
    expect(metaSrc).not.toMatch(/default:\s*\w+Defaults\./);
  });
});

describe("Review a2 regressions (a2.1-a2.6)", () => {
  it("a2.1: disambiguates duplicate IDs across updates without warnings or ghost rows and keeps focus on rejected moves", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const A = { id: "a", label: "A" };
    const B = { id: "dup", label: "B" };
    const C = { id: "dup", label: "C" };
    const D = { id: "d", label: "D" };

    for (const sortable of [false, true]) {
      const list = ref([A, B, C, D]);
      const Host = defineComponent({
        render: () => h(J3List, { items: list.value, sortable }),
      });
      const wrapper = mount(Host);
      expect(wrapper.findAll('[data-j3-cmp="J3ListRow"]').map((r) => r.text())).toEqual(["A", "B", "C", "D"]);

      list.value = [C, A, D, B];
      await nextTick();
      const rows = wrapper.findAll('[data-j3-cmp="J3ListRow"]');
      expect(rows).toHaveLength(4);
      expect(rows.map((r) => r.text())).toEqual(["C", "A", "D", "B"]);
      wrapper.unmount();
    }
    expect(warn).not.toHaveBeenCalled();

    // Rejected move between duplicate IDs (cloned objects in original order): focus must stay on grip 0.
    const dupCloned = ref([
      { id: "dup", label: "B" },
      { id: "dup", label: "C" },
    ]);
    const clonedRejectHost = mount(
      defineComponent({
        render: () =>
          h(J3List, {
            items: dupCloned.value,
            sortable: true,
            onReorder: () => {
              dupCloned.value = [
                { id: "dup", label: "B" },
                { id: "dup", label: "C" },
              ];
            },
          }),
      }),
      { attachTo: document.body },
    );
    try {
      const grips = clonedRejectHost.findAll(".j3-sort-grip");
      (grips[0].element as HTMLElement).focus();
      await grips[0].trigger("keydown", { key: "ArrowDown" });
      await nextTick();
      expect(document.activeElement).toBe(clonedRejectHost.findAll(".j3-sort-grip")[0].element);
    } finally {
      clonedRejectHost.unmount();
    }

    // Rejected move between duplicate IDs when another item mutates: focus must stay on B (grip 1), not jump to C (grip 2).
    const dupSiblingMut = ref([A, B, C]);
    const siblingRejectHost = mount(
      defineComponent({
        render: () =>
          h(J3List, {
            items: dupSiblingMut.value,
            sortable: true,
            onReorder: () => {
              dupSiblingMut.value = [{ id: "a", label: "A2" }, B, C];
            },
          }),
      }),
      { attachTo: document.body },
    );
    try {
      const grips = siblingRejectHost.findAll(".j3-sort-grip");
      (grips[1].element as HTMLElement).focus();
      await grips[1].trigger("keydown", { key: "ArrowDown" });
      await nextTick();
      expect(document.activeElement).toBe(siblingRejectHost.findAll(".j3-sort-grip")[1].element);
    } finally {
      siblingRejectHost.unmount();
    }

    // Accepted move between duplicate IDs (same refs swapped): focus follows B to index 1.
    const dupAccepted = ref([B, C]);
    const acceptedHost = mount(
      defineComponent({
        render: () =>
          h(J3List, {
            items: dupAccepted.value,
            sortable: true,
            "onUpdate:items": (next: unknown[]) => {
              dupAccepted.value = next as typeof dupAccepted.value;
            },
          }),
      }),
      { attachTo: document.body },
    );
    try {
      const grips = acceptedHost.findAll(".j3-sort-grip");
      (grips[0].element as HTMLElement).focus();
      await grips[0].trigger("keydown", { key: "ArrowDown" });
      await nextTick();
      expect(dupAccepted.value).toEqual([C, B]);
      expect(document.activeElement).toBe(acceptedHost.findAll(".j3-sort-grip")[1].element);
    } finally {
      acceptedHost.unmount();
    }
  });

  it("a2.2: cancels active pointer drag synchronously on in-place id edits of both dragged and sibling items before Vue replaces the grip", async () => {
    const mockRows = (wrapper: ReturnType<typeof mount>) => {
      wrapper.findAll(".j3-sort-row").forEach((row, idx) => {
        vi.spyOn(row.element, "getBoundingClientRect").mockReturnValue({
          top: idx * 30,
          bottom: (idx + 1) * 30,
          left: 0,
          right: 200,
          width: 200,
          height: 30,
          x: 0,
          y: idx * 30,
          toJSON: () => ({}),
        });
      });
    };

    // Case 1: in-place id edit on the dragged item itself.
    const draggedList = ref([
      { id: "a", label: "Alpha" },
      { id: "b", label: "Beta" },
      { id: "c", label: "Gamma" },
    ]);
    const draggedReorders: unknown[] = [];
    const w1 = mount(
      defineComponent({
        render: () =>
          h(J3List, {
            items: draggedList.value,
            sortable: true,
            onReorder: (payload: unknown) => draggedReorders.push(payload),
          }),
      }),
      { attachTo: document.body },
    );
    try {
      mockRows(w1);
      const grip = w1.findAll(".j3-sort-grip")[0].element as HTMLElement;
      let hasCapture = false;
      let releasedWhileConnected = false;
      grip.setPointerCapture = vi.fn(() => {
        hasCapture = true;
      });
      grip.hasPointerCapture = vi.fn(() => hasCapture);
      const releaseSpy = vi.fn(() => {
        releasedWhileConnected = grip.isConnected;
        hasCapture = false;
      });
      grip.releasePointerCapture = releaseSpy;

      grip.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 21, bubbles: true }));
      grip.dispatchEvent(new PointerEvent("pointermove", { pointerId: 21, clientY: 75, bubbles: true }));
      await nextTick();
      expect(w1.findAll(".j3-sort-row")[2].classes()).toContain("j3-sort-row--target");

      // Edit dragged item's id in place during drag: must release capture synchronously before DOM replacement.
      draggedList.value[0].id = "a-renamed";
      expect(releaseSpy).toHaveBeenCalledWith(21);
      expect(releasedWhileConnected).toBe(true);
      expect(hasCapture).toBe(false);

      await nextTick();
      expect(w1.find(".j3-sort-row--target").exists()).toBe(false);

      grip.dispatchEvent(new PointerEvent("pointerup", { pointerId: 21, bubbles: true }));
      await nextTick();
      expect(draggedReorders).toEqual([]);
    } finally {
      w1.unmount();
    }

    // Case 2: in-place id edit on a sibling item during drag.
    const siblingList = ref([
      { id: "a", label: "Alpha" },
      { id: "b", label: "Beta" },
      { id: "c", label: "Gamma" },
    ]);
    const siblingReorders: unknown[] = [];
    const w2 = mount(
      defineComponent({
        render: () =>
          h(J3List, {
            items: siblingList.value,
            sortable: true,
            onReorder: (payload: unknown) => siblingReorders.push(payload),
          }),
      }),
      { attachTo: document.body },
    );
    try {
      mockRows(w2);
      const grip = w2.findAll(".j3-sort-grip")[0].element as HTMLElement;
      let hasCapture = false;
      grip.setPointerCapture = vi.fn(() => {
        hasCapture = true;
      });
      grip.hasPointerCapture = vi.fn(() => hasCapture);
      const releaseSpy = vi.fn(() => {
        hasCapture = false;
      });
      grip.releasePointerCapture = releaseSpy;

      grip.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 22, bubbles: true }));
      grip.dispatchEvent(new PointerEvent("pointermove", { pointerId: 22, clientY: 75, bubbles: true }));
      await nextTick();
      expect(w2.findAll(".j3-sort-row")[2].classes()).toContain("j3-sort-row--target");

      // Edit sibling item's id in place during drag: must cancel synchronously and emit no reorder.
      siblingList.value[1].id = "b-renamed";
      expect(releaseSpy).toHaveBeenCalledWith(22);
      expect(hasCapture).toBe(false);

      await nextTick();
      expect(w2.find(".j3-sort-row--target").exists()).toBe(false);

      grip.dispatchEvent(new PointerEvent("pointerup", { pointerId: 22, bubbles: true }));
      await nextTick();
      expect(siblingReorders).toEqual([]);
    } finally {
      w2.unmount();
    }
  });

  it("a2.3: preserves original source-array indices when reordering sparse arrays with an in-place splice handler", async () => {
    // eslint-disable-next-line no-sparse-arrays
    const list = ref<unknown[]>([, "A", "B"]);
    const events: Array<{ from: number; to: number; items: unknown[] }> = [];
    const Host = defineComponent({
      render: () =>
        h(J3List, {
          items: list.value,
          sortable: true,
          onReorder: (payload: { from: number; to: number; items: unknown[] }) => {
            events.push(payload);
            const [moved] = list.value.splice(payload.from, 1);
            list.value.splice(payload.to, 0, moved);
          },
        }),
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const grips = wrapper.findAll(".j3-sort-grip");
      expect(grips).toHaveLength(2);
      (grips[0].element as HTMLElement).focus();

      await grips[0].trigger("keydown", { key: "ArrowDown" });
      await nextTick();

      expect(events).toHaveLength(1);
      expect(events[0].from).toBe(1);
      expect(events[0].to).toBe(2);
      expect(0 in events[0].items).toBe(false);
      expect(events[0].items[1]).toBe("B");
      expect(events[0].items[2]).toBe("A");

      expect(0 in list.value).toBe(false);
      expect(list.value[1]).toBe("B");
      expect(list.value[2]).toBe("A");
      expect(wrapper.findAll('[data-j3-cmp="J3ListRow"]').map((r) => r.text())).toEqual(["B", "A"]);
      expect(wrapper.find(".j3-list-live").text()).toContain("Moved A to position 2 of 2.");
      expect(document.activeElement).toBe(wrapper.findAll(".j3-sort-grip")[1].element);

      // Move back up with ArrowUp.
      await wrapper.findAll(".j3-sort-grip")[1].trigger("keydown", { key: "ArrowUp" });
      await nextTick();
      expect(events[1].from).toBe(2);
      expect(events[1].to).toBe(1);
      expect(0 in list.value).toBe(false);
      expect(list.value[1]).toBe("A");
      expect(list.value[2]).toBe("B");
      expect(wrapper.findAll('[data-j3-cmp="J3ListRow"]').map((r) => r.text())).toEqual(["A", "B"]);
      expect(document.activeElement).toBe(wrapper.findAll(".j3-sort-grip")[0].element);
    } finally {
      wrapper.unmount();
    }
  });

  it("a2.4: ignores auto-repeated Space/Enter keydown while preserving Arrow repeat during keyboard grab", async () => {
    const list = ref(["A", "B", "C"]);
    const reorders: Array<{ from: number; to: number }> = [];
    const Host = defineComponent({
      render: () =>
        h(J3List, {
          items: list.value,
          sortable: true,
          "onUpdate:items": (next: unknown[]) => {
            list.value = next as string[];
          },
          onReorder: (payload: { from: number; to: number }) => {
            reorders.push({ from: payload.from, to: payload.to });
          },
        }),
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const grip0 = wrapper.findAll(".j3-sort-grip")[0].element as HTMLElement;
      grip0.focus();

      // Auto-repeated Space before grabbing must be prevented and ignored.
      const idleRepeat = new KeyboardEvent("keydown", { key: " ", repeat: true, cancelable: true, bubbles: true });
      grip0.dispatchEvent(idleRepeat);
      await nextTick();
      expect(idleRepeat.defaultPrevented).toBe(true);
      expect(wrapper.find(".j3-sort-row--target").exists()).toBe(false);

      // Grab 'A' and move target down to index 1.
      grip0.dispatchEvent(new KeyboardEvent("keydown", { key: " ", repeat: false, cancelable: true, bubbles: true }));
      grip0.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", repeat: false, cancelable: true, bubbles: true }));
      await nextTick();
      expect(wrapper.findAll(".j3-sort-row")[1].classes()).toContain("j3-sort-row--target");

      // Holding Space or Enter (repeat: true) must NOT drop, clear target, or emit reorder.
      const repeatSpace = new KeyboardEvent("keydown", { key: " ", repeat: true, cancelable: true, bubbles: true });
      grip0.dispatchEvent(repeatSpace);
      await nextTick();
      expect(repeatSpace.defaultPrevented).toBe(true);
      expect(reorders).toEqual([]);
      expect(wrapper.findAll(".j3-sort-row")[1].classes()).toContain("j3-sort-row--target");
      expect(grip0.getAttribute("aria-pressed")).toBe("true");

      const repeatEnter = new KeyboardEvent("keydown", { key: "Enter", repeat: true, cancelable: true, bubbles: true });
      grip0.dispatchEvent(repeatEnter);
      await nextTick();
      expect(repeatEnter.defaultPrevented).toBe(true);
      expect(reorders).toEqual([]);
      expect(wrapper.findAll(".j3-sort-row")[1].classes()).toContain("j3-sort-row--target");

      // Auto-repeated ArrowDown still advances target to index 2.
      grip0.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", repeat: true, cancelable: true, bubbles: true }));
      await nextTick();
      expect(wrapper.findAll(".j3-sort-row")[2].classes()).toContain("j3-sort-row--target");
      expect(reorders).toEqual([]);

      // Fresh non-repeat Space drops cleanly at index 2.
      grip0.dispatchEvent(new KeyboardEvent("keydown", { key: " ", repeat: false, cancelable: true, bubbles: true }));
      await nextTick();
      expect(reorders).toEqual([{ from: 0, to: 2 }]);
      expect(list.value).toEqual(["B", "C", "A"]);
    } finally {
      wrapper.unmount();
    }
  });

  it("a2.5: calls guarded scrollIntoView({ block: 'nearest', inline: 'nearest' }) for keyboard grab target and focused grip", async () => {
    const list = ref(["A", "B", "C"]);
    const Host = defineComponent({
      render: () =>
        h(J3List, {
          items: list.value,
          sortable: true,
          "onUpdate:items": (next: unknown[]) => {
            list.value = next as string[];
          },
        }),
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const row1 = wrapper.findAll(".j3-sort-row")[1].element as HTMLElement;
      const rowScroll = vi.fn();
      row1.scrollIntoView = rowScroll;

      const grip0 = wrapper.findAll(".j3-sort-grip")[0];
      await grip0.trigger("keydown", { key: " " });
      await grip0.trigger("keydown", { key: "ArrowDown" });
      expect(rowScroll).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });

      const grip1 = wrapper.findAll(".j3-sort-grip")[1].element as HTMLElement;
      const gripScroll = vi.fn();
      grip1.scrollIntoView = gripScroll;

      await grip0.trigger("keydown", { key: " " });
      await nextTick();
      expect(gripScroll).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });

      // Missing scrollIntoView on element must not throw.
      const grip2 = wrapper.findAll(".j3-sort-grip")[2].element as HTMLElement;
      Object.defineProperty(grip2, "scrollIntoView", { configurable: true, value: undefined });
      await wrapper.findAll(".j3-sort-grip")[1].trigger("keydown", { key: "ArrowDown" });
      await nextTick();
      expect(list.value).toEqual(["B", "C", "A"]);
    } finally {
      wrapper.unmount();
    }
  });

  it("a2.6: uses itemDisplayName fallback for empty, null, undefined, and whitespace grip aria-labels", () => {
    const wrapper = mount(J3List, {
      props: {
        items: ["", null, undefined, { label: "   " }, { label: "Named" }],
        sortable: true,
      },
    });
    const labels = wrapper.findAll(".j3-sort-grip").map((g) => g.attributes("aria-label"));
    expect(labels).toEqual([
      "Move item 1",
      "Move item 2",
      "Move item 3",
      "Move item 4",
      "Move Named",
    ]);
  });
});

describe("Review a4 regressions (a4.1 and a4.2)", () => {
  it("a4.1(1): keeps focus on B without jumping to C when [A,B,C,D] share id='dup', ArrowDown is rejected, and A.id mutates", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const A = { id: "dup", label: "A" };
    const B = { id: "dup", label: "B" };
    const C = { id: "dup", label: "C" };
    const D = { id: "dup", label: "D" };
    const list = ref([A, B, C, D]);

    const wrapper = mount(
      defineComponent({
        render: () =>
          h(J3List, {
            items: list.value,
            sortable: true,
            onReorder: () => {
              // Parent rejects reorder and only changes A.id in place.
              list.value[0].id = "a1";
            },
          }),
      }),
      { attachTo: document.body },
    );
    try {
      const gripBBefore = wrapper.findAll(".j3-sort-grip")[1].element as HTMLElement;
      gripBBefore.focus();
      expect(document.activeElement).toBe(gripBBefore);

      await wrapper.findAll(".j3-sort-grip")[1].trigger("keydown", { key: "ArrowDown" });
      await nextTick();

      const gripsAfter = wrapper.findAll(".j3-sort-grip");
      expect(wrapper.findAll('[data-j3-cmp="J3ListRow"]').map((r) => r.text())).toEqual(["A", "B", "C", "D"]);
      expect(gripsAfter[1].element).toBe(gripBBefore);
      expect(document.activeElement).toBe(gripsAfter[1].element);
      expect(document.activeElement).not.toBe(gripsAfter[2].element);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      wrapper.unmount();
    }
  });

  it("a4.1(2): [A,B] sharing id='dup' keeps focus on B without remounting when A.id mutates to 'a1'", async () => {
    const mounts: string[] = [];
    const StatefulRow = defineComponent({
      props: { label: { type: String, required: true } },
      setup(props) {
        const initial = props.label;
        mounts.push(initial);
        return () => h("span", { class: "stateful-row", "data-origin": initial }, props.label);
      },
    });

    const list = ref([
      { id: "dup", label: "A" },
      { id: "dup", label: "B" },
    ]);

    const wrapper = mount(
      defineComponent({
        render: () =>
          h(
            J3List,
            { items: list.value, sortable: true },
            {
              item: ({ item }: { item: { label: string } }) => h(StatefulRow, { label: item.label }),
            },
          ),
      }),
      { attachTo: document.body },
    );
    try {
      const gripBBefore = wrapper.findAll(".j3-sort-grip")[1].element as HTMLElement;
      gripBBefore.focus();
      expect(mounts).toEqual(["A", "B"]);

      list.value[0].id = "a1";
      await nextTick();

      const gripBAfter = wrapper.findAll(".j3-sort-grip")[1].element as HTMLElement;
      expect(gripBAfter).toBe(gripBBefore);
      expect(document.activeElement).toBe(gripBAfter);
      expect(mounts).toEqual(["A", "B"]);
    } finally {
      wrapper.unmount();
    }
  });

  it("a4.1(3): accepting [A,C,B,D] via cloned items sharing id='dup' moves focus to B (index 2), not C (index 1)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const list = ref([
      { id: "dup", label: "A" },
      { id: "dup", label: "B" },
      { id: "dup", label: "C" },
      { id: "dup", label: "D" },
    ]);

    const wrapper = mount(
      defineComponent({
        render: () =>
          h(J3List, {
            items: list.value,
            sortable: true,
            "onUpdate:items": (next: unknown[]) => {
              // Parent accepts the reorder by returning fresh cloned objects.
              list.value = (next as Array<{ id: string; label: string }>).map((entry) => ({ ...entry }));
            },
          }),
      }),
      { attachTo: document.body },
    );
    try {
      const gripB = wrapper.findAll(".j3-sort-grip")[1].element as HTMLElement;
      gripB.focus();

      // Direct ArrowDown: B moves from index 1 -> index 2 via clones.
      await wrapper.findAll(".j3-sort-grip")[1].trigger("keydown", { key: "ArrowDown" });
      await nextTick();

      expect(wrapper.findAll('[data-j3-cmp="J3ListRow"]').map((r) => r.text())).toEqual(["A", "C", "B", "D"]);
      expect(document.activeElement).toBe(wrapper.findAll(".j3-sort-grip")[2].element);
      expect(document.activeElement).not.toBe(wrapper.findAll(".j3-sort-grip")[1].element);

      // Space grab -> ArrowUp -> Space drop: B moves back from index 2 -> index 1 via clones.
      await wrapper.findAll(".j3-sort-grip")[2].trigger("keydown", { key: " " });
      await wrapper.findAll(".j3-sort-grip")[2].trigger("keydown", { key: "ArrowUp" });
      await wrapper.findAll(".j3-sort-grip")[2].trigger("keydown", { key: " " });
      await nextTick();

      expect(wrapper.findAll('[data-j3-cmp="J3ListRow"]').map((r) => r.text())).toEqual(["A", "B", "C", "D"]);
      expect(document.activeElement).toBe(wrapper.findAll(".j3-sort-grip")[1].element);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      wrapper.unmount();
    }
  });

  it("a4.1(4): reordering duplicate-id references [A,B,C,D] -> [A,C,B,D] through #item preserves row-local component state in both sortable and non-sortable loops", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const StatefulRow = defineComponent({
      props: { label: { type: String, required: true } },
      setup(props) {
        const localToken = ref(`state-of-${props.label}`);
        return () =>
          h("div", { class: "stateful-slot-row" }, [
            h("span", { class: "row-label" }, props.label),
            h("span", { class: "row-state" }, localToken.value),
          ]);
      },
    });

    for (const sortable of [true, false]) {
      const A = { id: "dup", label: "A" };
      const B = { id: "dup", label: "B" };
      const C = { id: "dup", label: "C" };
      const D = { id: "dup", label: "D" };
      const list = ref([A, B, C, D]);

      const wrapper = mount(
        defineComponent({
          render: () =>
            h(
              J3List,
              { items: list.value, sortable },
              {
                item: ({ item }: { item: { label: string } }) => h(StatefulRow, { label: item.label }),
              },
            ),
        }),
      );
      try {
        expect(wrapper.findAll(".row-state").map((el) => el.text())).toEqual([
          "state-of-A",
          "state-of-B",
          "state-of-C",
          "state-of-D",
        ]);

        list.value = [A, C, B, D];
        await nextTick();

        expect(wrapper.findAll(".row-label").map((el) => el.text())).toEqual(["A", "C", "B", "D"]);
        expect(wrapper.findAll(".row-state").map((el) => el.text())).toEqual([
          "state-of-A",
          "state-of-C",
          "state-of-B",
          "state-of-D",
        ]);
      } finally {
        wrapper.unmount();
      }
    }
    expect(warn).not.toHaveBeenCalled();
  });

  it("a4.1(extra): never steals focus moved outside J3List before nextTick, preserves previously-unique keys on new collision, and disambiguates [A, A]", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const outsideButton = document.createElement("button");
    outsideButton.textContent = "Outside";
    document.body.appendChild(outsideButton);

    const list = ref([
      { id: "a", label: "A" },
      { id: "b", label: "B" },
    ]);
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(J3List, {
            items: list.value,
            sortable: true,
            "onUpdate:items": (next: unknown[]) => {
              list.value = next as typeof list.value;
              // Parent synchronously moves focus outside J3List.
              outsideButton.focus();
            },
          }),
      }),
      { attachTo: document.body },
    );
    try {
      const grip0 = wrapper.findAll(".j3-sort-grip")[0].element as HTMLElement;
      grip0.focus();
      await wrapper.findAll(".j3-sort-grip")[0].trigger("keydown", { key: "ArrowDown" });
      await nextTick();
      expect(document.activeElement).toBe(outsideButton);

      // Reverse collision: unique B already mounted, then duplicate B2 with id='b' is added -> B's grip stays mounted.
      const gripBBefore = wrapper.findAll(".j3-sort-grip")[0].element as HTMLElement;
      gripBBefore.focus();
      list.value = [{ id: "b", label: "B2" }, ...list.value];
      await nextTick();
      expect(wrapper.findAll(".j3-sort-grip")[1].element).toBe(gripBBefore);
      expect(document.activeElement).toBe(gripBBefore);

      // Repeated identical object reference [A, A] renders without warnings.
      const sameRef = { id: "same", label: "Same" };
      list.value = [sameRef, sameRef];
      await nextTick();
      expect(wrapper.findAll(".j3-sort-row")).toHaveLength(2);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      wrapper.unmount();
      outsideButton.remove();
    }
  });

  it("a4.2: reveals the still-focused origin grip with scrollIntoView({ block: 'nearest', inline: 'nearest' }) on Escape and rejected keyboard drop", async () => {
    const list = ref([
      { id: "a", label: "Alpha" },
      { id: "b", label: "Beta" },
      { id: "c", label: "Gamma" },
      { id: "d", label: "Delta" },
    ]);

    const wrapper = mount(
      defineComponent({
        render: () =>
          h(J3List, {
            items: list.value,
            sortable: true,
            // Intentionally reject drops (do not mutate list).
            onReorder: () => {},
          }),
      }),
      { attachTo: document.body },
    );
    try {
      const rows = wrapper.findAll(".j3-sort-row");
      const grips = wrapper.findAll(".j3-sort-grip");
      const grip0El = grips[0].element as HTMLElement;
      const grip0Scroll = vi.fn();
      grip0El.scrollIntoView = grip0Scroll;
      const row1Scroll = vi.fn();
      const row2Scroll = vi.fn();
      (rows[1].element as HTMLElement).scrollIntoView = row1Scroll;
      (rows[2].element as HTMLElement).scrollIntoView = row2Scroll;

      // 1. Grab origin 0 -> move target down twice -> Escape cancels and reveals origin grip 0.
      grip0El.focus();
      await grips[0].trigger("keydown", { key: " " });
      await grips[0].trigger("keydown", { key: "ArrowDown" });
      await grips[0].trigger("keydown", { key: "ArrowDown" });
      expect(row1Scroll).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
      expect(row2Scroll).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
      expect(grip0Scroll).not.toHaveBeenCalled();

      await grips[0].trigger("keydown", { key: "Escape" });
      expect(grip0Scroll).toHaveBeenCalledTimes(1);
      expect(grip0Scroll).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
      expect(document.activeElement).toBe(grip0El);

      // 2. Grab origin 0 -> move target down twice -> Space drop rejected by parent -> reveals origin grip 0.
      grip0Scroll.mockClear();
      await grips[0].trigger("keydown", { key: " " });
      await grips[0].trigger("keydown", { key: "ArrowDown" });
      await grips[0].trigger("keydown", { key: "ArrowDown" });
      await grips[0].trigger("keydown", { key: " " });
      await nextTick();
      expect(grip0Scroll).toHaveBeenCalledTimes(1);
      expect(grip0Scroll).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
      expect(document.activeElement).toBe(grip0El);
    } finally {
      wrapper.unmount();
    }
  });
});

describe("J3List order-hold and progressive Show more cap (#1208)", () => {
  it("caps initial rows with initialLimit, reveals progressively via Show N more, and announces count", async () => {
    const items = Array.from({ length: 7 }, (_, i) => ({ id: `i${i + 1}`, title: `Row ${i + 1}` }));
    const wrapper = mount(J3List, {
      props: { items, initialLimit: 3, limitStep: 2 },
      attachTo: document.body,
    });
    try {
      expect(wrapper.findAll(".j3-list-row")).toHaveLength(3);
      const moreBtn = () => wrapper.get("button.j3-list-more");
      expect(moreBtn().text()).toBe("Show 2 more");

      await moreBtn().trigger("click");
      expect(wrapper.findAll(".j3-list-row")).toHaveLength(5);
      expect(moreBtn().text()).toBe("Show 2 more");
      expect(wrapper.get(".j3-list-live").text()).toBe("Showing 5 of 7 items.");

      await moreBtn().trigger("click");
      expect(wrapper.findAll(".j3-list-row")).toHaveLength(7);
      expect(wrapper.find("button.j3-list-more").exists()).toBe(false);
      expect(wrapper.get(".j3-list-live").text()).toBe("Showing 7 of 7 items.");
    } finally {
      wrapper.unmount();
    }
  });

  it("freezes row order during scroll/press when holdOrder is true while refreshing row text in place, then flushes when idle", async () => {
    vi.useFakeTimers();
    const items = ref([
      { id: "a", title: "Alpha", count: 1 },
      { id: "b", title: "Beta", count: 2 },
      { id: "c", title: "Gamma", count: 3 },
    ]);
    const wrapper = mount(defineComponent(() => () => h(J3List, { items: items.value, holdOrder: true })), {
      attachTo: document.body,
    });
    try {
      // Simulate scroll hold.
      wrapper.get(".j3-list").element.dispatchEvent(new Event("scroll"));
      items.value = [
        { id: "c", title: "Gamma", count: 9 },
        { id: "a", title: "Alpha", count: 4 },
        { id: "b", title: "Beta", count: 2 },
      ];
      await nextTick();
      const titlesWhileHeld = wrapper.findAll(".j3-list-row strong").map((el) => el.text());
      expect(titlesWhileHeld).toEqual(["Alpha", "Beta", "Gamma"]);
      // Count badge updated in place on Gamma without moving it.
      expect(wrapper.findAll(".j3-list-row")[2]!.text()).toContain("9");

      // After scroll idle (250 ms), order flushes.
      vi.advanceTimersByTime(260);
      await nextTick();
      const titlesAfterFlush = wrapper.findAll(".j3-list-row strong").map((el) => el.text());
      expect(titlesAfterFlush).toEqual(["Gamma", "Alpha", "Beta"]);
    } finally {
      wrapper.unmount();
      vi.useRealTimers();
    }
  });
});
