import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { J3SidebarNavGroup } from "../src/index";

const distIndexPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist/index.js");
async function loadBuiltSidebarNav(tag: string) {
  if (!existsSync(distIndexPath)) {
    if (process.env.REQUIRE_UI_DIST === "1") {
      throw new Error(`Expected built @j3w1/ui bundle at ${distIndexPath}`);
    }
    return null;
  }
  const url = `${pathToFileURL(distIndexPath).href}?${tag}`;
  const mod = (await import(/* @vite-ignore */ url)) as typeof import("../src/index");
  return mod.J3SidebarNav;
}

// Capture the native History.prototype.pushState before any component mounts.
const nativePushState = Object.getPrototypeOf(history).pushState as typeof history.pushState;

// The history write budget is module state, so each test imports a fresh copy of the module.
let J3SidebarNav: (typeof import("../src/index"))["J3SidebarNav"];

beforeEach(async () => {
  history.replaceState(null, "");
  vi.resetModules();
  ({ J3SidebarNav } = await import("../src/index"));
});

afterEach(() => {
  history.replaceState(null, "");
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const groups: J3SidebarNavGroup[] = [
  {
    id: "workspace", label: "Workspace", icon: "folder", items: [
      { caption: "Reports" },
      { label: "Overview", value: "overview" },
      { label: "Releases", value: "releases", count: 3 },
      { label: "Billing", value: "billing", disabled: true },
      { id: "archive", label: "Archive", count: 1234, items: [{ caption: "Past" }, { label: "2024", value: "y2024", href: "#y2024" }] },
    ],
  },
  { id: "settings", label: "Settings", items: [{ label: "Profile", value: "profile" }, { label: "Members", value: "members" }] },
];

const titleOf = (wrapper: ReturnType<typeof mount>, label: string) =>
  wrapper.findAll(".j3-sidebar-nav-title").find((title) => title.get(".j3-sidebar-nav-label").text() === label)!;

// Browser-faithful Navigation API + History stack harness for Happy DOM (whose history.replaceState truncates forward entries).
function installNavHarness(initialUrl = "#nav-start", initialState: unknown = null) {
  let seq = 0;
  const entries: Array<{ key: string; state: unknown; url: string }> = [
    { key: `entry-${++seq}`, state: structuredClone(initialState), url: initialUrl },
  ];
  let index = 0;
  const nav = Object.assign(new EventTarget(), {
    currentEntry: { key: entries[0].key },
  });
  vi.stubGlobal("navigation", nav);
  const origState = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(history), "state");
  Object.defineProperty(history, "state", {
    configurable: true,
    get: () => entries[index].state,
  });
  vi.spyOn(history, "replaceState").mockImplementation((data: unknown, _unused: string, url?: string | URL | null) => {
    entries[index].state = structuredClone(data);
    if (url != null && url !== "") entries[index].url = String(url);
  });
  const push = (state: unknown, url = `#nav-${seq + 1}`) => {
    const from = nav.currentEntry;
    entries.splice(index + 1);
    const next = { key: `entry-${++seq}`, state: structuredClone(state), url };
    entries.push(next);
    index = entries.length - 1;
    nav.currentEntry = { key: next.key };
    nav.dispatchEvent(Object.assign(new Event("currententrychange"), { from, navigationType: "push" }));
    return next.key;
  };
  const go = (delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= entries.length) throw new Error(`Invalid traversal ${delta}`);
    const from = nav.currentEntry;
    index = target;
    nav.currentEntry = { key: entries[index].key };
    nav.dispatchEvent(Object.assign(new Event("currententrychange"), { from, navigationType: "traverse" }));
    window.dispatchEvent(new PopStateEvent("popstate", { state: entries[index].state }));
  };
  const cleanup = () => {
    if (origState) Object.defineProperty(history, "state", origState);
    else delete (history as unknown as Record<string, unknown>).state;
  };
  return { nav, entries, push, back: () => go(-1), forward: () => go(1), cleanup };
}

