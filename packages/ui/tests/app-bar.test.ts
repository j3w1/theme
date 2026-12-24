import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, inject, nextTick, ref, type Component, type InjectionKey } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, * as ui from "../src/index";
import { version as pkgVersion } from "../package.json";

const MissingAppBar = defineComponent({
  name: "MissingAppBar",
  render: () => h("div", { "data-missing": "J3AppBar" }),
});

type VersionContext = {
  readonly menu: { value: HTMLElement | null };
  readonly text: { value: string };
};

const ns = ui as Record<string, unknown>;
const J3AppBar = (ns.J3AppBar as Component | undefined) ?? MissingAppBar;
const J3Button = ui.J3Button;
const J3Provider = ui.J3Provider;
const J3RouteProgress = ui.J3RouteProgress;
const J3Tabs = ui.J3Tabs;
const VERSION = ui.VERSION;
const J3_APP_BAR_VERSION_KEY =
  (ns.J3_APP_BAR_VERSION_KEY as InjectionKey<VersionContext> | undefined) ??
  (Symbol("missing-j3-app-bar-version") as InjectionKey<VersionContext>);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("keeps the app bar version in sync with the exported VERSION constant", () => {
  expect(pkgVersion).toBe(VERSION);
  const wrapper = mount(J3AppBar, { props: { brand: "app" } });
  const stamp = wrapper.find("small.j3-app-bar-version");
  expect(stamp.exists()).toBe(true);
  expect(stamp.attributes("aria-label")).toBe(`theme ${VERSION}`);
  expect(stamp.find(".j3-app-bar-stamp-full").text()).toBe(`theme ${VERSION}`);
  expect(stamp.find(".j3-app-bar-stamp-short").text()).toBe(VERSION);
});

it("parses legacy version and explicit appVersion exactly like v1.38 appbar.js", () => {
  const cases: ReadonlyArray<{ props: Record<string, unknown>; full: string }> = [
    { props: { version: "theme 5.0.0 · v1.38" }, full: `theme ${VERSION}` },
    { props: { version: "theme 4.0.0 · v1.19" }, full: `theme ${VERSION}` },
    { props: { version: "theme 5.0.0 · v1.20-f · China v21.1" }, full: `theme ${VERSION} · China v21.1` },
    { props: { version: "theme 5.0.0 · Dev v4.0 · EU" }, full: `theme ${VERSION} · Dev v4.0 · EU` },
    { props: { version: "v1.38 · Ops v2" }, full: `theme ${VERSION} · Ops v2` },
    { props: { version: "theme 4.0.0 · Stale", appVersion: "  Dev v4.0  " }, full: `theme ${VERSION} · Dev v4.0` },
    { props: { version: "theme 4.0.0 · Ignored", appVersion: "   " }, full: `theme ${VERSION}` },
  ];
  for (const item of cases) {
    const wrapper = mount(J3AppBar, { props: { brand: "app", ...item.props } });
    const stamp = wrapper.find("small.j3-app-bar-version");
    expect(stamp.exists()).toBe(true);
    expect(stamp.find(".j3-app-bar-stamp-full").text()).toBe(item.full);
    expect(stamp.attributes("aria-label")).toBe(item.full);
    expect(wrapper.find('[role="tooltip"]').text()).toBe(item.full);
  }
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
  expect(inherited.find("header.j3-app-bar").exists()).toBe(true);
  expect(inherited.find("header.j3-app-bar").attributes("data-j3-selectable")).toBe("true");

  const explicit = mount(J3AppBar, { props: { brand: "App", selectable: "all" } });
  expect(explicit.find("header.j3-app-bar").attributes("data-j3-selectable")).toBe("all");
});

it("steps through fit levels (compact -> tight -> fallback -> fallback-dense) and provides J3_APP_BAR_VERSION_KEY", async () => {
  let provided: VersionContext | null = null;
  const Probe = defineComponent({
    setup() {
      provided = inject(J3_APP_BAR_VERSION_KEY, null);
      return () => h("div", { class: "j3-menu" }, [h("button", { type: "button", "aria-label": "More" }, "More")]);
    },
  });

  // Case 1: without an inline .j3-menu, overflows into fallback
  const barRight = 200;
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
  expect(fallbackBar.find(".j3-app-bar-row").exists()).toBe(true);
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

it("renders no stamp, tooltip, tab stop, More popover or menu note with stamp off, and still steps (#375, A292)", async () => {
  let provided: VersionContext | null = null;
  const Probe = defineComponent({
    setup() {
      provided = inject(J3_APP_BAR_VERSION_KEY, null);
      return () => h("div", { class: "j3-menu" }, [h("button", { type: "button", "aria-label": "More" }, "More")]);
    },
  });
  const overflowAt = new Set(["full", "compact", "tight"]);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const row = this.closest<HTMLElement>(".j3-app-bar-row");
    const isRow = this === row;
    const right = !isRow && overflowAt.has(row?.dataset.fit ?? "full") ? 240 : 200;
    return { left: 0, right, top: 0, bottom: 24, width: right, height: 24, x: 0, y: 0, toJSON() {} } as DOMRect;
  });

  const bar = mount(J3AppBar, {
    props: { brand: "App", appVersion: "Dev v4.0", stamp: false },
    slots: { actions: () => h(Probe) },
  });
  const parts = "small, .j3-app-bar-stamp-host, .j3-app-bar-stamp-fallback, .j3-popover, [role='tooltip'], [tabindex]";
  expect(bar.findAll(parts)).toHaveLength(0);
  expect(bar.text()).toBe("AppMore");
  expect(bar.find(".j3-app-bar-row").attributes("data-fit")).toBe("more");
  expect(provided!.menu.value).toBeNull();
  expect(provided!.text.value).toBe("");

  await bar.setProps({ stamp: true });
  expect(bar.find("small.j3-app-bar-version").attributes("aria-label")).toBe(`theme ${VERSION} · Dev v4.0`);
  expect(bar.find(".j3-app-bar-stamp-fallback").exists()).toBe(true);
  expect(provided!.menu.value).toBe(bar.find(".j3-menu").element);
  expect(provided!.text.value).toBe(`theme ${VERSION} · Dev v4.0`);
});

