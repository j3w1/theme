import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, inject, nextTick, ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, {
  J3AppBar,
  J3Button,
  J3Provider,
  J3RouteProgress,
  J3Tabs,
  J3_APP_BAR_VERSION_KEY,
  VERSION,
  type J3AppBarVersionContext,
} from "../src/index";
import { version as pkgVersion } from "../package.json";
import {
  appBarAppPart,
  appBarFullVersion,
  appBarShortVersion,
  appBarThemeVersion,
} from "../src/metadata/app-bar";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("keeps the app bar version in sync with the exported VERSION constant", () => {
  const themeVersion = appBarThemeVersion(pkgVersion);
  expect(pkgVersion).toBe(VERSION);
  expect(themeVersion).toBe(`theme ${VERSION}`);
  expect(appBarShortVersion(themeVersion)).toBe(VERSION);
  expect(appBarShortVersion("theme 5.0.0 · v1.38")).toBe("v1.38");
  expect(appBarShortVersion("theme 5.0.0")).toBe("5.0.0");
});

it("parses legacy version and explicit appVersion exactly like v1.38 appbar.js", () => {
  expect(appBarAppPart("theme 5.0.0 · v1.38")).toBe("");
  expect(appBarAppPart("theme 4.0.0 · v1.19")).toBe("");
  expect(appBarAppPart("theme 5.0.0 · v1.20-f · China v21.1")).toBe("China v21.1");
  expect(appBarAppPart("theme 5.0.0 · Dev v4.0 · EU")).toBe("Dev v4.0 · EU");
  expect(appBarAppPart("v1.38 · Ops v2")).toBe("Ops v2");
  expect(appBarFullVersion("theme 5.0.0-alpha.0", "theme 4.0.0 · v1.19")).toBe("theme 5.0.0-alpha.0");
  expect(appBarFullVersion("theme 5.0.0-alpha.0", "theme 4.0.0 · v1.19 · China v21.1")).toBe(
    "theme 5.0.0-alpha.0 · China v21.1",
  );
  expect(appBarFullVersion("theme 5.0.0-alpha.0", "theme 4.0.0 · Stale", "  Dev v4.0  ")).toBe(
    "theme 5.0.0-alpha.0 · Dev v4.0",
  );
  expect(appBarFullVersion("theme 5.0.0-alpha.0", "theme 4.0.0 · Ignored", "   ")).toBe("theme 5.0.0-alpha.0");
});

it("renders header landmark, brand, inline tabs, version stamp, tooltip, and chrome selectable default", () => {
  const wrapper = mount(() =>
    h(J3Provider, null, () =>
      h(
        J3AppBar,
        { brand: "app" },
        {
          default: () => h(J3Tabs, { label: "Sections", items: ["Work", "Logs"], modelValue: "Work" }),
        },
      ),
    ),
  );
  const header = wrapper.find("header.j3-app-bar");
  expect(header.exists()).toBe(true);
  expect(header.attributes("data-j3-cmp")).toBe("J3AppBar");
  expect(header.attributes("data-j3-selectable")).toBe("false");

  const row = header.find(".j3-app-bar-row");
  expect(row.attributes("data-fit")).toBe("full");
  expect(row.attributes("data-wrap")).toBeUndefined();
  expect(header.find("strong.j3-app-bar-brand").text()).toBe("app");
  expect(header.find('[role="tablist"]').exists()).toBe(true);

  const stamp = header.find("small.j3-app-bar-version");
  expect(stamp.attributes("tabindex")).toBe("0");
  expect(stamp.attributes("aria-label")).toBe(`theme ${VERSION}`);
  expect(stamp.find(".j3-app-bar-stamp-full").text()).toBe(`theme ${VERSION}`);
  expect(stamp.find(".j3-app-bar-stamp-short").text()).toBe(VERSION);
  expect(header.find('[role="tooltip"]').text()).toBe(`theme ${VERSION}`);

  // Fallback More popover trigger is a real J3Button with accessible name
  const fallbackTrigger = header.find(".j3-app-bar-stamp-fallback button.j3-button");
  expect(fallbackTrigger.exists()).toBe(true);
  expect(fallbackTrigger.attributes("aria-label")).toBe("More");
  expect(fallbackTrigger.attributes("aria-expanded")).toBe("false");
});

