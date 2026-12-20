import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { describe, expect, it, vi } from "vitest";
import UI, { J3ActivityRow, J3Button, J3Icon, J3List, J3ListRow, J3Provider } from "../src/index";
import { isExternal, linkAttrs, safeUrl } from "../src/primitives/url";

describe("URL safety helper (F01)", () => {
  it("allows http(s) with host, mailto, anchors, queries, and relative paths", () => {
    expect(safeUrl("https://example.com/orders/14")).toBe("https://example.com/orders/14");
    expect(safeUrl("  HTTP://EXAMPLE.COM/path  ")).toBe("HTTP://EXAMPLE.COM/path");
    expect(safeUrl("mailto:ops@example.com")).toBe("mailto:ops@example.com");
    expect(safeUrl("#section-2")).toBe("#section-2");
    expect(safeUrl("?page=2&sort=asc")).toBe("?page=2&sort=asc");
    expect(safeUrl("/orders/14")).toBe("/orders/14");
    expect(safeUrl("./items/row")).toBe("./items/row");
    expect(safeUrl("../parent")).toBe("../parent");
    expect(safeUrl("docs/guide.md")).toBe("docs/guide.md");

    expect(isExternal("https://example.com")).toBe(true);
    expect(isExternal("http://example.com")).toBe(true);
    expect(isExternal("/orders/14")).toBe(false);
    expect(isExternal("mailto:ops@example.com")).toBe(false);

    expect(linkAttrs("https://example.com/a")).toEqual({
      href: "https://example.com/a",
      external: true,
      target: "_blank",
      rel: "noopener noreferrer",
    });
    expect(linkAttrs("/orders/14")).toEqual({
      href: "/orders/14",
      external: false,
    });
  });

  it("refuses unsafe schemes, network-path URLs, empty values, objects, and control chars", () => {
    const refused: unknown[] = [
      null,
      undefined,
      "",
      "   ",
      {},
      "javascript:alert(1)",
      "  JAVASCRIPT:alert(1)",
      "\x01javascript:alert(1)",
      "java\x00script:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "data:image/svg+xml,<svg/>",
      "vbscript:msgbox(1)",
      "file:///etc/passwd",
      "ftp://files.example.com/a",
      "tel:+123456789",
      "blob:https://example.com/1234",
      "//evil.example/phish",
      "\\\\evil.example\\share",
      "/\\evil.example",
      "\\/evil.example",
      "https://",
      "https:///no-host",
      "http://?only-query",
      "mailto:",
      "https://example.com/\nnewline",
      "/path/\u007fdel",
      // a2.10: edge C0/C1 control characters on otherwise benign paths must be rejected BEFORE space trimming
      "/orders\0",
      "\0/orders",
      "/orders\t",
      "\t/orders",
      "/orders\n",
      "\n/orders",
      "/orders\r",
      "\r/orders",
      "/orders\u000b",
      "/orders\u000c",
      "/orders\u001f",
      "\u001f/orders",
      "/orders\u007f",
      "/orders\u0085",
    ];
    for (const raw of refused) {
      expect(safeUrl(raw), `safeUrl(${JSON.stringify(raw)})`).toBeNull();
      expect(linkAttrs(raw), `linkAttrs(${JSON.stringify(raw)})`).toBeNull();
    }
  });
});