it("checks both physical row edges so a narrow 320 px RTL bar compacts and stays inside its row", () => {
  // Mirrors a 320 px shell (298 px row [0, 298]) with Workspace / Stop / Agents 3:
  // at data-fit="full" the RTL end group extends across the physical left edge to [-134, 166];
  // at data-fit="compact" it fits inside [12, 166].
  const makeRect = (left: number, right: number, h = 24): DOMRect =>
    ({ left, right, top: 0, bottom: h, width: right - left, height: h, x: left, y: 0, toJSON() {} }) as DOMRect;

  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains("j3-app-bar-row")) return makeRect(0, 298, 34);
    const row = this.closest<HTMLElement>(".j3-app-bar-row");
    const fit = row?.dataset.fit ?? "full";
    if (this.classList.contains("j3-app-bar-brand")) return makeRect(226, 298);
    if (this.classList.contains("j3-app-bar-end")) return fit === "full" ? makeRect(-134, 166) : makeRect(12, 166);
    if (this.closest(".j3-app-bar-end")) return fit === "full" ? makeRect(-134, 80) : makeRect(12, 166);
    return makeRect(174, 218);
  });

  const rtlBar = mount(() =>
    h("div", { dir: "rtl", style: "width: 320px" }, [
      h(
        J3AppBar,
        { brand: "Workspace", appVersion: "China v21.1" },
        {
          actions: () => h(J3Button, { variant: "danger" }, () => "Stop"),
          agents: () => h(J3Button, { variant: "secondary" }, () => "Agents 3"),
        },
      ),
    ]),
  );

  const row = rtlBar.find(".j3-app-bar-row");
  expect(row.exists()).toBe(true);
  expect(row.attributes("data-fit")).toBe("compact");
  const rowBounds = row.element.getBoundingClientRect();
  for (const el of row.element.querySelectorAll<HTMLElement>(":scope > *, .j3-app-bar-end > *")) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    expect(r.left).toBeGreaterThanOrEqual(rowBounds.left - 0.25);
    expect(r.right).toBeLessThanOrEqual(rowBounds.right + 0.25);
  }
});

it("reflows control groups without inline J3Tabs at 320 px with 200 % / long text in both LTR and RTL", () => {
  const makeRect = (left: number, right: number, h = 24): DOMRect =>
    ({ left, right, top: 0, bottom: h, width: right - left, height: h, x: left, y: 0, toJSON() {} }) as DOMRect;

  for (const dir of ["ltr", "rtl"] as const) {
    vi.restoreAllMocks();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains("j3-app-bar-row")) return makeRect(0, 310, 68);
      const row = this.closest<HTMLElement>(".j3-app-bar-row");
      const wrapped = row?.dataset.wrap === "true";
      const fit = row?.dataset.fit ?? "full";
      // At 200 % text in a 320 px shell (310 px inner row), single-row Workspace + Stop + Agents 3 overflows
      // even at fallback-dense (LTR end reaches 399; RTL end reaches -89). Once data-wrap="true" allows the
      // control groups to reflow onto additional rows, full overflows on the long stamp, while compact fits inside [0, 310].
      if (!wrapped) {
        if (this.classList.contains("j3-app-bar-end") || this.closest(".j3-app-bar-end")) {
          return dir === "ltr" ? makeRect(200, 399) : makeRect(-89, 110);
        }
        return dir === "ltr" ? makeRect(0, 190) : makeRect(120, 310);
      }
      if (fit === "full" && (this.classList.contains("j3-app-bar-end") || this.closest(".j3-app-bar-end"))) {
        return dir === "ltr" ? makeRect(0, 340) : makeRect(-30, 310);
      }
      return dir === "ltr" ? makeRect(0, 290) : makeRect(20, 310);
    });

    const wrapper = mount(() =>
      h("div", { dir, style: "width: 320px" }, [
        h(
          J3AppBar,
          { brand: "Workspace Administration", appVersion: "China v21.1" },
          {
            actions: () => h(J3Button, { variant: "danger" }, () => "Stop"),
            agents: () => h(J3Button, { variant: "secondary" }, () => "Agents 3"),
          },
        ),
      ]),
    );

    const row = wrapper.find(".j3-app-bar-row");
    expect(row.exists()).toBe(true);
    expect(row.attributes("data-wrap")).toBe("true");
    expect(row.attributes("data-fit")).toBe("compact");
    const rowBounds = row.element.getBoundingClientRect();
    for (const el of row.element.querySelectorAll<HTMLElement>(":scope > *, .j3-app-bar-end > *")) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      expect(r.left).toBeGreaterThanOrEqual(rowBounds.left - 0.25);
      expect(r.right).toBeLessThanOrEqual(rowBounds.right + 0.25);
    }
  }

  // Stylesheet itself must allow both row and end group to wrap within 100 % width when data-wrap="true"
  const css = readUiStyles();
  const start = css.indexOf("/* J3AppBar:");
  expect(start).toBeGreaterThanOrEqual(0);
  const block = css.slice(start);
  expect(block).toMatch(/\.j3-app-bar-row\[data-wrap="true"\]\s+\.j3-app-bar-end\s*\{[^}]*flex-wrap:\s*wrap/);
  expect(block).toMatch(/\.j3-app-bar-row\[data-wrap="true"\]\s+\.j3-app-bar-end\s*\{[^}]*max-width:\s*100%/);
});

it("does not restyle shipped J3Button, J3Tabs, J3Switch, or J3Select internals in j3appbar.css", () => {
  const css = readUiStyles();
  const start = css.indexOf("/* J3AppBar:");
  expect(start).toBeGreaterThanOrEqual(0);
  const nextComponent = css.indexOf("/* J3", start + 12);
  const block = nextComponent > start ? css.slice(start, nextComponent) : css.slice(start);
  expect(block).not.toContain(".j3-button");
  expect(block).not.toContain(".j3-tabs-tab");
  expect(block).not.toContain(".j3-switch");
  expect(block).not.toContain(".j3-select");
});

it("remeasures fit when a slotted child changes width via an attribute mutation (e.g. style width)", async () => {
  const makeRect = (left: number, right: number, h = 24): DOMRect =>
    ({ left, right, top: 0, bottom: h, width: right - left, height: h, x: left, y: 0, toJSON() {} }) as DOMRect;

  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains("j3-app-bar-row")) return makeRect(0, 300, 34);
    const row = this.closest<HTMLElement>(".j3-app-bar-row");
    const action = row?.querySelector<HTMLElement>(".dynamic-action");
    const wide = action?.style.width === "250px";
    const fit = row?.dataset.fit ?? "full";
    if (wide && fit === "full" && this.classList.contains("j3-app-bar-end")) {
      return makeRect(180, 360);
    }
    return makeRect(0, 260);
  });

  const wrapper = mount(J3AppBar, {
    props: { brand: "App" },
    slots: { actions: () => h("button", { type: "button", class: "dynamic-action", style: "width: 40px" }, "Act") },
  });
  const row = wrapper.find(".j3-app-bar-row");
  expect(row.exists()).toBe(true);
  expect(row.attributes("data-fit")).toBe("full");

  const actionEl = wrapper.find(".dynamic-action").element as HTMLElement;
  actionEl.style.width = "250px";
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(row.attributes("data-fit")).toBe("compact");
  wrapper.unmount();
});

