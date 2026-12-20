import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { J3SidebarNavGroup } from "../src/index";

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

it("reconciles a successful guarded redirect with the committed destination and route-derived model", async () => {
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
  history.pushState({ current: "/overview" }, "", "/overview");
  const boundCurrent = ref<string | number | undefined>("Overview");
  const emittedModels: Array<string | number> = [];
  const emittedSelects: unknown[] = [];
  let finishRedirect: (() => void) | null = null;
  const redirectRouter = {
    resolve: (to: string | { path?: string }) => ({ href: typeof to === "string" ? to : (to.path ?? "") }),
    push: () => new Promise<undefined>((resolve) => {
      finishRedirect = () => {
        history.pushState({ current: "/account" }, "", "/account");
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
  const backed = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
  history.back();
  await backed;
  boundCurrent.value = "Overview";
  await nextTick();
  expect(titleOf(bound, "Settings").attributes("aria-expanded")).toBe("false");
  expect(history.state["j3:sidebar:router/guarded-redirect"]).toEqual({ groups: ["/work"], current: "Overview", top: 0 });
  bound.unmount();

  // Memory-history / currentRoute redirect (window.location unchanged, $router.currentRoute moves to /account).
  history.pushState({ current: "/overview-mem" }, "", "/overview-mem");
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
});

it("retains deferred disclosure intent for late-arriving groups even when other groups are already present on remount", async () => {
  const workGroup: J3SidebarNavGroup = { id: "work", label: "Work", items: [{ label: "Overview", value: "overview" }] };
  const settingsGroup: J3SidebarNavGroup = { id: "settings", label: "Settings", items: [{ label: "Profile", value: "profile" }] };
  const reportsGroup: J3SidebarNavGroup = { id: "reports", label: "Reports", open: false, items: [{ label: "Monthly", value: "monthly" }] };
  const allGroups: J3SidebarNavGroup[] = [workGroup, settingsGroup, reportsGroup];

  // Controlled mode: close Settings and open normally-closed Reports, unmount, remount with only Work, then add Settings and Reports.
  history.replaceState({ router: "partial-c" }, "");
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
  history.replaceState({ router: "partial-u" }, "");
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
});

it("attributes a pre-scroll unmount on a retained pane after a push to the pushed entry rather than the old entry", async () => {
  // Case 1: History API alone.
  history.pushState({ page: "A" }, "", "#f3-history-a");
  const nav1 = mount(J3SidebarNav, {
    props: { groups, modelValue: "overview", scrollKey: "push/retained-history" },
    attachTo: document.body,
  });
  await nextTick();
  await nextTick();
  nav1.get("nav").element.scrollTop = 80;
  await nav1.get("nav").trigger("scroll");
  await nextTick();
  expect(history.state["j3:scroll:push/retained-history"]).toEqual({ top: 80, left: 0 });

  history.pushState({ page: "B" }, "", "#f3-history-b");
  await nextTick();
  await nextTick();
  nav1.get("nav").element.scrollTop = 150;
  nav1.unmount();
  expect(history.state["j3:scroll:push/retained-history"]).toEqual({ top: 150, left: 0 });

  const verify1 = mount(J3SidebarNav, {
    props: { groups, modelValue: "overview", scrollKey: "push/retained-history" },
    attachTo: document.body,
  });
  await nextTick();
  await nextTick();
  expect(verify1.get("nav").element.scrollTop).toBe(150);
  const back1 = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
  history.back();
  await back1;
  await nextTick();
  await nextTick();
  expect(verify1.get("nav").element.scrollTop).toBe(80);
  verify1.unmount();

  // Case 2: With Navigation API currententrychange push event.
  const fakeNav = Object.assign(new EventTarget(), {
    currentEntry: { key: "f3-nav-a" },
  });
  vi.stubGlobal("navigation", fakeNav);
  try {
    history.pushState({ page: "A-nav" }, "", "#f3-nav-a");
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

    const entryA = fakeNav.currentEntry;
    const entryB = { key: "f3-nav-b" };
    history.pushState({ page: "B-nav" }, "", "#f3-nav-b");
    fakeNav.currentEntry = entryB;
    fakeNav.dispatchEvent(Object.assign(new Event("currententrychange"), {
      from: entryA,
      navigationType: "push",
    }));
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
    const back2 = new Promise<void>((resolve) => {
      window.addEventListener("popstate", () => {
        resolve();
      }, { once: true });
    });
    fakeNav.currentEntry = entryA;
    fakeNav.dispatchEvent(Object.assign(new Event("currententrychange"), {
      from: entryB,
      navigationType: "traverse",
    }));
    history.back();
    await back2;
    await nextTick();
    await nextTick();
    expect(verify2.get("nav").element.scrollTop).toBe(80);
    verify2.unmount();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("promotes a fallback pre-release scroll snapshot to history.state once its entry becomes active and writable again", async () => {
  history.pushState({ page: "A" }, "", "#f4-a");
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

  history.pushState({ page: "B" }, "", "#f4-b");
  nav.get("nav").element.scrollTop = 140;
  await nav.get("nav").trigger("scroll");
  await nextTick();
  expect(history.state["j3:scroll:promote/reload"]).toEqual({ top: 140, left: 0 });

  // Set B to 150 without a scroll event, traverse Back and unmount in popstate.
  nav.get("nav").element.scrollTop = 150;
  const backed = new Promise<void>((resolve) => {
    window.addEventListener("popstate", () => {
      nav.unmount();
      resolve();
    }, { once: true });
  });
  history.back();
  await backed;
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
  const fwd = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
  history.forward();
  await fwd;
  await nextTick();
  await nextTick();
  expect(returned.get("nav").element.scrollTop).toBe(150);
  expect(history.state["j3:scroll:promote/reload"]).toEqual({ top: 150, left: 0 });
  returned.unmount();

  // A fresh module on the same entry (simulating a full reload with an empty in-memory fallback) restores 150.
  vi.resetModules();
  const { J3SidebarNav: FreshSidebarNav } = await import("../src/index");
  const reloaded = mount(FreshSidebarNav, {
    props: { groups, modelValue: "overview", scrollKey: "promote/reload" },
    attachTo: document.body,
  });
  await nextTick();
  await nextTick();
  expect(reloaded.get("nav").element.scrollTop).toBe(150);
  reloaded.unmount();
});

it("preserves deferred disclosure intent for late-arriving groups when the reader toggles a mounted group", async () => {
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

  // History API only (controlled and unbound).
  history.replaceState({ router: "a9-1-hist-c" }, "");
  await runCase("a9-1/history-controlled", true);
  history.replaceState({ router: "a9-1-hist-u" }, "");
  await runCase("a9-1/history-unbound", false);

  // With Navigation API present.
  const fakeNav = Object.assign(new EventTarget(), {
    currentEntry: { key: "a9-1-nav" },
  });
  vi.stubGlobal("navigation", fakeNav);
  try {
    history.replaceState({ router: "a9-1-nav-c" }, "");
    await runCase("a9-1/nav-controlled", true);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("keeps the previous entry scroll offset intact when a retained pane is pushed and traverses Back before its first scroll event", async () => {
  // Case 1a: History API alone, unmount in popstate registered AFTER mount.
  history.pushState({ page: "A" }, "", "#a9-2-hist-a");
  const nav1 = mount(J3SidebarNav, {
    props: { groups, modelValue: "overview", scrollKey: "a9-2/history-after" },
    attachTo: document.body,
  });
  await nextTick();
  await nextTick();
  nav1.get("nav").element.scrollTop = 80;
  await nav1.get("nav").trigger("scroll");
  await nextTick();
  expect(history.state["j3:scroll:a9-2/history-after"]).toEqual({ top: 80, left: 0 });

  history.pushState({ page: "B" }, "", "#a9-2-hist-b");
  await nextTick();
  await nextTick();
  nav1.get("nav").element.scrollTop = 150;
  const backed1 = new Promise<void>((resolve) => {
    window.addEventListener("popstate", () => {
      nav1.unmount();
      resolve();
    }, { once: true });
  });
  history.back();
  await backed1;
  await nextTick();
  expect(history.state["j3:scroll:a9-2/history-after"]).toEqual({ top: 80, left: 0 });

  const verify1 = mount(J3SidebarNav, {
    props: { groups, modelValue: "overview", scrollKey: "a9-2/history-after" },
    attachTo: document.body,
  });
  await nextTick();
  await nextTick();
  expect(verify1.get("nav").element.scrollTop).toBe(80);
  const fwd1 = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
  history.forward();
  await fwd1;
  await nextTick();
  await nextTick();
  expect(verify1.get("nav").element.scrollTop).toBe(150);
  expect(history.state["j3:scroll:a9-2/history-after"]).toEqual({ top: 150, left: 0 });
  verify1.unmount();

  // Case 1b: History API alone, unmount in popstate registered BEFORE mount.
  history.pushState({ page: "A2" }, "", "#a9-2-hist-a2");
  let unmountEarly: (() => void) | null = null;
  const backed2 = new Promise<void>((resolve) => {
    const onPop = () => {
      if (!unmountEarly) return;
      window.removeEventListener("popstate", onPop);
      unmountEarly();
      resolve();
    };
    window.addEventListener("popstate", onPop);
  });
  const nav2 = mount(J3SidebarNav, {
    props: { groups, modelValue: "overview", scrollKey: "a9-2/history-before" },
    attachTo: document.body,
  });
  await nextTick();
  await nextTick();
  nav2.get("nav").element.scrollTop = 80;
  await nav2.get("nav").trigger("scroll");
  await nextTick();
  expect(history.state["j3:scroll:a9-2/history-before"]).toEqual({ top: 80, left: 0 });

  history.pushState({ page: "B2" }, "", "#a9-2-hist-b2");
  await nextTick();
  await nextTick();
  nav2.get("nav").element.scrollTop = 150;
  unmountEarly = () => nav2.unmount();
  history.back();
  await backed2;
  await nextTick();
  expect(history.state["j3:scroll:a9-2/history-before"]).toEqual({ top: 80, left: 0 });

  const verify2 = mount(J3SidebarNav, {
    props: { groups, modelValue: "overview", scrollKey: "a9-2/history-before" },
    attachTo: document.body,
  });
  await nextTick();
  await nextTick();
  expect(verify2.get("nav").element.scrollTop).toBe(80);
  const fwd2 = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
  history.forward();
  await fwd2;
  await nextTick();
  await nextTick();
  expect(verify2.get("nav").element.scrollTop).toBe(150);
  expect(history.state["j3:scroll:a9-2/history-before"]).toEqual({ top: 150, left: 0 });
  verify2.unmount();

  // Case 2: With Navigation API currententrychange events.
  const entryA = { key: "a9-2-nav-a" };
  const entryB = { key: "a9-2-nav-b" };
  const fakeNav = Object.assign(new EventTarget(), {
    currentEntry: entryA,
  });
  vi.stubGlobal("navigation", fakeNav);
  try {
    history.pushState({ page: "A-nav" }, "", "#a9-2-nav-a");
    const nav3 = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview", scrollKey: "a9-2/nav" },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    nav3.get("nav").element.scrollTop = 80;
    await nav3.get("nav").trigger("scroll");
    await nextTick();
    expect(history.state["j3:scroll:a9-2/nav"]).toEqual({ top: 80, left: 0 });

    history.pushState({ page: "B-nav" }, "", "#a9-2-nav-b");
    fakeNav.currentEntry = entryB;
    fakeNav.dispatchEvent(Object.assign(new Event("currententrychange"), {
      from: entryA,
      navigationType: "push",
    }));
    await nextTick();
    await nextTick();
    nav3.get("nav").element.scrollTop = 150;
    const backed3 = new Promise<void>((resolve) => {
      window.addEventListener("popstate", () => {
        nav3.unmount();
        resolve();
      }, { once: true });
    });
    fakeNav.currentEntry = entryA;
    fakeNav.dispatchEvent(Object.assign(new Event("currententrychange"), {
      from: entryB,
      navigationType: "traverse",
    }));
    history.back();
    await backed3;
    await nextTick();
    expect(history.state["j3:scroll:a9-2/nav"]).toEqual({ top: 80, left: 0 });

    const verify3 = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview", scrollKey: "a9-2/nav" },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    expect(verify3.get("nav").element.scrollTop).toBe(80);
    const fwd3 = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
    fakeNav.currentEntry = entryB;
    fakeNav.dispatchEvent(Object.assign(new Event("currententrychange"), {
      from: entryA,
      navigationType: "traverse",
    }));
    history.forward();
    await fwd3;
    await nextTick();
    await nextTick();
    expect(verify3.get("nav").element.scrollTop).toBe(150);
    expect(history.state["j3:scroll:a9-2/nav"]).toEqual({ top: 150, left: 0 });
    verify3.unmount();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("does not overwrite a valid saved scroll position with a clamped DOM position across traversal and fallback promotion", async () => {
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

  // Case 1: History API alone.
  const seededSidebar = { groups: ["/workspace", "/settings"], current: "overview", top: 0 };
  history.pushState({
    page: "A",
    "j3:sidebar:a9-3/history": seededSidebar,
    "j3:scroll:a9-3/history": { top: 500, left: 0 },
  }, "", "#a9-3-hist-a");
  history.pushState({
    page: "B",
    "j3:sidebar:a9-3/history": seededSidebar,
    "j3:scroll:a9-3/history": { top: 20, left: 0 },
  }, "", "#a9-3-hist-b");
  const startA = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
  history.back();
  await startA;
  await nextTick();

  const short1 = mount(J3SidebarNav, {
    props: { groups, modelValue: "overview" },
    attachTo: document.body,
  });
  const el1 = short1.get("nav").element as HTMLElement;
  capAxes(el1, 80);
  await short1.setProps({ scrollKey: "a9-3/history" });
  await nextTick();
  await nextTick();
  expect(el1.scrollTop).toBe(80);
  expect(history.state["j3:scroll:a9-3/history"]).toEqual({ top: 500, left: 0 });

  // Forward to B, then Back to A with no reader scroll.
  const fwd1 = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
  history.forward();
  await fwd1;
  await nextTick();
  await nextTick();
  expect(el1.scrollTop).toBe(20);

  const back1 = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
  history.back();
  await back1;
  await nextTick();
  await nextTick();
  expect(el1.scrollTop).toBe(80);
  expect(history.state["j3:scroll:a9-3/history"]).toEqual({ top: 500, left: 0 });
  short1.unmount();

  // When the full pane returns on A, it still restores 500.
  const full1 = mount(J3SidebarNav, {
    props: { groups, modelValue: "overview", scrollKey: "a9-3/history" },
    attachTo: document.body,
  });
  await nextTick();
  await nextTick();
  expect(full1.get("nav").element.scrollTop).toBe(500);
  full1.unmount();

  // Case 2: With Navigation API currententrychange events.
  const entryA = { key: "a9-3-nav-a" };
  const entryB = { key: "a9-3-nav-b" };
  const fakeNav = Object.assign(new EventTarget(), {
    currentEntry: entryA,
  });
  vi.stubGlobal("navigation", fakeNav);
  try {
    history.pushState({
      page: "A-nav",
      "j3:sidebar:a9-3/nav": seededSidebar,
      "j3:scroll:a9-3/nav": { top: 500, left: 0 },
    }, "", "#a9-3-nav-a");
    history.pushState({
      page: "B-nav",
      "j3:sidebar:a9-3/nav": seededSidebar,
      "j3:scroll:a9-3/nav": { top: 20, left: 0 },
    }, "", "#a9-3-nav-b");
    const startNavA = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
    history.back();
    await startNavA;
    await nextTick();
    fakeNav.currentEntry = entryA;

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

    const fwd2 = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
    fakeNav.currentEntry = entryB;
    fakeNav.dispatchEvent(Object.assign(new Event("currententrychange"), {
      from: entryA,
      navigationType: "traverse",
    }));
    history.forward();
    await fwd2;
    await nextTick();
    await nextTick();
    expect(el2.scrollTop).toBe(20);

    const back2 = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
    fakeNav.currentEntry = entryA;
    fakeNav.dispatchEvent(Object.assign(new Event("currententrychange"), {
      from: entryB,
      navigationType: "traverse",
    }));
    history.back();
    await back2;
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
    vi.unstubAllGlobals();
  }

  // Case 3: Real reader scroll on one axis preserves the other clamped axis across traversal and promotion.
  history.pushState({
    page: "A-axis",
    "j3:sidebar:a9-3/axis": seededSidebar,
    "j3:scroll:a9-3/axis": { top: 500, left: 400 },
  }, "", "#a9-3-axis-a");
  history.pushState({
    page: "B-axis",
    "j3:sidebar:a9-3/axis": seededSidebar,
    "j3:scroll:a9-3/axis": { top: 20, left: 0 },
  }, "", "#a9-3-axis-b");
  const startAxis = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
  history.back();
  await startAxis;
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
  const fwdAxis = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
  history.forward();
  await fwdAxis;
  await nextTick();
  await nextTick();
  expect(elAxis.scrollTop).toBe(20);

  const backAxis = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
  history.back();
  await backAxis;
  await nextTick();
  await nextTick();
  expect(history.state["j3:scroll:a9-3/axis"]).toEqual({ top: 45, left: 400 });
  shortAxis.unmount();
});