it("supports #brand, #actions, #agents ordering, #place, #tabs, and bottomTabs landmark", () => {
  // Without #agents, #actions sits inside .j3-app-bar-end after the version stamp
  const withoutAgents = mount(J3AppBar, {
    props: { brand: "Ignored" },
    slots: {
      brand: () => h("span", { class: "custom-brand" }, "Custom"),
      actions: () => h("span", { class: "my-action" }, "Act"),
      place: () => h("span", { class: "my-place" }, "Orders / 4471"),
      tabs: () => h("span", { class: "my-tabs" }, "Subtabs"),
    },
  });
  expect(withoutAgents.find("strong.j3-app-bar-brand").exists()).toBe(false);
  expect(withoutAgents.find(".custom-brand").text()).toBe("Custom");
  expect(withoutAgents.find(".j3-app-bar-end .my-action").exists()).toBe(true);
  expect(withoutAgents.find(".j3-app-bar-place .my-place").text()).toBe("Orders / 4471");
  expect(withoutAgents.find("nav.j3-bottom-tabs").exists()).toBe(false);
  expect(withoutAgents.find(".my-tabs").exists()).toBe(true);

  // With #agents, #actions sits before .j3-app-bar-end and #agents sits inside .j3-app-bar-end after the stamp
  const withAgents = mount(J3AppBar, {
    props: { brand: "Workspace", bottomTabs: true, appVersion: "China v21.1" },
    slots: {
      actions: () => h("span", { class: "my-action" }, "Stop"),
      agents: () => h("span", { class: "my-agents" }, "Agents 3"),
      tabs: () => h("span", { class: "my-tabs" }, "Queue"),
    },
  });
  expect(withAgents.find(".j3-app-bar-end .my-action").exists()).toBe(false);
  expect(withAgents.find(".j3-app-bar-row > .my-action").exists()).toBe(true);
  expect(withAgents.find(".j3-app-bar-end .my-agents").exists()).toBe(true);
  const nav = withAgents.find("nav.j3-bottom-tabs");
  expect(nav.exists()).toBe(true);
  expect(nav.attributes("aria-label")).toBe("Main destinations");
  expect(nav.find(".my-tabs").exists()).toBe(true);
  expect(withAgents.find("small.j3-app-bar-version").attributes("aria-label")).toBe(
    `theme ${VERSION} · China v21.1`,
  );
});

it("respects selectable override and provider scope", () => {
  const inherited = mount(() =>
    h(J3Provider, { selectable: true }, () => h(J3AppBar, { brand: "App" })),
  );
  expect(inherited.find("header.j3-app-bar").attributes("data-j3-selectable")).toBe("true");

  const explicit = mount(J3AppBar, { props: { brand: "App", selectable: "all" } });
  expect(explicit.find("header.j3-app-bar").attributes("data-j3-selectable")).toBe("all");
});

it("steps through fit levels (compact -> tight -> fallback -> fallback-dense) and provides J3_APP_BAR_VERSION_KEY", async () => {
  let provided: J3AppBarVersionContext | null = null;
  const Probe = defineComponent({
    setup() {
      provided = inject(J3_APP_BAR_VERSION_KEY, null);
      return () => h("div", { class: "j3-menu" }, [h("button", { type: "button", "aria-label": "More" }, "More")]);
    },
  });

  // Case 1: without an inline .j3-menu, overflows into fallback / fallback-dense
  let barRight = 200;
  let overflowAt = new Set(["full", "compact", "tight"]);
  const rectSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains("j3-app-bar-row")) {
      return { left: 0, right: barRight, top: 0, bottom: 34, width: barRight, height: 34, x: 0, y: 0, toJSON() {} } as DOMRect;
    }
    const row = this.closest<HTMLElement>(".j3-app-bar-row");
    const fit = row?.dataset.fit ?? "full";
    const right = overflowAt.has(fit) ? barRight + 40 : barRight - 4;
    return { left: 0, right, top: 0, bottom: 24, width: right, height: 24, x: 0, y: 0, toJSON() {} } as DOMRect;
  });

  const fallbackBar = mount(J3AppBar, { props: { brand: "App" } });
  expect(fallbackBar.find(".j3-app-bar-row").attributes("data-fit")).toBe("fallback");

  // Case 2: with an inline .j3-menu, overflows into "more" and exposes that menu + full text via J3_APP_BAR_VERSION_KEY
  const menuBar = mount(J3AppBar, {
    props: { brand: "App", appVersion: "Dev v4.0" },
    slots: { actions: () => h(Probe) },
  });
  expect(menuBar.find(".j3-app-bar-row").attributes("data-fit")).toBe("more");
  expect(provided).not.toBeNull();
  expect(provided!.menu.value).toBe(menuBar.find(".j3-menu").element);
  expect(provided!.text.value).toBe(`theme ${VERSION} · Dev v4.0`);

  // Case 3: compact level when only full overflows
  overflowAt = new Set(["full"]);
  const compactBar = mount(J3AppBar, { props: { brand: "App" } });
  expect(compactBar.find(".j3-app-bar-row").attributes("data-fit")).toBe("compact");

  // Case 4: inline J3Tabs wraps when even fallback-dense overflows
  overflowAt = new Set(["full", "compact", "tight", "fallback", "fallback-dense"]);
  rectSpy.mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains("j3-app-bar-row")) {
      return { left: 0, right: 200, top: 0, bottom: 34, width: 200, height: 34, x: 0, y: 0, toJSON() {} } as DOMRect;
    }
    const row = this.closest<HTMLElement>(".j3-app-bar-row");
    const wrapped = row?.dataset.wrap === "true";
    const right = wrapped ? 180 : 260;
    return { left: 0, right, top: 0, bottom: 24, width: right, height: 24, x: 0, y: 0, toJSON() {} } as DOMRect;
  });
  const wrappedBar = mount(J3AppBar, {
    props: { brand: "App" },
    slots: { default: () => h(J3Tabs, { label: "Sections", items: ["Work", "Logs"], modelValue: "Work" }) },
  });
  expect(wrappedBar.find(".j3-app-bar-row").attributes("data-wrap")).toBe("true");
  expect(wrappedBar.find(".j3-app-bar-row").attributes("data-fit")).toBe("full");
});

