import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, defineComponent, h, nextTick, provide, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import UI, { J3Button, J3Provider, J3ShortcutsDialog, components, type J3Shortcut } from "../src/index";

// J3ShortcutsDialog (C2 row 24, #394): v1.38 messages.js, a J3Dialog that draws one row per shortcut. The dialog's own
// lifecycle (trap, scroll lock, busy) is J3Dialog's and is covered in dialog-drawer.test.ts; these tests cover the rows
// and that every prop and event reaches that dialog.
const GROUPED: J3Shortcut[] = [
  { label: "Search", keys: ["/"] },
  { label: "Save", keys: ["Ctrl", "S"] },
  { label: "Dismiss", keys: ["Esc"] },
];
const FILTERED: J3Shortcut[] = [{ label: "Save", keys: ["Ctrl", "S"] }];

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

type Root = { findAll: (selector: string) => Array<{ findAll: Root["findAll"]; get: (s: string) => { text: () => string } }> };
const rowsOf = (root: Root) =>
  root.findAll(".j3-shortcuts-dialog-row").map((row) => [
    row.get(".j3-shortcuts-dialog-label").text(),
    (row.findAll(".j3-shortcuts-dialog-keys > kbd.j3-kbd") as unknown as Array<{ text: () => string }>).map((key) => key.text()),
  ]);

/** A page with an opener button and the dialog bound to it with v-model:open. */
async function openLive(props: Record<string, unknown> = {}) {
  const open = ref(false);
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(J3Provider, null, () => [
          h(J3Button, { id: "opener", onClick: () => { open.value = true; } }, () => "Keyboard shortcuts"),
          h(J3ShortcutsDialog, { items: GROUPED, ...props, open: open.value, "onUpdate:open": (v: boolean) => { open.value = v; } }),
        ]),
    }),
    { attachTo: document.body, global: { plugins: [UI] } },
  );
  const opener = wrapper.get("#opener").element as HTMLButtonElement;
  opener.focus();
  open.value = true;
  await nextTick();
  await nextTick();
  await nextTick();
  return { open, opener, wrapper, dialog: wrapper.get("dialog.j3-dialog") };
}

describe("J3ShortcutsDialog", () => {
  it("is exported and registered globally as a J3Dialog with its own component name", () => {
    expect(components.J3ShortcutsDialog).toBe(J3ShortcutsDialog);
    const wrapper = mount(defineComponent({ template: "<J3ShortcutsDialog />" }), { global: { plugins: [UI] } });
    expect(wrapper.find('dialog.j3-dialog.j3-shortcuts-dialog[data-j3-cmp="J3ShortcutsDialog"]').exists()).toBe(true);
  });

  it.each([
    ["Grouped rows", "Shortcuts", GROUPED, [["Search", ["/"]], ["Save", ["Ctrl", "S"]], ["Dismiss", ["Esc"]]]],
    ["Filtered match", "Shortcuts · “save”", FILTERED, [["Save", ["Ctrl", "S"]]]],
  ])("draws the %s state: its title, one row per shortcut and one J3Kbd per physical key", (_state, title, items, rows) => {
    const wrapper = mount(J3ShortcutsDialog, { props: { open: true, title, items } });
    expect(wrapper.get("h3").text()).toBe(title);
    expect(rowsOf(wrapper as unknown as Root)).toEqual(rows);
    // v1.38 draws neither group headings nor a filter field.
    expect(wrapper.findAll("h3")).toHaveLength(1);
    expect(wrapper.find("input, h4, [role='group'], mark").exists()).toBe(false);
  });

  it("is named Keyboard shortcuts unless a title is given, and an empty list draws no row", () => {
    const wrapper = mount(J3ShortcutsDialog, { props: { open: true } });
    const heading = wrapper.get("h3");
    expect(heading.text()).toBe("Keyboard shortcuts");
    expect(wrapper.attributes("aria-labelledby")).toBe(heading.attributes("id"));
    expect(wrapper.findAll(".j3-shortcuts-dialog-row")).toHaveLength(0);
  });

  it("passes width, selectable, class and attributes to the dialog and follows changed items", async () => {
    const wrapper = mount(J3ShortcutsDialog, {
      props: { open: true, items: FILTERED, width: "md", selectable: "all" },
      attrs: { id: "keys", class: "mine" },
    });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(["j3-dialog--md", "j3-shortcuts-dialog", "mine"]));
    expect(wrapper.attributes("id")).toBe("keys");
    expect(wrapper.attributes("data-j3-selectable")).toBe("all");
    await wrapper.setProps({ items: GROUPED });
    expect(rowsOf(wrapper as unknown as Root)).toHaveLength(3);
  });

  it("opens as a modal dialog, takes focus, and returns it to the opener when Escape closes it", async () => {
    const { open, opener, dialog } = await openLive();
    expect(dialog.attributes("aria-modal")).toBe("true");
    expect(rowsOf(dialog as unknown as Root)).toHaveLength(3);
    expect(dialog.element.contains(document.activeElement)).toBe(true);
    await dialog.trigger("keydown", { key: "Escape" });
    await nextTick();
    expect(open.value).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  it("ignores Escape while persistent, and its Close button still closes it", async () => {
    const { open, dialog } = await openLive({ persistent: true });
    await dialog.trigger("keydown", { key: "Escape" });
    expect(open.value).toBe(true);
    await dialog.get("button.j3-dialog-close").trigger("click");
    expect(open.value).toBe(false);
  });

  it("renders both states on the server and hydrates them without a mismatch", async () => {
    const App = defineComponent({
      setup() {
        provide("j3-specimen", true);
        return () => h(J3Provider, null, () => [
          h(J3ShortcutsDialog, { id: "grouped", open: true, title: "Shortcuts", items: GROUPED }),
          h(J3ShortcutsDialog, { id: "filtered", open: true, title: "Shortcuts · “save”", items: FILTERED }),
          h(J3ShortcutsDialog, { id: "closed", items: GROUPED }),
        ]);
      },
    });
    const html = await renderToString(createSSRApp(App).use(UI));
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = html;
    const count = (id: string) => host.querySelectorAll(`#${id} .j3-shortcuts-dialog-row`).length;
    expect([count("grouped"), count("filtered"), count("closed")]).toEqual([3, 1, 0]);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const app = createSSRApp(App).use(UI);
    app.mount(host);
    await nextTick();
    expect([count("grouped"), count("filtered"), count("closed")]).toEqual([3, 1, 0]);
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    app.unmount();
  });
});
