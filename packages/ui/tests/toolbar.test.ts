import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import UI, { J3PlatformMark, J3Provider, J3Toolbar, components } from "../src/index";

describe("J3Toolbar", () => {
  it("exports J3Toolbar and registers it globally", () => {
    expect(J3Toolbar).toBeDefined();
    expect(components.J3Toolbar).toBe(J3Toolbar);
    const Host = defineComponent({
      template: '<J3Toolbar label="Layout" :items="[\'List\', \'Grid\']" model-value="List" />',
    });
    const wrapper = mount(Host, { global: { plugins: [UI] } });
    expect(wrapper.find('div.j3-toolbar[role="toolbar"][data-j3-cmp="J3Toolbar"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it("renders real J3Buttons inside role=toolbar with pressed state and chrome selection", () => {
    const wrapper = mount(J3Toolbar, {
      props: { label: "Layout", items: ["List", "Grid"], modelValue: "List" },
    });
    const root = wrapper.get('div.j3-toolbar[role="toolbar"]');
    expect(root.attributes("aria-label")).toBe("Layout");
    expect(root.attributes("data-j3-selectable")).toBe("false");

    const buttons = root.findAll("button.j3-toolbar-item");
    expect(buttons).toHaveLength(2);
    expect(buttons.every((b) => b.classes().includes("j3-button") && b.classes().includes("j3-button--tertiary"))).toBe(true);
    expect(buttons[0].text()).toBe("List");
    expect(buttons[0].attributes("aria-pressed")).toBe("true");
    expect(buttons[0].attributes("tabindex")).toBe("0");
    expect(buttons[1].text()).toBe("Grid");
    expect(buttons[1].attributes("aria-pressed")).toBe("false");
    expect(buttons[1].attributes("tabindex")).toBe("-1");
    wrapper.unmount();
  });

  it("emits update:modelValue and select on click, and skips disabled items and disabled toolbar", async () => {
    const grid = { label: "Grid", value: "grid" };
    const off = { label: "Redo", value: "redo", disabled: true };
    const wrapper = mount(J3Toolbar, {
      props: { label: "Editor", items: ["Undo", off, grid], modelValue: "Undo" },
    });
    const buttons = wrapper.findAll("button.j3-toolbar-item");
    expect(buttons[1].attributes("disabled")).toBeDefined();

    await buttons[1].trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(wrapper.emitted("select")).toBeUndefined();

    await buttons[2].trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([["grid"]]);
    expect(wrapper.emitted("select")).toEqual([[grid]]);

    await wrapper.setProps({ disabled: true });
    expect(wrapper.findAll("button.j3-toolbar-item").every((b) => b.attributes("disabled") !== undefined)).toBe(true);
    expect(wrapper.findAll('button.j3-toolbar-item[tabindex="0"]')).toHaveLength(0);
    await buttons[0].trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([["grid"]]);
    wrapper.unmount();
  });

  it("renders a busy toolbar item using J3Button's loading arc while keeping its label width and blocking clicks", async () => {
    const save = { label: "Save", value: "save", loading: true };
    const wrapper = mount(J3Toolbar, {
      props: { label: "Actions", items: ["List", save], modelValue: "List" },
    });
    const busyBtn = wrapper.findAll("button.j3-toolbar-item")[1];
    expect(busyBtn.classes()).toContain("j3-button--busy");
    expect(busyBtn.attributes("aria-busy")).toBe("true");
    expect(busyBtn.attributes("aria-disabled")).toBe("true");
    expect(busyBtn.attributes("disabled")).toBeUndefined();
    expect(busyBtn.find(".j3-button-arc").exists()).toBe(true);
    expect(busyBtn.find(".j3-button-label").text()).toBe("Save");

    await busyBtn.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(wrapper.emitted("select")).toBeUndefined();
    wrapper.unmount();
  });

  it("moves focus with arrows, Home and End without selecting (v1.38 toolbar roving focus)", async () => {
    const wrapper = mount(J3Toolbar, {
      attachTo: document.body,
      props: {
        label: "Editor",
        items: ["Undo", { label: "Redo", disabled: true }, "Wrap", "Whitespace"],
        modelValue: "Undo",
      },
    });
    const buttons = wrapper.findAll("button.j3-toolbar-item");
    (buttons[0].element as HTMLButtonElement).focus();
    await nextTick();
    expect(document.activeElement).toBe(buttons[0].element);

    // ArrowRight skips disabled Redo -> focuses Wrap, does NOT emit update:modelValue/select.
    await buttons[0].trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    expect(document.activeElement).toBe(buttons[2].element);
    expect(buttons[2].attributes("tabindex")).toBe("0");
    expect(buttons[0].attributes("tabindex")).toBe("-1");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(wrapper.emitted("select")).toBeUndefined();

    // End jumps to Whitespace.
    await buttons[2].trigger("keydown", { key: "End" });
    await nextTick();
    expect(document.activeElement).toBe(buttons[3].element);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();

    // ArrowRight wraps back to Undo.
    await buttons[3].trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    expect(document.activeElement).toBe(buttons[0].element);

    // ArrowLeft wraps to Whitespace.
    await buttons[0].trigger("keydown", { key: "ArrowLeft" });
    await nextTick();
    expect(document.activeElement).toBe(buttons[3].element);

    // Home jumps to Undo.
    await buttons[3].trigger("keydown", { key: "Home" });
    await nextTick();
    expect(document.activeElement).toBe(buttons[0].element);

    // Clicking activates the focused item.
    await buttons[2].trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([["Wrap"]]);
    expect(wrapper.emitted("select")).toEqual([["Wrap"]]);
    wrapper.unmount();
  });

  it("supports icons, platform marks, formatted counts, and the item slot", () => {
    const wrapper = mount(J3Toolbar, {
      global: { components: { J3PlatformMark } },
      props: {
        label: "Channels",
        items: [
          { label: "Forms", icon: "forms", count: 1200 },
          { label: "WeChat", platform: "wechat", count: -3 },
        ],
        modelValue: "Forms",
      },
    });
    const buttons = wrapper.findAll("button.j3-toolbar-item");
    expect(buttons[0].find('[data-j3-cmp="J3Icon"]').exists()).toBe(true);
    expect(buttons[0].find("small.j3-toolbar-count").text()).toBe("1,200");
    expect(buttons[1].find('[data-j3-cmp="J3PlatformMark"]').exists()).toBe(true);
    expect(buttons[1].find("small.j3-toolbar-count").text()).toBe("−3");
    wrapper.unmount();

    const slotted = mount(J3Toolbar, {
      props: { label: "View", items: ["List", "Grid"], modelValue: "Grid" },
      slots: {
        item: ({ item, active }: { item: unknown; active: boolean }) => `${active ? "*" : ""}${String(item)}`,
      },
    });
    expect(slotted.findAll("button.j3-toolbar-item").map((b) => b.text())).toEqual(["List", "*Grid"]);
    slotted.unmount();
  });

  it("server-renders and hydrates cleanly without warnings or mismatches", async () => {
    const warnings: string[] = [];
    const App = defineComponent({
      setup() {
        const view = ref<string | number>("List");
        return () =>
          h(J3Provider, null, () =>
            h(J3Toolbar, {
              label: "Layout",
              items: ["List", "Grid", { label: "Saving", loading: true }],
              modelValue: view.value,
              "onUpdate:modelValue": (next: string | number) => {
                view.value = next;
              },
            }),
          );
      },
    });
    const serverApp = createSSRApp(App);
    const html = await renderToString(serverApp);
    expect(html).toContain('role="toolbar"');
    expect(html).toContain('aria-label="Layout"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-busy="true"');

    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    const clientApp = createSSRApp(App);
    clientApp.config.warnHandler = (msg) => warnings.push(msg);
    clientApp.mount(host);
    await nextTick();
    expect(warnings).toEqual([]);

    const buttons = host.querySelectorAll<HTMLButtonElement>("button.j3-toolbar-item");
    buttons[1].click();
    await nextTick();
    expect(buttons[1].getAttribute("aria-pressed")).toBe("true");
    expect(buttons[0].getAttribute("aria-pressed")).toBe("false");

    clientApp.unmount();
    host.remove();
  });

  it.each([[undefined, "false"], [false, "false"], [true, "true"], ["all", "all"]] as const)("passes selectable %s to every tool", (selectable, expected) => {
    const wrapper = mount(J3Toolbar, { props: { label: "Layout", items: ["List", "Grid"], selectable } });
    expect(wrapper.findAll("button").map((b) => b.attributes("data-j3-selectable"))).toEqual([expected, expected]);
    wrapper.unmount();
  });

  it("lays the icon, text and count out as separate parts of the label row", () => {
    const wrapper = mount(J3Toolbar, { props: { label: "Tools", items: [{ label: "Forms", icon: "search", count: 1200 }] } });
    const row = wrapper.get("button .j3-button-label").element;
    const parts = [...row.childNodes].filter((node) => node.nodeType !== Node.COMMENT_NODE && node.textContent !== "" || node instanceof Element);
    expect(parts).toHaveLength(3);
    expect(parts[1].textContent).toBe("Forms");
    expect((parts[2] as Element).classList.contains("j3-toolbar-count")).toBe(true);
    wrapper.unmount();
  });
});
