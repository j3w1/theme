import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, provide, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import postcss from "postcss";
import UI, { J3Menu, J3Popover, J3Provider, type J3MenuEntry, type J3MenuItem } from "../src/index";
import { isMenuDivider, normalizeMenuItem } from "../src/metadata/menu";
import { isExternal as isExternalUrl, linkAttrs, safeUrl } from "../src/primitives/url";
import { popupPlacementAnchorKey } from "../src/primitives/popup";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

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
    expect(linkAttrs("https://example.com")).toEqual({ href: "https://example.com", external: true });
    expect(linkAttrs("/internal")).toEqual({ href: "/internal", external: false });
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

  it("draws the arrow and says that a row opens a new tab, only on external links (#795)", async () => {
    const items: J3MenuItem[] = [
      { label: "Docs", href: "https://example.com/docs", count: 3, keys: ["D"] },
      { label: "Docs here", href: "/docs" },
      { label: "Docs refused", href: "javascript:alert(1)" },
      { label: "Docs locked", href: "https://example.com/locked", disabled: true },
    ];
    const said = " (opens in a new tab)";
    const wrapper = mount(J3Menu, { props: { label: "Links", items, open: true, searchable: true }, attachTo: document.body });
    const rows = () => wrapper.findAll('[role="menuitem"]');
    expect(rows().map(row => row.findAll("svg.j3-menu-out").length)).toEqual([1, 0, 0, 0]);
    expect(rows().map(row => row.findAll(".j3-menu-sr").length)).toEqual([1, 0, 0, 0]);
    expect(rows()[0].get(".j3-menu-out").attributes("aria-hidden")).toBe("true");
    expect(rows()[0].get(".j3-menu-sr").element.textContent).toBe(said);
    expect([...rows()[0].element.children].map(el => el.classList[0])).toEqual([
      "j3-menu-label", "j3-menu-out", "j3-menu-sr", "j3-menu-count", "j3-menu-keys",
    ]);

    await wrapper.get("input").setValue("docs");
    expect(rows().map(row => row.attributes("aria-label"))).toEqual([`Docs${said}`, "Docs here", "Docs refused", "Docs locked"]);
    expect(rows().map(row => row.findAll("svg.j3-menu-out").length)).toEqual([1, 0, 0, 0]);
    wrapper.unmount();

    const slotted = mount(J3Menu, {
      props: { label: "Links", items, open: true },
      slots: { item: ({ item }: { item: J3MenuItem }) => h("b", item.label) },
      attachTo: document.body,
    });
    const first = slotted.findAll('[role="menuitem"]')[0];
    expect(first.get(".j3-menu-label").element.innerHTML).toContain("<b>Docs</b>");
    expect(first.findAll("svg.j3-menu-out")).toHaveLength(1);
    expect(first.get(".j3-menu-sr").element.textContent).toBe(said);
    expect(slotted.findAll(".j3-menu-sr")).toHaveLength(1);
    slotted.unmount();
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

    const block = readFileSync(path.join(pkgRoot, "src/styles/components/j3menu.css"), "utf8");
    expect(block).toContain("calc(1.230769rem * 0.8125)");
    expect(block).toContain("calc(1.076923rem * 0.8125)");
    expect(block).toContain("var(--v5-size-hair)");
    expect(block).not.toMatch(/font-size:\s*\d+px/);
    expect(block).not.toMatch(/line-height:\s*\d+px/);
  });

  it("finding 1: reorders duplicate values, literal hash values, and divider-1 without duplicate keys or stale rows", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const firstShared: J3MenuItem = { label: "First shared", value: "shared" };
    const secondShared: J3MenuItem = { label: "Second shared", value: "shared" };
    const literalHash: J3MenuItem = { label: "Literal hash", value: "shared#1" };
    const last: J3MenuItem = { label: "Last", value: "last" };
    const wrapper = mount(J3Menu, {
      props: { label: "Actions", open: true, items: [firstShared, secondShared, literalHash, last] },
      attachTo: document.body,
    });
    expect(wrapper.findAll('[role="menuitem"]').map(row => row.text())).toEqual([
      "First shared", "Second shared", "Literal hash", "Last",
    ]);

    await wrapper.setProps({ items: [last, secondShared, literalHash, firstShared] });
    await nextTick();
    expect(wrapper.findAll('[role="menuitem"]').map(row => row.text())).toEqual([
      "Last", "Second shared", "Literal hash", "First shared",
    ]);
    const duplicateWarnings = warnSpy.mock.calls.filter(args => args.some(arg => String(arg).includes("Duplicate keys")));
    expect(duplicateWarnings).toEqual([]);

    const dividerLike: J3MenuItem = { label: "Action", value: "divider-1" };
    await wrapper.setProps({ items: [dividerLike, { divider: true }] });
    await nextTick();
    await wrapper.setProps({ items: [{ divider: true }, dividerLike] });
    await nextTick();
    expect(wrapper.findAll('[role="menuitem"]').map(row => row.text())).toEqual(["Action"]);
    expect(wrapper.findAll('[role="separator"]')).toHaveLength(1);
    const dividerWarnings = warnSpy.mock.calls.filter(args => args.some(arg => String(arg).includes("Duplicate keys")));
    expect(dividerWarnings).toEqual([]);
    wrapper.unmount();
  });

  it("finding 2: preserves roving focus when entries change, tracks direct focus, and restores trigger focus on Escape after disabled-row blur", async () => {
    const wrapper = mount(J3Menu, {
      props: { label: "Actions", items: ["One", "Two", "Three"] },
      attachTo: document.body,
    });
    const trigger = wrapper.find("button.j3-button");
    await trigger.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    let items = wrapper.findAll('[role="menuitem"]');
    await items[0].trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    items = wrapper.findAll('[role="menuitem"]');
    expect(document.activeElement).toBe(items[1].element);
    expect(items[1].attributes("tabindex")).toBe("0");

    // Removing focused row Two transfers actual focus to Three so arrows keep working.
    await wrapper.setProps({ items: ["One", "Three", "Four"] });
    await nextTick();
    items = wrapper.findAll('[role="menuitem"]');
    expect(wrapper.find('[role="menu"]').exists()).toBe(true);
    expect(items[1].attributes("tabindex")).toBe("0");
    expect(document.activeElement).toBe(items[1].element);

    await items[1].trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    items = wrapper.findAll('[role="menuitem"]');
    expect(document.activeElement).toBe(items[2].element);
    expect(items[2].attributes("tabindex")).toBe("0");

    // Directly focusing One syncs tabindex=0 to One and -1 to Four; disabling One transfers focus to Three.
    (items[0].element as HTMLElement).focus();
    await nextTick();
    expect(items[0].attributes("tabindex")).toBe("0");
    expect(items[2].attributes("tabindex")).toBe("-1");

    await wrapper.setProps({ items: [{ label: "One", disabled: true }, "Three", "Four"] });
    await nextTick();
    items = wrapper.findAll('[role="menuitem"]');
    expect(items[1].attributes("tabindex")).toBe("0");
    expect(document.activeElement).toBe(items[1].element);

    // After null-relatedTarget blur (disabled-row click), menu stays open and Escape restores focus to trigger.
    (items[1].element as HTMLElement).blur();
    await nextTick();
    expect(wrapper.find('[role="menu"]').exists()).toBe(true);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    expect(document.activeElement).toBe(trigger.element);
    wrapper.unmount();
  });

  it("finding 3: ArrowUp reveals clipped opening target in scroll viewport and keeps a single sequential tab stop", async () => {
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (this: HTMLElement) {
      return this.classList.contains("j3-scroll-area-viewport") ? 240 : 0;
    });
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(function (this: HTMLElement) {
      return this.classList.contains("j3-scroll-area-viewport") ? 480 : 0;
    });
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
      return this.classList.contains("j3-menu-item") ? 24 : 0;
    });
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (this: HTMLElement) {
      if (!this.classList.contains("j3-menu-item") || !this.parentElement) return 0;
      return Array.from(this.parentElement.children).indexOf(this) * 24;
    });

    const longItems: J3MenuEntry[] = Array.from({ length: 20 }, (_, i) => ({
      label: `Command ${i + 1}`,
      value: `cmd-${i + 1}`,
    }));
    const wrapper = mount(J3Menu, {
      props: { label: "Long", items: longItems },
      attachTo: document.body,
    });
    await wrapper.find("button.j3-button").trigger("keydown", { key: "ArrowUp" });
    await nextTick();

    const items = wrapper.findAll('[role="menuitem"]');
    const viewport = wrapper.find(".j3-scroll-area-viewport").element as HTMLElement;
    expect(document.activeElement).toBe(items[19].element);
    expect(viewport.scrollTop).toBeGreaterThanOrEqual(240);
    // Viewport must not add a second tab stop alongside the active menuitem.
    expect(viewport.getAttribute("tabindex")).not.toBe("0");
    expect(wrapper.findAll('.j3-popover-panel [tabindex="0"]')).toHaveLength(1);
    wrapper.unmount();
  });

  it("finding 4: supports v1.38 ArrowRight and ArrowLeft keyboard bindings with wrapping", async () => {
    const wrapper = mount(J3Menu, {
      props: { label: "Actions", items: ["One", "Two", "Three"] },
      attachTo: document.body,
    });
    await wrapper.find("button.j3-button").trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    let items = wrapper.findAll('[role="menuitem"]');
    expect(document.activeElement).toBe(items[0].element);

    const rightEv = new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true });
    items[0].element.dispatchEvent(rightEv);
    await nextTick();
    items = wrapper.findAll('[role="menuitem"]');
    expect(rightEv.defaultPrevented).toBe(true);
    expect(items[1].attributes("tabindex")).toBe("0");
    expect(document.activeElement).toBe(items[1].element);

    await items[1].trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    items = wrapper.findAll('[role="menuitem"]');
    expect(items[2].attributes("tabindex")).toBe("0");
    expect(document.activeElement).toBe(items[2].element);

    await items[2].trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    items = wrapper.findAll('[role="menuitem"]');
    expect(items[0].attributes("tabindex")).toBe("0");
    expect(document.activeElement).toBe(items[0].element);

    const leftEv = new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true });
    items[0].element.dispatchEvent(leftEv);
    await nextTick();
    items = wrapper.findAll('[role="menuitem"]');
    expect(leftEv.defaultPrevented).toBe(true);
    expect(items[2].attributes("tabindex")).toBe("0");
    expect(document.activeElement).toBe(items[2].element);
    wrapper.unmount();
  });

  it("finding 5: Tab closes empty and all-disabled menus when the Popover panel holds focus", async () => {
    for (const items of [[] as J3MenuEntry[], [{ label: "Locked", disabled: true }] as J3MenuEntry[]]) {
      const wrapper = mount({
        components: { J3Menu },
        setup: () => ({ items }),
        template: '<div><J3Menu label="Actions" :items="items" /><button type="button" class="after-btn">After</button></div>',
      }, { attachTo: document.body });

      const trigger = wrapper.find("button.j3-button");
      const after = wrapper.find("button.after-btn");
      await trigger.trigger("keydown", { key: "ArrowDown" });
      await nextTick();
      const panel = wrapper.find(".j3-popover-panel");
      expect(panel.exists()).toBe(true);
      expect(document.activeElement).toBe(panel.element);

      await panel.trigger("keydown", { key: "Tab" });
      (after.element as HTMLElement).focus();
      await panel.trigger("focusout", { relatedTarget: after.element });
      await nextTick();
      expect(wrapper.find(".j3-popover-panel").exists()).toBe(false);
      expect(document.activeElement).toBe(after.element);
      wrapper.unmount();
    }
  });

  it("finding 6: forwards effective selectable to the default trigger J3Button and menu-owned J3ScrollArea", async () => {
    const cases = [
      { providerSelectable: undefined, menuSelectable: undefined, expected: "false" },
      { providerSelectable: true, menuSelectable: false, expected: "false" },
      { providerSelectable: undefined, menuSelectable: false, expected: "false" },
      { providerSelectable: undefined, menuSelectable: true, expected: "true" },
      { providerSelectable: undefined, menuSelectable: "all" as const, expected: "all" },
      { providerSelectable: true, menuSelectable: undefined, expected: "true" },
    ];
    for (const c of cases) {
      const wrapper = mount(J3Provider, {
        props: c.providerSelectable !== undefined ? { selectable: c.providerSelectable } : {},
        slots: {
          default: () => h(J3Menu, {
            label: "Actions",
            items: ["One"],
            open: true,
            ...(c.menuSelectable !== undefined ? { selectable: c.menuSelectable } : {}),
          }),
        },
        attachTo: document.body,
      });
      await nextTick();
      expect(wrapper.find(".j3-menu").attributes("data-j3-selectable")).toBe(c.expected);
      expect(wrapper.find("button.j3-button").attributes("data-j3-selectable")).toBe(c.expected);
      expect(wrapper.find(".j3-popover-panel").attributes("data-j3-selectable")).toBe(c.expected);
      expect(wrapper.find(".j3-scroll-area").attributes("data-j3-selectable")).toBe(c.expected);
      wrapper.unmount();
    }
  });

  it("finding 7: menu panel and viewport CSS rules never match an independent J3Popover in the custom trigger slot", async () => {
    const wrapper = mount({
      components: { J3Menu, J3Popover },
      template: `
        <J3Menu label="Actions" :items="['One']" :open="true">
          <template #default="{ toggle, open, controls }">
            <button type="button" class="slot-actions" aria-haspopup="menu" :aria-expanded="String(open)" :aria-controls="controls" @click="toggle">Actions</button>
            <J3Popover label="Details" :open="true">
              <p>Independent details</p>
            </J3Popover>
          </template>
        </J3Menu>
      `,
    }, { attachTo: document.body, global: { stubs: { transition: false } } });
    await nextTick();

    const detailsPanel = wrapper.find('.j3-popover-panel[aria-label="Details"]').element as HTMLElement;
    const detailsViewport = detailsPanel.querySelector(".j3-scroll-area-viewport") as HTMLElement;
    const menuPanel = wrapper.find('.j3-popover-panel[aria-label="Actions"]').element as HTMLElement;
    const menuViewport = menuPanel.querySelector(".j3-scroll-area-viewport") as HTMLElement;

    const css = readFileSync(path.join(pkgRoot, "src/styles/components/j3menu.css"), "utf8");
    const root = postcss.parse(css);
    const panelSelectors: string[] = [];
    const viewportSelectors: string[] = [];
    root.walkRules((rule) => {
      for (const sel of rule.selectors) {
        if (sel.includes(".j3-popover-panel") && !sel.includes(".j3-scroll-area") && !sel.includes(":has(")) {
          panelSelectors.push(sel);
        }
        if (sel.includes(".j3-scroll-area-viewport") && !sel.includes(":has(")) {
          viewportSelectors.push(sel);
        }
      }
    });

    expect(panelSelectors.length).toBeGreaterThan(0);
    expect(viewportSelectors.length).toBeGreaterThan(0);
    for (const sel of panelSelectors) {
      expect(menuPanel.matches(sel), `menu panel should match ${sel}`).toBe(true);
      expect(detailsPanel.matches(sel), `Details panel must not match ${sel}`).toBe(false);
    }
    for (const sel of viewportSelectors) {
      expect(menuViewport.matches(sel), `menu viewport should match ${sel}`).toBe(true);
      expect(detailsViewport.matches(sel), `Details viewport must not match ${sel}`).toBe(false);
    }
    wrapper.unmount();
  });

  it("finding 8: shipped layered CSS preserves v1.38 caption font-size and D-061 line-height on count label over base small rules", async () => {
    const indexCss = readFileSync(path.join(pkgRoot, "src/styles/index.css"), "utf8");
    const tokensCss = readFileSync(path.join(pkgRoot, "../../exports/tokens.css"), "utf8");
    const menuCss = readFileSync(path.join(pkgRoot, "src/styles/components/j3menu.css"), "utf8");
    expect(indexCss).toContain("@layer j3.tokens, j3.base, j3.components;");
    expect(indexCss).toContain('@import "./components/j3menu.css";');

    let tokenCaption: string | undefined;
    postcss.parse(tokensCss).walkRules((rule) => {
      if (rule.parent?.type === "atrule" && rule.parent.name === "layer" && rule.parent.params === "j3.tokens") {
        rule.walkDecls("--v5-type-font-caption", (d) => { tokenCaption = d.value; });
      }
    });
    expect(tokenCaption).toBe("0.687500125rem");

    let countSelector: string | undefined;
    let countFontSize: string | undefined;
    let countLineHeight: string | undefined;
    let countLayer: string | undefined;
    postcss.parse(menuCss).walkRules((rule) => {
      if (rule.selector.includes(".j3-menu-count")) {
        countSelector = rule.selector;
        rule.walkDecls("font-size", (d) => { countFontSize = d.value; });
        rule.walkDecls("line-height", (d) => { countLineHeight = d.value; });
        if (rule.parent?.type === "atrule" && rule.parent.name === "layer") {
          countLayer = rule.parent.params;
        }
      }
    });
    expect(countLayer).toBe("j3.components");
    expect(countFontSize).toBe("var(--v5-type-font-caption)");
    expect(countLineHeight).toBe("calc(1.230769rem * 0.8125)");

    const wrapper = mount(J3Menu, {
      props: { label: "Actions", open: true, items: [{ label: "Compact", count: 1200 }] },
      attachTo: document.body,
    });
    const countEl = wrapper.find("small.j3-menu-count").element as HTMLElement;
    expect(countEl.matches(countSelector!)).toBe(true);
    wrapper.unmount();
  });

  it("advisory 9: initially controlled open=true focuses the checked item consistently with post-mount open", async () => {
    const wrapper = mount(J3Menu, {
      props: {
        label: "View",
        open: true,
        items: ["One", { label: "Two", checked: true }],
      },
      attachTo: document.body,
    });
    await nextTick();
    const items = wrapper.findAll('[role="menuitem"]');
    expect(items[0].attributes("tabindex")).toBe("-1");
    expect(items[1].attributes("tabindex")).toBe("0");
    expect(document.activeElement).toBe(items[1].element);
    wrapper.unmount();
  });

  it("a6 finding 3: preserves roving focus inside an open ShadowRoot when the focused item is removed", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const shadow = host.attachShadow({ mode: "open" });
    const mountEl = document.createElement("div");
    shadow.appendChild(mountEl);

    const wrapper = mount(J3Menu, {
      props: { label: "Actions", items: ["One", "Two", "Three"] },
      attachTo: mountEl,
    });
    const trigger = wrapper.find("button.j3-button");
    await trigger.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    let items = wrapper.findAll('[role="menuitem"]');
    expect(shadow.activeElement).toBe(items[0].element);

    await items[0].trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    items = wrapper.findAll('[role="menuitem"]');
    expect(shadow.activeElement).toBe(items[1].element);
    expect(items[1].attributes("tabindex")).toBe("0");

    // Removing focused row Two inside ShadowRoot must restore focus to Three (not fall to document.body).
    await wrapper.setProps({ items: ["One", "Three", "Four"] });
    await nextTick();
    items = wrapper.findAll('[role="menuitem"]');
    expect(wrapper.find('[role="menu"]').exists()).toBe(true);
    expect(items[1].text()).toBe("Three");
    expect(items[1].attributes("tabindex")).toBe("0");
    expect(shadow.activeElement).toBe(items[1].element);

    // ArrowDown continues from Three to Four.
    await items[1].trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    items = wrapper.findAll('[role="menuitem"]');
    expect(shadow.activeElement).toBe(items[2].element);
    expect(items[2].attributes("tabindex")).toBe("0");

    // Focus moved outside the shadow root must not be stolen back when items change.
    const outsideBtn = document.createElement("button");
    outsideBtn.type = "button";
    outsideBtn.textContent = "Outside";
    document.body.appendChild(outsideBtn);
    outsideBtn.focus();
    await nextTick();
    await wrapper.setProps({ items: ["One", "Four"] });
    await nextTick();
    expect(document.activeElement).toBe(outsideBtn);

    wrapper.unmount();
    outsideBtn.remove();
    host.remove();
  });

  it("a6 finding 4: scopes trigger arrow keys to the menu trigger so neighbouring controls in the custom trigger slot keep their keys", async () => {
    const wrapper = mount({
      components: { J3Menu, J3Popover },
      template: `
        <J3Menu label="Actions" :items="['One', 'Two']">
          <template #default="{ toggle, open, controls }">
            <button type="button" class="slot-actions" aria-haspopup="menu" :aria-expanded="String(open)" :aria-controls="controls" @click="toggle">Actions</button>
            <J3Popover label="Details">
              <p>Independent details</p>
            </J3Popover>
          </template>
        </J3Menu>
      `,
    }, { attachTo: document.body });
    await nextTick();

    const actionsBtn = wrapper.find("button.slot-actions").element as HTMLElement;
    const detailsBtn = wrapper.findAll("button").find(b => b.text().includes("Details"))!.element as HTMLElement;

    // Focusing independent closed J3Popover trigger Details and pressing ArrowDown / ArrowUp must not open Actions or preventDefault.
    detailsBtn.focus();
    const downEv = new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true });
    detailsBtn.dispatchEvent(downEv);
    await nextTick();
    expect(downEv.defaultPrevented).toBe(false);
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    expect(document.activeElement).toBe(detailsBtn);

    const upEv = new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true });
    detailsBtn.dispatchEvent(upEv);
    await nextTick();
    expect(upEv.defaultPrevented).toBe(false);
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    // Pressing ArrowDown on the actual Actions menu trigger still opens Actions and focuses One.
    actionsBtn.focus();
    const openEv = new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true });
    actionsBtn.dispatchEvent(openEv);
    await nextTick();
    expect(openEv.defaultPrevented).toBe(true);
    expect(wrapper.find('[role="menu"]').exists()).toBe(true);
    expect(document.activeElement).toBe(wrapper.find('[role="menuitem"]').element);
    wrapper.unmount();
  });

  it("a6 advisory 5: moves focus into the list when an empty open menu fills while the fallback panel holds focus", async () => {
    const wrapper = mount(J3Menu, {
      props: { label: "Actions", items: [] as J3MenuEntry[] },
      attachTo: document.body,
    });
    await wrapper.find("button.j3-button").trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    const panel = wrapper.find(".j3-popover-panel");
    expect(panel.exists()).toBe(true);
    expect(document.activeElement).toBe(panel.element);

    await wrapper.setProps({ items: ["One", "Two"] });
    await nextTick();
    const items = wrapper.findAll('[role="menuitem"]');
    expect(items[0].attributes("tabindex")).toBe("0");
    expect(document.activeElement).toBe(items[0].element);
    wrapper.unmount();
  });

  it("a6 advisory 7: focused danger menuitem keeps v5 danger ink in shipped CSS (matching v1.38 line 1762 > 3831)", () => {
    const menuCss = readFileSync(path.join(pkgRoot, "src/styles/components/j3menu.css"), "utf8");
    const root = postcss.parse(menuCss);
    let focusColorIndex = -1;
    let dangerFocusIndex = -1;
    let dangerFocusColor: string | undefined;
    let ruleIndex = 0;
    root.walkRules((rule) => {
      const idx = ruleIndex++;
      let ruleColor: string | undefined;
      rule.walkDecls("color", (d) => { ruleColor = d.value; });
      if (rule.selector.includes(".j3-menu-item:focus-visible") && ruleColor) {
        focusColorIndex = idx;
      }
      if (rule.selector.includes(".j3-menu-item--danger:focus-visible") && ruleColor) {
        dangerFocusIndex = idx;
        dangerFocusColor = ruleColor;
      }
    });
    expect(focusColorIndex).toBeGreaterThanOrEqual(0);
    expect(dangerFocusIndex).toBeGreaterThan(focusColorIndex);
    expect(dangerFocusColor).toBe("var(--color-v5-danger)");
  });

  it("A133/A145: J3Menu parity declares v138Open on example, drops the A55.3 exclusion, and compares the live touch example while excluding only static states", async () => {
    const parityHref = pathToFileURL(path.join(pkgRoot, "tests/parity/j3menu.mjs")).href;
    const paritySpec = ((await import(/* @vite-ignore */ parityHref)) as {
      default: {
        states: Record<string, { v138Open?: { trigger: string; selector?: string; whenHidden?: boolean } }>;
        allow: Array<{ id?: string; kind?: string; reason?: string; removalTrigger?: string | number; scope?: Record<string, unknown> }>;
      };
    }).default;
    expect(paritySpec.states.example?.v138Open?.trigger).toBeTruthy();
    expect(paritySpec.allow.some(e => e.id === "a47-2-example-w412-no-reference")).toBe(false);
    const ncStatic = paritySpec.allow.find(e => e.id === "a133-touch-sheet-vs-static");
    expect(ncStatic?.kind).toBe("not-comparable");
    expect(ncStatic?.reason).toBe("not comparable: kit phone sheet vs v1.38 static specimen (A133)");
    expect(ncStatic?.removalTrigger).toBe("permanent");
    expect(ncStatic?.scope).toEqual({ states: ["hover", "disabled"], widths: [412], touch: [true] });

    expect(paritySpec.allow.some(e => e.id === "a145-example-touch-sheet-followup")).toBe(false);

    const exclusions = JSON.parse(readFileSync(path.join(pkgRoot, "tests/parity/j3menu-exclusions.json"), "utf8"));
    expect(exclusions.component).toBe("j3menu");
    expect(exclusions.totalNonMatrixComparable).toBe(40);
    expect(exclusions.countedAsPassing).toBe(0);
    expect(exclusions.groups.map((g: { id: string; status: string; count: number; removalTrigger: string | number; countedAsPassing: boolean }) => ({
      id: g.id, status: g.status, count: g.count, removalTrigger: g.removalTrigger, countedAsPassing: g.countedAsPassing,
    }))).toEqual([
      { id: "a133-touch-sheet-vs-static", status: "not comparable", count: 40, removalTrigger: "permanent", countedAsPassing: false },
    ]);
  });

  it.each(["actions-first", "details-first"] as const)(
    "a8 finding 1: uses Actions as the single opener for arrows, panel anchoring, Escape and item close in both sibling orders (%s)",
    async (order) => {
      const actionsMarkup = `<button type="button" class="slot-actions" aria-haspopup="menu" :aria-expanded="String(open)" :aria-controls="controls" @click="toggle">Actions</button>`;
      const detailsMarkup = `<J3Popover label="Details"><p>Independent details</p></J3Popover>`;
      const slotBody = order === "details-first" ? `${detailsMarkup}\n${actionsMarkup}` : `${actionsMarkup}\n${detailsMarkup}`;

      const wrapper = mount({
        components: { J3Menu, J3Popover },
        template: `
          <J3Menu label="Actions" :items="['One', 'Two']">
            <template #default="{ toggle, open, controls }">
              ${slotBody}
            </template>
          </J3Menu>
        `,
      }, { attachTo: document.body });
      await nextTick();

      const actionsBtn = wrapper.find("button.slot-actions").element as HTMLElement;
      const detailsBtn = wrapper.findAll("button").find(b => b.text().includes("Details"))!.element as HTMLElement;

      // Give Details and Actions distinct geometry so anchoring proves which element the popup used.
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
        let r = rect(200, 300);
        if (this === detailsBtn) r = rect(100, 40, 24, 70);
        else if (this === actionsBtn) r = rect(140, 260, 24, 90);
        else if (this.classList.contains("j3-popover-panel")) r = rect(0, 0, 120, 160);
        return { ...r, x: r.left, y: r.top, toJSON() {} } as DOMRect;
      });

      // Details never triggers the menu on ArrowDown / ArrowUp.
      detailsBtn.focus();
      const detailsDown = new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true });
      detailsBtn.dispatchEvent(detailsDown);
      await nextTick();
      expect(detailsDown.defaultPrevented).toBe(false);
      expect(wrapper.find('[role="menu"]').exists()).toBe(false);
      expect(document.activeElement).toBe(detailsBtn);

      // ArrowDown on Actions opens the menu, anchors the desktop panel to Actions (left 260 px, top 140+24+2=166 px), and focuses One.
      actionsBtn.focus();
      const openEv = new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true });
      actionsBtn.dispatchEvent(openEv);
      await nextTick();
      await nextTick();
      expect(openEv.defaultPrevented).toBe(true);
      const menuPanel = wrapper.find('[role="menu"]').element.closest<HTMLElement>(".j3-popover-panel")!;
      expect(menuPanel).not.toBeNull();
      expect(menuPanel.style.left).toBe("260px");
      expect(menuPanel.style.top).toBe("166px");
      expect(document.activeElement).toBe(wrapper.find('[role="menuitem"]').element);

      // Escape closes the menu and restores focus to Actions (not Details).
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      await nextTick();
      expect(wrapper.find('[role="menu"]').exists()).toBe(false);
      expect(document.activeElement).toBe(actionsBtn);

      // Clicking Actions opens the menu anchored to Actions, and activating an item returns focus to Actions.
      actionsBtn.click();
      await nextTick();
      await nextTick();
      const reopenedPanel = wrapper.find('[role="menu"]').element.closest<HTMLElement>(".j3-popover-panel")!;
      expect(reopenedPanel.style.left).toBe("260px");
      const firstItem = wrapper.find('[role="menuitem"]');
      await firstItem.trigger("click");
      await nextTick();
      expect(wrapper.find('[role="menu"]').exists()).toBe(false);
      expect(document.activeElement).toBe(actionsBtn);

      // TriggerSlotScope isolates nested J3Popover: Details still anchors to Details (left 40 px) and restores focus to Details on Escape.
      detailsBtn.click();
      await nextTick();
      await nextTick();
      const detailsPopup = detailsBtn.closest(".j3-popover")!;
      const detailsPanel = detailsPopup.querySelector<HTMLElement>(".j3-popover-panel")!;
      expect(detailsPanel).not.toBeNull();
      expect(detailsPanel.style.left).toBe("40px");
      expect(detailsPanel.style.top).toBe("126px");
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      await nextTick();
      expect(document.activeElement).toBe(detailsBtn);

      wrapper.unmount();
    },
  );

  it("a8.2: consumes A130 placement anchor once for its own popup and isolates J3Popover and J3Menu nested in #item slot", async () => {
    const CompositeHost = defineComponent({
      components: { J3Menu, J3Popover },
      setup() {
        const frame = ref<HTMLElement | null>(null);
        provide(popupPlacementAnchorKey, () => frame.value);
        return { frame };
      },
      template: `
        <div ref="frame" class="composite-frame">
          <J3Menu
            label="Outer"
            :items="[
              { label: 'With popover', href: '#popover' },
              { label: 'With menu', href: '#menu' },
            ]"
          >
            <template #item="{ item }">
              <span v-if="item.label === 'With popover'" class="nested-popover-wrap" @click.stop.prevent>
                <J3Popover label="Row details">
                  <template #trigger="{ toggle }">
                    <span class="nested-popover-opener" @click="toggle">Row details</span>
                  </template>
                  <p>Nested popover body</p>
                </J3Popover>
              </span>
              <span v-else class="nested-menu-wrap" @click.stop.prevent>
                <J3Menu label="Row actions" :items="['Nested action']">
                  <template #default="{ toggle }">
                    <span class="nested-menu-opener" @click="toggle">Row actions</span>
                  </template>
                </J3Menu>
              </span>
            </template>
          </J3Menu>
        </div>
      `,
    });

    const wrapper = mount(CompositeHost, { attachTo: document.body });
    await nextTick();

    const frameEl = wrapper.get(".composite-frame").element as HTMLElement;
    const outerTrigger = wrapper.get("button.j3-button").element as HTMLElement;

    let nestedPopoverOpener: HTMLElement | null = null;
    let nestedMenuOpener: HTMLElement | null = null;

    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      let r = rect(200, 300, 24, 80);
      if (this === frameEl) r = rect(200, 300, 24, 140);
      else if (this === outerTrigger) r = rect(200, 416, 24, 24);
      else if (this === nestedPopoverOpener) r = rect(240, 480, 24, 60);
      else if (this === nestedMenuOpener) r = rect(270, 520, 24, 70);
      else if (this.classList.contains("j3-popover-panel")) r = rect(0, 0, 120, 160);
      return { ...r, x: r.left, y: r.top, toJSON() {} } as DOMRect;
    });
    const framedStyle = { borderTopWidth: "1px", borderTopStyle: "solid", borderTopColor: "rgb(72, 43, 43)" } as CSSStyleDeclaration;
    const framelessStyle = { borderTopWidth: "0px", borderTopStyle: "none", borderTopColor: "rgba(0, 0, 0, 0)" } as CSSStyleDeclaration;
    vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element) => (el === frameEl ? framedStyle : framelessStyle));

    // Outer J3Menu uses the framed 300 px composite box.
    outerTrigger.click();
    await nextTick();
    await nextTick();
    expect(wrapper.findAll("button button, a button, button a")).toHaveLength(0);
    const outerPanel = wrapper.get('.j3-popover-panel[aria-label="Outer"]').element as HTMLElement;
    expect(outerPanel.style.left).toBe("300px");
    expect(outerPanel.style.minWidth).toBe("140px");
    expect(outerPanel.dataset.attach).toBe("join");
    expect(frameEl.getAttribute("data-j3-join")).toBe("below");

    nestedPopoverOpener = wrapper.get(".nested-popover-wrap .nested-popover-opener").element as HTMLElement;
    nestedMenuOpener = wrapper.get(".nested-menu-wrap .nested-menu-opener").element as HTMLElement;

    // Nested J3Popover inside #item slot must use its own 480 px opener and frameless detached placement.
    nestedPopoverOpener.click();
    await nextTick();
    await nextTick();
    const nestedPopoverPanel = wrapper.get('.j3-popover-panel[aria-label="Row details"]').element as HTMLElement;
    expect(nestedPopoverPanel.style.left).toBe("480px");
    expect(nestedPopoverPanel.style.minWidth).toBe("60px");
    expect(nestedPopoverPanel.dataset.attach).toBe("detached");

    // Close nested popover and open nested J3Menu inside #item slot; it must use its own 520 px trigger and frameless placement.
    nestedPopoverOpener.click();
    await nextTick();
    nestedMenuOpener.click();
    await nextTick();
    await nextTick();
    const nestedMenuPanel = wrapper.get('.j3-popover-panel[aria-label="Row actions"]').element as HTMLElement;
    expect(nestedMenuPanel.style.left).toBe("520px");
    expect(nestedMenuPanel.style.minWidth).toBe("70px");
    expect(nestedMenuPanel.dataset.attach).toBe("detached");

    wrapper.unmount();
  });

  it("a10.2: emits update:open(false) once when focus moves straight from a menu item to an outside control on a controlled menu", async () => {
    const outside = document.body.appendChild(document.createElement("button"));
    outside.type = "button";
    outside.textContent = "Outside";

    const updates: boolean[] = [];
    const open = ref(true);
    const wrapper = mount({
      components: { J3Menu },
      setup() {
        const onUpdate = (next: boolean) => {
          updates.push(next);
          open.value = next;
        };
        return { open, onUpdate };
      },
      template: `<J3Menu label="Actions" :items="['One', 'Two']" :open="open" @update:open="onUpdate" />`,
    }, { attachTo: document.body });
    await nextTick();

    const firstItem = wrapper.get('[role="menuitem"]').element as HTMLElement;
    expect(document.activeElement).toBe(firstItem);

    // Moving focus straight from the panel item to an outside button emits update:open(false) synchronously and once.
    outside.focus();
    expect(updates).toEqual([false]);
    await nextTick();
    expect(updates).toEqual([false]);
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    // Reopening on a subsequent tick can still dismiss once again.
    open.value = true;
    await nextTick();
    const reopenedItem = wrapper.get('[role="menuitem"]').element as HTMLElement;
    expect(document.activeElement).toBe(reopenedItem);
    outside.focus();
    expect(updates).toEqual([false, false]);
    await nextTick();
    expect(updates).toEqual([false, false]);
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    wrapper.unmount();
    outside.remove();
  });

  it("activates the filtered link once, preserves slot naming and reopens at the unfiltered end", async () => {
    const wrapper = mount(J3Menu, {
      props: { label: "Commands", items: [{ label: "First", href: "#first" }, "Last"], searchable: true },
      slots: { item: '<template #item="{ item }">Go to {{ item.label }}</template>' },
      attachTo: document.body,
    });
    const trigger = wrapper.get("button.j3-button");
    await trigger.trigger("click");
    const input = wrapper.get(".j3-menu-search input");
    await input.setValue("First");
    const link = wrapper.get('a[role="menuitem"]');
    expect(link.attributes("aria-label")).toBeUndefined();
    expect(link.text()).toBe("Go to First");
    const click = vi.fn((event: Event) => event.preventDefault());
    link.element.addEventListener("click", click);
    await input.trigger("keydown", { key: "Enter" });
    expect(click).toHaveBeenCalledOnce();
    expect(wrapper.emitted("select")).toHaveLength(1);
    await trigger.trigger("keydown", { key: "ArrowUp" });
    await nextTick();
    expect(wrapper.get('[role="menuitem"][tabindex="0"]').text()).toBe("Go to Last");
    const commands = wrapper.findAll('[role="menuitem"]');
    expect(document.activeElement).toBe(commands[1].element);
    await commands[1].trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(document.activeElement).toBe(commands[0].element);
    wrapper.unmount();
  });

  it("keeps the menu filter independent of an enclosing field", async () => {
    const wrapper = mount(defineComponent({
      template: '<J3Field label="Outer" required><J3Menu label="Commands" :items="[1, 2].map(String)" searchable /></J3Field>',
    }), { global: { plugins: [UI] }, attachTo: document.body });
    await wrapper.get("button.j3-button").trigger("click");
    const input = wrapper.get(".j3-menu-search input");
    const label = wrapper.get(".j3-menu-search label");
    expect(label.text()).toBe("Filter options");
    expect(label.attributes("for")).toBe(input.attributes("id"));
    expect(input.attributes("required")).toBeUndefined();
    wrapper.unmount();
  });

  it("keeps duplicate-value rows stable and drops menu controls when filtering leaves no commands", async () => {
    const wrapper = mount(J3Menu, {
      props: {
        label: "Actions", searchable: true,
        items: [{ label: "First", value: "same" }, { label: "Second", value: "same" }],
      },
      attachTo: document.body,
    });
    const trigger = wrapper.get("button.j3-button");
    await trigger.trigger("click");
    const input = wrapper.get(".j3-menu-search input");
    const second = wrapper.findAll('[role="menuitem"]')[1].element;
    await input.setValue("Second");
    expect(wrapper.get('[role="menuitem"]').element).toBe(second);
    await input.setValue("missing");
    expect(trigger.attributes("aria-controls")).toBeUndefined();
    expect(input.attributes("aria-controls")).toBeUndefined();
    expect(wrapper.get('.j3-menu-empty[role="status"]').text()).toBe("No matches");
    await input.setValue("");
    expect(trigger.attributes("aria-controls")).toBe(wrapper.get('[role="menu"]').attributes("id"));
    wrapper.unmount();
  });

  it("A145: shows the Filter options search bar on coarse-pointer sheets when items.length >= 5 without auto-focusing the input, and omits it below 5", async () => {
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: q === "(pointer: coarse)",
      addEventListener() {},
      removeEventListener() {},
    }));
    const longMenu = mount(J3Menu, {
      props: { label: "File", items: SAMPLE },
      attachTo: document.body,
    });
    await longMenu.find("button.j3-button").trigger("click");
    await nextTick();
    const input = longMenu.find<HTMLInputElement>('.j3-menu-search input[type="text"]');
    expect(input.exists()).toBe(true);
    expect(longMenu.find(".j3-menu-search label").text()).toBe("Filter options");
    expect(longMenu.find('.j3-menu-search .j3-search-field-count span[aria-hidden="true"]').text()).toBe("6");
    expect(document.activeElement).not.toBe(input.element);
    expect(document.activeElement).toBe(longMenu.get('[role="menuitem"]').element);

    // Filtering removes dividers, updates count, highlights matches, handles empty state, ArrowDown and Enter.
    await input.setValue("dup");
    expect(longMenu.findAll('[role="menuitem"]')).toHaveLength(1);
    expect(longMenu.findAll('[role="separator"]')).toHaveLength(0);
    expect(longMenu.find("mark.j3-match").text()).toBe("Dup");
    expect(longMenu.find('.j3-menu-search .j3-search-field-count span[aria-hidden="true"]').text()).toBe("1");

    await input.setValue("zzz");
    expect(longMenu.find('[role="menu"]').exists()).toBe(false);
    expect(longMenu.get(".j3-menu-empty").text()).toBe("No matches");
    const enterEmpty = input.element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", cancelable: true, bubbles: true }));
    expect(enterEmpty).toBe(false);
    expect(longMenu.emitted("select")).toBeUndefined();

    await input.setValue("new");
    await input.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(document.activeElement).toBe(longMenu.get('[role="menuitem"]').element);

    await input.trigger("keydown", { key: "Enter" });
    expect(longMenu.emitted("select")?.[0]?.[0]).toMatchObject({ label: "New file", value: "new" });
    expect(longMenu.find('[role="menu"]').exists()).toBe(false);
    longMenu.unmount();

    const shortMenu = mount(J3Menu, {
      props: { label: "Short", items: ["One", "-", "Two", "Three"] },
      attachTo: document.body,
    });
    await shortMenu.find("button.j3-button").trigger("click");
    await nextTick();
    expect(shortMenu.find(".j3-menu-search").exists()).toBe(false);
    shortMenu.unmount();
  });

  it("A145: supports searchable prop on desktop, resets query on reopen, keeps Tab inside panel open, and converts sheet width to 30.875rem", async () => {
    const wrapper = mount(J3Menu, {
      props: { label: "Commands", items: ["Alpha", "Beta", "Gamma"], searchable: true },
      attachTo: document.body,
    });
    await wrapper.find("button.j3-button").trigger("click");
    await nextTick();
    const input = wrapper.get<HTMLInputElement>('.j3-menu-search input[type="text"]');
    expect(document.activeElement).toBe(input.element);
    await input.setValue("bet");
    expect(wrapper.findAll('[role="menuitem"]')).toHaveLength(1);

    // Tabbing from filter input to a menuitem inside the same panel keeps the menu open.
    const item = wrapper.get('[role="menuitem"]');
    await input.trigger("keydown", { key: "Tab" });
    await input.trigger("focusout", { relatedTarget: item.element });
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(wrapper.find('[role="menu"]').exists()).toBe(true);

    // First Escape clears the query while keeping the menu open; closing and reopening resets query.
    await input.trigger("keydown", { key: "Escape" });
    expect(input.element.value).toBe("");
    expect(wrapper.findAll('[role="menuitem"]')).toHaveLength(3);

    await wrapper.find("button.j3-button").trigger("click");
    await wrapper.find("button.j3-button").trigger("click");
    expect(wrapper.get<HTMLInputElement>('.j3-menu-search input[type="text"]').element.value).toBe("");
    wrapper.unmount();

    const popoverCss = readFileSync(path.join(pkgRoot, "src/styles/components/j3popover.css"), "utf8");
    const tagInputCss = readFileSync(path.join(pkgRoot, "src/styles/components/j3taginput.css"), "utf8");
    expect(popoverCss).toContain("width: min(100%, 30.875rem);");
    expect(popoverCss).not.toContain("38rem");
    expect(tagInputCss).toContain("width: min(100%, 30.875rem);");
    expect(tagInputCss).not.toContain("38rem");
  });
});