it("reconciles a successful guarded redirect with the committed destination and route-derived model on Navigation API hosts", async () => {
  const navHost = installNavHarness("/overview", { current: "/overview" });
  try {
    const redirectGroups: J3SidebarNavGroup[] = [
      {
        id: "work", label: "Work", items: [
          { label: "Overview", value: "Overview", to: "/overview" },
          { label: "Redirect", value: "Redirect", to: "/guarded" },
        ],
      },
      { id: "settings", label: "Settings", items: [{ label: "Account", value: "Account", to: "/account" }] },
    ];

    // Controlled mode: click /guarded, push commits /account, route-derived model moves to Account, push resolves undefined.
    const boundCurrent = ref<string | number | undefined>("Overview");
    const emittedModels: Array<string | number> = [];
    const emittedSelects: unknown[] = [];
    let finishRedirect: (() => void) | null = null;
    const redirectRouter = {
      resolve: (to: string | { path?: string }) => ({ href: typeof to === "string" ? to : (to.path ?? "") }),
      push: () => new Promise<undefined>((resolve) => {
        finishRedirect = () => {
          navHost.push({ current: "/account" }, "/account");
          boundCurrent.value = "Account";
          resolve(undefined);
        };
      }),
    };
    const BoundHost = defineComponent({
      setup: () => () => h(J3SidebarNav, {
        groups: redirectGroups,
        modelValue: boundCurrent.value,
        "onUpdate:modelValue": (value: string | number) => {
          emittedModels.push(value);
          boundCurrent.value = value;
        },
        onSelect: (item: unknown) => { emittedSelects.push(item); },
        scrollKey: "router/guarded-redirect",
      }),
    });
    const bound = mount(BoundHost, {
      attachTo: document.body,
      global: { config: { globalProperties: { $router: redirectRouter } } },
    });
    await nextTick();
    await titleOf(bound, "Settings").trigger("click");
    expect(history.state["j3:sidebar:router/guarded-redirect"]).toEqual({ groups: ["/work"], current: "Overview", top: 0 });

    const redirectRow = bound.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Redirect")!;
    redirectRow.element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    await nextTick();
    finishRedirect!();
    await Promise.resolve();
    await nextTick();
    await nextTick();

    expect(boundCurrent.value).toBe("Account");
    expect(emittedModels).toEqual([]);
    expect(emittedSelects).toEqual([]);
    expect(history.state.current).toBe("/account");
    expect(history.state["j3:sidebar:router/guarded-redirect"]).toEqual({
      groups: ["/work", "/settings"],
      current: "Account",
      top: 0,
    });

    // Back to /overview keeps Overview's original closed-Settings snapshot.
    navHost.back();
    boundCurrent.value = "Overview";
    await nextTick();
    expect(titleOf(bound, "Settings").attributes("aria-expanded")).toBe("false");
    expect(history.state["j3:sidebar:router/guarded-redirect"]).toEqual({ groups: ["/work"], current: "Overview", top: 0 });
    bound.unmount();

    // Memory-history / currentRoute redirect (window.location unchanged, $router.currentRoute moves to /account).
    navHost.push({ current: "/overview-mem" }, "/overview-mem");
    const memRoute = ref({ fullPath: "/overview", path: "/overview" });
    const memCurrent = ref<string | number | undefined>("Overview");
    const memEmits: Array<string | number> = [];
    const memRouter = {
      currentRoute: memRoute,
      resolve: (to: string | { path?: string }) => ({ href: typeof to === "string" ? to : (to.path ?? "") }),
      push: () => Promise.resolve().then(() => {
        memRoute.value = { fullPath: "/account", path: "/account" };
        memCurrent.value = "Account";
        return undefined;
      }),
    };
    const MemHost = defineComponent({
      setup: () => () => h(J3SidebarNav, {
        groups: redirectGroups,
        modelValue: memCurrent.value,
        "onUpdate:modelValue": (value: string | number) => {
          memEmits.push(value);
          memCurrent.value = value;
        },
        scrollKey: "router/guarded-redirect-mem",
      }),
    });
    const mem = mount(MemHost, {
      attachTo: document.body,
      global: { config: { globalProperties: { $router: memRouter } } },
    });
    await nextTick();
    const memRedirect = mem.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Redirect")!;
    memRedirect.element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    await Promise.resolve();
    await Promise.resolve();
    await nextTick();
    await nextTick();
    expect(memCurrent.value).toBe("Account");
    expect(memEmits).toEqual([]);
    expect(history.state["j3:sidebar:router/guarded-redirect-mem"].current).toBe("Account");
    mem.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("retains deferred disclosure intent for late-arriving groups even when other groups are already present on remount on Navigation API hosts", async () => {
  const navHost = installNavHarness("#partial-c", { router: "partial-c" });
  try {
    const workGroup: J3SidebarNavGroup = { id: "work", label: "Work", items: [{ label: "Overview", value: "overview" }] };
    const settingsGroup: J3SidebarNavGroup = { id: "settings", label: "Settings", items: [{ label: "Profile", value: "profile" }] };
    const reportsGroup: J3SidebarNavGroup = { id: "reports", label: "Reports", open: false, items: [{ label: "Monthly", value: "monthly" }] };
    const allGroups: J3SidebarNavGroup[] = [workGroup, settingsGroup, reportsGroup];

    // Controlled mode: close Settings and open normally-closed Reports, unmount, remount with only Work, then add Settings and Reports.
    const c1 = mount(J3SidebarNav, {
      props: { groups: allGroups, modelValue: "overview", scrollKey: "deferred/partial-controlled" },
      attachTo: document.body,
    });
    await nextTick();
    await titleOf(c1, "Settings").trigger("click");
    await titleOf(c1, "Reports").trigger("click");
    expect(titleOf(c1, "Settings").attributes("aria-expanded")).toBe("false");
    expect(titleOf(c1, "Reports").attributes("aria-expanded")).toBe("true");
    expect(history.state["j3:sidebar:deferred/partial-controlled"]).toEqual({
      groups: ["/work", "/reports"],
      current: "overview",
      top: 0,
    });
    c1.unmount();

    const c2 = mount(J3SidebarNav, {
      props: { groups: [workGroup], modelValue: "overview", scrollKey: "deferred/partial-controlled" },
      attachTo: document.body,
    });
    await nextTick();
    await c2.setProps({ groups: allGroups });
    await nextTick();
    expect(titleOf(c2, "Work").attributes("aria-expanded")).toBe("true");
    expect(titleOf(c2, "Settings").attributes("aria-expanded")).toBe("false");
    expect(titleOf(c2, "Reports").attributes("aria-expanded")).toBe("true");
    expect(history.state["j3:sidebar:deferred/partial-controlled"]).toEqual({
      groups: ["/work", "/reports"],
      current: "overview",
      top: 0,
    });
    c2.unmount();

    // Unbound mode: same partial remount followed by async arrival of Settings and Reports.
    navHost.push({ router: "partial-u" }, "#partial-u");
    const u1 = mount(J3SidebarNav, {
      props: { groups: allGroups, scrollKey: "deferred/partial-unbound" },
      attachTo: document.body,
    });
    await nextTick();
    await u1.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Overview")!.trigger("click");
    await titleOf(u1, "Settings").trigger("click");
    await titleOf(u1, "Reports").trigger("click");
    expect(history.state["j3:sidebar:deferred/partial-unbound"]).toEqual({
      groups: ["/work", "/reports"],
      current: "overview",
      top: 0,
    });
    u1.unmount();

    const u2 = mount(J3SidebarNav, {
      props: { groups: [workGroup], scrollKey: "deferred/partial-unbound" },
      attachTo: document.body,
    });
    await nextTick();
    await u2.setProps({ groups: allGroups });
    await nextTick();
    expect(u2.get('[aria-current="page"]').text()).toBe("Overview");
    expect(titleOf(u2, "Work").attributes("aria-expanded")).toBe("true");
    expect(titleOf(u2, "Settings").attributes("aria-expanded")).toBe("false");
    expect(titleOf(u2, "Reports").attributes("aria-expanded")).toBe("true");
    expect(history.state["j3:sidebar:deferred/partial-unbound"]).toEqual({
      groups: ["/work", "/reports"],
      current: "overview",
      top: 0,
    });
    u2.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("attributes a pre-scroll unmount on a retained pane after a push to the pushed entry rather than the old entry on Navigation API hosts", async () => {
  const navHost = installNavHarness("#f3-nav-a", { page: "A-nav" });
  try {
    const nav2 = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview", scrollKey: "push/retained-nav" },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    nav2.get("nav").element.scrollTop = 80;
    await nav2.get("nav").trigger("scroll");
    await nextTick();
    expect(history.state["j3:scroll:push/retained-nav"]).toEqual({ top: 80, left: 0 });

    navHost.push({ page: "B-nav" }, "#f3-nav-b");
    await nextTick();
    await nextTick();
    nav2.get("nav").element.scrollTop = 150;
    nav2.unmount();
    expect(history.state["j3:scroll:push/retained-nav"]).toEqual({ top: 150, left: 0 });

    const verify2 = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview", scrollKey: "push/retained-nav" },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    expect(verify2.get("nav").element.scrollTop).toBe(150);
    navHost.back();
    await nextTick();
    await nextTick();
    expect(verify2.get("nav").element.scrollTop).toBe(80);
    verify2.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("promotes a fallback pre-release scroll snapshot to history.state once its entry becomes active and writable again on Navigation API hosts", async () => {
  const navHost = installNavHarness("#f4-a", { page: "A" });
  try {
    const nav = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview", scrollKey: "promote/reload" },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    nav.get("nav").element.scrollTop = 80;
    await nav.get("nav").trigger("scroll");
    await nextTick();
    expect(history.state["j3:scroll:promote/reload"]).toEqual({ top: 80, left: 0 });

    navHost.push({ page: "B" }, "#f4-b");
    await nav.setProps({ modelValue: "profile" });
    await nextTick();
    await nextTick();
    nav.get("nav").element.scrollTop = 140;
    await nav.get("nav").trigger("scroll");
    await nextTick();
    expect(history.state["j3:scroll:promote/reload"]).toEqual({ top: 140, left: 0 });

    // Set B to 150 without a scroll event, traverse Back and unmount in popstate.
    nav.get("nav").element.scrollTop = 150;
    window.addEventListener("popstate", () => { nav.unmount(); }, { once: true });
    navHost.back();
    await nextTick();
    expect(history.state["j3:scroll:promote/reload"]).toEqual({ top: 80, left: 0 });

    // Remount on A (restores 80), then traverse Forward to B (restores 150 and promotes 150 into B's history.state).
    const returned = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview", scrollKey: "promote/reload" },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    expect(returned.get("nav").element.scrollTop).toBe(80);
    navHost.forward();
    await nextTick();
    await nextTick();
    expect(returned.get("nav").element.scrollTop).toBe(150);
    expect(history.state["j3:scroll:promote/reload"]).toEqual({ top: 150, left: 0 });
    returned.unmount();

    // A fresh module on the same entry (simulating a full reload with an empty in-memory fallback) restores 150.
    vi.resetModules();
    const { J3SidebarNav: FreshSidebarNav } = await import("../src/index");
    const reloaded = mount(FreshSidebarNav, {
      props: { groups, modelValue: "profile", scrollKey: "promote/reload" },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    expect(reloaded.get("nav").element.scrollTop).toBe(150);
    reloaded.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("preserves deferred disclosure intent for late-arriving groups when the reader toggles a mounted group on Navigation API hosts", async () => {
  const workGroup: J3SidebarNavGroup = { id: "work", label: "Work", items: [{ label: "Overview", value: "overview" }] };
  const settingsGroup: J3SidebarNavGroup = { id: "settings", label: "Settings", items: [{ label: "Profile", value: "profile" }] };
  const reportsGroup: J3SidebarNavGroup = { id: "reports", label: "Reports", open: false, items: [{ label: "Monthly", value: "monthly" }] };
  const allGroups: J3SidebarNavGroup[] = [workGroup, settingsGroup, reportsGroup];

  const runCase = async (scrollKey: string, bound: boolean) => {
    const initial = mount(J3SidebarNav, {
      props: bound ? { groups: allGroups, modelValue: "overview", scrollKey } : { groups: allGroups, scrollKey },
      attachTo: document.body,
    });
    await nextTick();
    if (!bound) {
      await initial.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Overview")!.trigger("click");
    }
    // Seed snapshot: Work open, Settings closed, Reports open.
    await titleOf(initial, "Settings").trigger("click");
    await titleOf(initial, "Reports").trigger("click");
    expect(history.state[`j3:sidebar:${scrollKey}`]).toEqual({
      groups: ["/work", "/reports"],
      current: "overview",
      top: 0,
    });
    initial.unmount();

    // Remount with only Work present, click Work to close it, then add Settings and Reports.
    const partial = mount(J3SidebarNav, {
      props: bound ? { groups: [workGroup], modelValue: "overview", scrollKey } : { groups: [workGroup], scrollKey },
      attachTo: document.body,
    });
    await nextTick();
    expect(titleOf(partial, "Work").attributes("aria-expanded")).toBe("true");
    await titleOf(partial, "Work").trigger("click");
    expect(titleOf(partial, "Work").attributes("aria-expanded")).toBe("false");
    expect(history.state[`j3:sidebar:${scrollKey}`]).toEqual({
      groups: ["/reports"],
      current: "overview",
      top: 0,
    });

    await partial.setProps({ groups: allGroups });
    await nextTick();
    expect(titleOf(partial, "Work").attributes("aria-expanded")).toBe("false");
    expect(titleOf(partial, "Settings").attributes("aria-expanded")).toBe("false");
    expect(titleOf(partial, "Reports").attributes("aria-expanded")).toBe("true");
    expect(history.state[`j3:sidebar:${scrollKey}`]).toEqual({
      groups: ["/reports"],
      current: "overview",
      top: 0,
    });
    partial.unmount();
  };

  const navHost = installNavHarness("#a9-1-nav-c", { router: "a9-1-nav-c" });
  try {
    await runCase("a9-1/nav-controlled", true);
    navHost.push({ router: "a9-1-nav-u" }, "#a9-1-nav-u");
    await runCase("a9-1/nav-unbound", false);
  } finally {
    navHost.cleanup();
  }
});

it("keeps the previous entry scroll offset intact when a retained pane is pushed and traverses Back before its first scroll event on Navigation API hosts", async () => {
  const runCase = async (unmountBeforeMount: boolean) => {
    const key = unmountBeforeMount ? "a9-2/nav-before" : "a9-2/nav-after";
    const navHost = installNavHarness(`#${key}-a`, { page: "A-nav" });
    try {
      let unmountEarly: (() => void) | null = null;
      if (unmountBeforeMount) {
        const onPop = () => {
          if (!unmountEarly) return;
          window.removeEventListener("popstate", onPop);
          unmountEarly();
        };
        window.addEventListener("popstate", onPop);
      }

      const nav3 = mount(J3SidebarNav, {
        props: { groups, modelValue: "overview", scrollKey: key },
        attachTo: document.body,
      });
      await nextTick();
      await nextTick();
      nav3.get("nav").element.scrollTop = 80;
      await nav3.get("nav").trigger("scroll");
      await nextTick();
      expect(history.state[`j3:scroll:${key}`]).toEqual({ top: 80, left: 0 });

      navHost.push({ page: "B-nav" }, `#${key}-b`);
      await nextTick();
      await nextTick();
      nav3.get("nav").element.scrollTop = 150;
      if (unmountBeforeMount) {
        unmountEarly = () => nav3.unmount();
      } else {
        window.addEventListener("popstate", () => { nav3.unmount(); }, { once: true });
      }
      navHost.back();
      await nextTick();
      expect(history.state[`j3:scroll:${key}`]).toEqual({ top: 80, left: 0 });

      const verify3 = mount(J3SidebarNav, {
        props: { groups, modelValue: "overview", scrollKey: key },
        attachTo: document.body,
      });
      await nextTick();
      await nextTick();
      expect(verify3.get("nav").element.scrollTop).toBe(80);
      navHost.forward();
      await nextTick();
      await nextTick();
      expect(verify3.get("nav").element.scrollTop).toBe(150);
      expect(history.state[`j3:scroll:${key}`]).toEqual({ top: 150, left: 0 });
      verify3.unmount();
    } finally {
      navHost.cleanup();
    }
  };

  await runCase(false);
  await runCase(true);
});

it("does not overwrite a valid saved scroll position with a clamped DOM position across traversal and fallback promotion on Navigation API hosts", async () => {
  const capAxes = (el: HTMLElement, max: number, axes: ReadonlyArray<"scrollTop" | "scrollLeft"> = ["scrollTop"]) => {
    for (const axis of axes) {
      let current = 0;
      Object.defineProperty(el, axis, {
        get: () => current,
        set: (value: number) => { current = Math.min(value, max); },
        configurable: true,
      });
    }
  };

  const seededSidebar = { groups: ["/workspace", "/settings"], current: "overview", top: 0 };

  // Case 1: Clamped single-axis traversal preserves stored 500 across Forward/Back and reload.
  const navHost1 = installNavHarness("#a9-3-nav-a", {
    page: "A-nav",
    "j3:sidebar:a9-3/nav": seededSidebar,
    "j3:scroll:a9-3/nav": { top: 500, left: 0 },
  });
  try {
    navHost1.push({
      page: "B-nav",
      "j3:sidebar:a9-3/nav": seededSidebar,
      "j3:scroll:a9-3/nav": { top: 20, left: 0 },
    }, "#a9-3-nav-b");
    navHost1.back();
    await nextTick();

    const short2 = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview" },
      attachTo: document.body,
    });
    const el2 = short2.get("nav").element as HTMLElement;
    capAxes(el2, 80);
    await short2.setProps({ scrollKey: "a9-3/nav" });
    await nextTick();
    await nextTick();
    expect(el2.scrollTop).toBe(80);
    expect(history.state["j3:scroll:a9-3/nav"]).toEqual({ top: 500, left: 0 });

    navHost1.forward();
    await nextTick();
    await nextTick();
    expect(el2.scrollTop).toBe(20);

    navHost1.back();
    await nextTick();
    await nextTick();
    expect(el2.scrollTop).toBe(80);
    expect(history.state["j3:scroll:a9-3/nav"]).toEqual({ top: 500, left: 0 });
    short2.unmount();

    const full2 = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview", scrollKey: "a9-3/nav" },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    expect(full2.get("nav").element.scrollTop).toBe(500);
    full2.unmount();
  } finally {
    navHost1.cleanup();
  }

  // Case 2: Real reader scroll on one axis preserves the other clamped axis across traversal and promotion.
  const navHost2 = installNavHarness("#a9-3-axis-a", {
    page: "A-axis",
    "j3:sidebar:a9-3/axis": seededSidebar,
    "j3:scroll:a9-3/axis": { top: 500, left: 400 },
  });
  try {
    navHost2.push({
      page: "B-axis",
      "j3:sidebar:a9-3/axis": seededSidebar,
      "j3:scroll:a9-3/axis": { top: 20, left: 0 },
    }, "#a9-3-axis-b");
    navHost2.back();
    await nextTick();

    const shortAxis = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview" },
      attachTo: document.body,
    });
    const elAxis = shortAxis.get("nav").element as HTMLElement;
    capAxes(elAxis, 80, ["scrollTop", "scrollLeft"]);
    await shortAxis.setProps({ scrollKey: "a9-3/axis" });
    await nextTick();
    await nextTick();
    expect(elAxis.scrollTop).toBe(80);
    expect(elAxis.scrollLeft).toBe(80);

    // Real reader scroll on top to 45 (without scroll event); left stays clamped at 80.
    elAxis.scrollTop = 45;
    navHost2.forward();
    await nextTick();
    await nextTick();
    expect(elAxis.scrollTop).toBe(20);

    navHost2.back();
    await nextTick();
    await nextTick();
    expect(history.state["j3:scroll:a9-3/axis"]).toEqual({ top: 45, left: 400 });
    shortAxis.unmount();
  } finally {
    navHost2.cleanup();
  }
});

it("never replaces, wraps or marks history.pushState or emits j3:history-push for keyed or unkeyed sidebars", async () => {
  const proto = Object.getPrototypeOf(history) as History;
  let syntheticPushEvents = 0;
  const onSyntheticPush = () => { syntheticPushEvents += 1; };
  window.addEventListener("j3:history-push", onSyntheticPush);
  try {
    const verifyClean = async (Comp: typeof J3SidebarNav, label: string, scrollKey?: string) => {
      expect(history.pushState, `${label} before mount`).toBe(nativePushState);
      expect(proto.pushState, `${label} proto before mount`).toBe(nativePushState);
      const nav = mount(Comp, {
        props: scrollKey ? { groups, modelValue: "overview", scrollKey } : { groups, modelValue: "overview" },
        attachTo: document.body,
      });
      await nextTick();
      expect(history.pushState, `${label} after mount`).toBe(nativePushState);
      expect(proto.pushState, `${label} proto after mount`).toBe(nativePushState);
      nav.unmount();
      await nextTick();
      expect(history.pushState, `${label} after unmount`).toBe(nativePushState);
      expect(proto.pushState, `${label} proto after unmount`).toBe(nativePushState);
      history.pushState({ hostOnly: label }, "", `#no-patch-${label}`);
      expect(syntheticPushEvents, `${label} synthetic events`).toBe(0);
    };

    await verifyClean(J3SidebarNav, "src-unkeyed");
    await verifyClean(J3SidebarNav, "src-keyed", "a12/no-patch-src");

    const BuiltSingle = await loadBuiltSidebarNav("a12-single");
    if (BuiltSingle) {
      await verifyClean(BuiltSingle, "dist-unkeyed");
      await verifyClean(BuiltSingle, "dist-keyed", "a12/no-patch-dist-1");
    }
    expect(Object.getOwnPropertySymbols(proto)).not.toContain(Symbol.for("j3:history-push-patched"));
  } finally {
    window.removeEventListener("j3:history-push", onSyntheticPush);
  }
});

it("never wraps history.pushState or stacks synthetic events across two bundle copies even with a non-extensible History prototype", async () => {
  const proto = Object.getPrototypeOf(history) as History;
  Object.preventExtensions(proto);
  let syntheticPushEvents = 0;
  const onSyntheticPush = () => { syntheticPushEvents += 1; };
  window.addEventListener("j3:history-push", onSyntheticPush);
  try {
    const BuiltCopy1 = await loadBuiltSidebarNav("a12-copy-1");
    const BuiltCopy2 = await loadBuiltSidebarNav("a12-copy-2");
    const Comp1 = BuiltCopy1 ?? J3SidebarNav;
    const Comp2 = BuiltCopy2 ?? J3SidebarNav;
    expect(history.pushState).toBe(nativePushState);
    expect(proto.pushState).toBe(nativePushState);
    const m1 = mount(Comp1, { props: { groups, modelValue: "overview", scrollKey: "a12/copy-1" }, attachTo: document.body });
    const m2 = mount(Comp2, { props: { groups, modelValue: "overview", scrollKey: "a12/copy-2" }, attachTo: document.body });
    await nextTick();
    expect(history.pushState).toBe(nativePushState);
    expect(proto.pushState).toBe(nativePushState);
    m1.unmount();
    m2.unmount();
    await nextTick();
    expect(history.pushState).toBe(nativePushState);
    expect(proto.pushState).toBe(nativePushState);
    history.pushState({ hostOnly: "two-copies" }, "", "#no-patch-two-copies");
    expect(syntheticPushEvents).toBe(0);
    expect(Object.getOwnPropertySymbols(proto)).not.toContain(Symbol.for("j3:history-push-patched"));
  } finally {
    window.removeEventListener("j3:history-push", onSyntheticPush);
  }
});

it("saves the next real scroll after an app-owned replaceState on the same entry on Navigation API hosts", async () => {
  const runCase = async (Comp: typeof J3SidebarNav, tag: string) => {
    const navHost = installNavHarness(`#a12-f4-${tag}`, { page: "A" });
    try {
      const nav = mount(Comp, {
        props: { groups, modelValue: "overview", scrollKey: `a12/f4-${tag}` },
        attachTo: document.body,
      });
      await nextTick();
      await nextTick();
      nav.get("nav").element.scrollTop = 80;
      await nav.get("nav").trigger("scroll");
      await nextTick();
      expect(history.state[`j3:scroll:a12/f4-${tag}`]).toEqual({ top: 80, left: 0 });

      history.replaceState({ ...history.state, appTracking: true }, "");
      nav.get("nav").element.scrollTop = 150;
      await nav.get("nav").trigger("scroll");
      await nextTick();
      nav.unmount();
      expect(history.state[`j3:scroll:a12/f4-${tag}`]).toEqual({ top: 150, left: 0 });
      expect(history.state.appTracking).toBe(true);

      // Also confirm a release snapshot without a scroll event after app-owned replaceState updates the same entry.
      navHost.push({ page: "A-release" }, `#a12-f4-rel-${tag}`);
      const navRel = mount(Comp, {
        props: { groups, modelValue: "overview", scrollKey: `a12/f4-rel-${tag}` },
        attachTo: document.body,
      });
      await nextTick();
      await nextTick();
      navRel.get("nav").element.scrollTop = 80;
      await navRel.get("nav").trigger("scroll");
      await nextTick();
      history.replaceState({ ...history.state, appTracking: true }, "");
      navRel.get("nav").element.scrollTop = 150;
      navRel.unmount();
      expect(history.state[`j3:scroll:a12/f4-rel-${tag}`]).toEqual({ top: 150, left: 0 });
      expect(history.state.appTracking).toBe(true);
    } finally {
      navHost.cleanup();
    }
  };

  await runCase(J3SidebarNav, "src");
  const BuiltNav = await loadBuiltSidebarNav("a12-f4");
  if (BuiltNav) {
    await runCase(BuiltNav, "dist");
  }
});

it("isolates a same-URL copied-state push from the previous entry on Navigation API hosts", async () => {
  const runCase = async (Comp: typeof J3SidebarNav, tag: string) => {
    const sameUrl = `#a16-f2-${tag}`;
    const navHost = installNavHarness(sameUrl, { page: "A" });
    try {
      let unmountOnPop: (() => void) | null = null;
      const onPop = () => {
        if (!unmountOnPop) return;
        window.removeEventListener("popstate", onPop);
        unmountOnPop();
      };
      window.addEventListener("popstate", onPop);

      const nav = mount(Comp, {
        props: { groups, modelValue: "overview", scrollKey: `a16/f2-${tag}` },
        attachTo: document.body,
      });
      await nextTick();
      await nextTick();
      nav.get("nav").element.scrollTop = 80;
      await nav.get("nav").trigger("scroll");
      await nextTick();
      expect(history.state[`j3:scroll:a16/f2-${tag}`]).toEqual({ top: 80, left: 0 });

      // Same-URL push copying A's state, followed by a model update and pre-scroll B=150.
      navHost.push({ ...history.state, page: "B" }, sameUrl);
      await nav.setProps({ modelValue: "profile" });
      await nextTick();
      await nextTick();
      nav.get("nav").element.scrollTop = 150;

      unmountOnPop = () => nav.unmount();
      navHost.back();
      await nextTick();
      expect(history.state.page).toBe("A");
      expect(history.state[`j3:scroll:a16/f2-${tag}`]).toEqual({ top: 80, left: 0 });

      const verify = mount(Comp, {
        props: { groups, modelValue: "overview", scrollKey: `a16/f2-${tag}` },
        attachTo: document.body,
      });
      await nextTick();
      await nextTick();
      expect(verify.get("nav").element.scrollTop).toBe(80);
      navHost.forward();
      await nextTick();
      await nextTick();
      expect(history.state.page).toBe("B");
      expect(verify.get("nav").element.scrollTop).toBe(150);
      expect(history.state[`j3:scroll:a16/f2-${tag}`]).toEqual({ top: 150, left: 0 });
      verify.unmount();
    } finally {
      navHost.cleanup();
    }
  };

  await runCase(J3SidebarNav, "src");
  const BuiltNav = await loadBuiltSidebarNav("a16-f2");
  if (BuiltNav) {
    await runCase(BuiltNav, "dist");
  }
});

it("establishes and snapshots displayed disclosure state on a pushed Navigation API entry independently of clicks (a19 Finding 6)", async () => {
  const runCase = async (Comp: typeof J3SidebarNav, tag: string, dispatchScrollEvent: boolean) => {
    const key = `a20/f6-${tag}-${dispatchScrollEvent ? "scroll" : "prescroll"}`;
    const navHost = installNavHarness(`#${key}-a`, { page: "A" });
    try {
      const nav = mount(Comp, {
        props: { groups, modelValue: "overview", scrollKey: key },
        attachTo: document.body,
      });
      await nextTick();
      await nextTick();

      // Close Settings on A.
      await titleOf(nav, "Settings").trigger("click");
      expect(titleOf(nav, "Settings").attributes("aria-expanded")).toBe("false");
      expect(history.state[`j3:sidebar:${key}`]).toEqual({ groups: ["/workspace"], current: "overview", top: 0 });

      // Push B with the same selected item ("overview"); scroll B to 150 while Settings is closed (no clicks on B).
      navHost.push({ page: "B" }, `#${key}-b`);
      await nextTick();
      await nextTick();
      expect(history.state[`j3:sidebar:${key}`]).toEqual({ groups: ["/workspace"], current: "overview", top: 0 });
      nav.get("nav").element.scrollTop = 150;
      if (dispatchScrollEvent) {
        await nav.get("nav").trigger("scroll");
        await nextTick();
      }

      // Back to A, open Settings on A.
      navHost.back();
      await nextTick();
      await nextTick();
      expect(titleOf(nav, "Settings").attributes("aria-expanded")).toBe("false");
      await titleOf(nav, "Settings").trigger("click");
      expect(titleOf(nav, "Settings").attributes("aria-expanded")).toBe("true");
      expect(history.state[`j3:sidebar:${key}`]).toEqual({ groups: ["/workspace", "/settings"], current: "overview", top: 0 });

      // Forward to B: B must restore 150 AND keep Settings closed with its own disclosure record.
      navHost.forward();
      await nextTick();
      await nextTick();
      expect(nav.get("nav").element.scrollTop).toBe(150);
      expect(titleOf(nav, "Settings").attributes("aria-expanded")).toBe("false");
      expect(history.state[`j3:sidebar:${key}`]).toEqual({ groups: ["/workspace"], current: "overview", top: 0 });
      expect(history.state[`j3:scroll:${key}`]).toEqual({ top: 150, left: 0 });
      nav.unmount();

      // Remount on B (simulating reload with empty in-memory fallback) restores both 150 and closed Settings.
      const reloaded = mount(Comp, {
        props: { groups, modelValue: "overview", scrollKey: key },
        attachTo: document.body,
      });
      await nextTick();
      await nextTick();
      expect(reloaded.get("nav").element.scrollTop).toBe(150);
      expect(titleOf(reloaded, "Settings").attributes("aria-expanded")).toBe("false");
      reloaded.unmount();
    } finally {
      navHost.cleanup();
    }
  };

  await runCase(J3SidebarNav, "src", true);
  await runCase(J3SidebarNav, "src", false);

  // Also confirm a same-task modelValue change before push still opens the new item's branch and saves the new current.
  const navOrder = installNavHarness("#a20-f6-order-a", { page: "A" });
  try {
    const selected = ref("overview");
    const Host = defineComponent({
      setup: () => () => h(J3SidebarNav, { groups, modelValue: selected.value, scrollKey: "a20/f6-order" }),
    });
    const host = mount(Host, { attachTo: document.body });
    await nextTick();
    await titleOf(host, "Settings").trigger("click");
    expect(titleOf(host, "Settings").attributes("aria-expanded")).toBe("false");
    selected.value = "profile";
    navOrder.push({ page: "B" }, "#a20-f6-order-b");
    await nextTick();
    await nextTick();
    expect(titleOf(host, "Settings").attributes("aria-expanded")).toBe("true");
    expect(history.state["j3:sidebar:a20/f6-order"]).toEqual({ groups: ["/workspace", "/settings"], current: "profile", top: 0 });
    navOrder.back();
    selected.value = "overview";
    await nextTick();
    expect(titleOf(host, "Settings").attributes("aria-expanded")).toBe("false");
    host.unmount();
  } finally {
    navOrder.cleanup();
  }

  const BuiltNav = await loadBuiltSidebarNav("a20-f6");
  if (BuiltNav) {
    await runCase(BuiltNav, "dist", true);
    await runCase(BuiltNav, "dist", false);
  }
});

it("captures, writes, restores and promotes nothing on hosts without the Navigation API (History-only no-write contract)", async () => {
  expect((window as Window & { navigation?: unknown }).navigation).toBeUndefined();

  const runCase = async (Comp: typeof J3SidebarNav, tag: string) => {
    const key = `a20/no-hist-${tag}`;
    const currentRoute = ref({ fullPath: "/a", path: "/a" });
    const $router = { currentRoute };
    history.pushState({ page: "A" }, "", `#a20-nohist-${tag}-a`);
    const replaceSpy = vi.spyOn(history, "replaceState");

    // Controlled sidebar with scrollKey + $router: mount, toggle, scroll, push B with route + model update, Back/Forward, unmount.
    const nav = mount(Comp, {
      props: { groups, modelValue: "overview", scrollKey: key },
      attachTo: document.body,
      global: { config: { globalProperties: { $router } } },
    });
    await nextTick();
    await nextTick();

    await titleOf(nav, "Settings").trigger("click");
    expect(titleOf(nav, "Settings").attributes("aria-expanded")).toBe("false");
    nav.get("nav").element.scrollTop = 120;
    await nav.get("nav").trigger("scroll");
    await nextTick();
    expect(history.state).toEqual({ page: "A" });

    // Switch scrollKey and back: still zero history writes.
    await nav.setProps({ scrollKey: `${key}-other` });
    await nextTick();
    await nav.setProps({ scrollKey: key });
    await nextTick();

    // Push B with route + model update, set scrollTop without event, then unmount.
    history.pushState({ page: "B" }, "", `#a20-nohist-${tag}-b`);
    currentRoute.value = { fullPath: "/b", path: "/b" };
    await nav.setProps({ modelValue: "profile" });
    await nextTick();
    await nextTick();
    nav.get("nav").element.scrollTop = 200;
    nav.unmount();

    expect(replaceSpy).not.toHaveBeenCalled();
    expect(history.state).toEqual({ page: "B" });
    expect(history.state["j3:entry"]).toBeUndefined();
    expect(history.state[`j3:scroll:${key}`]).toBeUndefined();
    expect(history.state[`j3:sidebar:${key}`]).toBeUndefined();

    // Remount on B: starts at natural scrollTop 0 and default disclosures; Back/Forward re-render from props without writing.
    const remount = mount(Comp, {
      props: { groups, modelValue: "profile", scrollKey: key },
      attachTo: document.body,
      global: { config: { globalProperties: { $router } } },
    });
    await nextTick();
    await nextTick();
    expect(remount.get("nav").element.scrollTop).toBe(0);
    expect(titleOf(remount, "Settings").attributes("aria-expanded")).toBe("true");

    const backed = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
    history.back();
    await backed;
    await remount.setProps({ modelValue: "overview" });
    await nextTick();
    await nextTick();
    expect(remount.get("nav").element.scrollTop).toBe(0);
    expect(titleOf(remount, "Settings").attributes("aria-expanded")).toBe("true");
    expect(history.state).toEqual({ page: "A" });

    const fwd = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
    history.forward();
    await fwd;
    await remount.setProps({ modelValue: "profile" });
    await nextTick();
    await nextTick();
    expect(remount.get("nav").element.scrollTop).toBe(0);
    expect(history.state).toEqual({ page: "B" });
    remount.unmount();

    // Pre-seeded j3:scroll / j3:sidebar / j3:entry records in history.state are ignored without the Navigation API.
    const seededState = {
      page: "seeded",
      "j3:entry": "legacy-tok",
      [`j3:scroll:${key}`]: { top: 320, left: 0 },
      [`j3:sidebar:${key}`]: { groups: [], current: "overview", top: 0 },
    };
    history.pushState(seededState, "", `#a20-nohist-${tag}-seeded`);
    const seeded = mount(Comp, {
      props: { groups, modelValue: "overview", scrollKey: key },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    expect(seeded.get("nav").element.scrollTop).toBe(0);
    expect(titleOf(seeded, "Workspace").attributes("aria-expanded")).toBe("true");
    expect(titleOf(seeded, "Settings").attributes("aria-expanded")).toBe("true");
    seeded.unmount();

    // Uncontrolled mode also writes nothing without the Navigation API.
    history.pushState({ page: "unbound" }, "", `#a20-nohist-${tag}-unbound`);
    const unbound = mount(Comp, {
      props: { groups, scrollKey: key },
      attachTo: document.body,
    });
    await nextTick();
    await titleOf(unbound, "Settings").trigger("click");
    unbound.get("nav").element.scrollTop = 90;
    await unbound.get("nav").trigger("scroll");
    unbound.unmount();

    expect(replaceSpy).not.toHaveBeenCalled();
    expect(history.state).toEqual({ page: "unbound" });
    replaceSpy.mockRestore();
  };

  await runCase(J3SidebarNav, "src");
  const BuiltNav = await loadBuiltSidebarNav("a20-no-hist");
  if (BuiltNav) {
    await runCase(BuiltNav, "dist");
  }
});

it("documents that per-entry memory requires the Navigation API and links #452 in page-text.json and ui-metadata.mjs", () => {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
  const pageText = JSON.parse(readFileSync(path.join(rootDir, "packages/ui/src/metadata/page-text.json"), "utf8"));
  const usage: string = pageText.components.j3sidebarnav.usage;
  const uiMetadata = readFileSync(path.join(rootDir, "scripts/lib/ui-metadata.mjs"), "utf8");
  const sidebarBlock = uiMetadata.slice(uiMetadata.indexOf('name: "J3SidebarNav"'), uiMetadata.indexOf('name: "J3Splitter"'));

  for (const [label, text] of [["page-text.json", usage], ["scripts/lib/ui-metadata.mjs", sidebarBlock]] as const) {
    expect(text, `${label} states Navigation API requirement`).toMatch(/memory is per history entry where the Navigation API exists/i);
    expect(text, `${label} states no Back/Forward memory elsewhere`).toMatch(/elsewhere the sidebar keeps no Back\/Forward memory/i);
    expect(text, `${label} links #452`).toContain("#452 (J3SidebarNav per-entry memory journeys)");
    expect(text, `${label} does not claim saved entry token`).not.toMatch(/saved entry token/i);
  }
});
