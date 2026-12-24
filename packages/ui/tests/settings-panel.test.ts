import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { createSSRApp, h, KeepAlive, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3SettingsPanel, J3Switch, type J3SettingsPanelProps, type J3SettingsSection } from "../src/index";

const SECTIONS: J3SettingsSection[] = [
  { id: "general", group: "workspace", label: "General", rows: [
    { id: "name", title: "Workspace name", help: "Shown in exports.", control: "text", value: "North Pier" },
    { id: "density", title: "Density", control: "segmented", value: "Compact", options: ["Compact", "Standard"] },
    { id: "breaks", title: "Break reminders", control: "duration", value: "1 h" },
    { id: "notes", title: "Share usage notes", control: "checkbox", value: false },
  ] },
  { id: "tools", group: "workspace", label: "Tools", icon: "grid", rows: [
    { id: "previews", title: "Inline previews", help: "Render files.", control: "switch", value: true, locked: true, lockedNote: "Required for files" },
    { id: "files", title: "Edit files", tag: "Local only", control: "switch", value: true },
    { id: "rates", title: "Fetch rates", control: "switch", value: true, parent: "files" },
    { id: "hosts", title: "Allowed hosts", control: "button", actionLabel: "Manage", parent: "rates" },
    { id: "language", title: "Spoken language", meta: "locale", control: "select", value: "English", options: ["English", "Spanish"] },
  ] },
  { id: "extensions", group: "extensions", label: "Extensions", variant: "list", rows: [
    { id: "csv", title: "Statement bridge", kind: "Connectors", tag: "Local", source: "Kit", status: "Enabled" },
    { id: "ocr", title: "Receipt helper", kind: "Skills", tag: "Beta", source: "Worker", status: "Paused" },
  ], includedItems: ["A", "B", "C", "D"] },
];

let wrapper: VueWrapper | undefined;
const panel = (props: Record<string, unknown> = {}, slots = {}) => {
  wrapper = mount(J3SettingsPanel as never, { props: { sections: SECTIONS, ...props } as never, slots, attachTo: document.body });
  return wrapper;
};
const titles = (w: VueWrapper) => w.findAll(".j3-settings-panel-row-title").map(node => node.text());
const nav = (w: VueWrapper, name: string) => w.findAll("button.j3-settings-panel-item").find(node => node.text() === name)!;
const button = (w: VueWrapper, name: string) => w.findAll("button").find(node => node.text() === name || node.attributes("aria-label") === name)!;
const search = async (w: VueWrapper, value: string) => w.find(".j3-settings-panel-nav input").setValue(value);
const swap = (id: string, value: string | boolean) =>
  SECTIONS.map(section => ({ ...section, rows: section.rows!.map(row => (row.id === id ? { ...row, value } : row)) }));