describe("J3ListRow", () => {
  it("renders title, meta, detail, value, time, state (J3Status), count (J3Badge), and content selection", () => {
    const wrapper = mount(J3ListRow, {
      props: {
        title: "Order R14",
        meta: "18 labels · Today",
        detail: "Ready to dispatch",
        value: "$84",
        time: "14:25",
        state: "ok",
        count: 1200,
      },
    });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3ListRow");
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
    expect(wrapper.classes()).toContain("j3-data-row");
    expect(wrapper.classes()).toContain("j3-list-row");
    expect(wrapper.get(".j3-row-content > strong").text()).toBe("Order R14");
    expect(wrapper.get(".j3-row-content > small").text()).toBe("18 labels · Today");
    expect(wrapper.get(".j3-row-content > span").text()).toBe("Ready to dispatch");
    expect(wrapper.get('[data-j3-cmp="J3Status"]').text()).toContain("OK");
    expect(wrapper.get(".j3-end").text()).toContain("$84");
    expect(wrapper.get(".j3-end > small").text()).toBe("14:25");
    expect(wrapper.get('[data-j3-cmp="J3Badge"]').text()).toBe("1,200");
    expect(wrapper.find(".j3-row-action").exists()).toBe(false);
  });

  it("renders leading, default, meta, trailing, and actions slots", () => {
    const wrapper = mount(J3ListRow, {
      props: { title: "Ignored", meta: "Ignored" },
      slots: {
        leading: () => h(J3Icon, { name: "file" }),
        default: () => h("strong", "Custom title"),
        meta: () => h("small", "Custom meta"),
        trailing: () => h("span", { class: "j3-custom-end" }, "End"),
        actions: () => h(J3Button, null, () => "Open"),
      },
    });
    expect(wrapper.find('[data-j3-cmp="J3Icon"]').exists()).toBe(true);
    expect(wrapper.get(".j3-row-content > strong").text()).toBe("Custom title");
    expect(wrapper.get(".j3-row-content > small").text()).toBe("Custom meta");
    expect(wrapper.get(".j3-custom-end").text()).toBe("End");
    expect(wrapper.get(".j3-row-actions button").text()).toBe("Open");
  });

  it("renders button overlay when interactive or onActivate is bound, and emits activate + select", async () => {
    const wrapper = mount(J3ListRow, {
      props: { title: "Order R14", interactive: true },
    });
    expect(wrapper.classes()).toContain("j3-row-has-action");
    const action = wrapper.get("button.j3-row-action");
    expect(action.attributes("type")).toBe("button");
    expect(action.attributes("aria-label")).toBe("Order R14");
    await action.trigger("click");
    expect(wrapper.emitted("activate")).toHaveLength(1);
    expect(wrapper.emitted("select")).toHaveLength(1);

    let activated = 0;
    const viaHandler = mount(J3ListRow, {
      props: { title: "Via handler", onActivate: () => { activated += 1; } },
    });
    await viaHandler.get("button.j3-row-action").trigger("click");
    expect(activated).toBe(1);
    expect(viaHandler.emitted("select")).toHaveLength(1);
  });

  it("renders safe href as anchor (external gets target/rel), and refuses unsafe href", () => {
    const internal = mount(J3ListRow, {
      props: { title: "Order R14", href: "/orders/14" },
    });
    const a1 = internal.get("a.j3-row-action");
    expect(a1.attributes("href")).toBe("/orders/14");
    expect(a1.attributes("target")).toBeUndefined();
    expect(a1.attributes("rel")).toBeUndefined();
    expect(a1.classes()).not.toContain("j3-row-action--external");

    const external = mount(J3ListRow, {
      props: { title: "Docs", href: "https://example.com/docs" },
    });
    const a2 = external.get("a.j3-row-action");
    expect(a2.attributes("href")).toBe("https://example.com/docs");
    expect(a2.attributes("target")).toBe("_blank");
    expect(a2.attributes("rel")).toBe("noopener noreferrer");
    expect(a2.classes()).toContain("j3-row-action--external");

    // Refused href without interactive renders plain non-link row
    for (const bad of ["javascript:alert(1)", "data:text/html,hi", "//evil.example"]) {
      const plain = mount(J3ListRow, { props: { title: "Bad", href: bad } });
      expect(plain.find("a").exists()).toBe(false);
      expect(plain.find(".j3-row-action").exists()).toBe(false);

      // Refused href with interactive falls back to button (not anchor)
      const fallback = mount(J3ListRow, { props: { title: "Bad", href: bad, interactive: true } });
      expect(fallback.find("a").exists()).toBe(false);
      expect(fallback.get("button.j3-row-action").attributes("type")).toBe("button");
    }
  });

  it("marks unread and active states (including aria-current) and blocks activate/select/navigation when disabled without making root inert", async () => {
    const active = mount(J3ListRow, {
      props: { title: "Default", active: true, unread: true, interactive: true },
    });
    expect(active.classes()).toContain("j3-list-row--active");
    expect(active.classes()).toContain("j3-list-row--unread");
    expect(active.get("button.j3-row-action").attributes("aria-current")).toBe("true");
    expect(active.attributes("aria-current")).toBeUndefined();

    const activeStatic = mount(J3ListRow, {
      props: { title: "Static active", active: true },
    });
    expect(activeStatic.attributes("aria-current")).toBe("true");

    const disabledBtn = mount(J3ListRow, {
      props: { title: "Locked", interactive: true, disabled: true },
      slots: { actions: () => h(J3Button, null, () => "Inspect") },
    });
    expect(disabledBtn.attributes("aria-disabled")).toBe("true");
    // a2.11 + a4.5: disabled root stays hit-testable (not inert), static text stays accessible to AT, and actions/slotted controls are inert
    expect(disabledBtn.attributes("inert")).toBeUndefined();
    expect(disabledBtn.get(".j3-row-content").attributes("inert")).toBeUndefined();
    expect(disabledBtn.get(".j3-row-actions").attributes("inert")).toBeDefined();
    const btn = disabledBtn.get("button.j3-row-action");
    expect(btn.attributes("disabled")).toBeDefined();
    await btn.trigger("click");
    expect(disabledBtn.emitted("activate")).toBeUndefined();
    expect(disabledBtn.emitted("select")).toBeUndefined();

    const disabledLink = mount(J3ListRow, {
      props: { title: "Locked link", href: "https://example.com", disabled: true },
    });
    expect(disabledLink.attributes("inert")).toBeUndefined();
    const anchor = disabledLink.get("a.j3-row-action");
    expect(anchor.attributes("href")).toBeUndefined();
    expect(anchor.attributes("target")).toBeUndefined();
    expect(anchor.attributes("rel")).toBeUndefined();
    expect(anchor.attributes("aria-disabled")).toBe("true");
    await anchor.trigger("click");
    expect(disabledLink.emitted("activate")).toBeUndefined();
    expect(disabledLink.emitted("select")).toBeUndefined();
  });

  it("reacts to dynamic onActivate and #actions add/remove on both J3ListRow and J3ActivityRow (a2.4, a2.5)", async () => {
    const origMatchMedia = window.matchMedia;
    const listeners = new Set<() => void>();
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === "(pointer: coarse)",
      media: query,
      addEventListener: (_: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    })) as unknown as typeof window.matchMedia;

    try {
      for (const RowCmp of [J3ListRow, J3ActivityRow]) {
        const hasActivate = ref(false);
        const hasActions = ref(false);
        const activated = ref(0);

        const Host = defineComponent({
          setup() {
            return () =>
              h(
                RowCmp,
                {
                  title: "Dynamic row",
                  ...(hasActivate.value ? { onActivate: () => { activated.value += 1; } } : {}),
                },
                hasActions.value
                  ? { actions: () => h(J3Button, { class: "j3-test-act" }, () => "Act") }
                  : {},
              );
          },
        });

        const wrapper = mount(Host);
        await nextTick();
        expect(wrapper.find(".j3-row-action").exists()).toBe(false);
        expect(wrapper.find(".j3-row-more").exists()).toBe(false);
        expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

        // Dynamically add onActivate listener
        hasActivate.value = true;
        await nextTick();
        expect(wrapper.find("button.j3-row-action").exists()).toBe(true);
        await wrapper.get("button.j3-row-action").trigger("click");
        expect(activated.value).toBe(1);

        // Dynamically remove onActivate listener
        hasActivate.value = false;
        await nextTick();
        expect(wrapper.find(".j3-row-action").exists()).toBe(false);

        // Dynamically add #actions on coarse pointer -> toggle appears, actions collapsed
        hasActions.value = true;
        await nextTick();
        expect(wrapper.find(".j3-row-more").exists()).toBe(true);
        expect(wrapper.get(".j3-row-more").attributes("aria-expanded")).toBe("false");
        expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

        // Expand actions
        await wrapper.get(".j3-row-more").trigger("click");
        expect(wrapper.get(".j3-row-more").attributes("aria-expanded")).toBe("true");
        expect(wrapper.find(".j3-row-actions").exists()).toBe(true);

        // Remove expanded #actions -> hides both toggle and wrapper, and collapses state
        hasActions.value = false;
        await nextTick();
        expect(wrapper.find(".j3-row-more").exists()).toBe(false);
        expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

        // Re-adding #actions starts collapsed
        hasActions.value = true;
        await nextTick();
        expect(wrapper.find(".j3-row-more").exists()).toBe(true);
        expect(wrapper.get(".j3-row-more").attributes("aria-expanded")).toBe("false");
        expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

        wrapper.unmount();
      }
    } finally {
      window.matchMedia = origMatchMedia;
    }
  });

  it("tracks initiating touch identifier and cancels swipe on multi-touch or touchcancel (a2.17)", async () => {
    const origMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === "(pointer: coarse)",
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;

    try {
      const wrapper = mount(J3ListRow, {
        props: { title: "Swipe row" },
        slots: { actions: () => h(J3Button, null, () => "Archive") },
      });
      await nextTick();
      expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

      const makeTouch = (identifier: number, clientX: number, clientY = 10) => ({ identifier, clientX, clientY });

      // Multi-touch (second finger lands) cancels swipe
      await wrapper.trigger("touchstart", { touches: [makeTouch(1, 200)] });
      await wrapper.trigger("touchstart", { touches: [makeTouch(1, 200), makeTouch(2, 240)] });
      await wrapper.trigger("touchend", { touches: [makeTouch(2, 240)], changedTouches: [makeTouch(1, 100)] });
      expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

      // touchcancel clears gesture state so subsequent touchend does not expand
      await wrapper.trigger("touchstart", { touches: [makeTouch(3, 200)] });
      await wrapper.trigger("touchcancel");
      await wrapper.trigger("touchend", { touches: [], changedTouches: [makeTouch(3, 100)] });
      expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

      // Mismatched touch identifier in touchend is ignored
      await wrapper.trigger("touchstart", { touches: [makeTouch(4, 200)] });
      await wrapper.trigger("touchend", { touches: [], changedTouches: [makeTouch(99, 100)] });
      expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

      // Valid single-finger swipe left expands, swipe right collapses
      await wrapper.trigger("touchstart", { touches: [makeTouch(5, 200)] });
      await wrapper.trigger("touchend", { touches: [], changedTouches: [makeTouch(5, 120)] });
      expect(wrapper.find(".j3-row-actions").exists()).toBe(true);

      await wrapper.trigger("touchstart", { touches: [makeTouch(6, 120)] });
      await wrapper.trigger("touchend", { touches: [], changedTouches: [makeTouch(6, 200)] });
      expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

      wrapper.unmount();
    } finally {
      window.matchMedia = origMatchMedia;
    }
  });
});

