import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, { J3List, J3Provider } from "../src/index";
import { listItemKey, listItemLabel } from "../src/primitives/drag";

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

  it("keeps j3list.css free of literal colours and includes forced-colors legibility rules", () => {
    const css = readFileSync(path.join(pkgRoot, "src/styles/components/j3list.css"), "utf8");
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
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
