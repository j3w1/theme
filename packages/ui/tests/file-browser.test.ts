import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import UI, { J3EmptyState, J3FileBrowser, J3Provider, type J3FileBrowserRow } from "../src/index";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rect = (top: number, left: number, height = 24, width = 80) => ({ top, left, height, width, bottom: top + height, right: left + width });
let openPopovers: Set<Element>;

const SAMPLE_ROWS: J3FileBrowserRow[] = [
  { id: "release-notes.md", name: "release-notes.md", date: "Dec 12, 06:55", time: 1212.0655, type: "MD File", size: "341 KB", bytes: 349184, group: "Today", kind: "file" },
  { id: "customs-form.jpg", name: "customs-form.jpg", date: "Dec 4, 16:41", time: 1204.1641, type: "JPG File", size: "116 KB", bytes: 118784, group: "Last week", kind: "image" },
  { id: "Shipment photos", name: "Shipment photos", date: "Dec 4, 23:51", time: 1204.2351, type: "File folder", size: "", bytes: 0, group: "Last week", kind: "folder" },
];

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
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("J3FileBrowser classic mode", () => {
  it("renders Selected row and Empty folder states, places, slots, and footer", async () => {
    const wrapper = mount(J3FileBrowser, {
      props: {
        places: ["Downloads", { id: "docs", label: "Docs" }],
        treeLabel: "Repository",
        items: [{ id: "tokens.css", label: "tokens.css" }, { id: "styles.css", label: "styles.css" }],
        modelValue: "tokens.css",
        footer: "2 items · 1 selected",
      },
      slots: {
        bar: () => h("div", { class: "fb-bar" }, "Toolbar"),
        detail: ({ id }: { id: string | number | undefined }) => h("span", { class: "fb-detail" }, `${id} · 18 KB`),
      },
      global: { plugins: [UI] },
    });

    expect(wrapper.get("[data-j3-cmp='J3FileBrowser']").classes()).toContain("j3-files-shell");
    expect(wrapper.get(".fb-bar").text()).toBe("Toolbar");
    expect(wrapper.get(".j3-files-heading").text()).toBe("Repository");
    expect(wrapper.get(".fb-detail").text()).toBe("tokens.css · 18 KB");
    expect(wrapper.get(".j3-files-footer").text()).toBe("2 items · 1 selected");

    const placeButtons = wrapper.findAll(".j3-files-places > button");
    expect(placeButtons).toHaveLength(2);
    await placeButtons[0].trigger("click");
    expect(wrapper.emitted("place")).toEqual([["Downloads"]]);
    wrapper.unmount();

    const empty = mount(J3FileBrowser, {
      props: {
        items: [{ id: "styles", label: "styles" }],
        modelValue: "styles",
        footer: "0 items",
      },
      slots: {
        detail: () => h(J3EmptyState, { title: "Folder is empty" }),
      },
      global: { plugins: [UI] },
    });
    expect(empty.text()).toContain("Folder is empty");
    expect(empty.get(".j3-files-footer").text()).toBe("0 items");
    empty.unmount();
  });

  it("falls back to default J3EmptyState when detail slot is omitted", () => {
    const wrapper = mount(J3FileBrowser, {
      props: { items: [{ id: "a", label: "a.txt" }] },
      global: { plugins: [UI] },
    });
    expect(wrapper.text()).toContain("Select a file");
    wrapper.unmount();
  });
});