describe("J3ActivityRow", () => {
  it("renders compact activity row with status, time, actions, unread, and safe href", async () => {
    const wrapper = mount(J3ActivityRow, {
      props: {
        title: "Packing list",
        meta: "Last sync",
        time: "14:25",
        state: "failed",
        unread: true,
        interactive: true,
      },
      slots: {
        actions: () => h(J3Button, null, () => "Retry"),
      },
    });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3ActivityRow");
    expect(wrapper.classes()).toContain("j3-data-row");
    expect(wrapper.classes()).toContain("j3-activity-row");
    expect(wrapper.classes()).toContain("j3-activity-row--unread");
    expect(wrapper.get('[data-j3-cmp="J3Status"]').text()).toContain("Failed");
    expect(wrapper.get(".j3-row-content > strong").text()).toBe("Packing list");
    expect(wrapper.get(".j3-row-content > small").text()).toBe("Last sync");
    expect(wrapper.get(".j3-end > small").text()).toBe("14:25");
    expect(wrapper.get(".j3-row-actions button").text()).toBe("Retry");
    await wrapper.get("button.j3-row-action").trigger("click");
    expect(wrapper.emitted("activate")).toHaveLength(1);
    expect(wrapper.emitted("select")).toHaveLength(1);

    const refused = mount(J3ActivityRow, { props: { title: "Bad", href: "javascript:void(0)" } });
    expect(refused.find("a").exists()).toBe(false);
    expect(refused.find(".j3-row-action").exists()).toBe(false);
  });
});

