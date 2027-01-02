import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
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

  it("holds button order while scrolling the bottom strip and updates badges in place until idle (#1208)", async () => {
    vi.useFakeTimers();
    const items = ref([
      { id: "home", label: "Home", icon: "home", badge: 1 },
      { id: "inbox", label: "Inbox", icon: "mail", badge: 2 },
    ]);
    const wrapper = mount(defineComponent(() => () =>
      h(J3Provider, null, () => h(J3NavRail, { items: items.value, mode: "bottom" })),
    ), { attachTo: document.body, global: { plugins: [UI] } });
    try {
      wrapper.get(".j3-nav-rail-strip").element.dispatchEvent(new Event("scroll"));
      items.value = [
        { id: "inbox", label: "Inbox", icon: "mail", badge: 7 },
        { id: "home", label: "Home", icon: "home", badge: 1 },
      ];
      await nextTick();
      expect(wrapper.findAll("[data-j3-rail-item]").map((el) => el.attributes("data-j3-rail-item"))).toEqual(["home", "inbox"]);
      expect(wrapper.findAll(".j3-nav-rail-badge")[1]!.text().trim()).toBe("7");

      vi.advanceTimersByTime(260);
      await nextTick();
      expect(wrapper.findAll("[data-j3-rail-item]").map((el) => el.attributes("data-j3-rail-item"))).toEqual(["inbox", "home"]);
    } finally {
      wrapper.unmount();
      vi.useRealTimers();
    }
  });
});