it("keeps data-fit=full and wraps on coarse pointers when overflowing", () => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query === "(pointer: coarse)",
      media: query,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent() { return false; },
      onchange: null,
    })),
  );
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains("j3-app-bar-row")) {
      return { left: 0, right: 320, top: 0, bottom: 34, width: 320, height: 34, x: 0, y: 0, toJSON() {} } as DOMRect;
    }
    return { left: 0, right: 360, top: 0, bottom: 24, width: 360, height: 24, x: 0, y: 0, toJSON() {} } as DOMRect;
  });
  const wrapper = mount(J3AppBar, { props: { brand: "App" } });
  expect(wrapper.find(".j3-app-bar-row").attributes("data-fit")).toBe("full");
  expect(wrapper.find(".j3-app-bar-row").attributes("data-wrap")).toBe("true");
});

it("opens fallback More popover on trigger click and displays the full version note", async () => {
  const openPopovers = new Set<Element>();
  vi.spyOn(HTMLElement.prototype, "matches").mockImplementation(function (this: HTMLElement, selector: string) {
    if (selector === ":popover-open") return openPopovers.has(this);
    return Element.prototype.matches.call(this, selector);
  });
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) { openPopovers.add(this); },
    hidePopover(this: HTMLElement) { openPopovers.delete(this); },
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const r = this.classList.contains("j3-popover-panel")
      ? { top: 0, left: 0, height: 60, width: 180, bottom: 60, right: 180 }
      : { top: 10, left: 100, height: 32, width: 32, bottom: 42, right: 132 };
    return { ...r, x: r.left, y: r.top, toJSON() {} } as DOMRect;
  });
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);

  const wrapper = mount(J3AppBar, {
    props: { brand: "App", appVersion: "China v21.1" },
    attachTo: document.body,
  });
  const trigger = wrapper.find(".j3-app-bar-stamp-fallback button.j3-button");
  await trigger.trigger("click");
  await nextTick();
  expect(trigger.attributes("aria-expanded")).toBe("true");
  expect(wrapper.find(".j3-app-bar-version-note").text()).toBe(`theme ${VERSION} · China v21.1`);
  wrapper.unmount();
});

it("composes cleanly with J3RouteProgress and hydrates SSR markup without warnings", async () => {
  const warnings: string[] = [];
  const App = defineComponent({
    setup() {
      const selected = ref<string | number>("Logs");
      return () =>
        h(J3Provider, null, () =>
          h("div", { style: "position: relative" }, [
            h(
              J3AppBar,
              { brand: "app", appVersion: "Dev v4.0" },
              {
                default: () =>
                  h(J3Tabs, {
                    label: "Sections",
                    items: ["Work", "Logs"],
                    modelValue: selected.value,
                    "onUpdate:modelValue": (v: string | number) => { selected.value = v; },
                  }),
                actions: () => h(J3Button, { variant: "tertiary", icon: "search", "aria-label": "Search" }),
              },
            ),
            h(J3RouteProgress, { inline: true, progress: 58, label: "Route" }),
          ]),
        );
    },
  });

  const serverApp = createSSRApp(App).use(UI);
  const html = await renderToString(serverApp);
  expect(html).toContain('data-j3-cmp="J3AppBar"');
  expect(html).toContain('data-fit="full"');
  expect(html).toContain(`theme ${VERSION} · Dev v4.0`);
  expect(html).toContain('role="progressbar"');

  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.appendChild(container);
  const clientApp = createSSRApp(App).use(UI);
  clientApp.config.warnHandler = (msg) => { warnings.push(msg); };
  clientApp.mount(container);
  await nextTick();
  expect(warnings).toEqual([]);
  expect(container.querySelector("header.j3-app-bar")).not.toBeNull();
  clientApp.unmount();
  container.remove();
});

it("uses only approved v5 tokens and D-061 rem products with zero literal colours in j3appbar.css", () => {
  const css = readUiStyles();
  const block = css.slice(css.indexOf("/* J3AppBar:"));
  expect(block).toContain("--color-v5-canvas");
  expect(block).toContain("--color-v5-track");
  expect(block).toContain("--color-v5-thumb-expanded");
  expect(block).toContain("--color-v5-focus");
  expect(block).toContain("calc(1.384615rem * 0.8125)");
  expect(block).toContain("calc(1.230769rem * 0.8125)");
  expect(block).toContain("calc(0.769231rem * 0.8125)");
  expect(block).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
});