describe("J3List", () => {
  const items = [
    { id: "default", label: "default", meta: "the profile in use", active: true, interactive: true },
    { id: "extended", label: "extended", meta: "two more colours", interactive: true },
    { id: "print", label: "print", disabled: true, interactive: true },
  ];

  it("renders items with default J3ListRow, emits select, and handles empty state and custom slots", async () => {
    const wrapper = mount(J3List, { props: { items } });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3List");
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
    expect(wrapper.classes()).toContain("j3-list");
    const rows = wrapper.findAll('[data-j3-cmp="J3ListRow"]');
    expect(rows).toHaveLength(3);
    expect(rows[0].get(".j3-row-content > strong").text()).toBe("default");
    await rows[1].get("button.j3-row-action").trigger("click");
    expect(wrapper.emitted("select")?.[0]).toEqual([items[1]]);

    // Disabled item never emits select
    await rows[2].get("button.j3-row-action").trigger("click");
    expect(wrapper.emitted("select")).toHaveLength(1);

    // Empty state delegates directly to J3EmptyState (a2.9)
    const empty = mount(J3List, { props: { items: [], empty: "Nothing queued", selectable: false } });
    const emptyState = empty.get('[data-j3-cmp="J3EmptyState"]');
    expect(emptyState.get(".j3-empty-state-title").text()).toBe("Nothing queued");
    expect(emptyState.attributes("data-j3-selectable")).toBe("false");

    const defaultEmpty = mount(J3List, { props: { items: [] } });
    expect(defaultEmpty.get('[data-j3-cmp="J3EmptyState"] .j3-empty-state-title').text()).toBe("No items");

    const customEmpty = mount(J3List, {
      props: { items: [] },
      slots: { empty: () => h("p", { class: "j3-custom-empty" }, "Custom empty") },
    });
    expect(customEmpty.get(".j3-custom-empty").text()).toBe("Custom empty");

    // Default slot overrides items
    const customDefault = mount(J3List, {
      props: { items },
      slots: { default: () => h("div", { class: "j3-custom-body" }, "Manual") },
    });
    expect(customDefault.get(".j3-custom-body").text()).toBe("Manual");
    expect(customDefault.findAll('[data-j3-cmp="J3ListRow"]')).toHaveLength(0);
  });

  it("reorders sortable items via keyboard ArrowUp/ArrowDown with bounds clamping", async () => {
    const wrapper = mount(J3List, { props: { items, sortable: true } });
    const grips = wrapper.findAll("button.j3-sort-grip");
    expect(grips).toHaveLength(3);
    expect(grips[0].attributes("aria-label")).toBe("Move default");
    expect(grips[0].text()).toBe("↕");

    // Bounds: ArrowUp on index 0 is a no-op
    await grips[0].trigger("keydown", { key: "ArrowUp" });
    expect(wrapper.emitted("update:items")).toBeUndefined();
    expect(wrapper.emitted("reorder")).toBeUndefined();

    // Bounds: ArrowDown on last index is a no-op
    await grips[2].trigger("keydown", { key: "ArrowDown" });
    expect(wrapper.emitted("update:items")).toBeUndefined();

    // Valid ArrowDown on index 0 moves item 0 to index 1
    await grips[0].trigger("keydown", { key: "ArrowDown" });
    expect(wrapper.emitted("update:items")).toHaveLength(1);
    const next1 = wrapper.emitted("update:items")![0][0] as typeof items;
    expect(next1.map((x) => x.id)).toEqual(["extended", "default", "print"]);
    expect(wrapper.emitted("reorder")![0][0]).toEqual({ from: 0, to: 1, items: next1 });

    // Valid ArrowUp on index 2 moves item 2 to index 1
    await grips[2].trigger("keydown", { key: "ArrowUp" });
    const next2 = wrapper.emitted("update:items")![1][0] as typeof items;
    expect(next2.map((x) => x.id)).toEqual(["default", "print", "extended"]);
    expect(wrapper.emitted("reorder")![1][0]).toEqual({ from: 2, to: 1, items: next2 });
  });

  it("reorders sortable items via pointer drag and cancels cleanly on Escape", async () => {
    const wrapper = mount(J3List, { props: { items, sortable: true }, attachTo: document.body });
    const rowEls = wrapper.findAll(".j3-sort-row");
    rowEls.forEach((row, idx) => {
      row.element.getBoundingClientRect = () => ({
        top: idx * 30,
        bottom: (idx + 1) * 30,
        left: 0,
        right: 300,
        width: 300,
        height: 30,
        x: 0,
        y: idx * 30,
        toJSON: () => ({}),
      });
    });
    const grip = wrapper.findAll("button.j3-sort-grip")[0].element as HTMLElement;
    let captured: number | null = null;
    grip.setPointerCapture = (id: number) => { captured = id; };
    grip.hasPointerCapture = (id: number) => captured === id;
    grip.releasePointerCapture = () => { captured = null; };

    // Escape cancels drag without emitting reorder
    grip.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientY: 10, bubbles: true }));
    grip.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientY: 75, bubbles: true }));
    await nextTick();
    expect(rowEls[2].classes()).toContain("j3-sort-row--target");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await nextTick();
    expect(rowEls[2].classes()).not.toContain("j3-sort-row--target");
    expect(wrapper.emitted("reorder")).toBeUndefined();

    // Pointer commit emits reorder
    grip.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 2, clientY: 10, bubbles: true }));
    grip.dispatchEvent(new PointerEvent("pointermove", { pointerId: 2, clientY: 75, bubbles: true }));
    grip.dispatchEvent(new PointerEvent("pointerup", { pointerId: 2, clientY: 75, bubbles: true }));
    await nextTick();
    expect(wrapper.emitted("reorder")).toHaveLength(1);
    const payload = wrapper.emitted("reorder")![0][0] as { from: number; to: number; items: typeof items };
    expect(payload.from).toBe(0);
    expect(payload.to).toBe(2);
    expect(payload.items.map((x) => x.id)).toEqual(["extended", "print", "default"]);

    wrapper.unmount();
  });

  it("preserves focus on moved item grip after ArrowDown/ArrowUp even for index-keyed string arrays (a2.6)", async () => {
    const list = ref(["Alpha", "Beta"]);
    const Host = defineComponent({
      setup() {
        return () =>
          h(J3List, {
            items: list.value,
            sortable: true,
            "onUpdate:items": (next: unknown[]) => {
              list.value = next as string[];
            },
          });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const firstGrip = wrapper.findAll("button.j3-sort-grip")[0].element as HTMLElement;
    firstGrip.focus();
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Move Alpha");

    await wrapper.findAll("button.j3-sort-grip")[0].trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(list.value).toEqual(["Beta", "Alpha"]);
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Move Alpha");

    // ArrowUp without manual refocus moves Alpha back to index 0 and keeps focus on Move Alpha
    await wrapper.findAll("button.j3-sort-grip")[1].trigger("keydown", { key: "ArrowUp" });
    await nextTick();
    expect(list.value).toEqual(["Alpha", "Beta"]);
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Move Alpha");

    wrapper.unmount();
  });

  it("ignores secondary overlapping pointer drag and validates current item bounds on mid-drag removal (a2.7)", async () => {
    const liveItems = ref([
      { id: "a", label: "Alpha" },
      { id: "b", label: "Beta" },
      { id: "c", label: "Gamma" },
    ]);
    const reorders: Array<{ from: number; to: number; items: unknown[] }> = [];
    const Host = defineComponent({
      setup() {
        return () =>
          h(J3List, {
            items: liveItems.value,
            sortable: true,
            onReorder: (payload: { from: number; to: number; items: unknown[] }) => {
              reorders.push(payload);
            },
          });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const stubRects = () => {
      wrapper.findAll(".j3-sort-row").forEach((row, idx) => {
        row.element.getBoundingClientRect = () => ({
          top: idx * 30,
          bottom: (idx + 1) * 30,
          left: 0,
          right: 300,
          width: 300,
          height: 30,
          x: 0,
          y: idx * 30,
          toJSON: () => ({}),
        });
      });
    };
    const stubCapture = (el: HTMLElement) => {
      const held = new Set<number>();
      el.setPointerCapture = (id: number) => { held.add(id); };
      el.hasPointerCapture = (id: number) => held.has(id);
      el.releasePointerCapture = (id: number) => { held.delete(id); };
    };

    stubRects();
    const grips = wrapper.findAll("button.j3-sort-grip").map((g) => g.element as HTMLElement);
    grips.forEach(stubCapture);

    // 1. Overlapping second pointer is ignored while pointer 1 owns the drag
    grips[0].dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientY: 10, bubbles: true }));
    grips[0].dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientY: 45, bubbles: true }));
    grips[2].dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 2, clientY: 75, bubbles: true }));
    grips[2].dispatchEvent(new PointerEvent("pointermove", { pointerId: 2, clientY: 5, bubbles: true }));
    grips[2].dispatchEvent(new PointerEvent("pointerup", { pointerId: 2, clientY: 5, bubbles: true }));
    await nextTick();
    expect(reorders).toHaveLength(0);

    // Pointer 1 commits cleanly (0 -> 1)
    grips[0].dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientY: 45, bubbles: true }));
    await nextTick();
    expect(reorders).toHaveLength(1);
    expect(reorders[0].from).toBe(0);
    expect(reorders[0].to).toBe(1);

    // 2. Removing dragged item mid-drag (sourceIndex >= current.length) never emits undefined
    grips[2].dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 3, clientY: 75, bubbles: true }));
    grips[2].dispatchEvent(new PointerEvent("pointermove", { pointerId: 3, clientY: 10, bubbles: true }));
    liveItems.value = liveItems.value.slice(0, 2);
    await nextTick();
    grips[2].dispatchEvent(new PointerEvent("pointerup", { pointerId: 3, clientY: 10, bubbles: true }));
    await nextTick();
    expect(reorders).toHaveLength(1);

    // 3. Removing tail item so targetIndex >= current.length never emits out-of-bounds reorder
    liveItems.value = [
      { id: "a", label: "Alpha" },
      { id: "b", label: "Beta" },
      { id: "c", label: "Gamma" },
    ];
    await nextTick();
    stubRects();
    const freshGrips = wrapper.findAll("button.j3-sort-grip").map((g) => g.element as HTMLElement);
    freshGrips.forEach(stubCapture);
    freshGrips[0].dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 4, clientY: 10, bubbles: true }));
    freshGrips[0].dispatchEvent(new PointerEvent("pointermove", { pointerId: 4, clientY: 75, bubbles: true }));
    liveItems.value = liveItems.value.slice(0, 2);
    await nextTick();
    freshGrips[0].dispatchEvent(new PointerEvent("pointerup", { pointerId: 4, clientY: 75, bubbles: true }));
    await nextTick();
    expect(reorders).toHaveLength(1);

    wrapper.unmount();
  });

  it("forwards explicit selectable prop to default-rendered child J3ListRow instances (a2.8)", () => {
    const off = mount(J3List, { props: { items: ["Alpha", "Beta"], selectable: false } });
    expect(off.attributes("data-j3-selectable")).toBe("false");
    for (const row of off.findAll('[data-j3-cmp="J3ListRow"]')) {
      expect(row.attributes("data-j3-selectable")).toBe("false");
    }

    const all = mount(J3List, { props: { items: ["Alpha"], selectable: "all" } });
    expect(all.attributes("data-j3-selectable")).toBe("all");
    expect(all.get('[data-j3-cmp="J3ListRow"]').attributes("data-j3-selectable")).toBe("all");
  });
});