const leaving = () => {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

beforeEach(() => { vi.spyOn(console, "warn").mockImplementation(() => {}); });
afterEach(() => {
  wrapper?.unmount();
  wrapper = undefined;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("J3SettingsPanel in specimen mode", () => {
  it("shows the unsaved bar without asking before the page is left, and still asks outside specimen mode", async () => {
    const dirty = (specimen: boolean) =>
      mount(J3SettingsPanel as never, {
        props: { sections: SECTIONS, unsaved: 2 } as never,
        global: { provide: specimen ? { "j3-specimen": true } : {} },
        attachTo: document.body,
      }) as VueWrapper;
    wrapper = dirty(true);
    expect(wrapper.text()).toContain("2 unsaved changes");
    expect(leaving()).toBe(false);
    await wrapper.setProps({ unsaved: 0 } as never);
    await wrapper.setProps({ unsaved: 1 } as never);
    expect(leaving()).toBe(false);
    wrapper.unmount();
    wrapper = dirty(false);
    expect(leaving()).toBe(true);
  });
});

describe("J3SettingsPanel in KeepAlive", () => {
  it("stops asking before the page is left while hidden, and asks again when shown with unsaved changes", async () => {
    const Tabs = { props: ["show", "unsaved"], setup: (p: { show: boolean; unsaved: number }) => () =>
      h(KeepAlive, null, { default: () => (p.show ? h(J3SettingsPanel, { sections: SECTIONS, unsaved: p.unsaved }) : null) }) };
    const tabs = mount(Tabs as never, { props: { show: true, unsaved: 1 } as never, attachTo: document.body });
    wrapper = tabs;
    expect(leaving()).toBe(true);
    await tabs.setProps({ show: false, unsaved: 0 } as never);
    expect(leaving()).toBe(false);
    await tabs.setProps({ show: true } as never);
    expect(leaving()).toBe(false);
    await tabs.setProps({ unsaved: 2 } as never);
    expect(leaving()).toBe(true);
    await tabs.setProps({ show: false } as never);
    expect(leaving()).toBe(false);
    await tabs.setProps({ show: true } as never);
    expect(leaving()).toBe(true);
  });
});

describe("J3SettingsPanel sections", () => {
  it("draws the grouped navigation and opens the first section", () => {
    const w = panel();
    expect(w.attributes("data-j3-cmp")).toBe("J3SettingsPanel");
    expect(w.find("nav").attributes("aria-label")).toBe("Settings sections");
    expect(w.findAll(".j3-settings-panel-caption").map(node => node.text())).toEqual(["workspace", "extensions"]);
    expect(w.find(".j3-settings-panel-head").text()).toBe("Settings3");
    expect(w.find('[aria-current="page"]').text()).toBe("General");
    expect(w.find("h3").text()).toBe("General");
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("opens a section, emits its id and follows activeSection; an unknown id opens the first", async () => {
    const w = panel({ activeSection: "nowhere" });
    expect(w.find("h3").text()).toBe("General");
    await nav(w, "Tools").trigger("click");
    expect(w.emitted("update:activeSection")).toEqual([["tools"]]);
    expect(w.find("h3").text()).toBe("Tools");
    await w.setProps({ activeSection: "extensions" });
    expect(w.find("h3").text()).toBe("Extensions");
  });

  it("asks for every built-in control's new value and never changes its props", async () => {
    const before = JSON.stringify(SECTIONS);
    const w = panel();
    await w.find(".j3-settings-panel-text input").setValue("South Pier");
    await w.findAll('.j3-segmented [role="radio"]')[1]!.trigger("click");
    await w.find('[role="checkbox"]').trigger("click");
    await nav(w, "Tools").trigger("click");
    await w.find('[role="switch"][aria-label="Edit files"]').trigger("click");
    expect(w.emitted("change")).toEqual([
      [{ id: "name", value: "South Pier" }], [{ id: "density", value: "Standard" }], [{ id: "notes", value: true }], [{ id: "files", value: false }],
    ]);
    expect(w.find('[role="switch"][aria-label="Edit files"]').attributes("aria-checked")).toBe("true");
    expect(JSON.stringify(SECTIONS)).toBe(before);
    await w.setProps({ sections: swap("files", false) });
    expect(w.find('[role="switch"][aria-label="Edit files"]').attributes("aria-checked")).toBe("false");
  });

  it("emits change from the select and duration pickers", async () => {
    const w = panel({ activeSection: "tools" });
    w.findComponent({ name: "J3Select" }).vm.$emit("update:modelValue", "Spanish");
    await nav(w, "General").trigger("click");
    const picker = w.findAllComponents({ name: "J3TimePicker" })[0]!;
    expect(picker.props("mode")).toBe("duration");
    picker.vm.$emit("update:modelValue", "2 h");
    expect(w.emitted("change")).toEqual([[{ id: "language", value: "Spanish" }], [{ id: "breaks", value: "2 h" }]]);
  });

  it("returns a duration option's own value and keeps its disabled options from being chosen", async () => {
    const options = [{ label: "1 h", value: 60 }, { label: "2 h", value: 120 }, { label: "Never", value: 0, disabled: true }];
    const rows = (value: number, list = options) => [{ id: "a", label: "A", rows: [{ id: "breaks", title: "Breaks", control: "duration", value, options: list }] }];
    const w = panel({ sections: rows(60) });
    const picker = w.findComponent({ name: "J3TimePicker" });
    expect(picker.props("options")).toEqual([{ label: "1 h", value: "60" }, { label: "2 h", value: "120" }]);
    picker.vm.$emit("update:modelValue", "120");
    expect(w.emitted("change")).toEqual([[{ id: "breaks", value: 120 }]]);
    await w.setProps({ sections: rows(120) } as never);
    await nextTick();
    expect(w.text()).toContain("Saved");
    // The current value keeps its label even when it can no longer be chosen.
    await w.setProps({ sections: rows(0) } as never);
    expect(picker.props("options")).toContainEqual({ label: "Never", value: "0" });
    // With nothing left to choose the picker is off; it never falls back to its own list.
    await w.setProps({ sections: rows(60, options.map(option => ({ ...option, disabled: true }))) } as never);
    expect(picker.props("disabled")).toBe(true);
    expect(picker.props("options")).toHaveLength(3);
  });

  it("names a control after its row and describes it with the help and locked note", () => {
    const w = panel({ activeSection: "tools" });
    const locked = w.find('[role="switch"][aria-label="Inline previews"]');
    expect(locked.attributes("disabled")).toBeDefined();
    const text = locked.attributes("aria-describedby")!.split(" ").map(id => document.getElementById(id)!.textContent);
    expect(text).toEqual(["Render files.", "Required for files"]);
    expect(button(w, "Manage Allowed hosts").text()).toBe("Manage");
  });

  it("dims and disables a dependant row while any row above it is off, and ends a loop of parents", async () => {
    const w = panel({ activeSection: "tools" });
    const off = () => w.findAll(".j3-settings-panel-row--off .j3-settings-panel-row-title").map(node => node.text());
    expect(off()).toEqual([]);
    expect(w.findAll(".j3-settings-panel-row--child")).toHaveLength(2);
    await w.setProps({ sections: swap("files", false) });
    expect(off()).toEqual(["Fetch rates", "Allowed hosts"]);
    expect(button(w, "Manage Allowed hosts").attributes("disabled")).toBeDefined();
    await w.setProps({ sections: [{ id: "x", label: "X", rows: [{ id: "a", title: "A", parent: "b" }, { id: "b", title: "B", parent: "a" }] }] });
    expect(titles(w)).toEqual(["A", "B"]);
    expect(off()).toEqual([]);
  });

  it("emits action with the row, and with the command of an entry's menu", async () => {
    const w = panel({ activeSection: "tools" });
    await button(w, "Manage Allowed hosts").trigger("click");
    expect(w.emitted("action")![0]).toEqual([SECTIONS[1]!.rows![3]]);
    await nav(w, "Extensions").trigger("click");
    // jsdom has no popover, so the menu's own journey is in the browser spec.
    const menu = w.findAllComponents({ name: "J3Menu" })[0]!;
    expect(menu.props("label")).toBe("Actions for Receipt helper");
    menu.vm.$emit("select", { label: "Disable", value: "Disable" });
    expect(w.emitted("action")![1]).toEqual([{ ...SECTIONS[2]!.rows![1], action: "Disable" }]);
  });

  it("filters and sorts a list section, says when nothing matches, and starts afresh in another section", async () => {
    const w = panel({ activeSection: "extensions" });
    expect(titles(w)).toEqual(["Receipt helper", "Statement bridge"]);
    expect(w.find(".j3-settings-panel-meta").text()).toBe("Beta · Worker · Paused");
    expect(w.find(".j3-disclosure").text()).toContain("Included: A, B, C and 1 more");
    await button(w, "Sort Z to A").trigger("click");
    expect(titles(w)).toEqual(["Statement bridge", "Receipt helper"]);
    await w.findAll('.j3-settings-panel-filter [role="radio"]').find(node => node.text() === "Skills")!.trigger("click");
    expect(titles(w)).toEqual(["Receipt helper"]);
    await w.find(".j3-settings-panel-filter input").setValue("zzz");
    expect(w.find(".j3-empty-state").text()).toContain("No matching extensions");
    await nav(w, "Tools").trigger("click");
    await nav(w, "Extensions").trigger("click");
    expect(titles(w)).toEqual(["Statement bridge", "Receipt helper"]);
  });

  it("searches every section, marks the match and says when nothing matches", async () => {
    const w = panel();
    await search(w, "LOCAL");
    expect(w.find("h3").text()).toBe("Results for “LOCAL”");
    expect(titles(w)).toEqual(["Edit files", "Spoken language", "Statement bridge"]);
    expect(w.findAll(".j3-settings-panel-hit").map(node => node.text())).toEqual(["Tools", "Tools", "Extensions"]);
    expect(w.find("mark").text()).toBe("Local");
    expect(w.find('[aria-current="page"]').exists()).toBe(false);
    expect(w.find(".j3-settings-panel-live").text()).toBe("3 settings found");
    await search(w, "extensions");
    expect(titles(w)).toEqual(["Statement bridge", "Receipt helper"]);
    await search(w, "zzz");
    expect(w.find(".j3-empty-state").text()).toContain("No matching settings");
    expect(w.find(".j3-empty-state").text()).toContain("Try a different keyword.");
    await nav(w, "Tools").trigger("click");
    expect((w.find(".j3-settings-panel-nav input").element as HTMLInputElement).value).toBe("");
    expect(w.find("h3").text()).toBe("Tools");
  });

  it("links a safe footer destination and draws a refused one as text", async () => {
    const w = panel({ footerLink: { label: "API keys", href: "#keys", external: true } });
    const link = w.find("a.j3-settings-panel-foot--link");
    expect(link.attributes()).toMatchObject({ href: "#keys", target: "_blank", rel: "noopener noreferrer" });
    expect(link.text()).toContain("(opens in a new tab)");
    for (const href of ["javascript:alert(1)", "//host.example", undefined]) {
      await w.setProps({ footerLink: { label: "API keys", href } });
      expect(w.find(".j3-settings-panel-nav a").exists()).toBe(false);
      expect(w.find(".j3-settings-panel-foot").text()).toBe("API keys");
    }
  });

  it("lets the control slot replace the built-in control", () => {
    const w = panel({ activeSection: "tools" }, { control: ({ item }: { item: { id: string } }) => h("i", { class: "own" }, item.id) });
    expect(w.findAll(".own").map(node => node.text())).toEqual(["previews", "files", "rates", "hosts", "language"]);
    expect(w.find('[role="switch"]').exists()).toBe(false);
  });
});

describe("J3SettingsPanel unsaved changes", () => {
  it("shows no bar while clean and the count, Reset and Save changes while dirty", async () => {
    const w = panel({ unsaved: 0 });
    expect(w.text()).not.toContain("unsaved");
    expect(button(w, "Save changes")).toBeUndefined();
    await w.setProps({ unsaved: 1 });
    expect(w.find(".j3-settings-panel-count").text()).toBe("1 unsaved change");
    await w.setProps({ unsaved: 2 });
    expect(w.find('.j3-settings-panel-count[role="status"]').text()).toBe("2 unsaved changes");
    await button(w, "Reset").trigger("click");
    await button(w, "Save changes").trigger("click");
    expect(w.emitted("reset")).toHaveLength(1);
    expect(w.emitted("save")).toHaveLength(1);
    expect(w.find(".j3-settings-panel-count").text()).toBe("2 unsaved changes");
  });

  it("keeps the bar in another section and in search", async () => {
    const w = panel({ unsaved: 2 });
    await nav(w, "Tools").trigger("click");
    expect(w.find(".j3-settings-panel-count").text()).toBe("2 unsaved changes");
    await search(w, "zzz");
    expect(w.find(".j3-settings-panel-count").text()).toBe("2 unsaved changes");
  });

  it("makes the browser ask before leaving only while changes are unsaved", async () => {
    const w = panel({ unsaved: 1 });
    expect(leaving()).toBe(true);
    await w.setProps({ unsaved: 0 });
    expect(leaving()).toBe(false);
    await w.setProps({ unsaved: 3 });
    expect(leaving()).toBe(true);
    w.unmount();
    wrapper = undefined;
    expect(leaving()).toBe(false);
  });

  it("says Saved after Save changes once the count is 0, never after Reset, and keeps focus in the panel", async () => {
    vi.useFakeTimers();
    const w = panel({ unsaved: 1 });
    (button(w, "Reset").element as HTMLElement).focus();
    await button(w, "Reset").trigger("click");
    await w.setProps({ unsaved: 0 });
    await nextTick();
    expect(w.find(".j3-settings-panel-saved").exists()).toBe(false);
    expect(document.activeElement).toBe(w.element);
    await w.setProps({ unsaved: 1 });
    await button(w, "Save changes").trigger("click");
    expect(w.find(".j3-settings-panel-saved").exists()).toBe(false);
    await w.setProps({ unsaved: 0 });
    expect(w.find(".j3-settings-panel-saved").text()).toContain("Saved");
    await vi.advanceTimersByTimeAsync(1600);
    expect(w.find(".j3-settings-panel-saved").exists()).toBe(false);
  });

  it("leaves focus alone when the bar goes while focus is elsewhere", async () => {
    const w = panel({ unsaved: 1 });
    const input = w.find(".j3-settings-panel-nav input").element as HTMLElement;
    input.focus();
    await w.setProps({ unsaved: 0 });
    await nextTick();
    expect(document.activeElement).toBe(input);
  });

  it("with changes applied at once, says Saved only when the caller has taken the value", async () => {
    vi.useFakeTimers();
    const w = panel({ activeSection: "tools" });
    await w.find('[role="switch"][aria-label="Edit files"]').trigger("click");
    await nextTick();
    expect(w.find(".j3-settings-panel-saved").exists()).toBe(false);
    await w.setProps({ sections: swap("files", false) });
    await nextTick();
    expect(w.find(".j3-settings-panel-saved").exists()).toBe(true);
    await vi.advanceTimersByTimeAsync(1600);
    expect(w.find(".j3-settings-panel-saved").exists()).toBe(false);
  });

  it.each([Number.NaN, -2, Number.POSITIVE_INFINITY])("treats a count of %s as clean", unsaved => {
    expect(panel({ unsaved }).find(".j3-settings-panel-bar").exists()).toBe(false);
    expect(leaving()).toBe(false);
  });
});

describe("J3SettingsPanel simple form, untyped input and server rendering", () => {
  it("draws items as rows with the control slot, or the default slot in their place", () => {
    const items = [{ label: "Smart gaps", help: "Collapse outer gaps." }];
    const w = panel({ sections: undefined, title: "Window", items }, { control: ({ item }: { item: { label: string } }) => h(J3Switch, { label: item.label }) });
    expect(w.classes()).toContain("j3-panel");
    expect(w.attributes("data-j3-cmp")).toBe("J3SettingsPanel");
    expect(w.find("h2").text()).toBe("Window");
    expect(w.find(".j3-list-row").text()).toContain("Collapse outer gaps.");
    expect(w.find('[role="switch"]').text()).toBe("Smart gaps");
    w.unmount();
    expect(panel({ sections: [], items, unsaved: 2 }, { default: () => "Own content" }).text()).toBe("Own content2 unsaved changesResetSave changes");
  });

  it.each([
    {}, { sections: null, items: null }, { sections: "x", items: 3 }, { sections: [null, 1, {}] }, { sections: [{ id: "a", label: "A", rows: "x" }] },
    { sections: [{ id: "a", label: "A", rows: [null, {}, { control: "select" }, { control: "segmented", options: "x" }, { control: "duration", options: "x" }, { control: "nope" }] }] },
    { sections: [{ id: "a", variant: "list", rows: [{}] }] }, { sections: SECTIONS, footerLink: "x", unsaved: "2" },
  ])("does not throw for untyped props %#", props => {
    expect(() => mount(J3SettingsPanel as never, { props: props as never }).unmount()).not.toThrow();
  });

  it("renders on the server without a window, in every state", async () => {
    const render = (props: J3SettingsPanelProps) => renderToString(createSSRApp({ render: () => h(J3SettingsPanel, props) }).use(UI));
    const html = await render({ sections: SECTIONS, activeSection: "tools", unsaved: 2, footerLink: { label: "API keys", href: "#keys" } });
    expect(html).toContain('data-j3-cmp="J3SettingsPanel"');
    expect(html).toContain("unsaved");
    expect(html).toContain("Allowed hosts");
    expect(await render({ sections: SECTIONS, activeSection: "extensions" })).toContain("Receipt helper");
    expect(await render({ title: "Window", items: [{ label: "Smart gaps" }], unsaved: 0 })).toContain("Smart gaps");
    expect(console.warn).not.toHaveBeenCalled();
  });
});