describe("J3FileBrowser explorer mode", () => {
  it("renders tabs, breadcrumbs, command bar gating, sorting, groups, selection, Backspace Up, and status bar", async () => {
    const wrapper = mount(J3FileBrowser, {
      props: {
        explorer: true,
        tabs: [{ label: "Downloads", icon: "download" }, { label: "Docs", icon: "folder" }],
        path: ["Home", "Downloads"],
        items: [{ id: "personal", label: "Personal" }],
        rows: SAMPLE_ROWS,
        selected: "release-notes.md",
        pinned: [{ label: "Desktop", icon: "pc" }, { label: "Downloads", icon: "download" }],
        total: 546,
        clipboard: false,
      },
      global: { plugins: [UI] },
    });

    expect(wrapper.get("[data-j3-cmp='J3FileBrowser']").classes()).toContain("j3-explorer");
    expect(wrapper.get(".j3-ex-status").text()).toContain("546 items");
    expect(wrapper.get(".j3-ex-status").text()).toContain("1 item selected");
    expect(wrapper.get(".j3-ex-status").text()).toContain("341 KB");

    // Paste disabled when clipboard is false, Cut/Copy enabled when selected row exists.
    expect(wrapper.get('button[aria-label="Paste"]').attributes("disabled")).toBeDefined();
    expect(wrapper.get('button[aria-label="Copy"]').attributes("disabled")).toBeUndefined();
    await wrapper.get('button[aria-label="Copy"]').trigger("click");
    expect(wrapper.emitted("command")).toContainEqual(["Copy"]);

    // Breadcrumb click emits navigate; Backspace emits navigate("Up").
    const crumbs = wrapper.findAll(".j3-ex-crumb-btn");
    expect(crumbs).toHaveLength(2);
    expect(crumbs[1].attributes("aria-current")).toBe("location");
    await crumbs[0].trigger("click");
    expect(wrapper.emitted("navigate")).toContainEqual(["Home"]);
    await wrapper.get(".j3-explorer").trigger("keydown", { key: "Backspace" });
    expect(wrapper.emitted("navigate")).toContainEqual(["Up"]);

    // Tab click + New tab + Close tab.
    const tabs = wrapper.findAll('[role="tab"]');
    expect(tabs).toHaveLength(2);
    await tabs[1].trigger("click");
    expect(wrapper.emitted("tab")).toEqual([[{ label: "Docs", icon: "folder" }]]);
    await wrapper.get('button[aria-label="New tab"]').trigger("click");
    expect(wrapper.emitted("command")).toContainEqual(["New tab"]);

    // Collapsible date group toggles rows.
    const groups = wrapper.findAll(".j3-ex-group");
    expect(groups).toHaveLength(2);
    expect(wrapper.findAll(".j3-ex-row")).toHaveLength(3);
    await groups[1].trigger("click");
    expect(groups[1].attributes("aria-expanded")).toBe("false");
    expect(wrapper.findAll(".j3-ex-row")).toHaveLength(1);
    await groups[1].trigger("click");
    expect(wrapper.findAll(".j3-ex-row")).toHaveLength(3);

    // Sort by Name puts folders first within a group.
    await wrapper.findAll(".j3-ex-sort")[0].trigger("click");
    expect(wrapper.findAll('[role="columnheader"]')[0].attributes("aria-sort")).toBe("ascending");
    const lastWeekNames = wrapper.findAll(".j3-ex-row .j3-ex-cell-name").slice(1).map((el) => el.text());
    expect(lastWeekNames[0]).toBe("Shipment photos");

    // Row click and double-click emit update:selected and open.
    const secondRow = wrapper.findAll(".j3-ex-row")[1];
    await secondRow.trigger("click");
    await secondRow.trigger("dblclick");
    expect(wrapper.emitted("update:selected")).toBeTruthy();
    expect(wrapper.emitted("open")).toBeTruthy();

    // New J3Menu command emits "New Folder".
    const newMenuBtn = wrapper.findAll(".j3-ex-menu .j3-popover-trigger > button.j3-button")[0];
    await newMenuBtn.trigger("click");
    const menuItems = wrapper.findAll('[role="menuitem"]');
    expect(menuItems.length).toBeGreaterThanOrEqual(3);
    await menuItems[0].trigger("click");
    expect(wrapper.emitted("command")).toContainEqual(["New Folder"]);

    wrapper.unmount();
  });

  it("renders deterministically under SSR in both classic and explorer modes", async () => {
    const app = createSSRApp({
      render: () =>
        h(J3Provider, null, () => [
          h(J3FileBrowser, {
            items: [{ id: "tokens.css", label: "tokens.css" }],
            modelValue: "tokens.css",
            footer: "1 item",
          }),
          h(J3FileBrowser, {
            explorer: true,
            tabs: [{ label: "Downloads", icon: "download" }],
            path: ["Downloads"],
            rows: SAMPLE_ROWS,
            selected: "release-notes.md",
          }),
        ]),
    }).use(UI);
    const html = await renderToString(app);
    expect(html).toContain("j3-files-shell");
    expect(html).toContain("j3-explorer");
    expect(html).toContain("release-notes.md");
  });

  it("uses only token variables (zero literal colours) in j3filebrowser.css", () => {
    const css = readFileSync(path.join(rootDir, "src/styles/components/j3filebrowser.css"), "utf8");
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toMatch(/\brgba?\(/i);
    expect(css).not.toMatch(/\bhsla?\(/i);
  });
});