describe("SSR, hydration, and CSS token contract", () => {
  it("renders J3List, J3ListRow, and J3ActivityRow via SSR and hydrates without warnings", async () => {
    const App = {
      setup() {
        return () => h(J3Provider, null, () => h("div", [
          h(J3List, {
            sortable: true,
            items: [
              { id: "default", label: "default", meta: "the profile in use", active: true, interactive: true },
              { id: "print", label: "print", disabled: true, interactive: true },
            ],
          }),
          h(J3ListRow, { title: "Order R14", meta: "18 labels · Today", value: "$84", interactive: true }),
          h(J3ActivityRow, { title: "Packing list", meta: "Last sync", time: "14:25", state: "failed" }, {
            actions: () => h(J3Button, null, () => "Retry"),
          }),
        ]));
      },
    };
    const html = await renderToString(createSSRApp(App).use(UI));
    expect(html).toContain('data-j3-cmp="J3List"');
    expect(html).toContain('data-j3-cmp="J3ListRow"');
    expect(html).toContain('data-j3-cmp="J3ActivityRow"');

    const warnings: string[] = [];
    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    const app = createSSRApp(App).use(UI);
    app.config.warnHandler = (msg) => warnings.push(msg);
    app.mount(host);
    await nextTick();
    expect(warnings).toEqual([]);
    app.unmount();
    host.remove();
  });

  it("keeps list CSS free of literal colours, px font sizes, and disabled hover lifts (A31)", () => {
    const dir = path.dirname(fileURLToPath(import.meta.url));
    const css = readFileSync(path.join(dir, "../src/styles/index.css"), "utf8");
    const marker = "/* J3List, J3ListRow, J3ActivityRow";
    const start = css.indexOf(marker);
    expect(start).toBeGreaterThan(-1);
    const slice = css.slice(start);
    expect(slice).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
    expect(slice).not.toMatch(/font-size\s*:\s*[^;]*\dpx/i);
    expect(slice).not.toMatch(/line-height\s*:\s*[^;]*\dpx/i);
    // Disabled hover guard (A31)
    expect(slice).toMatch(/:not\(\[aria-disabled="true"\]\)/);
    // a2.12: forced-colors active maps active rows to Highlight / HighlightText
    expect(slice).toMatch(/@media\s*\(forced-colors:\s*active\)[\s\S]*background-color:\s*Highlight[\s\S]*color:\s*HighlightText/);
    // a2.13: standalone prefers-reduced-motion: reduce + provider motion="reduce" without var(--
    expect(slice).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*\.j3-data-row/);
    const providerReduce = slice.match(/:where\(\.j3-provider\[data-j3-motion="reduce"\]\)[^{]*\{[^}]*\}/);
    expect(providerReduce).not.toBeNull();
    expect(providerReduce![0]).not.toContain("var(--");
    // a2.14: select and label elevated above .j3-row-action overlay
    expect(slice).toMatch(/:is\([^)]*\bselect\b[^)]*\blabel\b[^)]*\):not\(\.j3-row-action\)/);
  });
});