it("keeps the same row and live ResizeObserver / MutationObserver when bottomTabs toggles with #tabs present", async () => {
  const makeRect = (left: number, right: number, h = 24): DOMRect =>
    ({ left, right, top: 0, bottom: h, width: right - left, height: h, x: left, y: 0, toJSON() {} }) as DOMRect;

  const observedResize = new Set<Element>();
  const disconnectedResize = new Set<Element>();
  const resizeInstances: FakeResizeObserver[] = [];

  class FakeResizeObserver {
    #callback: ResizeObserverCallback;
    #targets = new Set<Element>();
    constructor(callback: ResizeObserverCallback) {
      this.#callback = callback;
      resizeInstances.push(this);
    }
    observe(target: Element): void {
      this.#targets.add(target);
      observedResize.add(target);
    }
    unobserve(target: Element): void {
      this.#targets.delete(target);
      observedResize.delete(target);
    }
    disconnect(): void {
      for (const target of this.#targets) {
        observedResize.delete(target);
        disconnectedResize.add(target);
      }
      this.#targets.clear();
    }
    trigger(target: Element): void {
      if (this.#targets.has(target)) {
        this.#callback([], this as unknown as ResizeObserver);
      }
    }
  }

  const NativeMutationObserver = globalThis.MutationObserver;
  const observedMutations = new Set<Node>();
  const disconnectedMutations = new Set<Node>();

  class TrackingMutationObserver {
    #inner: MutationObserver;
    #targets = new Set<Node>();
    constructor(callback: MutationCallback) {
      this.#inner = new NativeMutationObserver(callback);
    }
    observe(target: Node, options?: MutationObserverInit): void {
      this.#targets.add(target);
      observedMutations.add(target);
      this.#inner.observe(target, options);
    }
    disconnect(): void {
      for (const target of this.#targets) {
        observedMutations.delete(target);
        disconnectedMutations.add(target);
      }
      this.#targets.clear();
      this.#inner.disconnect();
    }
    takeRecords(): MutationRecord[] {
      return this.#inner.takeRecords();
    }
  }

  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  vi.stubGlobal("MutationObserver", TrackingMutationObserver);

  let rowWidth = 640;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains("j3-app-bar-row")) return makeRect(0, rowWidth, 34);
    const row = this.closest<HTMLElement>(".j3-app-bar-row");
    const fit = row?.dataset.fit ?? "full";
    const action = row?.querySelector<HTMLElement>(".dynamic-action");
    const widenedAction = action?.style.width === "500px";
    if (this.classList.contains("j3-app-bar-end") || this.closest(".j3-app-bar-end")) {
      if (widenedAction && fit === "full") return makeRect(0, rowWidth + 90);
      return fit === "full" ? makeRect(0, 330) : makeRect(0, 220);
    }
    return makeRect(0, 120);
  });

  const triggerResize = (target: Element): void => {
    for (const instance of [...resizeInstances]) instance.trigger(target);
  };

  const bottomTabs = ref(false);
  const Host = defineComponent({
    setup() {
      return () =>
        h(J3Provider, null, () =>
          h(
            J3AppBar,
            { brand: "app", bottomTabs: bottomTabs.value },
            {
              actions: () => h("button", { type: "button", class: "dynamic-action", style: "width: 40px" }, "Act"),
              tabs: () => h(J3Tabs, { label: "Sections", items: ["Work", "Logs"], modelValue: "Work" }),
            },
          ),
        );
    },
  });

  const wrapper = mount(Host);
  const row1 = wrapper.find(".j3-app-bar-row").element;
  expect(row1.getAttribute("data-fit")).toBe("full");
  expect(observedResize.has(row1)).toBe(true);
  expect(observedMutations.has(row1)).toBe(true);

  // Narrow 640 -> 240 before toggle: reaches compact
  rowWidth = 240;
  triggerResize(row1);
  await nextTick();
  expect(row1.getAttribute("data-fit")).toBe("compact");

  // Widen back to 640 before toggle: returns to full
  rowWidth = 640;
  triggerResize(row1);
  await nextTick();
  expect(row1.getAttribute("data-fit")).toBe("full");

  // Toggle bottomTabs false -> true with #tabs present: keeps the same .j3-app-bar-row and observers mounted
  const action1 = wrapper.find(".dynamic-action").element as HTMLElement;
  bottomTabs.value = true;
  await nextTick();
  const row2 = wrapper.find(".j3-app-bar-row").element;
  expect(row2).toBe(row1);
  expect(disconnectedResize.has(row1)).toBe(false);
  expect(observedResize.has(row1)).toBe(true);
  expect(disconnectedMutations.has(row1)).toBe(false);
  expect(observedMutations.has(row1)).toBe(true);
  expect(row2.getAttribute("data-fit")).toBe("full");

  // Narrow 640 -> 240 after toggle: same row must reach compact
  rowWidth = 240;
  triggerResize(row2);
  await nextTick();
  expect(row2.getAttribute("data-fit")).toBe("compact");

  // Widen back to 640 and verify MutationObserver stays active on the same row
  rowWidth = 640;
  triggerResize(row2);
  await nextTick();
  expect(row2.getAttribute("data-fit")).toBe("full");
  const action2 = wrapper.find(".dynamic-action").element as HTMLElement;
  expect(action2).toBe(action1);
  action2.style.width = "500px";
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(row2.getAttribute("data-fit")).toBe("compact");

  // Reset action width and toggle bottomTabs true -> false: same row and observers stay mounted
  action2.style.width = "40px";
  bottomTabs.value = false;
  await nextTick();
  const row3 = wrapper.find(".j3-app-bar-row").element;
  expect(row3).toBe(row1);
  expect(disconnectedResize.has(row1)).toBe(false);
  expect(observedResize.has(row1)).toBe(true);
  expect(disconnectedMutations.has(row1)).toBe(false);
  expect(observedMutations.has(row1)).toBe(true);
  rowWidth = 240;
  triggerResize(row3);
  await nextTick();
  expect(row3.getAttribute("data-fit")).toBe("compact");

  wrapper.unmount();
  expect(observedResize.size).toBe(0);
  expect(observedMutations.size).toBe(0);
});

