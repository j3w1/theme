import { mount } from "@vue/test-utils";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import UI, { J3Menu, J3Provider, type J3MenuEntry, type J3MenuItem } from "../src/index";
import { isMenuDivider, normalizeMenuItem } from "../src/metadata/menu";
import { isExternalUrl, linkAttrs, safeUrl } from "../src/primitives/url";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rect = (top: number, left: number, height = 24, width = 80) => ({ top, left, height, width, bottom: top + height, right: left + width });

const SAMPLE: J3MenuEntry[] = [
  { label: "New file", value: "new", icon: "plus", keys: ["N"] },
  { label: "Duplicate", value: "dup", icon: "copy", keys: ["D"] },
  { label: "Export as", value: "export", submenu: true },
  { divider: true },
  { label: "Archive (locked)", value: "archive", disabled: true },
  { label: "Delete", value: "delete", icon: "trash", danger: true },
];

let openPopovers: Set<Element>;

beforeEach(() => {
  openPopovers = new Set();
  vi.spyOn(HTMLElement.prototype, "matches").mockImplementation(function (this: HTMLElement, selector: string) {
    if (selector === ":popover-open") return openPopovers.has(this);
    return Element.prototype.matches.call(this, selector);
  });
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) { openPopovers.add(this); },
    hidePopover(this: HTMLElement) { openPopovers.delete(this); },
  });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const r = this.classList.contains("j3-popover-panel") ? rect(0, 0, 120, 160) : rect(200, 300);
    return { ...r, x: r.left, y: r.top, toJSON() {} } as DOMRect;
  });
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("safeUrl and linkAttrs", () => {
  it("allows http(s), mailto, anchors, queries and relative paths, and refuses unsafe schemes", () => {
    expect(safeUrl("https://example.com/docs")).toBe("https://example.com/docs");
    expect(safeUrl("http://example.com")).toBe("http://example.com");
    expect(safeUrl("mailto:team@example.com")).toBe("mailto:team@example.com");
    expect(safeUrl("#section")).toBe("#section");
    expect(safeUrl("?tab=1")).toBe("?tab=1");
    expect(safeUrl("/components/j3menu/")).toBe("/components/j3menu/");
    expect(safeUrl("./relative")).toBe("./relative");
    expect(safeUrl("../up")).toBe("../up");
    expect(safeUrl("guide.md")).toBe("guide.md");
    for (const bad of [
      "", "   ", "javascript:alert(1)", " javascript:alert(1)", "JAVASCRIPT:void(0)",
      "data:text/html,<script>", "vbscript:msgbox(1)", "file:///etc/passwd", "tel:123",
      "blob:https://example.com/1", "//evil.example/a", "\\\\evil.example\\a", "mailto:",
      "https://example.com/\nnewline", null, undefined, {},
    ]) {
      expect(safeUrl(bad)).toBeNull();
    }
    expect(isExternalUrl("https://example.com")).toBe(true);
    expect(isExternalUrl("/internal")).toBe(false);
    expect(linkAttrs("https://example.com")).toEqual({ href: "https://example.com", target: "_blank", rel: "noopener noreferrer" });
    expect(linkAttrs("/internal")).toEqual({ href: "/internal" });
    expect(linkAttrs("javascript:alert(1)")).toBeNull();
  });
});

describe("J3Menu metadata helpers", () => {
  it("normalizes string entries, default values, and dividers", () => {
    expect(isMenuDivider("-")).toBe(true);
    expect(isMenuDivider({ divider: true })).toBe(true);
    expect(isMenuDivider("Action")).toBe(false);
    expect(normalizeMenuItem("Settings")).toEqual({ label: "Settings", value: "Settings" });
    expect(normalizeMenuItem({ label: "Rename" })).toEqual({ label: "Rename", value: "Rename" });
    expect(normalizeMenuItem({ label: "Rename", value: "r1", icon: "edit" })).toEqual({ label: "Rename", value: "r1", icon: "edit" });
  });
});