// Happy DOM neither retargets events at a shadow boundary nor routes them through native slots, so the closed-root and
// projected-trigger cases also run in Chromium (tests/browser/menu.spec.mjs).
describe("J3Menu: focus landing outside after an item blurred to nothing (#513)", () => {
  type Tree = "light DOM" | "an open ShadowRoot" | "a closed ShadowRoot";

  function button(parent: ParentNode & Node, text: string) {
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = text;
    return parent.appendChild(el);
  }

  function place(tree: Tree) {
    const host = document.body.appendChild(document.createElement("div"));
    const scope = tree === "light DOM" ? host : host.attachShadow({ mode: tree === "a closed ShadowRoot" ? "closed" : "open" });
    return { host, scope, target: scope.appendChild(document.createElement("div")), outside: button(scope, "Outside") };
  }

  async function openMenu(target: HTMLElement, { controlled = false, trigger }: { controlled?: boolean; trigger?: () => unknown } = {}) {
    const updates: boolean[] = [];
    const open = ref(false);
    const wrapper = mount(() => h(J3Menu, {
      label: "Actions",
      items: ["One", { label: "Locked", disabled: true }, "Two"],
      ...(controlled ? { open: open.value } : {}),
      "onUpdate:open": (next: boolean) => { updates.push(next); open.value = next; },
    }, trigger ? { default: trigger } : undefined), { attachTo: target });
    if (controlled) open.value = true;
    else (wrapper.getComponent(J3Popover).vm.$emit as (event: string, value: boolean) => void)("update:open", true);
    await nextTick();
    await nextTick();
    updates.length = 0;
    const item = wrapper.get('[role="menuitem"]').element as HTMLElement;
    item.focus();
    return { wrapper, updates, open, item, isOpen: () => wrapper.find('[role="menu"]').exists() };
  }

  for (const tree of ["light DOM", "an open ShadowRoot", "a closed ShadowRoot"] as const) {
    for (const controlled of [false, true]) {
      it(`closes once in ${tree}, ${controlled ? "controlled" : "uncontrolled"}`, async () => {
        const { target, outside } = place(tree);
        const menu = await openMenu(target, { controlled });
        menu.item.blur();
        await nextTick();
        expect(menu.isOpen()).toBe(true);
        expect(menu.updates).toEqual([]);

        outside.focus();
        expect(menu.updates).toEqual([false]);
        await nextTick();
        expect(menu.updates).toEqual([false]);
        expect(menu.isOpen()).toBe(false);
        expect(menu.wrapper.get("button").attributes("aria-expanded")).toBe("false");
        expect((outside.getRootNode() as Document | ShadowRoot).activeElement).toBe(outside);
        menu.wrapper.unmount();
      });
    }

    it(`stays open in ${tree} when focus returns to the panel or the trigger, and acts only on a lost focus`, async () => {
      const { target, outside } = place(tree);
      const menu = await openMenu(target);
      const trigger = menu.wrapper.get("button").element as HTMLElement;
      const panel = menu.wrapper.get(".j3-popover-panel").element as HTMLElement;
      for (const inside of [menu.item, panel, trigger]) {
        menu.item.focus();
        menu.item.blur();
        inside.focus();
        await nextTick();
        expect(menu.isOpen()).toBe(true);
      }
      // Focus on the trigger cleared the lost focus, so this later move is not the menu's to judge.
      outside.focus();
      await nextTick();
      expect(menu.updates).toEqual([]);
      menu.wrapper.unmount();
    });

    it(`restores the trigger on Escape after a lost focus in ${tree}`, async () => {
      const { target } = place(tree);
      const menu = await openMenu(target);
      const trigger = menu.wrapper.get("button").element as HTMLElement;
      menu.item.blur();
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      await nextTick();
      expect(menu.updates).toEqual([false]);
      expect(menu.isOpen()).toBe(false);
      expect((trigger.getRootNode() as Document | ShadowRoot).activeElement).toBe(trigger);
      menu.wrapper.unmount();
    });
  }

  it("closes once when focus lands in a tree around the menu's own shadow root", async () => {
    for (const mode of ["open", "closed"] as const) {
      const outer = document.body.appendChild(document.createElement("div")).attachShadow({ mode });
      const inner = outer.appendChild(document.createElement("div")).attachShadow({ mode });
      const menu = await openMenu(inner.appendChild(document.createElement("div")));
      for (const outside of [button(outer, "Around the host"), button(document.body, "In the document")]) {
        menu.item.blur();
        outside.focus();
        expect(menu.updates).toEqual([false]);
        await nextTick();
        expect(menu.isOpen()).toBe(false);
        (menu.wrapper.getComponent(J3Popover).vm.$emit as (event: string, value: boolean) => void)("update:open", true);
        await nextTick();
        await nextTick();
        menu.item = menu.wrapper.get('[role="menuitem"]').element as HTMLElement;
        menu.item.focus();
        menu.updates.length = 0;
      }
      menu.wrapper.unmount();
    }
  });

  it("a10.1: does not misread a focusin retargeted to the closed host, and still hears the menu's own root", async () => {
    const { host, target, outside } = place("a closed ShadowRoot");
    const menu = await openMenu(target);
    menu.item.blur();
    // What a browser shows the document for any focus inside the closed root.
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true, composed: true }));
    await nextTick();
    expect(menu.updates).toEqual([]);
    expect(menu.isOpen()).toBe(true);
    outside.focus();
    await nextTick();
    expect(menu.updates).toEqual([false]);
    expect(menu.isOpen()).toBe(false);
    menu.wrapper.unmount();
  });

  it("a12.1: keeps the menu open when focus lands on a slotted trigger or a custom element's own shadow button", async () => {
    for (const mode of ["open", "closed"] as const) {
      const { host, target } = place(mode === "open" ? "an open ShadowRoot" : "a closed ShadowRoot");
      const projected = button(host, "Projected");
      projected.slot = "trigger";
      const slotted = await openMenu(target, { trigger: () => h("span", h("slot", { name: "trigger" })) });
      slotted.item.blur();
      projected.focus();
      await nextTick();
      expect(slotted.updates).toEqual([]);
      expect(slotted.isOpen()).toBe(true);
      slotted.wrapper.unmount();

      const custom = await openMenu(place("light DOM").target, { trigger: () => h("x-menu-trigger") });
      const own = button(custom.wrapper.get("x-menu-trigger").element.attachShadow({ mode }), "Own");
      custom.item.blur();
      own.focus();
      await nextTick();
      expect(custom.updates).toEqual([]);
      expect(custom.isOpen()).toBe(true);
      custom.wrapper.unmount();
    }
  });

  it("a10.2/a12.2: emits a second close made in the parent's nextTick", async () => {
    const outside = button(document.body, "Outside");
    const updates: boolean[] = [];
    let again: (() => void) | undefined;
    // The parent keeps the menu open, so each close is a separate request it must hear.
    const wrapper = mount(() => h(J3Menu, {
      label: "Actions",
      items: ["One", "Two"],
      open: true,
      "onUpdate:open": (next: boolean) => {
        updates.push(next);
        const run = again;
        again = undefined;
        if (run) void nextTick(run);
      },
    }), { attachTo: document.body });
    await nextTick();
    await nextTick();
    const item = wrapper.get('[role="menuitem"]').element as HTMLElement;
    const lose = () => { item.focus(); item.blur(); outside.focus(); };
    const leave = () => { item.focus(); outside.focus(); };
    for (const [first, second] of [[lose, lose], [lose, leave], [leave, lose]]) {
      updates.length = 0;
      again = second;
      first();
      expect(updates).toEqual([false]);
      await nextTick();
      await nextTick();
      expect(updates).toEqual([false, false]);
    }
    wrapper.unmount();
  });
});