it("keeps top row, focused uncontrolled #actions input (element, focus, unsaved value), #route, and #tabs mounted across bottomTabs toggles", async () => {
  const bottomTabs = ref(false);
  const Host = defineComponent({
    setup() {
      return () =>
        h(J3Provider, null, () =>
          h(
            J3AppBar,
            { brand: "app", bottomTabs: bottomTabs.value },
            {
              actions: () => h("input", { type: "text", class: "unsaved-action-input", "aria-label": "Filter" }),
              tabs: () => h(J3Tabs, { label: "Sections", items: ["Work", "Logs"], modelValue: "Work" }),
              route: () => h(J3RouteProgress, { inline: true, progress: 58, label: "Route" }),
            },
          ),
        );
    },
  });

  const wrapper = mount(Host, { attachTo: document.body });
  try {
    const rowBefore = wrapper.find(".j3-app-bar-row").element;
    const inputBefore = wrapper.find("input.unsaved-action-input").element as HTMLInputElement;
    const tablistBefore = wrapper.find('[role="tablist"]').element;
    const routeBefore = wrapper.find(".j3-app-bar-route").element;

    inputBefore.focus();
    inputBefore.value = "unsaved draft";
    expect(document.activeElement).toBe(inputBefore);
    expect(wrapper.find("nav.j3-bottom-tabs").exists()).toBe(false);

    // Toggle false -> true: top row, input (element, focus, value), #route, and #tabs stay mounted
    bottomTabs.value = true;
    await nextTick();
    expect(wrapper.find(".j3-app-bar-row").element).toBe(rowBefore);
    const inputAfterTrue = wrapper.find("input.unsaved-action-input").element as HTMLInputElement;
    expect(inputAfterTrue).toBe(inputBefore);
    expect(document.activeElement).toBe(inputBefore);
    expect(inputAfterTrue.value).toBe("unsaved draft");
    expect(wrapper.find('[role="tablist"]').element).toBe(tablistBefore);
    expect(wrapper.find(".j3-app-bar-route").element).toBe(routeBefore);
    const nav = wrapper.find("nav.j3-bottom-tabs");
    expect(nav.exists()).toBe(true);
    expect(nav.attributes("aria-label")).toBe("Main destinations");
    expect(nav.attributes("role")).toBeUndefined();

    // Toggle true -> false: top row, input (element, focus, value), #route, and #tabs still stay mounted
    bottomTabs.value = false;
    await nextTick();
    expect(wrapper.find(".j3-app-bar-row").element).toBe(rowBefore);
    const inputAfterFalse = wrapper.find("input.unsaved-action-input").element as HTMLInputElement;
    expect(inputAfterFalse).toBe(inputBefore);
    expect(document.activeElement).toBe(inputBefore);
    expect(inputAfterFalse.value).toBe("unsaved draft");
    expect(wrapper.find('[role="tablist"]').element).toBe(tablistBefore);
    expect(wrapper.find(".j3-app-bar-route").element).toBe(routeBefore);
    expect(wrapper.find("nav.j3-bottom-tabs").exists()).toBe(false);
    const inertTabs = wrapper.find("nav.j3-app-bar-tabs");
    expect(inertTabs.exists()).toBe(true);
    expect(inertTabs.attributes("role")).toBe("none");
    expect(inertTabs.attributes("aria-label")).toBeUndefined();
  } finally {
    wrapper.unmount();
  }
});

it("keeps top row, focused uncontrolled #actions input (element, focus, unsaved value), and #route mounted when #tabs is added or removed with bottomTabs false", async () => {
  const showTabs = ref(false);
  const Host = defineComponent({
    setup() {
      return () =>
        h(J3Provider, null, () =>
          h(
            J3AppBar,
            { brand: "app", bottomTabs: false },
            {
              actions: () => h("input", { type: "text", class: "unsaved-action-input", "aria-label": "Filter" }),
              route: () => h(J3RouteProgress, { inline: true, progress: 58, label: "Route" }),
              ...(showTabs.value
                ? { tabs: () => h(J3Tabs, { label: "Sections", items: ["Work", "Logs"], modelValue: "Work" }) }
                : {}),
            },
          ),
        );
    },
  });

  const wrapper = mount(Host, { attachTo: document.body });
  try {
    const rowBefore = wrapper.find(".j3-app-bar-row").element;
    const inputBefore = wrapper.find("input.unsaved-action-input").element as HTMLInputElement;
    const routeBefore = wrapper.find(".j3-app-bar-route").element;
    const chromeBefore = wrapper.find(".j3-app-bar-chrome").exists()
      ? wrapper.find(".j3-app-bar-chrome").element
      : null;

    inputBefore.focus();
    inputBefore.value = "unsaved workspace filter";
    expect(document.activeElement).toBe(inputBefore);
    expect(wrapper.find("nav.j3-app-bar-tabs").exists()).toBe(false);
    expect(wrapper.find("nav.j3-bottom-tabs").exists()).toBe(false);

    // Add #tabs (bottomTabs false): input (element, focus, value), chrome, top row, and #route stay mounted
    showTabs.value = true;
    await nextTick();
    const inputAfterAdd = wrapper.find("input.unsaved-action-input").element as HTMLInputElement;
    expect(inputAfterAdd).toBe(inputBefore);
    expect(document.activeElement).toBe(inputBefore);
    expect(inputAfterAdd.value).toBe("unsaved workspace filter");
    expect(chromeBefore).not.toBeNull();
    expect(wrapper.find(".j3-app-bar-chrome").element).toBe(chromeBefore);
    expect(wrapper.find(".j3-app-bar-row").element).toBe(rowBefore);
    expect(wrapper.find(".j3-app-bar-route").element).toBe(routeBefore);
    const inertTabs = wrapper.find("nav.j3-app-bar-tabs");
    expect(inertTabs.exists()).toBe(true);
    expect(inertTabs.attributes("role")).toBe("none");
    expect(inertTabs.attributes("aria-label")).toBeUndefined();
    expect(wrapper.find("nav.j3-bottom-tabs").exists()).toBe(false);

    // Remove #tabs (bottomTabs false): input (element, focus, value), chrome, top row, and #route stay mounted
    showTabs.value = false;
    await nextTick();
    const inputAfterRemove = wrapper.find("input.unsaved-action-input").element as HTMLInputElement;
    expect(inputAfterRemove).toBe(inputBefore);
    expect(document.activeElement).toBe(inputBefore);
    expect(inputAfterRemove.value).toBe("unsaved workspace filter");
    expect(wrapper.find(".j3-app-bar-chrome").element).toBe(chromeBefore);
    expect(wrapper.find(".j3-app-bar-row").element).toBe(rowBefore);
    expect(wrapper.find(".j3-app-bar-route").element).toBe(routeBefore);
    expect(wrapper.find("nav.j3-app-bar-tabs").exists()).toBe(false);
    expect(wrapper.find("nav.j3-bottom-tabs").exists()).toBe(false);
  } finally {
    wrapper.unmount();
  }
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
  expect(wrapper.find(".j3-app-bar-row").exists()).toBe(true);
  expect(wrapper.find(".j3-app-bar-row").attributes("data-fit")).toBe("full");
  expect(wrapper.find(".j3-app-bar-row").attributes("data-wrap")).toBe("true");
});

