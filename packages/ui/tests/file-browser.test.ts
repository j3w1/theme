import { mount } from "@vue/test-utils";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import UI, { J3EmptyState, J3FileBrowser, J3Provider, type J3FileBrowserRow } from "../src/index";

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
    await wrapper.setProps({ total: 1200 });
    expect(wrapper.get(".j3-ex-status").text()).toContain("1,200 items");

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

    // Tab click + New tab + sibling Close tab button (not nested inside role=tab).
    const tabs = wrapper.findAll('[role="tab"]');
    expect(tabs).toHaveLength(2);
    expect(tabs[0].find(".j3-ex-close").exists()).toBe(false);
    const panelId = tabs[0].attributes("aria-controls");
    expect(panelId).toBeTruthy();
    expect(wrapper.get('[role="tabpanel"]').attributes("id")).toBe(panelId);
    await tabs[1].trigger("click");
    expect(wrapper.emitted("tab")).toEqual([[{ label: "Docs", icon: "folder" }]]);
    await wrapper.get('button[aria-label="New tab"]').trigger("click");
    expect(wrapper.emitted("command")).toContainEqual(["New tab"]);

    const closeBtn = wrapper.findAll(".j3-ex-close")[1];
    await closeBtn.trigger("click");
    expect(wrapper.emitted("close-tab")).toEqual([[{ label: "Docs", icon: "folder" }]]);
    expect(wrapper.emitted("command")).toContainEqual(["Close tab: Docs"]);

    // Collapsible date group toggles rows and updates aria-rowcount / aria-rowindex.
    const grid = wrapper.get('[role="grid"]');
    expect(grid.attributes("aria-rowcount")).toBe("6");
    const groups = wrapper.findAll(".j3-ex-group");
    expect(groups).toHaveLength(2);
    expect(wrapper.findAll(".j3-ex-row")).toHaveLength(3);
    await groups[1].trigger("click");
    expect(groups[1].attributes("aria-expanded")).toBe("false");
    expect(wrapper.findAll(".j3-ex-row")).toHaveLength(1);
    expect(grid.attributes("aria-rowcount")).toBe("4");
    await groups[1].trigger("click");
    expect(wrapper.findAll(".j3-ex-row")).toHaveLength(3);
    expect(grid.attributes("aria-rowcount")).toBe("6");

    // Sort by Name puts folders first within a group.
    await wrapper.findAll(".j3-ex-sort")[0].trigger("click");
    expect(wrapper.findAll('[role="columnheader"]')[0].attributes("aria-sort")).toBe("ascending");
    const lastWeekNames = wrapper.findAll(".j3-ex-row .j3-ex-cell-name").slice(1).map((el) => el.text());
    expect(lastWeekNames[0]).toBe("Shipment photos");

    // Row click, Space select, Enter open, and double-click.
    const secondRow = wrapper.findAll(".j3-ex-row")[1];
    await secondRow.trigger("click");
    await secondRow.trigger("keydown", { key: "Enter" });
    await secondRow.trigger("dblclick");
    expect(wrapper.emitted("update:selected")).toBeTruthy();
    expect(wrapper.emitted("open")?.length).toBeGreaterThanOrEqual(2);

    // New J3Menu command emits "New Folder".
    const newMenuBtn = wrapper.findAll(".j3-ex-menu .j3-popover-trigger > button.j3-button")[0];
    await newMenuBtn.trigger("click");
    const menuItems = wrapper.findAll('[role="menuitem"]');
    expect(menuItems.length).toBeGreaterThanOrEqual(3);
    await menuItems[0].trigger("click");
    expect(wrapper.emitted("command")).toContainEqual(["New Folder"]);

    wrapper.unmount();
  });

  it("handles tab identity across reorder and active tab recovery on removal", async () => {
    const wrapper = mount(J3FileBrowser, {
      props: {
        explorer: true,
        tabs: [
          { id: "a", label: "Alpha" },
          { id: "b", label: "Beta" },
          { id: "c", label: "Gamma" },
        ],
        path: ["Home", "Alpha"],
        rows: SAMPLE_ROWS,
      },
      global: { plugins: [UI] },
    });

    await wrapper.findAll('[role="tab"]')[1].trigger("click");
    expect(wrapper.findAll('[role="tab"]')[1].attributes("aria-selected")).toBe("true");

    // Reorder tabs: Beta stays selected by stable id.
    await wrapper.setProps({
      tabs: [
        { id: "c", label: "Gamma" },
        { id: "a", label: "Alpha" },
        { id: "b", label: "Beta" },
      ],
    });
    expect(wrapper.findAll('[role="tab"]')[2].attributes("aria-selected")).toBe("true");

    // Remove active tab Beta: selection recovers to remaining tab.
    await wrapper.setProps({
      tabs: [
        { id: "c", label: "Gamma" },
        { id: "a", label: "Alpha" },
      ],
    });
    expect(wrapper.findAll('[role="tab"][aria-selected="true"]')).toHaveLength(1);
    wrapper.unmount();
  });

  it("honors canBack/canForward/canUp/currentPlace and gates Backspace at root", async () => {
    const wrapper = mount(J3FileBrowser, {
      props: {
        explorer: true,
        tabs: [{ label: "Downloads" }],
        path: ["Home"],
        rows: SAMPLE_ROWS,
        pinned: [{ label: "Desktop" }, { label: "Downloads" }],
        canBack: false,
        canForward: true,
        currentPlace: "Desktop",
      },
      global: { plugins: [UI] },
    });

    expect(wrapper.get('button[aria-label="Back"]').attributes("disabled")).toBeDefined();
    expect(wrapper.get('button[aria-label="Forward"]').attributes("disabled")).toBeUndefined();
    expect(wrapper.get('button[aria-label="Up"]').attributes("disabled")).toBeDefined();
    const desktopPlace = wrapper.findAll(".j3-ex-place").find((b) => b.text().includes("Desktop"));
    expect(desktopPlace?.attributes("aria-current")).toBe("page");

    // Backspace is gated when Up is unavailable (single-segment root).
    await wrapper.get(".j3-explorer").trigger("keydown", { key: "Backspace" });
    expect(wrapper.emitted("navigate")).toBeUndefined();

    // Explicit canUp overrides single-segment root.
    await wrapper.setProps({ canUp: true });
    expect(wrapper.get('button[aria-label="Up"]').attributes("disabled")).toBeUndefined();
    await wrapper.get(".j3-explorer").trigger("keydown", { key: "Backspace" });
    expect(wrapper.emitted("navigate")).toContainEqual(["Up"]);
    wrapper.unmount();
  });

  it("supports toolbar roving tabindex, deterministic date/size string sorting, and typed row/group keys", async () => {
    const rows: J3FileBrowserRow[] = [
      { id: 1, name: "alpha.txt", date: "Dec 4, 16:41", type: "TXT File", size: "2 MB", group: "__ungrouped" },
      { id: "1", name: "beta.txt", date: "Dec 12, 06:55", type: "TXT File", size: "500 KB", group: "__ungrouped" },
      { id: "no-meta", name: "gamma.txt", type: "TXT File" },
    ];
    const wrapper = mount(J3FileBrowser, {
      attachTo: document.body,
      props: {
        explorer: true,
        tabs: [{ label: "Downloads" }],
        path: ["Home", "Downloads"],
        rows,
        selected: 1,
      },
      global: { plugins: [UI] },
    });

    // Numeric 1 and string "1" stay distinct; "__ungrouped" renders as a real group.
    const rowEls = wrapper.findAll(".j3-ex-row");
    expect(rowEls).toHaveLength(3);
    expect(rowEls.filter((r) => r.attributes("aria-selected") === "true")).toHaveLength(1);
    expect(wrapper.findAll(".j3-ex-group")).toHaveLength(1);
    expect(wrapper.get(".j3-ex-group").text()).toContain("__ungrouped");

    // Sort by Size using display strings (descending first, ascending second; missing values always last).
    await wrapper.findAll(".j3-ex-sort")[3].trigger("click");
    const bySizeDesc = wrapper.findAll(".j3-ex-row .j3-ex-cell-name").map((el) => el.text());
    expect(bySizeDesc).toEqual(["alpha.txt", "beta.txt", "gamma.txt"]);
    await wrapper.findAll(".j3-ex-sort")[3].trigger("click");
    const bySizeAsc = wrapper.findAll(".j3-ex-row .j3-ex-cell-name").map((el) => el.text());
    expect(bySizeAsc).toEqual(["beta.txt", "alpha.txt", "gamma.txt"]);

    // Sort by Date using display strings (descending first, ascending second; missing values always last).
    await wrapper.findAll(".j3-ex-sort")[1].trigger("click");
    const byDateDesc = wrapper.findAll(".j3-ex-row .j3-ex-cell-name").map((el) => el.text());
    expect(byDateDesc).toEqual(["beta.txt", "alpha.txt", "gamma.txt"]);
    await wrapper.findAll(".j3-ex-sort")[1].trigger("click");
    const byDateAsc = wrapper.findAll(".j3-ex-row .j3-ex-cell-name").map((el) => el.text());
    expect(byDateAsc).toEqual(["alpha.txt", "beta.txt", "gamma.txt"]);

    // Toolbar roving tabindex moves focus with ArrowRight / Home / End.
    const toolbar = wrapper.get('[role="toolbar"]');
    const enabledBtns = toolbar.findAll("button:not([disabled])");
    expect(enabledBtns[0].attributes("tabindex")).toBe("0");
    (enabledBtns[0].element as HTMLElement).focus();
    await toolbar.trigger("keydown", { key: "ArrowRight" });
    expect(document.activeElement).toBe(enabledBtns[1].element);
    expect(enabledBtns[1].attributes("tabindex")).toBe("0");

    wrapper.unmount();
  });

  it("resizes columns cleanly via pointer drag (with primary/pointerId guards & Escape cancel) and keyboard", async () => {
    const wrapper = mount(J3FileBrowser, {
      attachTo: document.body,
      props: {
        explorer: true,
        tabs: [{ label: "Downloads" }],
        path: ["Home", "Downloads"],
        rows: SAMPLE_ROWS,
      },
      global: { plugins: [UI] },
    });

    const list = wrapper.get(".j3-ex-list");
    const separators = wrapper.findAll('[role="separator"].j3-ex-resize');
    expect(separators).toHaveLength(3);
    expect(separators[0].attributes("tabindex")).toBe("0");

    // Keyboard ArrowRight on separator 0 (Name|Date) narrows Date so Name grows right.
    const dateBefore = Number(separators[0].attributes("aria-valuenow"));
    await separators[0].trigger("keydown", { key: "ArrowRight" });
    expect(list.element.getAttribute("style")).toContain("--_j3-ex-cols:");
    expect(Number(separators[0].attributes("aria-valuenow"))).toBeLessThan(dateBefore);

    // Home resets widths.
    await separators[0].trigger("keydown", { key: "Home" });
    expect(Number(separators[0].attributes("aria-valuenow"))).toBe(dateBefore);

    // Non-primary button is ignored; primary pointer drag moves Date|Type boundary and Escape restores it.
    const typeBefore = Number(separators[1].attributes("aria-valuenow"));
    await separators[1].trigger("pointerdown", { button: 2, isPrimary: true, pointerId: 1, clientX: 200 });
    expect(Number(separators[1].attributes("aria-valuenow"))).toBe(typeBefore);

    await separators[1].trigger("pointerdown", { button: 0, isPrimary: true, pointerId: 7, clientX: 200 });
    // Unrelated pointerId is ignored.
    window.dispatchEvent(new PointerEvent("pointermove", { pointerId: 9, clientX: 260 }));
    await wrapper.vm.$nextTick();
    expect(Number(separators[1].attributes("aria-valuenow"))).toBe(typeBefore);

    // Matching pointerId moves Date|Type right (Date grows, Type shrinks), then Escape reverts cleanly.
    window.dispatchEvent(new PointerEvent("pointermove", { pointerId: 7, clientX: 230 }));
    await wrapper.vm.$nextTick();
    expect(Number(separators[0].attributes("aria-valuenow"))).toBeGreaterThan(dateBefore);
    expect(Number(separators[1].attributes("aria-valuenow"))).toBeLessThan(typeBefore);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await wrapper.vm.$nextTick();
    expect(Number(separators[0].attributes("aria-valuenow"))).toBe(dateBefore);
    expect(Number(separators[1].attributes("aria-valuenow"))).toBe(typeBefore);

    wrapper.unmount();
  });

  it("handles string/label-only tab reorder, fallback tab emission and focus recovery on close, empty grid ARIA counts, controlled currentPlace, mixed dates & bytes:0, toolbar focus retention, and selectable propagation", async () => {
    // 1. String tabs keep identity across reorder; closing active tab emits fallback tab and restores focus.
    const tabWrap = mount(J3FileBrowser, {
      attachTo: document.body,
      props: {
        explorer: true,
        tabs: ["Downloads", "Docs", "Archive"],
        path: ["Home", "Downloads"],
        rows: [],
        selectable: false,
      },
      global: { plugins: [UI] },
    });

    // Empty Explorer grid declares aria-rowcount=2 matching header row 1 + empty row 2.
    expect(tabWrap.get('[role="grid"]').attributes("aria-rowcount")).toBe("2");
    expect(tabWrap.get('[role="grid"] [aria-rowindex="2"]').text()).toContain("Folder is empty");
    // selectable="false" propagates to Explorer root, all nested J3ScrollArea wrappers, and all composed J3Tooltip hints.
    expect(tabWrap.get(".j3-explorer").attributes("data-j3-selectable")).toBe("false");
    for (const sa of tabWrap.findAll('[data-j3-cmp="J3ScrollArea"]')) {
      expect(sa.attributes("data-j3-selectable")).toBe("false");
    }
    const tips = tabWrap.findAll('[role="tooltip"]');
    expect(tips.length).toBeGreaterThan(0);
    for (const tip of tips) {
      expect(tip.attributes("data-j3-selectable")).toBe("false");
    }

    await tabWrap.findAll('[role="tab"]')[1].trigger("click");
    expect(tabWrap.findAll('[role="tab"]')[1].attributes("aria-selected")).toBe("true");
    // Reorder string tabs: "Docs" stays active without an explicit id.
    await tabWrap.setProps({ tabs: ["Archive", "Downloads", "Docs"] });
    expect(tabWrap.findAll('[role="tab"]')[2].attributes("aria-selected")).toBe("true");

    // Focus the active tab's Close button, then remove that tab: emits fallback tab and restores focus to replacement tab.
    (tabWrap.findAll(".j3-ex-close")[2].element as HTMLElement).focus();
    await tabWrap.setProps({ tabs: ["Archive", "Downloads"] });
    await tabWrap.vm.$nextTick();
    expect(tabWrap.emitted("tab")?.slice(-1)).toEqual([["Downloads"]]);
    expect(document.activeElement).toBe(tabWrap.findAll('[role="tab"]')[1].element);
    tabWrap.unmount();

    // 1b. Freshly mapped ID-less tab objects preserve selection on refresh/reorder with zero extra tab events,
    // while distinct duplicate-label tab objects (different icons or distinct object refs) emit fallback + focus on close.
    const freshWrap = mount(J3FileBrowser, {
      attachTo: document.body,
      props: {
        explorer: true,
        tabs: [{ label: "Home" }, { label: "Downloads" }],
        path: ["Home"],
        rows: SAMPLE_ROWS,
      },
      global: { plugins: [UI] },
    });
    await freshWrap.findAll('[role="tab"]')[1].trigger("click");
    expect(freshWrap.emitted("tab")).toHaveLength(1);
    expect(freshWrap.findAll('[role="tab"]')[1].attributes("aria-selected")).toBe("true");
    // Unrelated prop refresh with freshly mapped equivalent objects must NOT re-emit tab or reset selection.
    await freshWrap.setProps({
      tabs: [{ label: "Home" }, { label: "Downloads" }],
      path: ["Home", "Downloads"],
    });
    expect(freshWrap.emitted("tab")).toHaveLength(1);
    expect(freshWrap.findAll('[role="tab"]')[1].attributes("aria-selected")).toBe("true");
    // Reordering freshly mapped equivalent objects keeps Downloads selected.
    await freshWrap.setProps({ tabs: [{ label: "Downloads" }, { label: "Home" }] });
    expect(freshWrap.emitted("tab")).toHaveLength(1);
    expect(freshWrap.findAll('[role="tab"]')[0].attributes("aria-selected")).toBe("true");
    freshWrap.unmount();

    const dupTab1 = { label: "Downloads", icon: "folder" };
    const dupTab2 = { label: "Downloads", icon: "download" };
    const dupWrap = mount(J3FileBrowser, {
      attachTo: document.body,
      props: { explorer: true, tabs: [dupTab1, dupTab2], path: ["Home", "Downloads"], rows: SAMPLE_ROWS },
      global: { plugins: [UI] },
    });
    expect(dupWrap.findAll('[role="tab"]')[0].attributes("aria-selected")).toBe("true");
    (dupWrap.findAll(".j3-ex-close")[0].element as HTMLElement).focus();
    await dupWrap.findAll(".j3-ex-close")[0].trigger("click");
    expect(dupWrap.emitted("close-tab")).toEqual([[dupTab1]]);
    await dupWrap.setProps({ tabs: [dupTab2] });
    await dupWrap.vm.$nextTick();
    expect(dupWrap.emitted("tab")?.slice(-1)).toEqual([[dupTab2]]);
    expect(dupWrap.findAll('[role="tab"]')[0].attributes("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(dupWrap.findAll('[role="tab"]')[0].element);
    dupWrap.unmount();

    // Identical-field distinct object references: closing the first surviving duplicate emits fallback and focuses second.
    const sameTab1 = { label: "Downloads", icon: "folder" };
    const sameTab2 = { label: "Downloads", icon: "folder" };
    const sameWrap = mount(J3FileBrowser, {
      attachTo: document.body,
      props: { explorer: true, tabs: [sameTab1, sameTab2], path: ["Home", "Downloads"], rows: SAMPLE_ROWS },
      global: { plugins: [UI] },
    });
    (sameWrap.findAll(".j3-ex-close")[0].element as HTMLElement).focus();
    await sameWrap.setProps({ tabs: [sameTab2] });
    await sameWrap.vm.$nextTick();
    expect(sameWrap.emitted("tab")?.slice(-1)).toEqual([[sameTab2]]);
    expect(document.activeElement).toBe(sameWrap.findAll('[role="tab"]')[0].element);
    sameWrap.unmount();

    // Relocating a focused duplicate-field object tab ([A, B] -> [B] while B focused; [A, B] -> [B, A] while A focused) preserves selection, emits no tab event, and keeps focus on the surviving tab.
    const relocA = { label: "Downloads", icon: "folder" };
    const relocB = { label: "Downloads", icon: "folder" };
    const relocWrap = mount(J3FileBrowser, {
      attachTo: document.body,
      props: { explorer: true, tabs: [relocA, relocB], path: ["Home", "Downloads"], rows: SAMPLE_ROWS },
      global: { plugins: [UI] },
    });
    await relocWrap.findAll('[role="tab"]')[1].trigger("click");
    (relocWrap.findAll('[role="tab"]')[1].element as HTMLElement).focus();
    const tabCountBeforeDrop = relocWrap.emitted("tab")?.length ?? 0;
    await relocWrap.setProps({ tabs: [relocB] });
    await relocWrap.vm.$nextTick();
    expect(relocWrap.emitted("tab")?.length ?? 0).toBe(tabCountBeforeDrop);
    expect(relocWrap.findAll('[role="tab"]')[0].attributes("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(relocWrap.findAll('[role="tab"]')[0].element);
    relocWrap.unmount();

    const reorderWrap = mount(J3FileBrowser, {
      attachTo: document.body,
      props: { explorer: true, tabs: [relocA, relocB], path: ["Home", "Downloads"], rows: SAMPLE_ROWS },
      global: { plugins: [UI] },
    });
    (reorderWrap.findAll('[role="tab"]')[0].element as HTMLElement).focus();
    await reorderWrap.setProps({ tabs: [relocB, relocA] });
    await reorderWrap.vm.$nextTick();
    expect(reorderWrap.emitted("tab")).toBeUndefined();
    expect(reorderWrap.findAll('[role="tab"]')[1].attributes("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(reorderWrap.findAll('[role="tab"]')[1].element);
    reorderWrap.unmount();

    // Same ID-less object repeated twice ([shared, shared]): selecting the second and refreshing keeps the second occurrence active with zero extra tab events.
    const sharedTab = { label: "Downloads", icon: "folder" };
    const sharedWrap = mount(J3FileBrowser, {
      attachTo: document.body,
      props: { explorer: true, tabs: [sharedTab, sharedTab], path: ["Home", "Downloads"], rows: SAMPLE_ROWS },
      global: { plugins: [UI] },
    });
    await sharedWrap.findAll('[role="tab"]')[1].trigger("click");
    const sharedTabCount = sharedWrap.emitted("tab")?.length ?? 0;
    await sharedWrap.setProps({ tabs: [sharedTab, sharedTab] });
    await sharedWrap.vm.$nextTick();
    expect(sharedWrap.emitted("tab")?.length ?? 0).toBe(sharedTabCount);
    expect(sharedWrap.findAll('[role="tab"]')[1].attributes("aria-selected")).toBe("true");
    expect(sharedWrap.findAll('[role="tab"]')[0].attributes("aria-selected")).toBe("false");
    sharedWrap.unmount();

    // 2. Controlled currentPlace preserves label priority over pin ID fallback; uncontrolled pin click + parent path update preserves pin identity.
    const placeWrap = mount(J3FileBrowser, {
      props: {
        explorer: true,
        tabs: ["Downloads"],
        path: ["Home", "Downloads"],
        pinned: [
          { id: "backup", label: "Home" },
          { id: "Desktop", label: "Archive" },
          { id: "desktop-folder", label: "Desktop" },
          { label: "Downloads" },
        ],
        currentPlace: "Desktop",
        rows: SAMPLE_ROWS,
      },
      global: { plugins: [UI] },
    });
    await placeWrap.findAll(".j3-ex-place")[1].trigger("click"); // Gallery
    expect(placeWrap.emitted("place")).toEqual([["Gallery"]]);
    expect(placeWrap.findAll('.j3-ex-place[aria-current="page"]')).toHaveLength(1);
    // Exact label match ("Desktop" -> id: desktop-folder) wins ahead of pin ID fallback (id: "Desktop", label: "Archive").
    expect(placeWrap.findAll(".j3-ex-place--pinned")[2].attributes("aria-current")).toBe("page");
    expect(placeWrap.findAll(".j3-ex-place--pinned")[1].attributes("aria-current")).toBeUndefined();
    expect(placeWrap.findAll(".j3-ex-place")[1].attributes("aria-current")).toBeUndefined();

    // Controlled label "Home" resolves strictly to built-in Home, while "backup" resolves via ID fallback to the pinned folder.
    await placeWrap.setProps({ currentPlace: "Home" });
    expect(placeWrap.findAll('.j3-ex-place[aria-current="page"]')).toHaveLength(1);
    expect(placeWrap.findAll(".j3-ex-place")[0].attributes("aria-current")).toBe("page");
    expect(placeWrap.findAll(".j3-ex-place--pinned")[0].attributes("aria-current")).toBeUndefined();
    await placeWrap.setProps({ currentPlace: "backup" });
    expect(placeWrap.findAll('.j3-ex-place[aria-current="page"]')).toHaveLength(1);
    expect(placeWrap.findAll(".j3-ex-place--pinned")[0].attributes("aria-current")).toBe("page");

    // Uncontrolled mode: clicking pinned { id: "backup", label: "Home" } and updating path to the emitted segment keeps only that pin active.
    await placeWrap.setProps({ currentPlace: undefined });
    expect(placeWrap.findAll(".j3-ex-place").find((b) => b.text().includes("Downloads"))?.attributes("aria-current")).toBe("page");
    await placeWrap.findAll(".j3-ex-place--pinned")[0].trigger("click");
    const emittedPin = placeWrap.emitted("place")?.slice(-1)[0][0] as { id: string; label: string };
    await placeWrap.setProps({ path: [emittedPin] });
    await placeWrap.vm.$nextTick();
    expect(placeWrap.findAll('.j3-ex-place[aria-current="page"]')).toHaveLength(1);
    expect(placeWrap.findAll(".j3-ex-place--pinned")[0].attributes("aria-current")).toBe("page");
    expect(placeWrap.findAll(".j3-ex-place")[0].attributes("aria-current")).toBeUndefined();

    // Clicking a breadcrumb carrying explicit pin ID { id: "backup", label: "Home" } activates that pin (not built-in Home) and emits the original navigate payload.
    const pinCrumb = { id: "backup", label: "Home" };
    await placeWrap.setProps({ path: [pinCrumb, "Subfolder"] });
    await placeWrap.findAll(".j3-ex-place")[1].trigger("click"); // move active nav away to Gallery first
    expect(placeWrap.findAll(".j3-ex-place")[1].attributes("aria-current")).toBe("page");
    await placeWrap.findAll(".j3-ex-crumb-btn")[0].trigger("click");
    expect(placeWrap.emitted("navigate")?.slice(-1)).toEqual([[pinCrumb]]);
    expect(placeWrap.findAll('.j3-ex-place[aria-current="page"]')).toHaveLength(1);
    expect(placeWrap.findAll(".j3-ex-place--pinned")[0].attributes("aria-current")).toBe("page");
    expect(placeWrap.findAll(".j3-ex-place")[0].attributes("aria-current")).toBeUndefined();
    placeWrap.unmount();

    // 3. Mixed date formats (legacy 1970 ms 86400000, ISO 1971, ISO 1980, explicit timeUnit:"s" 946684800, MMDD shorthand, RFC GMT, Unix ms, unparseable, missing) and explicit bytes:0 sort deterministically.
    const mixedRows: J3FileBrowserRow[] = [
      { id: "ms1970", name: "ms1970.txt", time: Date.UTC(1970, 0, 2), date: "1970-01-02", bytes: 64 },
      { id: "iso71", name: "iso1971.txt", date: "1971-01-01T00:00:00Z", bytes: 96 },
      { id: "iso80", name: "iso1980.txt", date: "1980-01-01", bytes: 0 },
      { id: "sec2000", name: "sec2000.txt", time: 946684800, timeUnit: "s", date: "Jan 1, 2000", bytes: 128 },
      { id: "mmdd", name: "mmdd.txt", time: 1210.0900, date: "Dec 10, 09:00", bytes: 512 },
      { id: "gmt2020", name: "gmt2020.txt", date: "Wed, 01 Jan 2020 00:00:00 GMT", size: "2 KB" },
      { id: "ms2024", name: "ms2024.txt", time: 1704067200000, date: "2024-01-01", bytes: 4096 },
      { id: "bad", name: "unparseable.txt", date: "Unknown date" },
      { id: "missing", name: "missing.txt" },
    ];
    const sortWrap = mount(J3FileBrowser, {
      attachTo: document.body,
      props: {
        explorer: true,
        tabs: ["Downloads"],
        path: ["Home", "Downloads"],
        rows: mixedRows,
        selected: "iso80",
      },
      global: { plugins: [UI] },
    });
    // Default sort is Date descending: 2024 ms -> 2020 GMT -> Dec 2000 MMDD -> Jan 2000 s -> 1980 ISO -> 1971 ISO -> 1970 ms -> unparseable -> missing.
    expect(sortWrap.findAll(".j3-ex-row .j3-ex-cell-name").map((el) => el.text())).toEqual([
      "ms2024.txt",
      "gmt2020.txt",
      "mmdd.txt",
      "sec2000.txt",
      "iso1980.txt",
      "iso1971.txt",
      "ms1970.txt",
      "unparseable.txt",
      "missing.txt",
    ]);
    // Sort by Size ascending: explicit bytes:0 comes FIRST (not treated as missing), missing last.
    await sortWrap.findAll(".j3-ex-sort")[3].trigger("click"); // desc
    await sortWrap.findAll(".j3-ex-sort")[3].trigger("click"); // asc
    expect(sortWrap.findAll(".j3-ex-row .j3-ex-cell-name").map((el) => el.text())).toEqual([
      "iso1980.txt",
      "ms1970.txt",
      "iso1971.txt",
      "sec2000.txt",
      "mmdd.txt",
      "gmt2020.txt",
      "ms2024.txt",
      "missing.txt",
      "unparseable.txt",
    ]);

    // Overlapping numeric value (1210) across explicit timeUnit "mmdd", "s", and "ms" sorts distinctly by unit (Dec 10 2000 -> 1210 s -> 1210 ms).
    const unitWrap = mount(J3FileBrowser, {
      props: {
        explorer: true,
        tabs: ["Downloads"],
        path: ["Home", "Downloads"],
        rows: [
          { id: "u-ms", name: "unit-ms.txt", time: 1210, timeUnit: "ms", date: "1970-01-01" },
          { id: "u-mmdd", name: "unit-mmdd.txt", time: 1210, timeUnit: "mmdd", date: "Dec 10" },
          { id: "u-s", name: "unit-s.txt", time: 1210, timeUnit: "s", date: "1970-01-01 00:20" },
        ],
      },
      global: { plugins: [UI] },
    });
    expect(unitWrap.findAll(".j3-ex-row .j3-ex-cell-name").map((el) => el.text())).toEqual([
      "unit-mmdd.txt",
      "unit-s.txt",
      "unit-ms.txt",
    ]);
    unitWrap.unmount();

    // 4. Toolbar retains focus/tabindex=0 on Sort when selection clears AND recovers focus if the focused command (Delete) becomes disabled.
    const sortMenuBtn = sortWrap.findAll('[role="toolbar"] button').find((b) => b.text().includes("Sort"))!;
    (sortMenuBtn.element as HTMLElement).focus();
    await sortMenuBtn.trigger("focusin");
    expect(sortMenuBtn.attributes("tabindex")).toBe("0");
    await sortWrap.setProps({ selected: undefined });
    await sortWrap.vm.$nextTick();
    expect(sortMenuBtn.attributes("tabindex")).toBe("0");

    await sortWrap.setProps({ selected: "iso80" });
    await sortWrap.vm.$nextTick();
    const deleteBtn = sortWrap.get('[role="toolbar"] button[aria-label="Delete"]');
    expect(deleteBtn.attributes("disabled")).toBeUndefined();
    (deleteBtn.element as HTMLElement).focus();
    await deleteBtn.trigger("focusin");
    expect(document.activeElement).toBe(deleteBtn.element);
    await sortWrap.setProps({ selected: undefined });
    await sortWrap.vm.$nextTick();
    expect(deleteBtn.attributes("disabled")).toBeDefined();
    expect(document.activeElement).not.toBe(deleteBtn.element);
    expect((document.activeElement as HTMLElement)?.getAttribute("tabindex")).toBe("0");
    sortWrap.unmount();

    // 5. Column widths reconcile cleanly when list shrinks (before/during drag, on Escape cancellation, and on 1 px post-shrink move), plus narrow-grid ARIA indices.
    const roCallbacks: Array<(entries: Array<{ target: Element; contentRect: { width: number } }>) => void> = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(cb: (entries: Array<{ target: Element; contentRect: { width: number } }>) => void) {
          roCallbacks.push(cb);
        }
        observe() {}
        disconnect() {}
      },
    );
    const shrinkWrap = mount(J3FileBrowser, {
      attachTo: document.body,
      props: { explorer: true, tabs: ["Downloads"], path: ["Home", "Downloads"], rows: SAMPLE_ROWS },
      global: { plugins: [UI] },
    });
    const listEl = shrinkWrap.get(".j3-ex-list").element;
    const expEl = shrinkWrap.get(".j3-explorer").element;
    Object.defineProperty(listEl, "clientWidth", { configurable: true, get: () => 900 });
    for (const cb of roCallbacks) cb([{ target: listEl, contentRect: { width: 900 } }]);
    await shrinkWrap.vm.$nextTick();

    // Drag separator 0 far left to grow Date to max (576 px).
    const sep0 = shrinkWrap.findAll('[role="separator"].j3-ex-resize')[0];
    await sep0.trigger("pointerdown", { button: 0, isPrimary: true, pointerId: 3, clientX: 600 });
    window.dispatchEvent(new PointerEvent("pointermove", { pointerId: 3, clientX: 0 }));
    window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 3, clientX: 0 }));
    await shrinkWrap.vm.$nextTick();
    expect(Number(sep0.attributes("aria-valuenow"))).toBe(576);

    // Start a NEW drag while Date is 576 px, shrink list to 640 px mid-drag, then press Escape: cancelled width stays reconciled (<= aria-valuemax).
    await sep0.trigger("pointerdown", { button: 0, isPrimary: true, pointerId: 4, clientX: 400 });
    Object.defineProperty(listEl, "clientWidth", { configurable: true, get: () => 640 });
    for (const cb of roCallbacks) cb([{ target: listEl, contentRect: { width: 640 } }]);
    await shrinkWrap.vm.$nextTick();
    const reconciledAfterShrink = Number(sep0.attributes("aria-valuenow"));
    expect(reconciledAfterShrink).toBeLessThanOrEqual(Number(sep0.attributes("aria-valuemax")));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await shrinkWrap.vm.$nextTick();
    expect(Number(sep0.attributes("aria-valuenow"))).toBeLessThanOrEqual(Number(sep0.attributes("aria-valuemax")));

    // Re-expand to 900 px, enlarge Date to 350 px, start a drag, shrink to 640 px mid-drag, then move pointer 1 px: no sudden jump to 316 px.
    Object.defineProperty(listEl, "clientWidth", { configurable: true, get: () => 900 });
    for (const cb of roCallbacks) cb([{ target: listEl, contentRect: { width: 900 } }]);
    await sep0.trigger("keydown", { key: "Home" });
    await sep0.trigger("pointerdown", { button: 0, isPrimary: true, pointerId: 5, clientX: 500 });
    window.dispatchEvent(new PointerEvent("pointermove", { pointerId: 5, clientX: 290 })); // Date = 350
    await shrinkWrap.vm.$nextTick();
    Object.defineProperty(listEl, "clientWidth", { configurable: true, get: () => 640 });
    for (const cb of roCallbacks) cb([{ target: listEl, contentRect: { width: 640 } }]);
    await shrinkWrap.vm.$nextTick();
    const beforeOnePx = Number(sep0.attributes("aria-valuenow"));
    window.dispatchEvent(new PointerEvent("pointermove", { pointerId: 5, clientX: 291 })); // +1 px move
    await shrinkWrap.vm.$nextTick();
    expect(Math.abs(Number(sep0.attributes("aria-valuenow")) - beforeOnePx)).toBeLessThanOrEqual(1);
    window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 5, clientX: 291 }));

    // Shrink explorer container to 460 px (<= 480 px): exact narrow-grid aria-colcount=3, aria-colspan=3, and aria-colindex 1/2/3.
    Object.defineProperty(expEl, "clientWidth", { configurable: true, get: () => 460 });
    for (const cb of roCallbacks) cb([{ target: expEl, contentRect: { width: 460 } }]);
    await shrinkWrap.vm.$nextTick();
    expect(shrinkWrap.get('[role="grid"]').attributes("aria-colcount")).toBe("3");
    expect(shrinkWrap.get('.j3-ex-group-row [role="rowheader"]').attributes("aria-colspan")).toBe("3");
    const visibleHeaders = shrinkWrap.findAll('.j3-ex-head [role="columnheader"]').filter((h) => h.attributes("aria-colindex") !== undefined);
    expect(visibleHeaders.map((h) => h.attributes("aria-colindex"))).toEqual(["1", "2", "3"]);
    const firstRowCells = shrinkWrap.get(".j3-ex-row").findAll('[role="gridcell"]').filter((c) => c.attributes("aria-colindex") !== undefined);
    expect(firstRowCells.map((c) => c.attributes("aria-colindex"))).toEqual(["1", "2", "3"]);
    shrinkWrap.unmount();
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

  it("forwards compactFolders to J3Tree in classic and explorer modes (#1208)", () => {
    const nested = [{ id: "a", label: "a", children: [{ id: "b", label: "b", children: [{ id: "c", label: "c", children: ["leaf.md"] }] }] }];
    const classic = mount(J3FileBrowser, { props: { items: nested, compactFolders: true }, global: { plugins: [UI] } });
    expect(classic.findAll('[role="treeitem"]').map((el) => el.text())).toEqual(["a/b/c"]);
    classic.unmount();

    const explorer = mount(J3FileBrowser, { props: { explorer: true, items: nested, compactFolders: true }, global: { plugins: [UI] } });
    expect(explorer.findAll('[role="treeitem"]').map((el) => el.text())).toEqual(["a/b/c"]);
    explorer.unmount();
  });
});
