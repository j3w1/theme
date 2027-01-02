import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import UI, { J3NavRail, J3Provider, type J3NavRailItem } from "../src/index";

enableAutoUnmount(afterEach);

afterEach(() => {
  vi.restoreAllMocks();
});

const ITEMS: J3NavRailItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "inbox", label: "Inbox", icon: "inbox", badge: 3, badgeTooltip: "3 waiting" },
  { id: "work", label: "Work", icon: "work" },
  { id: "chat", label: "Chat", icon: "chat" },
  { id: "agents", label: "Agents", icon: "agents" },
];

const UTILITIES: J3NavRailItem[] = [
  { id: "settings", label: "Settings", icon: "gear" },
];

describe("J3NavRail", () => {
  it("exports J3NavRail and registers it globally via the UI plugin", () => {
    const wrapper = mount(
      { template: '<J3Provider><J3NavRail :items="items" mode="wide" /></J3Provider>', data: () => ({ items: ITEMS }) },
      { global: { plugins: [UI] } },
    );
    expect(wrapper.find('[data-j3-cmp="J3NavRail"]').exists()).toBe(true);
  });

  it("renders icon and word inside each button, separates utilities, and marks only the active item with aria-current", async () => {
    const wrapper = mount(J3NavRail, {
      props: { items: ITEMS, utilityItems: UTILITIES, modelValue: "inbox", mode: "wide" },
      global: { plugins: [UI] },
    });

    const nav = wrapper.find("nav");
    expect(nav.attributes("aria-label")).toBe("Workspace navigation");
    expect(nav.attributes("data-j3-mode")).toBe("wide");
    expect(nav.attributes("data-j3-nav-width")).toBe("76");

    const buttons = wrapper.findAll(".j3-nav-rail-btn");
    expect(buttons).toHaveLength(6);
    expect(buttons[1].attributes("aria-current")).toBe("page");
    expect(buttons[0].attributes("aria-current")).toBeUndefined();
    expect(buttons[1].attributes("aria-label")).toBe("Inbox · 3 waiting");
    expect(buttons[1].find(".j3-nav-rail-label").text()).toBe("Inbox");
    expect(buttons[1].find(".j3-nav-rail-icon").exists()).toBe(true);
    expect(wrapper.find(".j3-nav-rail-badge").text()).toBe("3");
    expect(wrapper.find(".j3-nav-rail-utilities").exists()).toBe(true);

    await buttons[2].trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([["work"]]);
    expect(wrapper.emitted("select")?.[0]?.[0]).toEqual(ITEMS[2]);
  });

  it("supports uncontrolled selection and ignores clicks on disabled items", async () => {
    const items: J3NavRailItem[] = [
      { id: "home", label: "Home", icon: "home" },
      { id: "locked", label: "Locked", icon: "key", disabled: true },
    ];
    const wrapper = mount(J3NavRail, { props: { items, mode: "wide" } });
    const buttons = wrapper.findAll(".j3-nav-rail-btn");

    await buttons[1].trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(buttons[1].attributes("aria-disabled")).toBe("true");

    await buttons[0].trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([["home"]]);
    expect(buttons[0].attributes("aria-current")).toBe("page");
  });

  it("switches responsive widths automatically and renders a horizontal bottom strip with no More button below 600 px", async () => {
    const setWidth = async (width: number) => {
      Object.defineProperty(window, "innerWidth", { value: width, configurable: true, writable: true });
      window.dispatchEvent(new Event("resize"));
      await nextTick();
    };

    Object.defineProperty(window, "innerWidth", { value: 1440, configurable: true, writable: true });
    const wrapper = mount(J3NavRail, { props: { items: ITEMS, utilityItems: UTILITIES, modelValue: "home" } });
    await nextTick();
    expect(wrapper.find("nav").attributes("data-j3-mode")).toBe("wide");
    expect(wrapper.find("nav").attributes("data-j3-nav-width")).toBe("76");

    await setWidth(960);
    expect(wrapper.find("nav").attributes("data-j3-mode")).toBe("tablet");
    expect(wrapper.find("nav").attributes("data-j3-nav-width")).toBe("68");

    await setWidth(768);
    expect(wrapper.find("nav").attributes("data-j3-mode")).toBe("fold");
    expect(wrapper.find("nav").attributes("data-j3-nav-width")).toBe("60");

    await setWidth(412);
    expect(wrapper.find("nav").attributes("data-j3-mode")).toBe("bottom");
    expect(wrapper.find(".j3-nav-rail-strip").exists()).toBe(true);
    const cells = wrapper.findAll(".j3-nav-rail-cell");
    expect(cells).toHaveLength(6);
    expect(wrapper.text()).not.toContain("More");
  });

  it("renders safe href links as anchors and refuses javascript: URLs", () => {
    const wrapper = mount(J3NavRail, {
      props: {
        mode: "wide",
        items: [
          { id: "docs", label: "Docs", icon: "layers", href: "/docs" },
          { id: "bad", label: "Bad", icon: "key", href: "javascript:alert(1)" },
        ],
      },
    });
    const btns = wrapper.findAll(".j3-nav-rail-btn");
    expect(btns[0].element.tagName).toBe("A");
    expect(btns[0].attributes("href")).toBe("/docs");
    expect(btns[1].element.tagName).toBe("BUTTON");
    expect(btns[1].attributes("href")).toBeUndefined();
  });

  it("leaves modified clicks on links and external target=_blank clicks native without mutating active state (a4.4)", async () => {
    const wrapper = mount(J3NavRail, {
      props: {
        mode: "wide",
        items: [
          { id: "home", label: "Home", icon: "home" },
          { id: "docs", label: "Docs", icon: "layers", href: "/docs" },
          { id: "ext", label: "External", icon: "globe", href: "https://example.com" },
        ],
      },
      global: { plugins: [UI] },
    });
    const btns = wrapper.findAll(".j3-nav-rail-btn");
    await btns[0].trigger("click");
    expect(btns[0].attributes("aria-current")).toBe("page");

    await btns[1].trigger("click", { ctrlKey: true });
    expect(wrapper.emitted("update:modelValue")).toEqual([["home"]]);
    expect(btns[1].attributes("aria-current")).toBeUndefined();

    await btns[2].trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([["home"]]);
    expect(btns[2].attributes("aria-current")).toBeUndefined();
  });

  it("preserves forced-colors active HighlightText hover/focus rules and standalone selectable CSS rules (a4.3, a4.6, a5.2)", () => {
    const css = readFileSync(path.resolve(__dirname, "../src/styles/components/j3navrail.css"), "utf8");
    expect(css).toContain("forced-color-adjust: none;");
    const forcedBlock = css.slice(css.indexOf("@media (forced-colors: active)"));
    expect(forcedBlock).toContain(".j3-nav-rail-btn.j3-nav-rail-btn--active:hover:not(:disabled):not(.j3-nav-rail-btn--disabled)");
    expect(forcedBlock).toContain(".j3-nav-rail-btn.j3-nav-rail-btn--active:focus-visible");
    expect(forcedBlock).toContain("outline-color: HighlightText;");

    const baseCss = readFileSync(path.resolve(__dirname, "../src/styles/base.css"), "utf8");
    expect(baseCss).toContain(".j3-nav-rail");

    const wrapper = mount(J3NavRail, { props: { items: ITEMS, mode: "wide" }, global: { plugins: [UI] } });
    expect(wrapper.find("nav").attributes("data-j3-selectable")).toBe("false");
  });

  it("renders cleanly on the server (SSR)", async () => {
    const app = createSSRApp({
      render: () => h(J3Provider, null, () => h(J3NavRail, { items: ITEMS, utilityItems: UTILITIES, modelValue: "inbox" })),
    }).use(UI);
    const html = await renderToString(app);
    expect(html).toContain('data-j3-cmp="J3NavRail"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("Inbox");
  });

  it("shows at most one live mark per button with urgency priority failed > needs-you > working", () => {
    const items: J3NavRailItem[] = [
      { id: "a", label: "Alpha", icon: "home", failed: 2, needsYou: 5, working: 3 },
      { id: "b", label: "Beta", icon: "inbox", needsYou: 4, working: 2 },
      { id: "c", label: "Gamma", icon: "work", working: 2 },
      { id: "d", label: "Delta", icon: "chat" },
    ];
    const wrapper = mount(J3NavRail, { props: { items, mode: "wide" }, global: { plugins: [UI] } });
    const rows = wrapper.findAll(".j3-nav-rail-row");
    expect(rows[0].findAll("[data-j3-rail-mark]")).toHaveLength(1);
    expect(rows[0].find('[data-j3-rail-mark="failed"]').text()).toBe("2");
    expect(rows[0].find(".j3-nav-rail-btn").attributes("aria-label")).toBe("Alpha · 2 failed");

    expect(rows[1].findAll("[data-j3-rail-mark]")).toHaveLength(1);
    expect(rows[1].find('[data-j3-rail-mark="needs-you"]').text()).toBe("4");
    expect(rows[1].find(".j3-nav-rail-btn").attributes("aria-label")).toBe("Beta · 4 waiting");

    expect(rows[2].findAll("[data-j3-rail-mark]")).toHaveLength(1);
    expect(rows[2].find('[data-j3-rail-mark="working"]').exists()).toBe(true);
    expect(rows[2].findAll(".j3-nav-rail-working-dot")).toHaveLength(8);
    expect(rows[2].find(".j3-nav-rail-btn").attributes("aria-label")).toBe("Gamma · 2 working");

    expect(rows[3].findAll("[data-j3-rail-mark]")).toHaveLength(0);
  });

  it("renders the top Search button with shortcut in rail modes and omits it on closed phones", async () => {
    const wide = mount(J3NavRail, {
      props: { items: ITEMS, mode: "wide", searchShortcut: "Ctrl+K" },
      global: { plugins: [UI] },
    });
    const searchBtn = wide.find('[data-j3-rail-search="true"]');
    expect(searchBtn.exists()).toBe(true);
    expect(searchBtn.attributes("aria-label")).toBe("Search (Ctrl+K)");
    expect(searchBtn.find('[data-j3-rail-search-kbd="true"]').text()).toBe("Ctrl+K");
    await searchBtn.trigger("click");
    expect(wide.emitted("search")).toEqual([[]]);

    const fold = mount(J3NavRail, {
      props: { items: ITEMS, mode: "fold", searchShortcut: "Ctrl+K" },
      global: { plugins: [UI] },
    });
    expect(fold.find('[data-j3-rail-search="true"]').exists()).toBe(true);

    const phone = mount(J3NavRail, {
      props: { items: ITEMS, mode: "bottom", searchShortcut: "Ctrl+K" },
      global: { plugins: [UI] },
    });
    expect(phone.find('[data-j3-rail-search="true"]').exists()).toBe(false);
  });

  it("reorders primary items via keyboard on desktop and phone and persists only via app-supplied storage", async () => {
    const store = new Map<string, string>();
    const memoryStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    };

    const wrapper = mount(J3NavRail, {
      attachTo: document.body,
      props: { items: ITEMS, utilityItems: UTILITIES, mode: "wide", reorderable: true, storage: memoryStorage, storageKey: "test-rail-order" },
      global: { plugins: [UI] },
    });
    await nextTick();

    const inboxBtn = wrapper.find('[data-j3-rail-item="inbox"]');
    (inboxBtn.element as HTMLElement).focus();
    await inboxBtn.trigger("keydown", { key: "ArrowUp", altKey: true });
    await nextTick();

    const orderedIds = wrapper.findAll("[data-j3-rail-primary-item]").map((el) => el.attributes("data-j3-rail-primary-item"));
    expect(orderedIds[0]).toBe("inbox");
    expect(orderedIds[1]).toBe("home");
    expect(wrapper.emitted("reorder")?.[0]).toEqual([["inbox", "home", "work", "chat", "agents"], "rail"]);
    expect(JSON.parse(store.get("test-rail-order:rail")!)).toEqual(["inbox", "home", "work", "chat", "agents"]);
    expect(wrapper.find('[role="status"]').text()).toContain("Moved Inbox to position 1 of 5");

    // Phone bottom mode keeps its own separate storage scope (does not scramble rail order)
    const phone = mount(J3NavRail, {
      attachTo: document.body,
      props: { items: ITEMS, utilityItems: UTILITIES, mode: "bottom", reorderable: true, storage: memoryStorage, storageKey: "test-rail-order" },
      global: { plugins: [UI] },
    });
    await nextTick();
    expect(phone.findAll("[data-j3-rail-primary-item]").map((el) => el.attributes("data-j3-rail-primary-item"))).toEqual([
      "home",
      "inbox",
      "work",
      "chat",
      "agents",
    ]);

    // Opening Button order sheet on phone lets Pin/Up/Down and Reset update live and save under :bottom scope
    phone.vm.openReorder();
    await nextTick();
    expect(phone.find('[data-j3-rail-reorder-dialog="true"]').exists()).toBe(true);
    await phone.find('[data-j3-rail-pin="agents"]').trigger("click");
    await nextTick();
    expect(phone.findAll("[data-j3-rail-primary-item]").map((el) => el.attributes("data-j3-rail-primary-item"))[0]).toBe("agents");
    expect(JSON.parse(store.get("test-rail-order:bottom")!)[0]).toBe("agents");
    expect(JSON.parse(store.get("test-rail-order:rail")!)[0]).toBe("inbox");

    await phone.find('[data-j3-rail-reset="true"]').trigger("click");
    await nextTick();
    expect(phone.findAll("[data-j3-rail-primary-item]").map((el) => el.attributes("data-j3-rail-primary-item"))[0]).toBe("home");
    expect(store.has("test-rail-order:bottom")).toBe(false);

    // Failed storage write rolls back order and emits reorder-error
    const failingStorage = {
      getItem: () => null,
      setItem: () => { throw new Error("quota exceeded"); },
    };
    const rollbackRail = mount(J3NavRail, {
      props: { items: ITEMS, mode: "wide", reorderable: true, storage: failingStorage, storageKey: "fail-order" },
      global: { plugins: [UI] },
    });
    await rollbackRail.find('[data-j3-rail-item="inbox"]').trigger("keydown", { key: "ArrowUp", altKey: true });
    await nextTick();
    expect(rollbackRail.emitted("reorder-error")).toHaveLength(1);
    expect(rollbackRail.findAll("[data-j3-rail-primary-item]").map((el) => el.attributes("data-j3-rail-primary-item"))[0]).toBe("home");

    // Verify no browser storage references exist in J3NavRail source
    const src = readFileSync(path.resolve(__dirname, "../src/components/J3NavRail.vue"), "utf8");
    expect(src).not.toMatch(/\b(?:localStorage|sessionStorage)\b/);
  });

  it("opens right-click context menu on vertical rail and respects locked items", async () => {
    const items: J3NavRailItem[] = [
      { id: "home", label: "Home", icon: "home", locked: true },
      { id: "inbox", label: "Inbox", icon: "inbox" },
      { id: "work", label: "Work", icon: "work" },
    ];
    const wrapper = mount(J3NavRail, {
      attachTo: document.body,
      props: { items, mode: "wide", reorderable: true },
      global: { plugins: [UI] },
    });

    await wrapper.find('[data-j3-rail-item="work"]').trigger("contextmenu", { clientX: 40, clientY: 120 });
    await nextTick();
    expect(wrapper.find('[data-j3-rail-context-menu="true"]').exists()).toBe(true);
    await wrapper.find('[data-j3-rail-menu-action="pin"]').trigger("click");
    await nextTick();
    // Home is locked at slot 0, so pinning Work places it at slot 1 (first movable slot)
    expect(wrapper.findAll("[data-j3-rail-primary-item]").map((el) => el.attributes("data-j3-rail-primary-item"))).toEqual([
      "home",
      "work",
      "inbox",
    ]);
  });
});