it("contains a long version stamp at 320 px and 200 % text under a coarse pointer in both LTR and RTL without losing full text access", () => {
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

  const css = readUiStyles();
  const start = css.indexOf("/* J3AppBar:");
  expect(start).toBeGreaterThanOrEqual(0);
  const nextComponent = css.indexOf("/* J3", start + 12);
  const block = nextComponent > start ? css.slice(start, nextComponent) : css.slice(start);
  const coarseIdx = block.indexOf("@media (pointer: coarse)");
  expect(coarseIdx).toBeGreaterThanOrEqual(0);
  const coarseBlock = block.slice(coarseIdx);
  const allowsWrapOrTruncate =
    /\.j3-app-bar-row\[data-wrap="true"\][^{]*\.j3-app-bar-version[^{]*\{[^}]*(?:white-space:\s*normal|text-overflow:\s*ellipsis)/s.test(
      coarseBlock,
    ) &&
    /\.j3-app-bar-row\[data-wrap="true"\][^{]*\.j3-app-bar-version[^{]*\{[^}]*flex:\s*0\s+1\s+auto/s.test(
      coarseBlock,
    ) &&
    /\.j3-app-bar-row\[data-wrap="true"\][^{]*\.j3-app-bar-stamp-host\s*>\s*\*[^{]*\{[^}]*min-width:\s*0/s.test(
      coarseBlock,
    );
  expect(allowsWrapOrTruncate).toBe(true);

  const makeRect = (left: number, right: number, h = 32): DOMRect =>
    ({ left, right, top: 0, bottom: h, width: right - left, height: h, x: left, y: 0, toJSON() {} }) as DOMRect;

  for (const dir of ["ltr", "rtl"] as const) {
    vi.restoreAllMocks();
    // Mirrors a 320 px shell (298 px inner row) at 200 % text with appVersion="China v21.1"
    // ("theme 5.0.0-alpha.0 · China v21.1" = 437.25 px unwrapped in Hack Nerd Font Mono).
    // Even when .j3-app-bar-stamp-host is bounded to 298 px, the nested .j3-app-bar-version overflows
    // until data-wrap="true" activates the coarse-pointer wrap/shrink rule.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains("j3-app-bar-row")) return makeRect(0, 298, 96);
      const row = this.closest<HTMLElement>(".j3-app-bar-row");
      const wrapped = row?.dataset.wrap === "true";
      if (this.classList.contains("j3-app-bar-version")) {
        if (wrapped && allowsWrapOrTruncate) return makeRect(0, 298, 64);
        return dir === "ltr" ? makeRect(0, 437.25, 32) : makeRect(-139.25, 298, 32);
      }
      return makeRect(0, 298, 32);
    });

    const wrapper = mount(() =>
      h("div", { dir, style: "width: 320px" }, [
        h(
          J3AppBar,
          { brand: "Workspace Administration", appVersion: "China v21.1" },
          {
            actions: () => h(J3Button, { variant: "danger" }, () => "Stop"),
            agents: () => h(J3Button, { variant: "secondary" }, () => "Agents 3"),
          },
        ),
      ]),
    );

    const row = wrapper.find(".j3-app-bar-row");
    const stamp = wrapper.find("small.j3-app-bar-version");
    expect(row.exists()).toBe(true);
    expect(row.attributes("data-fit")).toBe("full");
    expect(row.attributes("data-wrap")).toBe("true");
    expect(row.element.scrollWidth).toBeLessThanOrEqual(row.element.clientWidth);

    const rowBounds = row.element.getBoundingClientRect();
    const stampBounds = stamp.element.getBoundingClientRect();
    expect(stampBounds.left).toBeGreaterThanOrEqual(rowBounds.left - 0.5);
    expect(stampBounds.right).toBeLessThanOrEqual(rowBounds.right + 0.5);
    expect(stamp.attributes("aria-label")).toBe(`theme ${VERSION} · China v21.1`);
    expect(wrapper.find('[role="tooltip"]').text()).toBe(`theme ${VERSION} · China v21.1`);
  }
});

it("anchors the #route slot immediately below header.j3-app-bar without covering its bottom border (A84.2)", () => {
  const wrapper = mount(() =>
    h(J3Provider, null, () =>
      h(
        J3AppBar,
        { brand: "app" },
        {
          default: () => h(J3Tabs, { label: "Sections", items: ["Work", "Logs"], modelValue: "Logs" }),
          route: () => h(J3RouteProgress, { inline: true, progress: 58, label: "Route" }),
        },
      ),
    ),
  );

  const header = wrapper.find("header.j3-app-bar");
  const routeHost = header.find(":scope > .j3-app-bar-chrome > .j3-app-bar-route");
  expect(routeHost.exists()).toBe(true);
  const progress = routeHost.find('[role="progressbar"]');
  expect(progress.exists()).toBe(true);
  expect(progress.attributes("aria-valuenow")).toBe("58");

  const css = readUiStyles();
  const start = css.indexOf("/* J3AppBar:");
  expect(start).toBeGreaterThanOrEqual(0);
  const nextComponent = css.indexOf("/* J3", start + 12);
  const block = nextComponent > start ? css.slice(start, nextComponent) : css.slice(start);
  expect(block).toMatch(/\.j3-app-bar\s*\{[^}]*position:\s*relative/s);
  expect(block).toMatch(
    /\.j3-app-bar\s*>\s*\.j3-app-bar-chrome\s*>\s*\.j3-app-bar-route\s*\{[^}]*position:\s*absolute[^}]*top:\s*calc\(100%\s*\+\s*var\(--v5-size-hair\)\)[^}]*height:\s*2px/s,
  );

  // Verify the border-box math: header [0, 36] with 1 px hair border has padding-box [1, 35];
  // top: calc(100% + 1px) puts .j3-app-bar-route at [36, 38], so inline J3RouteProgress (bottom: 0, height: 2px)
  // sits at progress.top === header.bottom (36), leaving the header's bottom border (35..36) uncovered.
  const headerBottom = 36;
  const hair = 1;
  const paddingTop = hair;
  const paddingHeight = headerBottom - 2 * hair;
  const routeTop = paddingTop + paddingHeight + hair;
  const routeBottom = routeTop + 2;
  const progressTop = routeBottom - 2;
  expect(Math.abs(progressTop - headerBottom)).toBeLessThanOrEqual(0.5);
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
  expect(trigger.exists()).toBe(true);
  await trigger.trigger("click");
  await nextTick();
  expect(trigger.attributes("aria-expanded")).toBe("true");
  expect(wrapper.find(".j3-app-bar-version-note").text()).toBe(`theme ${VERSION} · China v21.1`);
  wrapper.unmount();
});

it("keeps a positioned .j3-app-bar-chrome box for #route when bottomTabs splits #tabs under a coarse pointer", () => {
  const wrapper = mount(() =>
    h(J3Provider, null, () =>
      h(
        J3AppBar,
        { brand: "j3w1 / app", bottomTabs: true },
        {
          tabs: () => h(J3Tabs, { label: "Bottom destinations", items: ["Queue", "Shipments"], modelValue: "Queue" }),
          route: () => h(J3RouteProgress, { inline: true, progress: 58, label: "Route" }),
        },
      ),
    ),
  );
  const header = wrapper.find("header.j3-app-bar");
  const chrome = header.find(":scope > .j3-app-bar-chrome");
  expect(chrome.exists()).toBe(true);
  expect(chrome.find(":scope > .j3-app-bar-row").exists()).toBe(true);
  expect(chrome.find(":scope > .j3-app-bar-route").exists()).toBe(true);
  expect(chrome.find('[role="progressbar"]').attributes("aria-valuenow")).toBe("58");
  expect(header.find(":scope > nav.j3-bottom-tabs").exists()).toBe(true);

  const css = readUiStyles();
  const start = css.indexOf("/* J3AppBar:");
  const nextComponent = css.indexOf("/* J3", start + 12);
  const block = nextComponent > start ? css.slice(start, nextComponent) : css.slice(start);
  const coarseIdx = block.indexOf("@media (pointer: coarse)");
  expect(coarseIdx).toBeGreaterThanOrEqual(0);
  const coarseBlock = block.slice(coarseIdx);
  expect(block).toMatch(/\.j3-app-bar\s*>\s*\.j3-app-bar-chrome\s*\{[^}]*display:\s*contents/s);
  expect(coarseBlock).toMatch(
    /\.j3-app-bar:has\(\.j3-bottom-tabs\)\s*>\s*\.j3-app-bar-chrome\s*\{[^}]*position:\s*relative[^}]*display:\s*flex/s,
  );
});

it("allows .j3-app-bar-version-note inside the More popover to wrap and reflow instead of clipping", () => {
  const css = readUiStyles();
  const start = css.indexOf("/* J3AppBar:");
  const nextComponent = css.indexOf("/* J3", start + 12);
  const block = nextComponent > start ? css.slice(start, nextComponent) : css.slice(start);
  const match = block.match(/\.j3-app-bar-version-note\s*\{[^}]+\}/s);
  expect(match).not.toBeNull();
  expect(match![0]).toMatch(/white-space:\s*normal/);
  expect(match![0]).toMatch(/overflow-wrap:\s*anywhere/);
  expect(match![0]).not.toMatch(/white-space:\s*nowrap/);
});