describe("J3Menu", () => {
  it("renders a J3Button trigger with menu ARIA attributes and opens a role=menu list", async () => {
    const wrapper = mount(J3Menu, {
      props: { label: "File", items: SAMPLE },
      attachTo: document.body,
    });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3Menu");
    expect(wrapper.attributes("data-j3-selectable")).toBe("false");
    const trigger = wrapper.find("button.j3-button");
    expect(trigger.exists()).toBe(true);
    expect(trigger.attributes("aria-haspopup")).toBe("menu");
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(trigger.attributes("aria-controls")).toBeUndefined();
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    await trigger.trigger("click");
    expect(trigger.attributes("aria-expanded")).toBe("true");
    const menu = wrapper.find('[role="menu"]');
    expect(menu.exists()).toBe(true);
    expect(menu.attributes("aria-label")).toBe("File");
    expect(trigger.attributes("aria-controls")).toBe(menu.attributes("id"));

    const items = menu.findAll('[role="menuitem"]');
    expect(items).toHaveLength(5);
    expect(menu.findAll('[role="separator"]')).toHaveLength(1);
    expect(items[0].attributes("tabindex")).toBe("0");
    expect(items[1].attributes("tabindex")).toBe("-1");
    expect(items[2].attributes("aria-haspopup")).toBe("menu");
    expect(items[2].find(".j3-menu-submenu").exists()).toBe(true);
    expect(items[3].attributes("disabled")).toBe("");
    expect(items[3].attributes("aria-disabled")).toBe("true");
    expect(items[3].attributes("tabindex")).toBe("-1");
    expect(items[4].classes()).toContain("j3-menu-item--danger");
    expect(items[0].find(".j3-menu-keys .j3-kbd").text()).toBe("N");
    expect(items[0].find(".j3-menu-icon [data-j3-cmp='J3Icon']").exists()).toBe(true);
    wrapper.unmount();
  });

  it("never reserves an empty leading icon slot when no item has an icon or check (field.pickers)", async () => {
    const wrapper = mount(J3Menu, {
      props: { label: "More", items: ["Activity", "-", "Settings"], open: true },
      attachTo: document.body,
    });
    expect(wrapper.find(".j3-menu-icon").exists()).toBe(false);
    expect(wrapper.findAll('[role="separator"]')).toHaveLength(1);
    wrapper.unmount();
  });

  it("emits select and closes on enabled click, and ignores disabled click", async () => {
    const wrapper = mount(J3Menu, {
      props: { label: "File", items: SAMPLE },
      attachTo: document.body,
    });
    await wrapper.find("button.j3-button").trigger("click");
    const items = wrapper.findAll('[role="menuitem"]');

    await items[3].trigger("click");
    expect(wrapper.emitted("select")).toBeUndefined();
    expect(wrapper.find('[role="menu"]').exists()).toBe(true);

    await items[1].trigger("click");
    expect(wrapper.emitted("select")?.[0]?.[0]).toMatchObject({ label: "Duplicate", value: "dup" });
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it("supports safe href links, external rel/target, and refuses unsafe href schemes", async () => {
    const items: J3MenuItem[] = [
      { label: "Docs", href: "/components/j3menu/" },
      { label: "External", href: "https://example.com" },
      { label: "Unsafe", href: "javascript:alert(1)" },
      { label: "Disabled link", href: "/locked", disabled: true },
    ];
    const wrapper = mount(J3Menu, { props: { label: "Links", items, open: true }, attachTo: document.body });
    const rows = wrapper.findAll('[role="menuitem"]');
    expect(rows[0].element.tagName).toBe("A");
    expect(rows[0].attributes("href")).toBe("/components/j3menu/");
    expect(rows[0].attributes("target")).toBeUndefined();
    expect(rows[1].element.tagName).toBe("A");
    expect(rows[1].attributes("target")).toBe("_blank");
    expect(rows[1].attributes("rel")).toBe("noopener noreferrer");
    expect(rows[2].element.tagName).toBe("BUTTON");
    expect(rows[2].attributes("href")).toBeUndefined();
    expect(rows[3].element.tagName).toBe("BUTTON");
    expect(rows[3].attributes("disabled")).toBe("");
    expect(rows[3].attributes("aria-disabled")).toBe("true");
    wrapper.unmount();
  });

  it("handles ArrowDown, ArrowUp, Home, End, wrapping, and skips disabled items", async () => {
    const wrapper = mount(J3Menu, {
      props: { label: "File", items: SAMPLE },
      attachTo: document.body,
    });
    const trigger = wrapper.find("button.j3-button");
    await trigger.trigger("keydown", { key: "ArrowDown" });
    expect(wrapper.find('[role="menu"]').exists()).toBe(true);
    let items = wrapper.findAll('[role="menuitem"]');
    expect(items[0].attributes("tabindex")).toBe("0");

    await items[0].trigger("keydown", { key: "ArrowDown" });
    items = wrapper.findAll('[role="menuitem"]');
    expect(items[1].attributes("tabindex")).toBe("0");

    // End jumps to the last enabled item (Delete, index 4)
    await items[1].trigger("keydown", { key: "End" });
    items = wrapper.findAll('[role="menuitem"]');
    expect(items[4].attributes("tabindex")).toBe("0");

    // ArrowDown wraps back to index 0 (skipping disabled index 3)
    await items[4].trigger("keydown", { key: "ArrowDown" });
    items = wrapper.findAll('[role="menuitem"]');
    expect(items[0].attributes("tabindex")).toBe("0");

    // ArrowUp wraps to index 4 (Delete), skipping disabled index 3
    await items[0].trigger("keydown", { key: "ArrowUp" });
    items = wrapper.findAll('[role="menuitem"]');
    expect(items[4].attributes("tabindex")).toBe("0");

    // ArrowUp from index 4 jumps over disabled index 3 to index 2 (Export as)
    await items[4].trigger("keydown", { key: "ArrowUp" });
    items = wrapper.findAll('[role="menuitem"]');
    expect(items[2].attributes("tabindex")).toBe("0");

    // Home jumps to index 0
    await items[2].trigger("keydown", { key: "Home" });
    items = wrapper.findAll('[role="menuitem"]');
    expect(items[0].attributes("tabindex")).toBe("0");
    wrapper.unmount();
  });

  it("opens on ArrowUp with the last enabled item active", async () => {
    const wrapper = mount(J3Menu, {
      props: { label: "File", items: SAMPLE },
      attachTo: document.body,
    });
    await wrapper.find("button.j3-button").trigger("keydown", { key: "ArrowUp" });
    const items = wrapper.findAll('[role="menuitem"]');
    expect(items[4].attributes("tabindex")).toBe("0");
    wrapper.unmount();
  });

  it("supports a custom default trigger slot, item slot, checked items, counts, and disabled prop", async () => {
    const wrapper = mount(J3Provider, {
      props: { locale: "en-US" },
      slots: {
        default: () => h(J3Menu, {
          label: "Overflow",
          items: [
            { label: "Compact", value: "compact", checked: true, count: 1200 },
            { label: "Standard", value: "std" },
          ],
        }, {
          default: ({ toggle, open, controls }: { toggle: () => void; open: boolean; controls: string | undefined }) =>
            h("button", { type: "button", class: "custom-trigger", "aria-haspopup": "menu", "aria-expanded": String(open), "aria-controls": controls, onClick: toggle }, "More"),
          item: ({ item }: { item: J3MenuItem }) => h("span", { class: "custom-item" }, item.label.toUpperCase()),
        }),
      },
      attachTo: document.body,
    });
    const custom = wrapper.find("button.custom-trigger");
    expect(custom.exists()).toBe(true);
    expect(custom.attributes("aria-expanded")).toBe("false");
    await custom.trigger("click");
    expect(custom.attributes("aria-expanded")).toBe("true");
    const first = wrapper.findAll('[role="menuitem"]')[0];
    expect(first.attributes("data-current")).toBe("true");
    expect(first.find(".j3-menu-icon [data-j3-cmp='J3Icon']").exists()).toBe(true);
    expect(first.find(".custom-item").text()).toBe("COMPACT");
    expect(first.find(".j3-menu-count").text()).toBe("1,200");
    wrapper.unmount();
  });

  it("closes when disabled becomes true and stays closed while disabled", async () => {
    const wrapper = mount(J3Menu, {
      props: { label: "Actions", items: ["Rename"], disabled: false },
      attachTo: document.body,
    });
    await wrapper.find("button.j3-button").trigger("click");
    expect(wrapper.find('[role="menu"]').exists()).toBe(true);
    await wrapper.setProps({ disabled: true });
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
    await wrapper.find("button.j3-button").trigger("click");
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it("warns in dev mode when default trigger has no label", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const wrapper = mount(J3Menu, { props: { items: ["One"] }, attachTo: document.body });
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("J3Menu: the default trigger needs a label"));
    wrapper.unmount();
  });

  it("keeps the menu open when focus blurs with null relatedTarget (e.g. clicking a disabled item or scrollbar) and skips non-finite counts", async () => {
    const wrapper = mount(J3Menu, {
      props: {
        label: "Actions",
        items: [
          { label: "Rename", value: "rename", count: Number.NaN },
          { label: "Archive", value: "archive", disabled: true, count: Number.POSITIVE_INFINITY },
        ],
      },
      attachTo: document.body,
    });
    await wrapper.find("button.j3-button").trigger("click");
    const menu = wrapper.find('[role="menu"]');
    expect(menu.exists()).toBe(true);
    expect(wrapper.find(".j3-menu-count").exists()).toBe(false);
    // Focusout with null relatedTarget without a prior Tab keydown (disabled item / divider / scrollbar click) keeps menu open.
    await menu.trigger("focusout", { relatedTarget: null });
    expect(wrapper.find('[role="menu"]').exists()).toBe(true);
    // Tab keydown followed by focusout closes the menu.
    await wrapper.findAll('[role="menuitem"]')[0].trigger("keydown", { key: "Tab" });
    await menu.trigger("focusout", { relatedTarget: null });
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it("renders cleanly on the server (SSR) and uses D-061 rem products and --v5-size-hair", async () => {
    const html = await renderToString(createSSRApp(() => h(J3Provider, null, () => h(J3Menu, { label: "File", items: SAMPLE }))).use(UI));
    expect(html).toContain('data-j3-cmp="J3Menu"');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('role="menu"');

    const css = readFileSync(path.join(pkgRoot, "src/styles/index.css"), "utf8");
    const start = css.indexOf("/* J3Menu:");
    const end = css.indexOf("/* C3 components", start);
    const block = end > start ? css.slice(start, end) : css.slice(start);
    expect(block).toContain("calc(1.230769rem * 0.8125)");
    expect(block).toContain("calc(1.076923rem * 0.8125)");
    expect(block).toContain("var(--v5-size-hair)");
    expect(block).not.toMatch(/font-size:\s*\d+px/);
    expect(block).not.toMatch(/line-height:\s*\d+px/);
  });
});
