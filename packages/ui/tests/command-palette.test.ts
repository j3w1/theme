import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, defineComponent, h, KeepAlive, nextTick, provide, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { mount } from "@vue/test-utils";
import UI, {
  J3CommandPalette,
  J3Dialog,
  J3Provider,
  type J3CommandPaletteItem,
} from "../src/index";

const SAMPLE_ITEMS: J3CommandPaletteItem[] = [
  { label: "Open tokens", group: "Foundations", icon: "arrow", details: "Foundations › Tokens", shortcut: ["↵"] },
  { label: "Colour roles", group: "Foundations", icon: "arrow", details: "Tokens › Colour", shortcut: ["G", "C"], tags: "palette theme" },
  { label: "Scrollbar spec", group: "Foundations", icon: "arrow", details: "Tokens › Scroll", shortcut: ["G", "S"] },
  { label: "Copy link", group: "Actions", icon: "copy", shortcut: ["Ctrl", "C"] },
  { label: "Archived action", group: "Actions", disabled: true },
];

const SpecimenHost = defineComponent({
  props: {
    open: { type: Boolean, default: true },
    title: { type: String, default: undefined },
    items: { type: Array, default: () => SAMPLE_ITEMS },
    selectable: { type: [Boolean, String], default: undefined },
  },
  emits: ["update:open", "select"],
  setup(props, { emit, slots }) {
    provide("j3-specimen", true);
    return () =>
      h(J3Provider, null, () =>
        h(
          J3CommandPalette,
          {
            open: props.open,
            title: props.title,
            items: props.items as J3CommandPaletteItem[],
            selectable: props.selectable as boolean | "all" | undefined,
            "onUpdate:open": (value: boolean) => emit("update:open", value),
            onSelect: (item: J3CommandPaletteItem) => emit("select", item),
          },
          slots,
        ),
      );
  },
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("J3CommandPalette", () => {
  it("renders Active match state with title, search combobox, count, grouped listbox, leading icons, details, shortcuts and footer", () => {
    const wrapper = mount(SpecimenHost, {
      props: {
        open: true,
        title: "Commands",
        items: [SAMPLE_ITEMS[0]!],
      },
      global: { plugins: [UI] },
    });

    const root = wrapper.find('[data-j3-cmp="J3CommandPalette"]');
    expect(root.exists()).toBe(true);
    expect(root.element.tagName).toBe("SECTION");
    expect(root.find(".j3-command-palette-title").text()).toBe("Commands");

    const input = root.find<HTMLInputElement>("input[role='combobox']");
    expect(input.exists()).toBe(true);
    expect(input.attributes("aria-expanded")).toBe("true");
    expect(input.attributes("aria-autocomplete")).toBe("list");
    expect(input.attributes("placeholder")).toBe("Search by name or task");

    const listbox = root.find("[role='listbox']");
    expect(listbox.exists()).toBe(true);
    expect(listbox.attributes("aria-label")).toBe("Results");
    expect(input.attributes("aria-controls")).toBe(listbox.attributes("id"));

    const count = root.find(".j3-command-palette-count");
    expect(count.text()).toBe("1");
    expect(count.attributes("aria-label")).toBe("1 result");

    const group = root.find(".j3-command-palette-group");
    expect(group.attributes("role")).toBe("presentation");
    expect(group.text()).toContain("Foundations");
    expect(group.find("small").text()).toBe("1");

    const options = root.findAll("[role='option']");
    expect(options).toHaveLength(1);
    expect(options[0]!.attributes("aria-selected")).toBe("true");
    expect(options[0]!.attributes("aria-label")).toBe("Open tokens");
    expect(input.attributes("aria-activedescendant")).toBe(options[0]!.attributes("id"));
    expect(options[0]!.find(".j3-command-palette-label").text()).toBe("Open tokens");
    expect(options[0]!.find(".j3-command-palette-details").text()).toBe("Foundations › Tokens");
    expect(options[0]!.findAll(".j3-command-palette-option-keys kbd").map(k => k.text())).toEqual(["↵"]);
    // Every key in the palette is the kit's own, never copied markup.
    expect(root.findAll("kbd").map(k => k.attributes("data-j3-cmp"))).toEqual(Array(5).fill("J3Kbd"));
    expect(options[0]!.get("kbd").attributes("data-j3-selectable")).toBe("false");

    expect(root.find("[role='status']").exists()).toBe(false);
    expect(root.find(".j3-command-palette-footer .j3-command-palette-keys").text()).toContain("Move");
    expect(root.find(".j3-command-palette-footer .j3-command-palette-keys").text()).toContain("Open");
    expect(root.find(".j3-command-palette-footer .j3-command-palette-keys").text()).toContain("Close");
    expect(root.findAll(".j3-command-palette-footer kbd").map(k => k.text())).toEqual(["↑", "↓", "Enter", "Esc"]);
  });

  it("renders Empty results state with 0 count, omitted aria-activedescendant, and status message", () => {
    const wrapper = mount(SpecimenHost, {
      props: { open: true, title: "Commands", items: [] },
      global: { plugins: [UI] },
    });

    const root = wrapper.find('[data-j3-cmp="J3CommandPalette"]');
    const input = root.find("input[role='combobox']");
    expect(input.attributes("aria-activedescendant")).toBeUndefined();
    expect(root.find(".j3-command-palette-count").text()).toBe("0");
    expect(root.find(".j3-command-palette-count").attributes("aria-label")).toBe("0 results");
    expect(root.findAll("[role='option']")).toHaveLength(0);
    const status = root.find("p[role='status']");
    expect(status.exists()).toBe(true);
    expect(status.text()).toBe("No matches. Try a shorter search.");
  });

  it("defaults title to Commands when omitted and excludes disabled items", () => {
    const wrapper = mount(SpecimenHost, {
      props: { open: true, items: SAMPLE_ITEMS },
      global: { plugins: [UI] },
    });

    expect(wrapper.find(".j3-command-palette-title").text()).toBe("Commands");
    const labels = wrapper.findAll("[role='option']").map(o => o.attributes("aria-label"));
    expect(labels).toEqual(["Open tokens", "Colour roles", "Scrollbar spec", "Copy link"]);
    expect(labels).not.toContain("Archived action");
    expect(wrapper.find(".j3-command-palette-count").text()).toBe("4");
    expect(wrapper.find(".j3-command-palette-count").attributes("aria-label")).toBe("4 results");
  });

  it("filters by label, tags, details, and group with accent folding, fuzzy fallback, and exact/prefix/contains ranking", async () => {
    const items: J3CommandPaletteItem[] = [
      { label: "Export Café report", group: "Reports", details: "Monthly ledger" },
      { label: "J3Button", group: "Components", details: "Trigger an action" },
      { label: "Icon Button", group: "Components", details: "Compact button" },
      { label: "Button", group: "Components", details: "Primary button" },
      { label: "Find palette", group: "Tools", tags: "swatch hex" },
    ];
    const wrapper = mount(SpecimenHost, {
      props: { open: true, title: "Commands", items },
      global: { plugins: [UI] },
    });

    const input = wrapper.find("input[role='combobox']");

    // Exact match (stripping J3 prefix) ranks first, then startsWith, then includes.
    await input.setValue("button");
    const ranked = wrapper.findAll("[role='option']").map(o => o.attributes("aria-label"));
    expect(ranked.slice(0, 2)).toEqual(["J3Button", "Button"]);
    expect(ranked[2]).toBe("Icon Button");
    expect(wrapper.findAll("mark.j3-match").length).toBeGreaterThan(0);

    // Accent folding: "cafe" matches "Café".
    await input.setValue("cafe");
    expect(wrapper.findAll("[role='option']").map(o => o.attributes("aria-label"))).toEqual(["Export Café report"]);
    expect(wrapper.find("mark.j3-match").text()).toBe("Café");

    // Matches tags.
    await input.setValue("swatch");
    expect(wrapper.findAll("[role='option']").map(o => o.attributes("aria-label"))).toEqual(["Find palette"]);

    // Fuzzy fallback when direct match has 0 hits (word >= 3 letters).
    await input.setValue("lgr");
    expect(wrapper.findAll("[role='option']").map(o => o.attributes("aria-label"))).toEqual(["Export Café report"]);

    // Clear button clears query and resets list.
    const clearBtn = wrapper.find(".j3-command-palette-clear");
    expect(clearBtn.exists()).toBe(true);
    expect(clearBtn.attributes("aria-label")).toBe("Clear Commands");
    await clearBtn.trigger("click");
    expect((input.element as HTMLInputElement).value).toBe("");
    expect(wrapper.findAll("[role='option']")).toHaveLength(5);

    // No matches shows Empty results status.
    await input.setValue("zzzzzz");
    expect(wrapper.findAll("[role='option']")).toHaveLength(0);
    expect(wrapper.find("p[role='status']").text()).toBe("No matches. Try a shorter search.");
  });

  it("navigates with ArrowDown/ArrowUp wrapping, updates aria-activedescendant, selects on Enter or click, and hovers via pointermove", async () => {
    const wrapper = mount(SpecimenHost, {
      props: { open: true, title: "Commands", items: SAMPLE_ITEMS },
      global: { plugins: [UI] },
    });

    const input = wrapper.find("input[role='combobox']");
    const options = () => wrapper.findAll("[role='option']");

    expect(options()[0]!.attributes("aria-selected")).toBe("true");
    await input.trigger("keydown", { key: "ArrowDown" });
    expect(options()[1]!.attributes("aria-selected")).toBe("true");
    expect(input.attributes("aria-activedescendant")).toBe(options()[1]!.attributes("id"));

    // ArrowUp back to 0, then wrap to last enabled option (index 3).
    await input.trigger("keydown", { key: "ArrowUp" });
    expect(options()[0]!.attributes("aria-selected")).toBe("true");
    await input.trigger("keydown", { key: "ArrowUp" });
    expect(options()[3]!.attributes("aria-selected")).toBe("true");

    // Pointermove activates hovered option.
    await options()[2]!.trigger("pointermove");
    expect(options()[2]!.attributes("aria-selected")).toBe("true");

    // Enter selects active option and emits update:open false.
    await input.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("update:open")).toEqual([[false]]);
    expect(wrapper.emitted("select")).toEqual([[SAMPLE_ITEMS[2]]]);

    // Click also selects and closes.
    await options()[1]!.trigger("click");
    expect(wrapper.emitted("select")?.[1]).toEqual([SAMPLE_ITEMS[1]]);
  });

  it("validates item.shortcut and deprecated item.keys / item.keycap, warning once per invalid item", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const invalidCompound = { label: "Bad combo", shortcut: ["Ctrl+K"] };
    const invalidTooMany = { label: "Too many", shortcut: ["A", "B", "C", "D", "E"] };
    const validLegacyKeys = { label: "Legacy keys", keys: "Ctrl P" };
    const validLegacyKeycap = { label: "Legacy keycap", keycap: "G H" };
    const validEmptyShortcut = { label: "Empty shortcut", shortcut: [] as string[] };
    const validPlusAlone = { label: "Zoom in", shortcut: ["+"] };

    const wrapper = mount(SpecimenHost, {
      props: {
        open: true,
        items: [invalidCompound, invalidTooMany, validLegacyKeys, validLegacyKeycap, validEmptyShortcut, validPlusAlone],
      },
      global: { plugins: [UI] },
    });

    const opts = wrapper.findAll("[role='option']");
    expect(opts[0]!.find(".j3-command-palette-option-keys").exists()).toBe(false);
    expect(opts[1]!.find(".j3-command-palette-option-keys").exists()).toBe(false);
    expect(opts[2]!.findAll(".j3-command-palette-option-keys kbd").map(k => k.text())).toEqual(["Ctrl", "P"]);
    expect(opts[3]!.findAll(".j3-command-palette-option-keys kbd").map(k => k.text())).toEqual(["G", "H"]);
    expect(opts[4]!.find(".j3-command-palette-option-keys").exists()).toBe(false);
    expect(opts[5]!.findAll(".j3-command-palette-option-keys kbd").map(k => k.text())).toEqual(["+"]);

    // Warned once for each of the two invalid items (not for empty [] or "+").
    expect(warnSpy).toHaveBeenCalledTimes(2);
    expect(warnSpy.mock.calls[0]?.[0]).toContain("J3CommandPalette expects shortcut");
  });

  it("shows no fallback check icon on active item without custom icon and supports #item slot (D-105)", () => {
    const plainWrapper = mount(SpecimenHost, {
      props: { open: true, items: ["Alpha", "Beta"] },
      global: { plugins: [UI] },
    });
    const opts = plainWrapper.findAll("[role='option']");
    expect(opts[0]!.attributes("aria-selected")).toBe("true");
    expect(opts[0]!.find(".j3-command-palette-tick").exists()).toBe(false);
    expect(opts[1]!.find(".j3-command-palette-tick").exists()).toBe(false);

    const slotWrapper = mount(SpecimenHost, {
      props: { open: true, items: [{ label: "Custom row" }] },
      slots: {
        item: ({ item }: { item: J3CommandPaletteItem }) =>
          h("span", { class: "custom-item" }, typeof item === "object" ? item.label : String(item)),
      },
      global: { plugins: [UI] },
    });
    expect(slotWrapper.find(".custom-item").text()).toBe("Custom row");
  });

  it("closes via close button and Escape in live modal mode, resetting query on reopen", async () => {
    const open = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h(J3Provider, null, () =>
            h(J3CommandPalette, {
              open: open.value,
              title: "Commands",
              items: SAMPLE_ITEMS,
              "onUpdate:open": (v: boolean) => { open.value = v; },
            }),
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body, global: { plugins: [UI] } });
    await nextTick();

    const dialog = document.body.querySelector<HTMLDialogElement>('dialog[data-j3-cmp="J3CommandPalette"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.getAttribute("aria-modal")).toBe("true");

    const input = dialog!.querySelector<HTMLInputElement>("input[role='combobox']")!;
    input.value = "copy";
    input.dispatchEvent(new Event("input"));
    await nextTick();
    expect(dialog!.querySelectorAll("[role='option']")).toHaveLength(1);

    // Close via close button.
    const closeBtn = dialog!.querySelector<HTMLButtonElement>(".j3-command-palette-close")!;
    closeBtn.click();
    await nextTick();
    expect(open.value).toBe(false);

    // Reopen resets query to empty and active to 0.
    open.value = true;
    await nextTick();
    const reopenedInput = document.body.querySelector<HTMLInputElement>('dialog[data-j3-cmp="J3CommandPalette"] input[role="combobox"]')!;
    expect(reopenedInput.value).toBe("");
    expect(document.body.querySelectorAll('dialog[data-j3-cmp="J3CommandPalette"] [role="option"]')).toHaveLength(4);

    // Composing Escape must not dismiss the palette or lose the query (a5.3).
    reopenedInput.value = "tok";
    reopenedInput.dispatchEvent(new Event("input"));
    await nextTick();
    reopenedInput.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, isComposing: true }));
    await nextTick();
    expect(open.value).toBe(true);
    expect(reopenedInput.value).toBe("tok");

    // Ordinary Escape closes.
    reopenedInput.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await nextTick();
    expect(open.value).toBe(false);
    wrapper.unmount();
  });

  it("keeps live modal inside J3Provider so motion='reduce' and locale/lang inherit natively", async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, { motion: "reduce", locale: "es-ES" }, () =>
              h(J3CommandPalette, { open: true, title: "Comandos", items: SAMPLE_ITEMS }),
            );
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    await nextTick();

    const provider = wrapper.find(".j3-provider");
    const dialogs = wrapper.element.querySelectorAll('dialog[data-j3-cmp="J3CommandPalette"]');
    expect(dialogs).toHaveLength(1);
    expect(document.body.querySelectorAll('dialog[data-j3-cmp="J3CommandPalette"]')).toHaveLength(1);
    expect(provider.element.contains(dialogs[0]!)).toBe(true);
    expect(dialogs[0]!.closest(".j3-provider")?.getAttribute("data-j3-motion")).toBe("reduce");
    expect(dialogs[0]!.closest("[lang]")?.getAttribute("lang")).toBe("es-ES");
    wrapper.unmount();
  });

  it("propagates selectable={false} to both composed J3ScrollArea instances under the default provider", () => {
    const withResults = mount(SpecimenHost, {
      props: { open: true, title: "Commands", items: SAMPLE_ITEMS, selectable: false },
      global: { plugins: [UI] },
    });
    expect(withResults.find('[data-j3-cmp="J3CommandPalette"]').attributes("data-j3-selectable")).toBe("false");
    const resultScrollAreas = withResults.findAll('[data-j3-cmp="J3ScrollArea"]');
    expect(resultScrollAreas).toHaveLength(2);
    for (const area of resultScrollAreas) {
      expect(area.attributes("data-j3-selectable")).toBe("false");
    }

    const empty = mount(SpecimenHost, {
      props: { open: true, title: "Commands", items: [], selectable: false },
      global: { plugins: [UI] },
    });
    const emptyScrollAreas = empty.findAll('[data-j3-cmp="J3ScrollArea"]');
    expect(emptyScrollAreas).toHaveLength(2);
    for (const area of emptyScrollAreas) {
      expect(area.attributes("data-j3-selectable")).toBe("false");
    }
    expect(empty.find(".j3-command-palette-empty").exists()).toBe(true);
  });

  it("scrolls the first active row back into view when typing a query or clearing after moving down", async () => {
    const longItems: J3CommandPaletteItem[] = Array.from({ length: 20 }, (_, i) => ({
      label: `Command ${i + 1}`,
      group: "More",
    }));
    const wrapper = mount(SpecimenHost, {
      props: { open: true, title: "Commands", items: longItems },
      attachTo: document.body,
      global: { plugins: [UI] },
    });
    const scrollSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy;

    const input = wrapper.find("input[role='combobox']");
    await input.trigger("keydown", { key: "ArrowDown" });
    await input.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    scrollSpy.mockClear();

    await input.setValue("Command");
    await nextTick();
    expect(wrapper.findAll("[role='option']")[0]!.attributes("aria-selected")).toBe("true");
    expect(scrollSpy).toHaveBeenCalledWith({ block: "nearest" });

    scrollSpy.mockClear();
    await wrapper.find(".j3-command-palette-clear").trigger("click");
    await nextTick();
    expect(scrollSpy).toHaveBeenCalledWith({ block: "nearest" });
    wrapper.unmount();
  });

  it("preserves section grouping on coarse-pointer phones when title is 'Search docs'", async () => {
    const origMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("pointer: coarse") || query.includes("pointer:coarse"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      onchange: null,
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;

    try {
      const items: J3CommandPaletteItem[] = [
        { label: "Alert box", group: "Feedback", details: "token info" },
        { label: "Token guide", group: "Foundations", details: "overview" },
        { label: "Badge token", group: "Feedback", details: "inline" },
      ];
      const wrapper = mount(SpecimenHost, {
        props: { open: true, title: "Search docs", items },
        global: { plugins: [UI] },
      });
      await wrapper.find("input[role='combobox']").setValue("token");
      // "Token guide" (Foundations) scores highest (startsWith), so Foundations group comes first,
      // then Feedback group keeps both its matches together instead of splitting groups.
      const groups = wrapper.findAll(".j3-command-palette-group").map(g => g.text());
      expect(groups).toHaveLength(2);
      expect(groups[0]).toContain("Foundations");
      expect(groups[1]).toContain("Feedback");
      const labels = wrapper.findAll("[role='option']").map(o => o.attributes("aria-label"));
      expect(labels).toEqual(["Token guide", "Badge token", "Alert box"]);
    } finally {
      window.matchMedia = origMatchMedia;
    }
  });

  it("renders cleanly on the server (SSR) and hydrates live modals (open=false and open=true) without warnings", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    for (const initialOpen of [false, true]) {
      const makeApp = () =>
        createSSRApp(() =>
          h(J3Provider, null, () =>
            h(J3CommandPalette, { open: initialOpen, title: "Commands", items: SAMPLE_ITEMS }),
          ),
        ).use(UI);

      const html = await renderToString(makeApp());
      expect(html).toContain('data-j3-cmp="J3CommandPalette"');
      expect(html).toContain("<dialog");
      if (initialOpen) {
        expect(html).toContain("Open tokens");
        expect(html).toContain('role="combobox"');
      }

      const host = document.createElement("div");
      host.innerHTML = html;
      document.body.appendChild(host);
      const clientApp = makeApp();
      clientApp.mount(host);
      await nextTick();

      expect(host.querySelectorAll('dialog[data-j3-cmp="J3CommandPalette"]')).toHaveLength(1);
      expect(document.body.querySelectorAll('dialog[data-j3-cmp="J3CommandPalette"]')).toHaveLength(1);
      expect(host.querySelector(".j3-provider")?.contains(host.querySelector("dialog"))).toBe(true);
      clientApp.unmount();
      host.remove();
    }

    expect(warnSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();

    const openSpecimenHtml = await renderToString(
      createSSRApp({
        setup() {
          provide("j3-specimen", true);
          return () =>
            h(J3Provider, null, () =>
              h(J3CommandPalette, { open: true, title: "Commands", items: [SAMPLE_ITEMS[0]!] }),
            );
        },
      }).use(UI),
    );
    expect(openSpecimenHtml).toContain('data-j3-cmp="J3CommandPalette"');
    expect(openSpecimenHtml).toContain("Open tokens");
    expect(openSpecimenHtml).toContain("Foundations");
    expect(openSpecimenHtml).toContain('role="combobox"');
    expect(openSpecimenHtml).toContain('role="listbox"');
  });

  // #904: the palette holds the page still and treats a press as J3Dialog does.
  const pageOverflow = () => [document.documentElement.style.overflow, document.body.style.overflow];
  const HELD = ["hidden", "hidden"];
  const FREE = ["", ""];
  const settle = async () => { for (let i = 0; i < 3; i++) await nextTick(); };

  it("holds the page still while open, also with a dialog below or above it, and frees it on close and unmount (#904)", async () => {
    const palette = ref(false);
    const dialog = ref(false);
    const wrapper = mount(defineComponent(() => () => h(J3Provider, null, () => [
      h(J3Dialog, { open: dialog.value, title: "Order", "onUpdate:open": (v: boolean) => { dialog.value = v; } }, () => "Body"),
      h(J3CommandPalette, { open: palette.value, items: SAMPLE_ITEMS, "onUpdate:open": (v: boolean) => { palette.value = v; } }),
    ])), { attachTo: document.body, global: { plugins: [UI] } });
    await settle();
    expect(pageOverflow()).toEqual(FREE);
    // Either one can open first and either one can close first: the page stays still until the last has closed.
    for (const [first, second] of [[dialog, palette], [palette, dialog]]) {
      for (const [closesFirst, closesLast] of [[second!, first!], [first!, second!]]) {
        first!.value = true;
        await settle();
        expect(pageOverflow()).toEqual(HELD);
        second!.value = true;
        await settle();
        expect(pageOverflow()).toEqual(HELD);
        closesFirst!.value = false;
        await settle();
        expect(pageOverflow()).toEqual(HELD);
        closesLast!.value = false;
        await settle();
        expect(pageOverflow()).toEqual(FREE);
      }
    }
    palette.value = true;
    await settle();
    expect(pageOverflow()).toEqual(HELD);
    wrapper.unmount();
    expect(pageOverflow()).toEqual(FREE);
  });

  it("frees the page when the browser closes the palette itself, and while KeepAlive hides it (#904)", async () => {
    const open = ref(true);
    const page = ref<"palette" | "other">("palette");
    const PalettePage = defineComponent(() => () =>
      h(J3CommandPalette, { open: open.value, items: SAMPLE_ITEMS, "onUpdate:open": (v: boolean) => { open.value = v; } }));
    const OtherPage = defineComponent(() => () => h("p", "Other page"));
    const wrapper = mount(defineComponent(() => () => h(J3Provider, null, () =>
      h(KeepAlive, null, { default: () => h(page.value === "palette" ? PalettePage : OtherPage) }))),
    { attachTo: document.body, global: { plugins: [UI] } });
    const element = () => document.body.querySelector<HTMLDialogElement>('dialog[data-j3-cmp="J3CommandPalette"]');
    await settle();
    expect(pageOverflow()).toEqual(HELD);

    page.value = "other";
    await settle();
    expect(element()).toBeNull();
    expect(open.value).toBe(true);
    expect(pageOverflow()).toEqual(FREE);

    page.value = "palette";
    await settle();
    expect(element()!.hasAttribute("open")).toBe(true);
    expect(pageOverflow()).toEqual(HELD);

    element()!.removeAttribute("open");
    element()!.dispatchEvent(new Event("close"));
    await settle();
    expect(open.value).toBe(false);
    expect(pageOverflow()).toEqual(FREE);
    wrapper.unmount();
  });

  it("stays open with its query when a press that began inside ends on the backdrop (#904)", async () => {
    const open = ref(true);
    const wrapper = mount(defineComponent(() => () => h(J3Provider, null, () =>
      h(J3CommandPalette, { open: open.value, items: SAMPLE_ITEMS, "onUpdate:open": (v: boolean) => { open.value = v; } }))),
    { attachTo: document.body, global: { plugins: [UI] } });
    await settle();
    const dialog = wrapper.get<HTMLDialogElement>('dialog[data-j3-cmp="J3CommandPalette"]');
    const input = wrapper.get<HTMLInputElement>("input[role='combobox']");
    await input.setValue("copy");

    // The browser sends the click of such a drag to the dialog, the closest element around both ends.
    await input.trigger("pointerdown");
    await dialog.trigger("click");
    expect(open.value).toBe(true);
    expect(input.element.value).toBe("copy");

    // A press that begins and ends on the backdrop still closes.
    await dialog.trigger("pointerdown");
    await dialog.trigger("click");
    expect(open.value).toBe(false);
    wrapper.unmount();
  });

  it("shows needs-you first, freezes order while open, narrows scopes with Tab (clears on close), supports Ctrl+1..6 and fallback Create row (#1209)", async () => {
    const open = ref(true);
    const items = ref<J3CommandPaletteItem[]>([
      { id: "doc-1", label: "Style tokens", group: "Docs", scope: "docs" },
      { id: "chat-1", label: "Supplier quote", group: "Chats", scope: "chats", recent: 2 },
      { id: "need-1", label: "Approve payout", scope: "orders", needsYou: true, recent: 1 },
      { id: "order-1", label: "Order #402", group: "Orders", scope: "orders", recent: 5 },
    ]);
    const scopes = [
      { id: "orders", label: "Orders" },
      { id: "chats", label: "Chats" },
      { id: "docs", label: "Docs" },
    ];
    const selected: J3CommandPaletteItem[] = [];
    const created: string[] = [];

    const wrapper = mount(
      defineComponent(() => () =>
        h(J3Provider, null, () =>
          h(J3CommandPalette, {
            open: open.value,
            items: items.value,
            scopes,
            digitShortcuts: true,
            createLabel: "Create task",
            "onUpdate:open": (v: boolean) => { open.value = v; },
            onSelect: (item: J3CommandPaletteItem) => { selected.push(item); },
            onCreate: (q: string) => { created.push(q); },
          }),
        ),
      ),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    await settle();

    // Needs-you first, then recents by recency, then remaining.
    const labels = () => wrapper.findAll("[role='option'] .j3-command-palette-label").map((el) => el.text());
    expect(labels()).toEqual(["Approve payout", "Order #402", "Supplier quote", "Style tokens"]);
    // Digit shortcuts rendered on rows without custom shortcuts.
    expect(wrapper.findAll("[role='option']")[0]!.findAll("kbd").map((k) => k.text())).toEqual(["Ctrl", "1"]);

    // Live update while open updates text in place without re-sorting rows.
    items.value = [
      { id: "doc-1", label: "Style tokens (updated)", group: "Docs", scope: "docs", needsYou: true },
      { id: "chat-1", label: "Supplier quote", group: "Chats", scope: "chats", recent: 2 },
      { id: "need-1", label: "Approve payout", scope: "orders", needsYou: true, recent: 1 },
      { id: "order-1", label: "Order #402", group: "Orders", scope: "orders", recent: 5 },
    ];
    await nextTick();
    expect(labels()).toEqual(["Approve payout", "Order #402", "Supplier quote", "Style tokens (updated)"]);

    // Tab narrows by typed scope prefix.
    const input = wrapper.get<HTMLInputElement>("input[role='combobox']");
    await input.setValue("ch");
    await input.trigger("keydown", { key: "Tab" });
    await nextTick();
    expect(input.element.value).toBe("");
    expect(labels()).toEqual(["Supplier quote"]);
    expect(wrapper.find('.j3-command-palette-scope[aria-pressed="true"]').text()).toBe("Chats");

    // Backspace on empty input removes the active scope chip.
    await input.trigger("keydown", { key: "Backspace" });
    await nextTick();
    expect(wrapper.findAll('.j3-command-palette-scope[aria-pressed="true"]')).toHaveLength(0);
    expect(labels()).toHaveLength(4);

    // Unmatched query offers fallback Create row selectable via Enter.
    await input.setValue("new invoice");
    await nextTick();
    const createOpt = wrapper.find(".j3-command-palette-option--create");
    expect(createOpt.exists()).toBe(true);
    expect(createOpt.text()).toContain('Create task "new invoice"');
    await input.trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(created).toEqual(["new invoice"]);
    expect(open.value).toBe(false);

    // Reopening clears scopes and picks up the new needsYou priority.
    open.value = true;
    await settle();
    expect(wrapper.findAll('.j3-command-palette-scope[aria-pressed="true"]')).toHaveLength(0);
    // Ctrl+2 picks the second row directly.
    await wrapper.get("input[role='combobox']").trigger("keydown", { key: "2", ctrlKey: true });
    await nextTick();
    expect(selected).toHaveLength(1);
    expect(open.value).toBe(false);
    wrapper.unmount();
  });
});