it("composes cleanly with J3RouteProgress and hydrates SSR markup without warnings", async () => {
  const warnings: string[] = [];
  const App = defineComponent({
    setup() {
      const selected = ref<string | number>("Logs");
      return () =>
        h(J3Provider, null, () =>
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
              route: () => h(J3RouteProgress, { inline: true, progress: 58, label: "Route" }),
            },
          ),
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
  const start = css.indexOf("/* J3AppBar:");
  expect(start).toBeGreaterThanOrEqual(0);
  const block = css.slice(start);
  expect(block).toContain("--color-v5-canvas");
  expect(block).toContain("--color-v5-line");
  expect(block).toContain("--color-v5-focus");
  expect(block).toContain("calc(1.384615rem * 0.8125)");
  expect(block).toContain("calc(1.230769rem * 0.8125)");
  expect(block).toContain("calc(0.769231rem * 0.8125)");
  expect(block).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
});

it("fails A84.1 parity self-check when package version loses prerelease and builds #319 pixel entries", async () => {
  const parityFile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "parity/j3appbar.mjs");
  const mod = existsSync(parityFile)
    ? ((await import(/* @vite-ignore */ parityFile)) as {
        buildAppBarAllow?: (version: string) => Array<Record<string, unknown>>;
        default?: { states?: Record<string, unknown> };
      })
    : {};
  expect(typeof mod.buildAppBarAllow).toBe("function");
  const build = mod.buildAppBarAllow!;

  expect(() => build("5.0.0")).toThrow(/A84\.1 is stale/);
  expect(() => build("5.0.0+build.1")).toThrow(/A84\.1 is stale/);
  expect(() => build("")).toThrow(/A84\.1 is stale/);

  // A95: example-dense state and #448 entries are out of scope for #383
  expect(Object.keys(mod.default?.states ?? {})).toEqual(["idle", "route-navigating", "focus"]);

  const entries = build("5.0.0-alpha.0");
  expect(entries.some((e) => e.removalTrigger === 448)).toBe(false);

  const permanentPixels = entries.filter(
    (e) => typeof e.pixels === "object" && e.pixels !== null && e.removalTrigger === "permanent",
  );
  expect(permanentPixels.map((e) => ({ id: e.id, state: e.state, count: e.count }))).toEqual([]);

  const widthEntries = entries.filter((e) => e.property === "width" && e.removalTrigger === 319);
  expect(widthEntries).toHaveLength(10);
  expect(widthEntries.every((e) => e.part === "end" || e.part === "version")).toBe(true);

  const pixels319 = entries.filter(
    (e) => typeof e.pixels === "object" && e.pixels !== null && e.removalTrigger === 319,
  );
  expect(pixels319.map((e) => ({ id: e.id, state: e.state, count: e.count }))).toEqual([
    { id: "a84-2-route-navigating-pixels", state: "route-navigating", count: 80 },
    { id: "a84-2-a86-1-route-navigating-s0-8-pixels", state: "route-navigating", count: 20 },
    { id: "a86-1-idle-s0-8-pixels", state: "idle", count: 20 },
    { id: "a86-1-focus-s0-8-pixels", state: "focus", count: 20 },
    { id: "a84-1-idle-stamp-pixels", state: "idle", count: 80 },
    { id: "a84-1-focus-stamp-pixels", state: "focus", count: 80 },
  ]);
});

it("ties A84.1 stamp pixels in route-navigating and s0.8 combined captures to removalTrigger 319 in the machine record", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const repoRoot = path.resolve(here, "../../..");
  const parityUrl = pathToFileURL(path.resolve(here, "parity/j3appbar.mjs")).href;
  const parityLibUrl = pathToFileURL(path.resolve(repoRoot, "scripts/tooling/parity-lib.mjs")).href;
  const allowancesLibUrl = pathToFileURL(path.resolve(repoRoot, "scripts/tooling/parity-allowances-lib.mjs")).href;

  const probe = `
const parityMod = await import(${JSON.stringify(parityUrl)});
const { snapshotPlainData, validateComponent } = await import(${JSON.stringify(parityLibUrl)});
const { normalizeEntry } = await import(${JSON.stringify(allowancesLibUrl)});
const spec = snapshotPlainData(parityMod.default, "j3appbar");
validateComponent(spec, "j3appbar", { strictAllowances: true });
const normalized = spec.allow.map((entry) => normalizeEntry(spec, entry, "packages/ui/tests/parity/j3appbar.mjs"));
const permanent = normalized.filter((e) => e.removalTrigger === "permanent");
const named = normalized.filter((e) => e.kind === "named");
const pixels319 = normalized.filter((e) => e.kind === "pixels" && e.removalTrigger === 319);
process.stdout.write(JSON.stringify({
  permanent: permanent.map((e) => e.entryId),
  named: named.map((e) => e.entryId),
  pixels319: pixels319.map((e) => ({ entryId: e.entryId, rulings: e.rulings, scope: e.scope, count: e.count, cause: e.cause })),
}));
`;

  const raw = execFileSync(process.execPath, ["--input-type=module", "-e", probe], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  const result = JSON.parse(raw) as {
    permanent: string[];
    named: string[];
    pixels319: Array<{
      entryId: string;
      rulings: string[];
      scope: { states: string[]; widths: number[]; dprs: number[]; scales: number[]; touch: boolean[] };
      count: number;
      cause: string | null;
    }>;
  };

  // A211: the images that hold a lasting difference and the stamp are temporary exact pins, with no named twins
  expect(result.named).toEqual([]);
  expect(result.permanent).toEqual([]);
  const combined = result.pixels319.filter((e) => e.rulings.includes("A84.2") || e.rulings.includes("A86.1"));
  expect(combined.map((e) => ({ entryId: e.entryId, states: e.scope.states, scales: e.scope.scales, count: e.count }))).toEqual([
    { entryId: "a84-2-route-navigating-pixels", states: ["route-navigating"], scales: [1, 1.15, 1.3, 2], count: 80 },
    { entryId: "a84-2-a86-1-route-navigating-s0-8-pixels", states: ["route-navigating"], scales: [0.8], count: 20 },
    { entryId: "a86-1-idle-s0-8-pixels", states: ["idle"], scales: [0.8], count: 20 },
    { entryId: "a86-1-focus-s0-8-pixels", states: ["focus"], scales: [0.8], count: 20 },
  ]);
  for (const entry of combined) {
    expect(entry.rulings).toContain("A84.1");
    expect(entry.cause).toContain("cut again without it when the version becomes 5.0.0, then permanent");
  }
  // Total #319 crop-stamp coverage across idle (100), route-navigating (100), and focus (100) = 300 captures
  const total319CropCount = result.pixels319.reduce((sum, e) => sum + e.count, 0);
  expect(total319CropCount).toBe(300);
});

it("returns durable crop pins and paired images for both A84.2 and A86.1 permanent entries without double-counting captures", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const repoRoot = path.resolve(here, "../../..");
  const parityUrl = pathToFileURL(path.resolve(here, "parity/j3appbar.mjs")).href;
  const parityLibUrl = pathToFileURL(path.resolve(repoRoot, "scripts/tooling/parity-lib.mjs")).href;
  const allowancesLibUrl = pathToFileURL(path.resolve(repoRoot, "scripts/tooling/parity-allowances-lib.mjs")).href;

  const probe = `
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
const parityMod = await import(${JSON.stringify(parityUrl)});
const { snapshotPlainData, validateComponent } = await import(${JSON.stringify(parityLibUrl)});
const { normalizeEntry, renderPermanentDifferencesMarkdown, resolvePairedImages } = await import(${JSON.stringify(allowancesLibUrl)});
const spec = snapshotPlainData(parityMod.default, "j3appbar");
validateComponent(spec, "j3appbar", { strictAllowances: true });
// A211: these entries wait for the 5.0.0 stamp; the probe treats them as the permanent entries they become then.
const normalized = spec.allow.map((entry) => normalizeEntry(spec, entry, "packages/ui/tests/parity/j3appbar.mjs"))
  .map((entry) => entry.rulings.includes("A84.2") || entry.rulings.includes("A86.1") ? { ...entry, removalTrigger: "permanent" } : entry);
const permanent = normalized.filter((entry) => entry.removalTrigger === "permanent");
const seenCapturePins = new Set();
const duplicateCapturePins = [];
for (const entry of spec.allow) {
  if (typeof entry.pixels !== "object" || entry.pixels === null) continue;
  const state = String(entry.state ?? "*");
  for (const profile of Object.keys(entry.pixels)) {
    const key = state + "::" + profile;
    if (seenCapturePins.has(key)) duplicateCapturePins.push(key);
    seenCapturePins.add(key);
  }
}
const signOffWithoutImages = renderPermanentDifferencesMarkdown({ entries: normalized, version: ${JSON.stringify(VERSION)} });
const tmpDir = mkdtempSync(path.join(os.tmpdir(), "j3-appbar-signoff-"));
try {
  const emptyEvidence = path.join(tmpDir, "empty-evidence");
  mkdirSync(emptyEvidence, { recursive: true });
  const missingCheck = resolvePairedImages({
    permanentEntries: permanent,
    evidenceDir: emptyEvidence,
    outPath: path.join(tmpDir, "signoff.md"),
    root: ${JSON.stringify(repoRoot)},
  });
  const evidenceDir = path.join(tmpDir, "evidence");
  mkdirSync(evidenceDir, { recursive: true });
  const permanentWithFixtureShas = permanent.map((entry, idx) => {
    if (!entry.representative) return entry;
    const rep = entry.representative;
    const pairDir = path.join(evidenceDir, entry.component, rep.state, rep.profile);
    mkdirSync(pairDir, { recursive: true });
    const v138Bytes = Buffer.from("v138-appbar-crop-" + idx + "-" + entry.entryId);
    const kitBytes = Buffer.from("kit-appbar-crop-" + idx + "-" + entry.entryId);
    writeFileSync(path.join(pairDir, "v138.png"), v138Bytes);
    writeFileSync(path.join(pairDir, "kit.png"), kitBytes);
    return {
      ...entry,
      representative: {
        ...rep,
        v138Sha256: createHash("sha256").update(v138Bytes).digest("hex"),
        kitSha256: createHash("sha256").update(kitBytes).digest("hex"),
      },
    };
  });
  const resolved = resolvePairedImages({
    permanentEntries: permanentWithFixtureShas,
    evidenceDir,
    outPath: path.join(tmpDir, "signoff.md"),
    root: ${JSON.stringify(repoRoot)},
  });
  const signOffWithImages = renderPermanentDifferencesMarkdown({
    entries: permanentWithFixtureShas,
    version: ${JSON.stringify(VERSION)},
    imagesByEntryId: resolved.imagesByEntryId,
  });
  process.stdout.write(JSON.stringify({
    permanent: permanent.map((e) => ({
      id: e.id,
      entryId: e.entryId,
      kind: e.kind,
      rulings: e.rulings,
      count: e.count,
      pinCount: e.pins.length,
      missingV138Sha256Count: e.missingV138Sha256Count,
      representative: e.representative,
    })),
    duplicateCapturePins,
    signOffWithoutImages,
    missingEvidenceErrorCount: missingCheck.evidenceErrors.length,
    resolvedErrorCount: resolved.evidenceErrors.length,
    resolvedPairs: [...resolved.imagesByEntryId.entries()].map(([id, pair]) => ({
      id,
      state: pair.state,
      profile: pair.profile,
      v138Rel: pair.v138Rel,
      kitRel: pair.kitRel,
    })),
    signOffWithImages,
  }));
} finally {
  rmSync(tmpDir, { recursive: true, force: true });
}
`;

  const raw = execFileSync(process.execPath, ["--input-type=module", "-e", probe], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  const result = JSON.parse(raw) as {
    permanent: Array<{
      id: string;
      entryId: string;
      kind: string;
      rulings: string[];
      count: number;
      pinCount: number;
      missingV138Sha256Count: number;
      representative: { state: string; profile: string; v138Sha256: string | null; kitSha256: string } | null;
    }>;
    duplicateCapturePins: string[];
    signOffWithoutImages: string;
    missingEvidenceErrorCount: number;
    resolvedErrorCount: number;
    resolvedPairs: Array<{ id: string; state: string; profile: string; v138Rel: string; kitRel: string }>;
    signOffWithImages: string;
  };

  // Both A84.2 (route bar) and A86.1 (stale tab ink) must have permanent pixel entries with durable crop pins
  expect(result.permanent.some((entry) => entry.rulings.includes("A84.2"))).toBe(true);
  expect(result.permanent.some((entry) => entry.rulings.includes("A86.1"))).toBe(true);
  expect(result.permanent.every((entry) => entry.kind === "pixels")).toBe(true);
  expect(result.permanent.every((entry) => entry.pinCount > 0)).toBe(true);
  expect(result.permanent.every((entry) => entry.missingV138Sha256Count === 0)).toBe(true);
  expect(result.permanent.every((entry) => entry.representative !== null)).toBe(true);
  expect(result.duplicateCapturePins).toEqual([]);

  // Sign-off renderer without --evidence renders pinned crop SHAs (never "no pinned crops")
  expect(result.signOffWithoutImages).not.toContain("no pinned crops");
  for (const entry of result.permanent) {
    expect(result.signOffWithoutImages).toContain(entry.id);
    expect(result.signOffWithoutImages).toContain(`${entry.representative!.state}/${entry.representative!.profile}`);
    expect(result.signOffWithoutImages).toContain(entry.representative!.v138Sha256!);
    expect(result.signOffWithoutImages).toContain(entry.representative!.kitSha256);
  }

  // Paired-image resolver requires and resolves paired images for every permanent entry
  expect(result.missingEvidenceErrorCount).toBe(result.permanent.length);
  expect(result.resolvedErrorCount).toBe(0);
  expect(result.resolvedPairs).toHaveLength(result.permanent.length);
  expect(result.signOffWithImages).not.toContain("no pinned crops");
  for (const entry of result.permanent) {
    const rep = entry.representative!;
    const pair = result.resolvedPairs.find((p) => p.id === entry.id);
    expect(pair).toBeDefined();
    expect(pair!.state).toBe(rep.state);
    expect(pair!.profile).toBe(rep.profile);
    expect(result.signOffWithImages).toContain(`![v1.38 j3appbar ${rep.state} ${rep.profile}]`);
    expect(result.signOffWithImages).toContain(`![kit j3appbar ${rep.state} ${rep.profile}]`);
  }
});

it("sets only the documented density hooks of its controls, at the fit steps v1.38 uses (#448)", () => {
  const css = readUiStyles();
  const start = css.indexOf("/* J3AppBar:");
  const block = css.slice(start, css.indexOf("/* J3", start + 12));
  const row = ".j3-app-bar > .j3-app-bar-chrome > .j3-app-bar-row";
  const hooks = (selector: string): Record<string, string> => {
    const at = block.indexOf(`\n  ${selector} {\n    --j3-`);
    if (at < 0) return {};
    const body = block.slice(block.indexOf("{", at) + 1, block.indexOf("}", at));
    return Object.fromEntries(
      body.split(";").map((line) => line.trim()).filter(Boolean).map((line) => line.split(/:\s*/) as [string, string]),
    );
  };

  // html:1115 (every step below full), 1121-1123 (dense and fallback-dense), 1125-1129 (dense), 2199 (fallback-dense).
  const selectLabel = hooks(`${row}:not([data-fit="full"])`);
  const picker = hooks(`${row}:is([data-fit="dense"], [data-fit="fallback-dense"])`);
  const dense = hooks(`${row}[data-fit="dense"]`);
  const tabs = hooks(`${row}[data-fit="fallback-dense"]`);
  expect(selectLabel).toEqual({
    "--j3-select-label-position": "absolute",
    "--j3-select-label-clip-path": "inset(50%)",
    "--j3-select-label-width": "1px",
    "--j3-select-label-height": "1px",
    "--j3-select-label-overflow": "hidden",
  });
  expect(picker).toEqual({
    "--j3-select-trigger-min-width": "44px",
    "--j3-select-trigger-max-width": "72px",
    "--j3-select-content-gap": "var(--v5-size-space-4)",
    "--j3-select-value-max-width": "5ch",
  });
  expect(dense).toEqual({
    "--j3-switch-min-width": "44px",
    "--j3-switch-justify-content": "center",
    "--j3-switch-label-position": "absolute",
    "--j3-switch-label-clip-path": "inset(50%)",
    "--j3-switch-label-width": "0",
    "--j3-switch-label-height": "1px",
    "--j3-switch-label-overflow": "hidden",
  });
  expect(tabs).toEqual({ "--j3-tabs-tab-padding-x": "var(--v5-size-space-6)" });

  // Every hook the bar sets is one its component reads with a fallback, so a misspelt hook fails here.
  const set = [selectLabel, picker, dense, tabs].flatMap((rule) => Object.keys(rule));
  for (const name of set) expect(css, name).toContain(`var(${name}, `);
  // No other hook is set. A labelled v1.38 button keeps 8 px at dense (html:1437 outranks 1125), as J3Button ships.
  // The resets for overlays (`initial`) have their own test below.
  expect([...block.matchAll(/(--(?:j3|density)-[\w-]+):(?! initial;)/g)].map((match) => match[1]).sort()).toEqual([...set].sort());
});

it("pads the row at every step only for a picker that draws its own label (#448, A179)", () => {
  const css = readUiStyles();
  const start = css.indexOf("/* J3AppBar:");
  const block = css.slice(start, css.indexOf("/* J3", start + 12));
  const padded = [...block.matchAll(/^ {2}([^\n{]+) \{\s*padding-block: ([^;]+);/gm)].map((m) => [m[1], m[2]]);
  expect(padded).toEqual([
    [
      ".j3-app-bar > .j3-app-bar-chrome > .j3-app-bar-row:has([data-j3-labelled]:not(.j3-app-bar-row .j3-popover-panel *, .j3-app-bar-row .j3-dialog *))",
      "var(--v5-size-space-6)",
    ],
  ]);
});

it("resets every density hook it sets for a popover or dialog opened from the row (#448)", () => {
  const css = readUiStyles();
  const start = css.indexOf("/* J3AppBar:");
  const block = css.slice(start, css.indexOf("/* J3", start + 12));
  const at = block.indexOf('.j3-app-bar-row:not([data-fit="full"]) :is(.j3-popover-panel, .j3-dialog) {');
  expect(at).toBeGreaterThan(0);
  const body = block.slice(block.indexOf("{", at) + 1, block.indexOf("}", at));
  const reset = [...body.matchAll(/(--j3-[a-z-]+): initial;/g)].map((m) => m[1]).sort();
  const set = [...new Set([...block.slice(0, at).matchAll(/^ {4}(--j3-(?:select|switch|tabs)-[a-z-]+): /gm)].map((m) => m[1]))].sort();
  expect(set).toHaveLength(17);
  expect(reset).toEqual(set);
});

it("reads the frame width hook with the shipped 1 px frame as its fallback (#375)", () => {
  const bar = readUiStyles().match(/\n  \.j3-app-bar \{([^}]*)\}/)?.[1] ?? "";
  expect(bar).toContain("border-width: var(--j3-app-bar-border-width, var(--v5-size-hair));");
  expect(bar).toContain("padding: 0 var(--j3-app-bar-padding-x, var(--v5-size-space-10));");
});