describe("Review a4 regressions (a4.1-a4.6, a4.10-a4.11)", () => {
  it("a4.1 & a4.2: J3ListRow and J3ActivityRow reactively add/remove .j3-row-action when onActivate changes under a stable key", async () => {
    for (const Cmp of [J3ListRow, J3ActivityRow]) {
      const enabled = ref(false);
      let clicks = 0;
      const handler = () => { clicks += 1; };
      const Host = defineComponent({
        setup() {
          return () =>
            h(Cmp, {
              title: "Row",
              onActivate: enabled.value ? handler : undefined,
            });
        },
      });
      const wrapper = mount(Host);
      expect(wrapper.find(".j3-row-action").exists()).toBe(false);

      enabled.value = true;
      await nextTick();
      expect(wrapper.find("button.j3-row-action").exists()).toBe(true);
      await wrapper.get("button.j3-row-action").trigger("click");
      expect(clicks).toBe(1);

      enabled.value = false;
      await nextTick();
      expect(wrapper.find(".j3-row-action").exists()).toBe(false);
      wrapper.unmount();
    }
  });

  it("a4.3: J3List preserves grip focus when parent mutates a reactive string array in place via splice", async () => {
    const items = ref(["Alpha", "Beta", "Gamma"]);
    const Host = defineComponent({
      setup() {
        return () =>
          h(J3List, {
            items: items.value,
            sortable: true,
            onReorder: ({ from, to }: { from: number; to: number }) => {
              const [moved] = items.value.splice(from, 1);
              items.value.splice(to, 0, moved);
            },
          });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const grips = wrapper.findAll("button.j3-sort-grip");
    (grips[0].element as HTMLElement).focus();
    await grips[0].trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(items.value).toEqual(["Beta", "Alpha", "Gamma"]);
    expect((document.activeElement as HTMLElement | null)?.getAttribute("aria-label")).toBe("Move Alpha");
    wrapper.unmount();
  });

  it("a4.4: J3List cancels pointer drag when the list mutates mid-drag even if both indices remain in bounds", async () => {
    const items = ref([
      { id: "a", label: "A" },
      { id: "b", label: "B" },
      { id: "c", label: "C" },
      { id: "d", label: "D" },
    ]);
    const reorders: unknown[] = [];
    const Host = defineComponent({
      setup() {
        return () =>
          h(J3List, {
            items: items.value,
            sortable: true,
            onReorder: (payload: unknown) => reorders.push(payload),
          });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const setRects = () => {
      wrapper.findAll(".j3-sort-row").forEach((row, idx) => {
        row.element.getBoundingClientRect = () => ({
          top: idx * 40,
          bottom: (idx + 1) * 40,
          left: 0,
          right: 200,
          width: 200,
          height: 40,
          x: 0,
          y: idx * 40,
          toJSON: () => ({}),
        });
      });
    };
    setRects();
    const grip1 = wrapper.findAll("button.j3-sort-grip")[1].element as HTMLElement;
    let captured: number | null = null;
    grip1.setPointerCapture = (id: number) => { captured = id; };
    grip1.hasPointerCapture = (id: number) => captured === id;
    grip1.releasePointerCapture = () => { captured = null; };
    grip1.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 11, clientY: 60, bubbles: true }));
    grip1.dispatchEvent(new PointerEvent("pointermove", { pointerId: 11, clientY: 100, bubbles: true }));
    // Remove item A while dragging B (idx 1 -> target 2 remain valid indices on [B, C, D]!)
    items.value = items.value.slice(1);
    await nextTick();
    setRects();
    grip1.dispatchEvent(new PointerEvent("pointerup", { pointerId: 11, clientY: 100, bubbles: true }));
    await nextTick();
    expect(reorders).toEqual([]);
    wrapper.unmount();
  });

  it("a4.5: disabled rows block slotted controls in leading/trailing/actions while keeping static text accessible", async () => {
    const disabled = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Frozen order", meta: "Read-only details", value: "$84", disabled: disabled.value },
            {
              leading: () => h("input", { type: "checkbox", id: "lead-cb" }),
              trailing: () => h("select", { id: "trail-sel" }, [h("option", { value: "a" }, "A")]),
            },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    // Static text containers must NOT be inert (AT can still read title/meta)
    expect(wrapper.get(".j3-row-content").attributes("inert")).toBeUndefined();
    expect((wrapper.get(".j3-row-content").element as HTMLElement).inert).not.toBe(true);
    // Slotted interactive controls in leading & trailing are removed from tab order and cannot hold focus
    const cb = wrapper.get("#lead-cb").element as HTMLElement;
    const sel = wrapper.get("#trail-sel").element as HTMLElement;
    expect(cb.getAttribute("tabindex")).toBe("-1");
    expect(sel.getAttribute("tabindex")).toBe("-1");
    cb.focus();
    expect(document.activeElement).not.toBe(cb);
    sel.focus();
    expect(document.activeElement).not.toBe(sel);

    // Toggling disabled back to false restores them cleanly
    disabled.value = false;
    await nextTick();
    expect(cb.getAttribute("tabindex")).toBeNull();
    expect(sel.getAttribute("tabindex")).toBeNull();
    wrapper.unmount();
  });

  it("a4.6: forced-colors active rule scopes HighlightText away from active+disabled rows", () => {
    const dir = path.dirname(fileURLToPath(import.meta.url));
    const css = readFileSync(path.join(dir, "../src/styles/index.css"), "utf8");
    const fcStart = css.indexOf("@media (forced-colors: active)", css.indexOf("/* J3List, J3ListRow, J3ActivityRow"));
    expect(fcStart).toBeGreaterThan(-1);
    const fcBlock = css.slice(fcStart, css.indexOf("}\n}", fcStart) + 3);
    expect(fcBlock).toContain('.j3-list-row--active:not([aria-disabled="true"])');
    expect(fcBlock).toContain('.j3-activity-row--active:not([aria-disabled="true"])');
  });

  it("a4.10: RowCore forwards explicit selectable override to built-in J3Status and J3Badge while keeping defaults when omitted", () => {
    const explicit = mount(J3ActivityRow, {
      props: { title: "Job", state: "failed", count: 3, selectable: false },
    });
    expect(explicit.get('[data-j3-cmp="J3Status"]').attributes("data-j3-selectable")).toBe("false");
    expect(explicit.get('[data-j3-cmp="J3Badge"]').attributes("data-j3-selectable")).toBe("false");

    const omitted = mount(J3ActivityRow, {
      props: { title: "Job", state: "failed", count: 3 },
    });
    expect(omitted.get('[data-j3-cmp="J3Status"]').attributes("data-j3-selectable")).toBe("true");
    expect(omitted.get('[data-j3-cmp="J3Badge"]').attributes("data-j3-selectable")).toBe("false");
  });

  it("a4.11: a second finger starting and ending outside the row cancels an in-progress swipe", async () => {
    const origMatchMedia = window.matchMedia;
    window.matchMedia = (() => ({
      matches: true,
      media: "(pointer: coarse)",
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia;
    try {
      const wrapper = mount(J3ListRow, {
        props: { title: "Swipe row" },
        slots: { actions: () => h(J3Button, null, () => "Archive") },
        attachTo: document.body,
      });
      const makeTouch = (id: number, x: number) => ({ identifier: id, clientX: x, clientY: 10 }) as Touch;
      await wrapper.trigger("touchstart", { touches: [makeTouch(1, 200)] });
      // Second finger taps outside the row and lifts before finger 1 ends
      window.dispatchEvent(new Event("touchstart", { bubbles: true }));
      await wrapper.trigger("touchend", { touches: [], changedTouches: [makeTouch(1, 100)] });
      expect(wrapper.find(".j3-row-actions").exists()).toBe(false);
      wrapper.unmount();
    } finally {
      window.matchMedia = origMatchMedia;
    }
  });
});

describe("Review a5 regressions (a5.1-a5.3, a5.5)", () => {
  it("a5.1: latches drag cancellation on mid-drag mutation even if original order is restored, and handles NaN items", async () => {
    const a = { id: "a", label: "A" };
    const b = { id: "b", label: "B" };
    const c = { id: "c", label: "C" };
    const d = { id: "d", label: "D" };
    const items = ref<unknown[]>([a, b, c, d]);
    const reorders: unknown[] = [];
    const Host = defineComponent({
      setup() {
        return () =>
          h(J3List, {
            items: items.value,
            sortable: true,
            onReorder: (payload: unknown) => reorders.push(payload),
          });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const setRects = () => {
      wrapper.findAll(".j3-sort-row").forEach((row, idx) => {
        row.element.getBoundingClientRect = () => ({
          top: idx * 40,
          bottom: (idx + 1) * 40,
          left: 0,
          right: 200,
          width: 200,
          height: 40,
          x: 0,
          y: idx * 40,
          toJSON: () => ({}),
        });
      });
    };
    setRects();
    const grip1 = wrapper.findAll("button.j3-sort-grip")[1].element as HTMLElement;
    let captured: number | null = null;
    grip1.setPointerCapture = (id: number) => { captured = id; };
    grip1.hasPointerCapture = (id: number) => captured === id;
    grip1.releasePointerCapture = () => { captured = null; };
    grip1.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 21, clientY: 60, bubbles: true }));
    grip1.dispatchEvent(new PointerEvent("pointermove", { pointerId: 21, clientY: 100, bubbles: true }));
    // Mutate mid-drag, move, then restore original order and move again before pointerup
    items.value = [b, c, d];
    await nextTick();
    grip1.dispatchEvent(new PointerEvent("pointermove", { pointerId: 21, clientY: 100, bubbles: true }));
    items.value = [a, b, c, d];
    await nextTick();
    setRects();
    grip1.dispatchEvent(new PointerEvent("pointermove", { pointerId: 21, clientY: 100, bubbles: true }));
    grip1.dispatchEvent(new PointerEvent("pointerup", { pointerId: 21, clientY: 100, bubbles: true }));
    await nextTick();
    expect(reorders).toEqual([]);

    // Unchanged list containing NaN still commits normally via Object.is equality
    items.value = [Number.NaN, "X", "Y"];
    await nextTick();
    setRects();
    const grip0 = wrapper.findAll("button.j3-sort-grip")[0].element as HTMLElement;
    grip0.setPointerCapture = (id: number) => { captured = id; };
    grip0.hasPointerCapture = (id: number) => captured === id;
    grip0.releasePointerCapture = () => { captured = null; };
    grip0.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 22, clientY: 10, bubbles: true }));
    grip0.dispatchEvent(new PointerEvent("pointermove", { pointerId: 22, clientY: 60, bubbles: true }));
    grip0.dispatchEvent(new PointerEvent("pointerup", { pointerId: 22, clientY: 60, bubbles: true }));
    await nextTick();
    expect(reorders).toHaveLength(1);
    wrapper.unmount();
  });

  it("a5.2: disabled rows disable native <details><summary> and controls dynamically added by slotted child components", async () => {
    const showLateBtn = ref(false);
    const ChildSlot = defineComponent({
      setup() {
        return () =>
          h("div", [
            h("details", { id: "row-details" }, [h("summary", { id: "row-summary" }, "More info"), h("p", "Body")]),
            showLateBtn.value ? h("button", { id: "late-child-btn", type: "button" }, "Late") : null,
          ]);
      },
    });
    const wrapper = mount(J3ListRow, {
      props: { title: "Frozen", disabled: true },
      slots: { default: () => h(ChildSlot) },
      attachTo: document.body,
    });
    await nextTick();
    const summary = wrapper.get("#row-summary").element as HTMLElement;
    expect(summary.getAttribute("tabindex")).toBe("-1");
    summary.focus();
    expect(document.activeElement).not.toBe(summary);
    summary.click();
    expect((wrapper.get("#row-details").element as HTMLDetailsElement).open).toBe(false);

    // Child component updates independently without updating RowCore
    showLateBtn.value = true;
    await nextTick();
    await new Promise((r) => setTimeout(r, 0));
    const lateBtn = wrapper.get("#late-child-btn").element as HTMLElement;
    expect(lateBtn.getAttribute("tabindex")).toBe("-1");
    lateBtn.focus();
    expect(document.activeElement).not.toBe(lateBtn);
    wrapper.unmount();
  });

  it("a5.3: enabling a disabled row preserves an owner's independent inert=true set while the row was disabled", async () => {
    const rowDisabled = ref(true);
    const btnInert = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: rowDisabled.value },
            {
              leading: () => h("button", { id: "owner-btn", type: "button", inert: btnInert.value || undefined }, "Act"),
            },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const btn = wrapper.get("#owner-btn").element as HTMLElement;
    // Owner sets inert=true while the row is disabled
    btnInert.value = true;
    await nextTick();
    // Row becomes enabled — owner's inert=true MUST remain intact
    rowDisabled.value = false;
    await nextTick();
    expect(btn.inert).toBe(true);
    wrapper.unmount();
  });

  it("a5.5: J3List does not jump grip focus to an adjacent same-label keyed item when swap is rejected", async () => {
    const items = ref([
      { id: "1", label: "Same" },
      { id: "2", label: "Same" },
      { id: "3", label: "Other" },
    ]);
    const Host = defineComponent({
      setup() {
        return () =>
          h(J3List, {
            items: items.value,
            sortable: true,
            onReorder: () => {
              // Reject the swap of 1 and 2, but mutate item 3 in place
              items.value.splice(2, 1, { id: "4", label: "Replaced" });
            },
          });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const grips = wrapper.findAll("button.j3-sort-grip");
    (grips[0].element as HTMLElement).focus();
    await grips[0].trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(document.activeElement).toBe(grips[0].element);
    wrapper.unmount();
  });
});

describe("Review a6 regressions (a6.1, a6.2, a6.4, a6.6)", () => {
  it("a6.1: disabling a row moves existing focus out of a focused slotted input and never traps Tab", async () => {
    const disabled = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: disabled.value },
            { leading: () => h("input", { id: "focused-lead", type: "text" }) },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const input = wrapper.get("#focused-lead").element as HTMLInputElement;
    input.focus();
    expect(document.activeElement).toBe(input);

    // Disabling the row must immediately blur existing focus
    disabled.value = true;
    await nextTick();
    expect(document.activeElement).not.toBe(input);

    // Tab keydown on the disabled row must NOT be defaultPrevented (no keyboard trap)
    const tabEv = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    input.dispatchEvent(tabEv);
    expect(tabEv.defaultPrevented).toBe(false);
    wrapper.unmount();
  });

  it("a6.2: preserves owner tabindex updates both while row stays disabled and in the same render that enables it", async () => {
    // Sequence 1: omitted -> "0" while row stays disabled, then enabled later
    const disabled = ref(true);
    const tab = ref<string | undefined>(undefined);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: disabled.value },
            { leading: () => h("button", { id: "tab-btn", type: "button", tabindex: tab.value }, "Go") },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const btn = wrapper.get("#tab-btn").element as HTMLElement;
    expect(btn.getAttribute("tabindex")).toBe("-1");

    tab.value = "0";
    await nextTick();
    expect(btn.getAttribute("tabindex")).toBe("-1");

    disabled.value = false;
    await nextTick();
    expect(btn.getAttribute("tabindex")).toBe("0");

    // Sequence 2: disable again, then change tabindex to "2" AND enable in the same render
    disabled.value = true;
    await nextTick();
    expect(btn.getAttribute("tabindex")).toBe("-1");

    tab.value = "2";
    disabled.value = false;
    await nextTick();
    expect(btn.getAttribute("tabindex")).toBe("2");
    wrapper.unmount();
  });

  it("a6.4: synchronous watcher cancels drag even when list mutates and restores with no pointermove in between", async () => {
    const a = { id: "a", label: "A" };
    const b = { id: "b", label: "B" };
    const c = { id: "c", label: "C" };
    const items = ref([a, b, c]);
    const reorders: unknown[] = [];
    const Host = defineComponent({
      setup() {
        return () =>
          h(J3List, {
            items: items.value,
            sortable: true,
            onReorder: (payload: unknown) => reorders.push(payload),
          });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const setRects = () => {
      wrapper.findAll(".j3-sort-row").forEach((row, idx) => {
        row.element.getBoundingClientRect = () => ({
          top: idx * 40,
          bottom: (idx + 1) * 40,
          left: 0,
          right: 200,
          width: 200,
          height: 40,
          x: 0,
          y: idx * 40,
          toJSON: () => ({}),
        });
      });
    };
    setRects();
    const grip0 = wrapper.findAll("button.j3-sort-grip")[0].element as HTMLElement;
    let captured: number | null = null;
    grip0.setPointerCapture = (id: number) => { captured = id; };
    grip0.hasPointerCapture = (id: number) => captured === id;
    grip0.releasePointerCapture = () => { captured = null; };
    grip0.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 31, clientY: 10, bubbles: true }));
    grip0.dispatchEvent(new PointerEvent("pointermove", { pointerId: 31, clientY: 60, bubbles: true }));
    // Mutate and restore with Vue flushes and ZERO pointer events in between
    items.value = [b, c];
    await nextTick();
    items.value = [a, b, c];
    await nextTick();
    setRects();
    grip0.dispatchEvent(new PointerEvent("pointerup", { pointerId: 31, clientY: 60, bubbles: true }));
    await nextTick();
    expect(reorders).toEqual([]);
    wrapper.unmount();
  });

  it("a6.6: does not let an unkeyed item at index 1 impersonate numeric id 1, or match distinct unkeyed objects by label", async () => {
    const items = ref<unknown[]>([
      { id: 1, label: "First" },
      { id: 2, label: "Second" },
    ]);
    const Host = defineComponent({
      setup() {
        return () =>
          h(J3List, {
            items: items.value,
            sortable: true,
            onReorder: () => {
              // Remove id:1 and leave an unkeyed item at index 1 (whose index fallback key is 1!)
              items.value = [{ label: "Zero" }, { label: "Imposter" }];
            },
          });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const grips = wrapper.findAll("button.j3-sort-grip");
    (grips[0].element as HTMLElement).focus();
    await grips[0].trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(document.activeElement).not.toBe(wrapper.findAll("button.j3-sort-grip")[1].element);
    wrapper.unmount();
  });
});
