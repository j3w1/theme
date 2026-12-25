import { existsSync } from "node:fs";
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

// What a document remembers is module state, so each test imports a fresh copy of the module.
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

const settled = () => new Promise((resolve) => setTimeout(resolve, 5));

const titleOf = (wrapper: ReturnType<typeof mount>, label: string) =>
  wrapper.findAll(".j3-sidebar-nav-title").find((title) => title.get(".j3-sidebar-nav-label").text() === label)!;

// Browser-faithful Navigation API + History stack harness for Happy DOM (whose history.replaceState truncates forward entries).
function installNavHarness(initialUrl = "#nav-start", initialState: unknown = null) {
  let seq = 0;
  const entries: Array<{ key: string; state: unknown; url: string; own?: unknown }> = [
    { key: `entry-${++seq}`, state: structuredClone(initialState), url: initialUrl },
  ];
  let index = 0;
  // Each entry's Navigation API state: a push starts without one, and history.replaceState drops it.
  const entryOf = (entry: { key: string; own?: unknown }) => ({ key: entry.key, getState: () => structuredClone(entry.own) });
  const nav = Object.assign(new EventTarget(), {
    currentEntry: entryOf(entries[0]),
    updateCurrentEntry: ({ state }: { state: unknown }) => {
      entries[index].own = structuredClone(state);
      nav.dispatchEvent(Object.assign(new Event("currententrychange"), { from: nav.currentEntry, navigationType: null }));
    },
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
    entries[index].own = undefined;
    nav.dispatchEvent(Object.assign(new Event("currententrychange"), { from: nav.currentEntry, navigationType: "replace" }));
  });
  const push = (state: unknown, url = `#nav-${seq + 1}`) => {
    const from = nav.currentEntry;
    entries.splice(index + 1);
    const next = { key: `entry-${++seq}`, state: structuredClone(state), url };
    entries.push(next);
    index = entries.length - 1;
    nav.currentEntry = entryOf(next);
    nav.dispatchEvent(Object.assign(new Event("currententrychange"), { from, navigationType: "push" }));
    return next.key;
  };
  const go = (delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= entries.length) throw new Error(`Invalid traversal ${delta}`);
    const from = nav.currentEntry;
    index = target;
    nav.currentEntry = entryOf(entries[index]);
    nav.dispatchEvent(Object.assign(new Event("currententrychange"), { from, navigationType: "traverse" }));
    window.dispatchEvent(new PopStateEvent("popstate", { state: entries[index].state }));
  };
  const cleanup = () => {
    if (origState) Object.defineProperty(history, "state", origState);
    else delete (history as unknown as Record<string, unknown>).state;
  };
  const own = () => entries[index].own;
  const setOwn = (state: unknown) => { entries[index].own = structuredClone(state); };
  return { nav, entries, own, setOwn, push, back: () => go(-1), forward: () => go(1), cleanup };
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

    // Back to /overview keeps Overview's original closed-Settings snapshot.
    navHost.back();
    boundCurrent.value = "Overview";
    await nextTick();
    expect(titleOf(bound, "Settings").attributes("aria-expanded")).toBe("false");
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
    u2.unmount();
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

    await partial.setProps({ groups: allGroups });
    await nextTick();
    expect(titleOf(partial, "Work").attributes("aria-expanded")).toBe("false");
    expect(titleOf(partial, "Settings").attributes("aria-expanded")).toBe("false");
    expect(titleOf(partial, "Reports").attributes("aria-expanded")).toBe("true");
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
      verify3.unmount();
    } finally {
      navHost.cleanup();
    }
  };

  await runCase(false);
  await runCase(true);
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

      history.replaceState({ ...history.state, appTracking: true }, "");
      nav.get("nav").element.scrollTop = 150;
      await nav.get("nav").trigger("scroll");
      await nextTick();
      nav.unmount();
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

      // Push B with the same selected item ("overview"); scroll B to 150 while Settings is closed (no clicks on B).
      navHost.push({ page: "B" }, `#${key}-b`);
      await nextTick();
      await nextTick();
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

      // Forward to B: B must restore 150 AND keep Settings closed with its own disclosure record.
      navHost.forward();
      await nextTick();
      await nextTick();
      expect(nav.get("nav").element.scrollTop).toBe(150);
      expect(titleOf(nav, "Settings").attributes("aria-expanded")).toBe("false");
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

// Helper: gives Happy DOM an overflowing nav pane and realistic row geometry relative to scrollTop.
function mockOverflowingNav(
  navEl: HTMLElement,
  { clientHeight = 100, scrollHeight = 300, rowTop = 190, rowHeight = 28 }: {
    clientHeight?: number;
    scrollHeight?: number;
    rowTop?: number;
    rowHeight?: number;
  } = {},
) {
  Object.defineProperty(navEl, "clientHeight", { configurable: true, get: () => clientHeight });
  Object.defineProperty(navEl, "scrollHeight", { configurable: true, get: () => scrollHeight });
  navEl.getBoundingClientRect = () => ({
    top: 0, bottom: clientHeight, left: 0, right: 200, width: 200, height: clientHeight, x: 0, y: 0, toJSON: () => ({}),
  } as DOMRect);
  const attachRowRect = (row: HTMLElement) => {
    const isHidden = () => Boolean(row.closest("[hidden]"));
    row.getClientRects = () => (isHidden() ? ([] as unknown as DOMRectList) : ([{ top: 0 }] as unknown as DOMRectList));
    row.getBoundingClientRect = () => {
      const top = rowTop - navEl.scrollTop;
      return {
        top, bottom: top + rowHeight, left: 0, right: 200, width: 200, height: rowHeight, x: 0, y: top, toJSON: () => ({}),
      } as DOMRect;
    };
  };
  return { attachRowRect };
}

it("leaves the groups as they are on Back to an entry without a record (A219)", async () => {
  const f2Groups: J3SidebarNavGroup[] = [
    { id: "work", label: "Work", items: [{ label: "Queue", value: "queue" }] },
    { id: "settings", label: "Settings", items: [{ label: "Profile", value: "profile" }] },
  ];

  // A exists before the sidebar mounts; mount persistent layout on B, close Settings, go Back to A with the same Queue model.
  const navHost = installNavHarness("#a21-f2-a", { page: "A" });
  try {
    navHost.push({ page: "B" }, "#a21-f2-b");
    const bound = mount(J3SidebarNav, {
      props: { groups: f2Groups, modelValue: "queue", scrollKey: "a21/f2-entry" },
      attachTo: document.body,
    });
    await nextTick();
    await titleOf(bound, "Settings").trigger("click");
    expect(titleOf(bound, "Settings").attributes("aria-expanded")).toBe("false");

    navHost.back();
    await nextTick();
    await nextTick();
    expect(titleOf(bound, "Settings").attributes("aria-expanded")).toBe("false");
    expect(history.state).toEqual({ page: "A" });
    bound.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("clears uncontrolled selection when switching to an unused scrollKey (a21 Finding 2b)", async () => {
  const f2Groups: J3SidebarNavGroup[] = [
    { id: "work", label: "Work", items: [{ label: "Queue", value: "queue" }] },
    { id: "settings", label: "Settings", items: [{ label: "Profile", value: "profile" }] },
  ];

  const navHost = installNavHarness("#a21-f2-c", { page: "C" });
  try {
    const unbound = mount(J3SidebarNav, {
      props: { groups: f2Groups, scrollKey: "a21/f2-old" },
      attachTo: document.body,
    });
    await nextTick();
    await unbound.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Queue")!.trigger("click");
    expect(unbound.get('[aria-current="page"]').text()).toBe("Queue");

    await unbound.setProps({ scrollKey: "a21/f2-unused" });
    await nextTick();
    expect(unbound.findAll('[aria-current="page"]')).toHaveLength(0);

    // Switching back to 'old' restores Queue.
    await unbound.setProps({ scrollKey: "a21/f2-old" });
    await nextTick();
    expect(unbound.get('[aria-current="page"]').text()).toBe("Queue");
    unbound.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("expands the active branch and reveals the current item on a pushed Navigation API entry even when the model is unchanged (a21 Finding 3)", async () => {
  const f3Groups: J3SidebarNavGroup[] = [
    { id: "work", label: "Work", items: [{ label: "Queue", value: "queue" }] },
    { id: "settings", label: "Settings", items: [{ label: "Profile", value: "profile" }] },
  ];
  const navHost = installNavHarness("/a", { page: "A" });
  try {
    const wrapper = mount(J3SidebarNav, {
      props: { groups: f3Groups, modelValue: "queue", scrollKey: "a21/f3" },
      attachTo: document.body,
    });
    const navEl = wrapper.get("nav").element as HTMLElement;
    const { attachRowRect } = mockOverflowingNav(navEl, { clientHeight: 100, scrollHeight: 300, rowTop: 190, rowHeight: 28 });
    const queueRow = wrapper.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Queue")!;
    attachRowRect(queueRow.element as HTMLElement);
    await nextTick();
    await nextTick();

    // Reset to top on /a, then close Work (hiding Queue).
    navEl.scrollTop = 0;
    await wrapper.get("nav").trigger("scroll");
    await titleOf(wrapper, "Work").trigger("click");
    expect(titleOf(wrapper, "Work").attributes("aria-expanded")).toBe("false");

    // Push /b with the SAME Queue model: /b is a new page, so Work must expand and reveal Queue.
    navHost.push({ page: "B" }, "/b");
    await settled();
    expect(titleOf(wrapper, "Work").attributes("aria-expanded")).toBe("true");
    expect(queueRow.element.closest("[hidden]")).toBeNull();
    expect(navEl.scrollTop).toBe(118);

    // Back to /a restores /a's closed Work and 0 scrollTop.
    navHost.back();
    await nextTick();
    await nextTick();
    expect(titleOf(wrapper, "Work").attributes("aria-expanded")).toBe("false");
    expect(navEl.scrollTop).toBe(0);

    // Forward to /b restores open Work and revealed 118 scrollTop.
    navHost.forward();
    await nextTick();
    await nextTick();
    expect(titleOf(wrapper, "Work").attributes("aria-expanded")).toBe("true");
    expect(navEl.scrollTop).toBe(118);
    wrapper.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("preserves scroll offset and disclosures across an app-owned replaceState on the same Navigation API entry (a21 Finding 5)", async () => {
  const navHost = installNavHarness("#a21-f5-a", { page: "A" });
  try {
    const wrapper = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview", scrollKey: "a21/f5" },
      attachTo: document.body,
    });
    const navEl = wrapper.get("nav").element as HTMLElement;
    mockOverflowingNav(navEl, { clientHeight: 100, scrollHeight: 400 });
    await nextTick();
    await nextTick();

    // On A close Settings and scroll to 150.
    await titleOf(wrapper, "Settings").trigger("click");
    expect(titleOf(wrapper, "Settings").attributes("aria-expanded")).toBe("false");
    navEl.scrollTop = 150;
    await wrapper.get("nav").trigger("scroll");
    await nextTick();

    // App replaces history.state without spreading j3:* fields (same Navigation API entry key).
    history.replaceState({ page: "A", tracking: true }, "");
    expect(history.state).toEqual({ page: "A", tracking: true });

    // Push B (without scrolling on B), then go Back to A.
    navHost.push({ page: "B" }, "#a21-f5-b");
    await nextTick();
    await nextTick();

    navHost.back();
    await nextTick();
    await nextTick();
    expect(navEl.scrollTop).toBe(150);
    expect(titleOf(wrapper, "Settings").attributes("aria-expanded")).toBe("false");
    expect(history.state.page).toBe("A");
    expect(history.state.tracking).toBe(true);

    // Also test when B is scrolled to a different offset before going Back to A after another app-owned replaceState.
    history.replaceState({ page: "A", tracking: "step2" }, "");
    navHost.push({ page: "B2" }, "#a21-f5-b2");
    await nextTick();
    await nextTick();
    navEl.scrollTop = 20;
    await wrapper.get("nav").trigger("scroll");
    await nextTick();

    navHost.back();
    await nextTick();
    await nextTick();
    expect(navEl.scrollTop).toBe(150);
    expect(titleOf(wrapper, "Settings").attributes("aria-expanded")).toBe("false");
    expect(history.state.tracking).toBe("step2");

    // Also test closing and reopening the drawer directly after an app-owned replaceState without pushing B.
    history.replaceState({ page: "A", tracking: "again" }, "");
    const shown = navEl.scrollTop;
    wrapper.unmount();
    const kept = JSON.stringify([shown, history.state]);

    const reopened = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview", scrollKey: "a21/f5" },
      attachTo: document.body,
    });
    const reopenedEl = reopened.get("nav").element as HTMLElement;
    mockOverflowingNav(reopenedEl, { clientHeight: 100, scrollHeight: 400 });
    await nextTick();
    await nextTick();
    expect(reopenedEl.scrollTop, `kept at closing: ${kept}`).toBe(150);
    expect(titleOf(reopened, "Settings").attributes("aria-expanded")).toBe("false");
    reopened.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("does not treat a mount-and-unmount before async groups load as an intentional collapse (a21 Finding 6)", async () => {
  const asyncGroups: J3SidebarNavGroup[] = [
    { id: "work", label: "Work", items: [{ label: "Overview", value: "overview" }] },
    { id: "settings", label: "Settings", items: [{ label: "Profile", value: "profile" }] },
  ];
  const navHost = installNavHarness("#a21-f6", { page: "async" });
  try {
    // Mount with scrollKey and groups:[], then unmount before async groups arrive.
    const loading = mount(J3SidebarNav, {
      props: { groups: [], modelValue: "overview", scrollKey: "a21/f6" },
      attachTo: document.body,
    });
    await nextTick();
    loading.unmount();

    // Remount on the same entry and deliver Work + default-open Settings directly: both must render open.
    const direct = mount(J3SidebarNav, {
      props: { groups: asyncGroups, modelValue: "overview", scrollKey: "a21/f6" },
      attachTo: document.body,
    });
    await nextTick();
    expect(titleOf(direct, "Work").attributes("aria-expanded")).toBe("true");
    expect(titleOf(direct, "Settings").attributes("aria-expanded")).toBe("true");
    direct.unmount();

    // Also test remounting with groups:[] and then delivering asyncGroups via setProps on a fresh entry.
    navHost.push({ page: "async-2" }, "#a21-f6-2");
    const loading2 = mount(J3SidebarNav, {
      props: { groups: [], scrollKey: "a21/f6-unbound" },
      attachTo: document.body,
    });
    await nextTick();
    loading2.unmount();

    const loaded = mount(J3SidebarNav, {
      props: { groups: [], scrollKey: "a21/f6-unbound" },
      attachTo: document.body,
    });
    await nextTick();
    await loaded.setProps({ groups: asyncGroups });
    await nextTick();
    expect(titleOf(loaded, "Work").attributes("aria-expanded")).toBe("true");
    expect(titleOf(loaded, "Settings").attributes("aria-expanded")).toBe("true");
    loaded.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("returns focus to a disclosure title when history restoration closes the group holding focus (a21 Finding 7)", async () => {
  const navHost = installNavHarness("#a21-f7-a", { page: "A" });
  try {
    const wrapper = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview", scrollKey: "a21/f7" },
      attachTo: document.body,
    });
    await nextTick();

    // On A close Settings.
    await titleOf(wrapper, "Settings").trigger("click");
    expect(titleOf(wrapper, "Settings").attributes("aria-expanded")).toBe("false");

    // Push B, open Settings, focus its Profile button, then go Back to A.
    navHost.push({ page: "B" }, "#a21-f7-b");
    await nextTick();
    await titleOf(wrapper, "Settings").trigger("click");
    expect(titleOf(wrapper, "Settings").attributes("aria-expanded")).toBe("true");
    const profile = wrapper.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Profile")!;
    (profile.element as HTMLElement).focus();
    expect(document.activeElement).toBe(profile.element);

    navHost.back();
    await nextTick();
    await nextTick();
    expect(titleOf(wrapper, "Settings").attributes("aria-expanded")).toBe("false");
    const settingsRows = wrapper.get(`#${CSS.escape(titleOf(wrapper, "Settings").attributes("aria-controls")!)}`);
    expect(settingsRows.attributes("hidden")).toBeDefined();
    expect(document.activeElement).toBe(titleOf(wrapper, "Settings").element);

    // Nested disclosure: close Workspace on A, push B, open Workspace and Archive, focus 2024, go Back -> focus moves to Workspace title.
    await titleOf(wrapper, "Workspace").trigger("click");
    expect(titleOf(wrapper, "Workspace").attributes("aria-expanded")).toBe("false");
    navHost.push({ page: "B2" }, "#a21-f7-b2");
    await nextTick();
    await titleOf(wrapper, "Workspace").trigger("click");
    await titleOf(wrapper, "Archive").trigger("click");
    const y2024 = wrapper.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "2024")!;
    (y2024.element as HTMLElement).focus();
    expect(document.activeElement).toBe(y2024.element);

    navHost.back();
    await nextTick();
    await nextTick();
    expect(titleOf(wrapper, "Workspace").attributes("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(titleOf(wrapper, "Workspace").element);
    wrapper.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("reveals an off-screen active item on mount without the Navigation API, per shell.sidebar", async () => {
  expect((window as Window & { navigation?: unknown }).navigation).toBeUndefined();
  history.pushState({ page: "no-nav-overflow" }, "", "#no-nav-overflow");

  const wrapper = mount(J3SidebarNav, {
    props: { groups, modelValue: "profile", scrollKey: "a21/f1-overflow" },
    attachTo: document.body,
  });
  const navEl = wrapper.get("nav").element as HTMLElement;
  const { attachRowRect } = mockOverflowingNav(navEl, { clientHeight: 100, scrollHeight: 300, rowTop: 190, rowHeight: 28 });
  const profileRow = wrapper.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Profile")!;
  attachRowRect(profileRow.element as HTMLElement);
  await nextTick();
  await nextTick();

  // 190 + 28 - 100: the smallest scroll that shows the row.
  expect(navEl.scrollTop).toBe(118);
  wrapper.unmount();
});

// Split from the complete history journeys in #452. Unavailable state must leave usable controls.
it("starts with the default groups on copied state pushed while the drawer was closed (a23.1)", async () => {
  const host = installNavHarness();
  const props = { groups, modelValue: "overview", scrollKey: "split/copied" };
  const first = mount(J3SidebarNav, { props, attachTo: document.body });
  try {
    await titleOf(first, "Settings").trigger("click");
    first.unmount();
    host.push({ ...history.state, page: "B" });
    const next = mount(J3SidebarNav, { props, attachTo: document.body });
    try {
      await nextTick();
      expect(titleOf(next, "Settings").attributes("aria-expanded")).toBe("true");
      expect(history.state.page).toBe("B");
    } finally { next.unmount(); }
  } finally { host.cleanup(); }
});

it("keeps the groups after the app replaces the closed drawer's state without its fields (a23.2, A177)", async () => {
  const host = installNavHarness();
  const props = { groups, modelValue: "overview", scrollKey: "split/replaced" };
  try {
    const first = mount(J3SidebarNav, { props, attachTo: document.body });
    await titleOf(first, "Settings").trigger("click");
    first.unmount();
    history.replaceState({ page: "A", tracking: true }, "");
    const fresh = mount(J3SidebarNav, { props, attachTo: document.body });
    try {
      await nextTick();
      expect(titleOf(fresh, "Settings").attributes("aria-expanded")).toBe("false");
      expect(history.state.tracking).toBe(true);
    } finally { fresh.unmount(); }
  } finally { host.cleanup(); }
});

it("keeps the displayed disclosures on a fragment push followed by popstate (a23.3)", async () => {
  const host = installNavHarness();
  const view = mount(J3SidebarNav, { props: { groups, modelValue: "overview", scrollKey: "split/hash" }, attachTo: document.body });
  try {
    await titleOf(view, "Settings").trigger("click");
    host.push(null, "#guide");
    window.dispatchEvent(new PopStateEvent("popstate", { state: history.state }));
    await nextTick();
    await nextTick();
    expect(titleOf(view, "Settings").attributes("aria-expanded")).toBe("false");
  } finally { view.unmount(); host.cleanup(); }
});

it("preserves the displayed default for a group appended after first mount (a23.4)", async () => {
  const host = installNavHarness();
  const props = { groups, modelValue: "overview", scrollKey: "split/append" };
  try {
    const partial = mount(J3SidebarNav, { props: { ...props, groups: groups.slice(0, 1) } });
    await partial.setProps({ groups });
    expect(titleOf(partial, "Settings").attributes("aria-expanded")).toBe("true");
    partial.unmount();
    const full = mount(J3SidebarNav, { props });
    try {
      await nextTick();
      expect(titleOf(full, "Settings").attributes("aria-expanded")).toBe("true");
    } finally { full.unmount(); }
  } finally { host.cleanup(); }
});

it("moves focus to the navigation landmark when the closing title is disabled (a23.5)", async () => {
  const host = installNavHarness();
  const view = mount(J3SidebarNav, {
    props: { groups: [groups[0], { ...groups[1], open: false, disabled: true }], modelValue: "overview", scrollKey: "split/focus" },
    attachTo: document.body,
  });
  try {
    await nextTick();
    host.push(null, "#profile");
    await view.setProps({ modelValue: "profile" });
    await view.setProps({ modelValue: "overview" });
    const profile = view.findAll(".j3-sidebar-nav-item").find(row => row.text() === "Profile")!.element as HTMLElement;
    profile.focus();
    expect(document.activeElement).toBe(profile);
    host.back();
    await nextTick();
    await nextTick();
    expect(titleOf(view, "Settings").attributes("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(view.get("nav").element);
    expect(document.activeElement?.closest("[hidden]")).toBeNull();
  } finally { view.unmount(); host.cleanup(); }
});

it("does not reopen a deliberately closed active branch on a fragment push (a24.2)", async () => {
  const host = installNavHarness();
  const view = mount(J3SidebarNav, { props: { groups, modelValue: "overview", scrollKey: "a24/hash" } });
  try {
    await titleOf(view, "Workspace").trigger("click");
    host.push(null, "#guide");
    window.dispatchEvent(new PopStateEvent("popstate", { state: history.state }));
    await nextTick();
    await nextTick();
    await nextTick();
    expect(titleOf(view, "Workspace").attributes("aria-expanded")).toBe("false");
  } finally { view.unmount(); host.cleanup(); }
});

it("restores the destination before saving appended groups during a delayed route update (a24.3)", async () => {
  const host = installNavHarness();
  const view = mount(J3SidebarNav, { props: { groups, modelValue: "overview", scrollKey: "a24/model" } });
  try {
    await titleOf(view, "Settings").trigger("click");
    host.push(null, "#profile");
    await view.setProps({ modelValue: "profile" });
    host.back();
    await nextTick();
    await nextTick();
    await view.setProps({ modelValue: "overview", groups: [...groups, { id: "late", label: "Late", items: ["New"] }] });
    expect(titleOf(view, "Settings").attributes("aria-expanded")).toBe("false");
  } finally { view.unmount(); host.cleanup(); }
});

it("never saves arriving groups under the outgoing scrollKey (a24.4)", async () => {
  const host = installNavHarness();
  const view = mount(J3SidebarNav, { props: { groups: groups.slice(0, 1), modelValue: "overview", scrollKey: "a24/old" } });
  try {
    await nextTick();
    await view.setProps({ groups, scrollKey: "a24/new" });
    await view.setProps({ groups: [groups[0], { ...groups[1], open: false }], scrollKey: "a24/old" });
    expect(titleOf(view, "Settings").attributes("aria-expanded")).toBe("false");
  } finally { view.unmount(); host.cleanup(); }
});

it.each([false, true])("rescues focus if Back disables a closing title, reorder=%s (a24.5)", async reorder => {
  const host = installNavHarness();
  const view = mount(J3SidebarNav, { props: { groups, modelValue: "overview", scrollKey: "a24/focus" }, attachTo: document.body });
  try {
    await titleOf(view, "Settings").trigger("click");
    host.push(null, "#profile");
    await view.setProps({ modelValue: "profile" });
    await view.setProps({ modelValue: "overview" });
    const profile = view.findAll(".j3-sidebar-nav-item").find(row => row.text() === "Profile")!.element as HTMLElement;
    profile.focus();
    expect(document.activeElement).toBe(profile);
    host.back();
    const next = [groups[0], { ...groups[1], disabled: true }];
    await view.setProps({ groups: reorder ? next.reverse() : next });
    await nextTick();
    expect(titleOf(view, "Settings").attributes("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(view.get("nav").element);
  } finally { view.unmount(); host.cleanup(); }
});

// Where the groups are kept (A177): in the document, and in the entry's own Navigation API state for a reload.
const pageOf = async (scrollKey: string, modelValue = "overview") => {
  const view = mount(J3SidebarNav, { props: { groups, modelValue, scrollKey }, attachTo: document.body });
  await nextTick();
  return view;
};
const settingsOf = (view: ReturnType<typeof mount>) => titleOf(view, "Settings").attributes("aria-expanded");
const reload = async () => {
  vi.resetModules();
  ({ J3SidebarNav } = await import("../src/index"));
};

it("keeps the groups across a reload beside the app's own entry state, also after replaceState", async () => {
  const host = installNavHarness();
  try {
    host.setOwn({ app: { draft: 1 } });
    const first = await pageOf("a177/reload");
    await titleOf(first, "Settings").trigger("click");
    expect(host.own()).toEqual({ app: { draft: 1 }, "j3:groups": { "a177/reload": { open: { "/workspace": true, "/workspace/archive": false, "/settings": false }, current: "overview", at: "/workspace" } } });
    history.replaceState({ page: "A2" }, "");
    expect(Object.keys(host.own() as object)).toEqual(["j3:groups"]);
    expect(history.state).toEqual({ page: "A2" });
    first.unmount();
    await reload();
    const second = await pageOf("a177/reload");
    expect(settingsOf(second)).toBe("false");
    second.unmount();
  } finally { host.cleanup(); }
});

it.each([["text", "app"], ["a list", [1, 2]], ["a field of the same name", { "j3:groups": "app" }]])("never writes into entry state that is %s, and remembers in the document", async (_, state) => {
  const host = installNavHarness();
  try {
    host.setOwn(state);
    const first = await pageOf("a177/opaque");
    await titleOf(first, "Settings").trigger("click");
    expect(host.own()).toEqual(state);
    first.unmount();
    const second = await pageOf("a177/opaque");
    expect(settingsOf(second)).toBe("false");
    second.unmount();
    await reload();
    const third = await pageOf("a177/opaque");
    expect(settingsOf(third)).toBe("true");
    third.unmount();
  } finally { host.cleanup(); }
});

it("ignores a malformed stored value and writes nothing that is already there", async () => {
  const host = installNavHarness();
  try {
    host.setOwn({ "j3:groups": { "a177/bad": { open: "all" } } });
    const update = vi.spyOn(host.nav, "updateCurrentEntry");
    const view = await pageOf("a177/bad");
    expect(settingsOf(view)).toBe("true");
    await titleOf(view, "Settings").trigger("click");
    const writes = update.mock.calls.length;
    await view.setProps({ groups: [...groups] });
    expect(update).toHaveBeenCalledTimes(writes);
    view.unmount();
  } finally { host.cleanup(); }
});

it("remembers no groups without the Navigation API, and works", async () => {
  expect((window as Window & { navigation?: unknown }).navigation).toBeUndefined();
  const first = await pageOf("a177/none");
  await titleOf(first, "Settings").trigger("click");
  expect(settingsOf(first)).toBe("false");
  first.unmount();
  const second = await pageOf("a177/none");
  expect(settingsOf(second)).toBe("true");
  second.unmount();
});

// Moved from sidebar-nav.test.ts as it was before #491.
const stubNavigation = (state: unknown, url = "#stub") => installNavHarness(url, state);

it("keeps the open groups and the scroll position per history entry only under a scrollKey on Navigation API hosts", async () => {
  const navHost = stubNavigation({ router: 1 });
  try {
    const first = mount(J3SidebarNav, { props: { groups, modelValue: "overview", scrollKey: "app/sidebar" }, attachTo: document.body });
    await nextTick();
    await titleOf(first, "Settings").trigger("click");
    expect(history.state.router).toBe(1);
    const nav = first.get("nav");
    nav.element.scrollTop = 40;
    await nav.trigger("scroll");
    first.unmount();
    // A later mount with the same key in the same entry shows what was kept.
    const again = mount(J3SidebarNav, { props: { groups, modelValue: "overview", scrollKey: "app/sidebar" }, attachTo: document.body });
    await nextTick();
    expect(titleOf(again, "Settings").attributes("aria-expanded")).toBe("false");
    expect(again.get("nav").element.scrollTop).toBe(40);
    again.unmount();
    // A record for another current item does not apply: the defaults and the current branch do.
    const moved = mount(J3SidebarNav, { props: { groups, modelValue: "profile", scrollKey: "app/sidebar" }, attachTo: document.body });
    await nextTick();
    expect(titleOf(moved, "Settings").attributes("aria-expanded")).toBe("true");
    moved.unmount();
    // Without a scrollKey nothing is written or read.
    navHost.push({ router: 2 });
    const keyless = mount(J3SidebarNav, { props: { groups, modelValue: "overview" }, attachTo: document.body });
    await nextTick();
    await titleOf(keyless, "Settings").trigger("click");
    keyless.get("nav").element.scrollTop = 25;
    await keyless.get("nav").trigger("scroll");
    expect(history.state).toEqual({ router: 2 });
    keyless.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("preserves destination disclosures on Back when the router updates modelValue after popstate on Navigation API hosts", async () => {
  const navHost = stubNavigation({ router: "a" });
  try {
    const wrapper = mount(J3SidebarNav, { props: { groups, modelValue: "overview", scrollKey: "app/back" }, attachTo: document.body });
    await nextTick();
    // On Entry A (overview): close Settings AND deliberately close the active Workspace group.
    await titleOf(wrapper, "Settings").trigger("click");
    await titleOf(wrapper, "Workspace").trigger("click");
    expect(titleOf(wrapper, "Settings").attributes("aria-expanded")).toBe("false");
    expect(titleOf(wrapper, "Workspace").attributes("aria-expanded")).toBe("false");

    // Navigate forward to Entry B (profile): Settings opens, Entry B records it.
    navHost.push({ router: "b" });
    await wrapper.setProps({ modelValue: "profile" });
    await nextTick();
    expect(titleOf(wrapper, "Settings").attributes("aria-expanded")).toBe("true");

    // Press Back: popstate fires BEFORE the router updates modelValue back to "overview".
    navHost.back();
    await nextTick();
    // Router now updates modelValue on the next tick.
    await wrapper.setProps({ modelValue: "overview" });
    await nextTick();
    expect(titleOf(wrapper, "Settings").attributes("aria-expanded")).toBe("false");
    expect(titleOf(wrapper, "Workspace").attributes("aria-expanded")).toBe("false");
    wrapper.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("restores valid snapshots with no current item and restores the saved current item in uncontrolled mode on Navigation API hosts", async () => {
  const navHost = stubNavigation({ router: "u1" });
  try {
    // Case A: uncontrolled nav with no selected item (current: null) keeps closed groups across remount.
    const noCurrent = mount(J3SidebarNav, { props: { groups, scrollKey: "uncontrolled/null" }, attachTo: document.body });
    await nextTick();
    await titleOf(noCurrent, "Settings").trigger("click");
    await titleOf(noCurrent, "Workspace").trigger("click");
    noCurrent.unmount();

    const remountNull = mount(J3SidebarNav, { props: { groups, scrollKey: "uncontrolled/null" }, attachTo: document.body });
    await nextTick();
    expect(titleOf(remountNull, "Settings").attributes("aria-expanded")).toBe("false");
    expect(titleOf(remountNull, "Workspace").attributes("aria-expanded")).toBe("false");
    expect(remountNull.findAll('[aria-current="page"]')).toHaveLength(0);
    remountNull.unmount();

    // Case B: uncontrolled nav restores the saved current item AND disclosures on remount.
    navHost.push({ router: "u2" });
    const picked = mount(J3SidebarNav, { props: { groups, scrollKey: "uncontrolled/picked" }, attachTo: document.body });
    await nextTick();
    const overview = picked.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Overview")!;
    await overview.trigger("click");
    await titleOf(picked, "Settings").trigger("click");
    expect(picked.get('[aria-current="page"]').text()).toBe("Overview");
    picked.unmount();

    const remountPicked = mount(J3SidebarNav, { props: { groups, scrollKey: "uncontrolled/picked" }, attachTo: document.body });
    await nextTick();
    expect(remountPicked.get('[aria-current="page"]').text()).toBe("Overview");
    expect(titleOf(remountPicked, "Settings").attributes("aria-expanded")).toBe("false");
    remountPicked.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("keeps the value type of numeric and string current values in history records and matching on Navigation API hosts", async () => {
  const navHost = stubNavigation({ router: "t1" });
  try {
    const typedGroups: J3SidebarNavGroup[] = [
      { id: "work", label: "Work", items: [{ label: "Num One", value: 1 }, { label: "Str One", value: "1" }] },
      { id: "other", label: "Other", items: [{ label: "Two", value: 2 }] },
    ];
    const first = mount(J3SidebarNav, { props: { groups: typedGroups, modelValue: 1, scrollKey: "typed/current" }, attachTo: document.body });
    await nextTick();
    await titleOf(first, "Other").trigger("click");
    first.unmount();

    // Numeric 1 restores the numeric 1 snapshot cleanly.
    const asNumber = mount(J3SidebarNav, { props: { groups: typedGroups, modelValue: 1, scrollKey: "typed/current" }, attachTo: document.body });
    await nextTick();
    expect(titleOf(asNumber, "Other").attributes("aria-expanded")).toBe("false");
    asNumber.unmount();

    // String "1" is another item than the kept number, so its own branch opens. The other groups stay as left (A217).
    const asString = mount(J3SidebarNav, { props: { groups: typedGroups, modelValue: "1", scrollKey: "typed/current" }, attachTo: document.body });
    await nextTick();
    expect(titleOf(asString, "Other").attributes("aria-expanded")).toBe("false");
    expect(titleOf(asString, "Work").attributes("aria-expanded")).toBe("true");
    asString.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("starts from defaults and the active branch when switching to an unused scrollKey on Navigation API hosts", async () => {
  const navHost = stubNavigation({ router: "k1" });
  try {
    const wrapper = mount(J3SidebarNav, { props: { groups, modelValue: "overview", scrollKey: "nav/a" }, attachTo: document.body });
    await nextTick();
    // Mutate disclosures under nav/a: close Settings, open Archive.
    await titleOf(wrapper, "Settings").trigger("click");
    await titleOf(wrapper, "Archive").trigger("click");
    expect(titleOf(wrapper, "Settings").attributes("aria-expanded")).toBe("false");
    expect(titleOf(wrapper, "Archive").attributes("aria-expanded")).toBe("true");

    // Switch to an unused key nav/b: defaults (Workspace open, Settings open, Archive closed) + active branch.
    await wrapper.setProps({ scrollKey: "nav/b" });
    await nextTick();
    expect(titleOf(wrapper, "Workspace").attributes("aria-expanded")).toBe("true");
    expect(titleOf(wrapper, "Settings").attributes("aria-expanded")).toBe("true");
    expect(titleOf(wrapper, "Archive").attributes("aria-expanded")).toBe("false");
    wrapper.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("keeps the source entry snapshot intact while a guarded router.push is pending, then restores it on Back on Navigation API hosts", async () => {
  const navHost = stubNavigation({ current: "/overview" }, "/overview");
  try {
    const routedGroups: J3SidebarNavGroup[] = [
      { id: "work", label: "Work", items: [{ label: "Overview", value: "overview", to: "/overview" }] },
      { id: "settings", label: "Settings", items: [{ label: "Account", value: "account", to: "/account" }] },
    ];

    // Controlled mode (v-model synced with a router whose beforeEach guard suspends navigation).
    let releaseGuard: ((allow: boolean) => void) | null = null;
    const boundCurrent = ref<string | number | undefined>("overview");
    const guardedRouter = {
      resolve: (to: string | { path?: string }) => ({ href: typeof to === "string" ? to : (to.path ?? "") }),
      push: (to: string | { path?: string }) => new Promise<Record<string, unknown> | undefined>((resolve) => {
        releaseGuard = (allow: boolean) => {
          if (!allow) {
            resolve({ type: 4 });
            return;
          }
          const path = typeof to === "string" ? to : (to.path ?? "/");
          navHost.push({ current: path }, path);
          boundCurrent.value = path === "/account" ? "account" : "overview";
          resolve(undefined);
        };
      }),
    };
    const BoundHost = defineComponent({
      setup: () => () => h(J3SidebarNav, {
        groups: routedGroups,
        modelValue: boundCurrent.value,
        "onUpdate:modelValue": (value: string | number) => { boundCurrent.value = value; },
        scrollKey: "router/guarded-bound",
      }),
    });
    const bound = mount(BoundHost, {
      attachTo: document.body,
      global: { config: { globalProperties: { $router: guardedRouter } } },
    });
    await nextTick();
    // On Overview, close Work.
    await titleOf(bound, "Work").trigger("click");
    expect(titleOf(bound, "Work").attributes("aria-expanded")).toBe("false");

    // Click Account: router.push is pending in beforeEach guard.
    const accountRow = bound.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Account")!;
    accountRow.element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    await nextTick();
    // Source history entry (Overview) MUST NOT be overwritten while navigation is pending.
    expect(boundCurrent.value).toBe("overview");
    expect(history.state.current).toBe("/overview");

    // Abort once: source entry stays intact and model stays on overview.
    releaseGuard!(false);
    await Promise.resolve();
    await nextTick();
    expect(boundCurrent.value).toBe("overview");

    // Click Account again and release the guard to commit navigation.
    accountRow.element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    await nextTick();
    releaseGuard!(true);
    await Promise.resolve();
    await nextTick();
    expect(boundCurrent.value).toBe("account");
    expect(history.state.current).toBe("/account");

    // Go Back to Overview: Work stays closed and Overview's original closed snapshot is preserved.
    navHost.back();
    boundCurrent.value = "overview";
    await nextTick();
    expect(titleOf(bound, "Work").attributes("aria-expanded")).toBe("false");
    bound.unmount();

    // Unbound mode with a guarded push and Back.
    navHost.push({ current: "/overview-u" }, "/overview-u");
    let releaseUnbound: ((allow: boolean) => void) | null = null;
    const unboundRouter = {
      resolve: (to: string | { path?: string }) => ({ href: typeof to === "string" ? to : (to.path ?? "") }),
      push: (to: string | { path?: string }) => new Promise<Record<string, unknown> | undefined>((resolve) => {
        releaseUnbound = (allow: boolean) => {
          if (!allow) {
            resolve({ type: 4 });
            return;
          }
          const path = typeof to === "string" ? to : (to.path ?? "/");
          navHost.push({ current: path }, path);
          resolve(undefined);
        };
      }),
    };
    const unbound = mount(J3SidebarNav, {
      props: { groups: routedGroups, scrollKey: "router/guarded-unbound" },
      attachTo: document.body,
      global: { config: { globalProperties: { $router: unboundRouter } } },
    });
    await nextTick();
    await titleOf(unbound, "Work").trigger("click");

    const uAccount = unbound.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Account")!;
    uAccount.element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    await nextTick();
    releaseUnbound!(true);
    await Promise.resolve();
    await nextTick();

    navHost.back();
    await nextTick();
    expect(titleOf(unbound, "Work").attributes("aria-expanded")).toBe("false");
    unbound.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("keeps saved disclosure intent across a delayed-data remount in both controlled and unbound modes on Navigation API hosts", async () => {
  const navHost = stubNavigation({ router: "delayed-c" });
  try {
    const twoGroups: J3SidebarNavGroup[] = [
      { id: "work", label: "Work", items: [{ label: "Overview", value: "overview" }] },
      { id: "settings", label: "Settings", items: [{ label: "Profile", value: "profile" }] },
    ];

    // Controlled mode: close Settings on Overview, unmount, remount with groups: [], then supply original groups.
    const c1 = mount(J3SidebarNav, {
      props: { groups: twoGroups, modelValue: "overview", scrollKey: "delayed/controlled" },
      attachTo: document.body,
    });
    await nextTick();
    await titleOf(c1, "Settings").trigger("click");
    expect(titleOf(c1, "Settings").attributes("aria-expanded")).toBe("false");
    c1.unmount();

    const c2 = mount(J3SidebarNav, {
      props: { groups: [], modelValue: "overview", scrollKey: "delayed/controlled" },
      attachTo: document.body,
    });
    await nextTick();
    await c2.setProps({ groups: twoGroups });
    await nextTick();
    expect(titleOf(c2, "Work").attributes("aria-expanded")).toBe("true");
    expect(titleOf(c2, "Settings").attributes("aria-expanded")).toBe("false");
    c2.unmount();

    // Controlled mode with even the active Work group closed: delayed groups must not reopen Work either.
    navHost.push({ router: "delayed-c2" });
    const c3 = mount(J3SidebarNav, {
      props: { groups: twoGroups, modelValue: "overview", scrollKey: "delayed/controlled-all-closed" },
      attachTo: document.body,
    });
    await nextTick();
    await titleOf(c3, "Settings").trigger("click");
    await titleOf(c3, "Work").trigger("click");
    c3.unmount();

    const c4 = mount(J3SidebarNav, {
      props: { groups: [], modelValue: "overview", scrollKey: "delayed/controlled-all-closed" },
      attachTo: document.body,
    });
    await nextTick();
    await c4.setProps({ groups: twoGroups });
    await nextTick();
    expect(titleOf(c4, "Work").attributes("aria-expanded")).toBe("false");
    expect(titleOf(c4, "Settings").attributes("aria-expanded")).toBe("false");
    c4.unmount();

    // Unbound mode (with current item selected): close Settings, unmount, remount with groups: [], then supply groups.
    navHost.push({ router: "delayed-u" });
    const u1 = mount(J3SidebarNav, {
      props: { groups: twoGroups, scrollKey: "delayed/unbound" },
      attachTo: document.body,
    });
    await nextTick();
    await u1.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Overview")!.trigger("click");
    await titleOf(u1, "Settings").trigger("click");
    u1.unmount();

    const u2 = mount(J3SidebarNav, {
      props: { groups: [], scrollKey: "delayed/unbound" },
      attachTo: document.body,
    });
    await nextTick();
    await u2.setProps({ groups: twoGroups });
    await nextTick();
    expect(u2.get('[aria-current="page"]').text()).toBe("Overview");
    expect(titleOf(u2, "Work").attributes("aria-expanded")).toBe("true");
    expect(titleOf(u2, "Settings").attributes("aria-expanded")).toBe("false");
    u2.unmount();

    // Unbound mode (no current item): close Settings, unmount, remount with groups: [], then supply groups.
    navHost.push({ router: "delayed-unull" });
    const u3 = mount(J3SidebarNav, {
      props: { groups: twoGroups, scrollKey: "delayed/unbound-null" },
      attachTo: document.body,
    });
    await nextTick();
    await titleOf(u3, "Settings").trigger("click");
    u3.unmount();

    const u4 = mount(J3SidebarNav, {
      props: { groups: [], scrollKey: "delayed/unbound-null" },
      attachTo: document.body,
    });
    await nextTick();
    await u4.setProps({ groups: twoGroups });
    await nextTick();
    expect(titleOf(u4, "Settings").attributes("aria-expanded")).toBe("false");
    u4.unmount();
  } finally {
    navHost.cleanup();
  }
});

// Review a1 of #585: the groups an entry keeps stay tied to the item the reader left them with.
const bound = (scrollKey: string, modelValue?: string) => mount(J3SidebarNav, { props: { groups, scrollKey, modelValue }, attachTo: document.body });
const expanded = (wrapper: ReturnType<typeof mount>, label: string) => titleOf(wrapper, label).attributes("aria-expanded");

it.each([undefined, "/"])("applies the kept groups when the app sets the current item only after the mount (from %s)", async (first) => {
  const navHost = stubNavigation({ router: "late" });
  try {
    const before = bound("late/mount", "overview");
    await nextTick();
    await titleOf(before, "Settings").trigger("click");
    await titleOf(before, "Workspace").trigger("click");
    before.unmount();

    const after = bound("late/mount", first);
    await settled();
    await after.setProps({ modelValue: "overview" });
    await settled();
    expect(expanded(after, "Settings")).toBe("false");
    // Another item at the mount was the reader's page meanwhile, so the next item opens its branch (A217).
    expect(expanded(after, "Workspace")).toBe(first === undefined ? "false" : "true");
    after.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("keeps an entry's groups through Back and Forward while the router still shows the other page", async () => {
  const navHost = stubNavigation({ router: "slow" });
  try {
    const nav = bound("late/router", "overview");
    await settled();
    await titleOf(nav, "Workspace").trigger("click");
    await titleOf(nav, "Settings").trigger("click");
    navHost.push({ router: "b" });
    await nav.setProps({ modelValue: "profile" });
    await settled();
    // Back is refused by a guard, then allowed. The model never changed in between.
    navHost.back();
    await settled();
    navHost.forward();
    await settled();
    navHost.back();
    await settled();
    expect(expanded(nav, "Workspace")).toBe("false");
    await nav.setProps({ modelValue: "overview" });
    await settled();
    expect(expanded(nav, "Workspace")).toBe("false");
    expect(expanded(nav, "Settings")).toBe("false");
    nav.unmount();
    // The routed page's own nav finds the same groups.
    const routed = bound("late/router", "overview");
    await settled();
    expect(expanded(routed, "Settings")).toBe("false");
    routed.unmount();
  } finally {
    navHost.cleanup();
  }
});

it.each([["sets", "profile"], ["clears", undefined]])("keeps the left entry's groups when the app %s the item before it navigates", async (_, next) => {
  const navHost = stubNavigation({ router: "early" });
  try {
    const more = [...groups, { id: "extra", label: "Extra", items: ["Help"] }];
    const nav = mount(J3SidebarNav, { props: { groups: more, scrollKey: "early/model", modelValue: "overview" }, attachTo: document.body });
    await settled();
    await titleOf(nav, "Extra").trigger("click");
    await nav.setProps({ modelValue: next });
    await settled();
    navHost.push({ router: "b" });
    await nav.setProps({ modelValue: "profile" });
    await settled();
    navHost.back();
    await nav.setProps({ modelValue: "overview" });
    await settled();
    expect(expanded(nav, "Extra")).toBe("false");
    nav.unmount();
  } finally {
    navHost.cleanup();
  }
});

// Review a2 of #585: the item changes without a new entry, or by a link that copies the entry's state.
it("saves the groups of an entry that a fragment link started with a copy of the old one", async () => {
  const navHost = stubNavigation({ router: "copy" });
  try {
    const nav = bound("copy/fragment", "overview");
    await settled();
    await titleOf(nav, "Settings").trigger("click");
    const copied = navHost.own();
    navHost.push({ router: "b" }, "#profile");
    navHost.setOwn(copied);
    await nav.setProps({ modelValue: "profile" });
    await settled();
    await titleOf(nav, "Workspace").trigger("click");
    nav.unmount();
    const again = bound("copy/fragment", "profile");
    await settled();
    expect(expanded(again, "Workspace")).toBe("false");
    expect(expanded(again, "Settings")).toBe("true");
    again.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("remembers the last choice of an unbound nav, also when it unmounts at once", async () => {
  const navHost = stubNavigation({ router: "own" });
  try {
    const make = () => mount(J3SidebarNav, { props: { groups, scrollKey: "own/choice" }, attachTo: document.body });
    const first = make();
    await settled();
    for (const name of ["Overview", "Releases"]) {
      await first.findAll(".j3-sidebar-nav-item").find((row) => row.get(".j3-sidebar-nav-label").text() === name)!.trigger("click");
    }
    first.unmount();
    const again = make();
    await settled();
    expect(again.get('[aria-current="page"]').text()).toContain("Releases");
    again.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("keeps the reader's groups when the item changes in place and the drawer reopens", async () => {
  const navHost = stubNavigation({ router: "place" });
  try {
    const nav = bound("in/place", "profile");
    await settled();
    await titleOf(nav, "Workspace").trigger("click");
    await nav.setProps({ modelValue: "members" });
    nav.unmount();
    const again = bound("in/place", "members");
    await settled();
    expect(expanded(again, "Workspace")).toBe("false");
    again.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("shows the current item after Back when both entries have the same one", async () => {
  const navHost = stubNavigation({ router: "same" });
  try {
    const nav = bound("same/item", "overview");
    await settled();
    await nav.setProps({ modelValue: "y2024" });
    await settled();
    navHost.push({ router: "detail" });
    await settled();
    navHost.back();
    await settled();
    expect(expanded(nav, "Archive")).toBe("true");
    nav.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("never closes a group because the item changes, so focus stays", async () => {
  const navHost = stubNavigation({ router: "focus" });
  try {
    const nav = bound("focus/item", "overview");
    await settled();
    await titleOf(nav, "Workspace").trigger("click");
    await nav.setProps({ modelValue: "releases" });
    await settled();
    const overview = nav.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Overview")!;
    (overview.element as HTMLElement).focus();
    await nav.setProps({ modelValue: "overview" });
    await settled();
    expect(expanded(nav, "Workspace")).toBe("true");
    expect(document.activeElement).toBe(overview.element);
    nav.unmount();
  } finally {
    navHost.cleanup();
  }
});

// Review a3 of #585.
it("remembers an unbound nav's choice when the drawer closes in its select handler", async () => {
  const navHost = stubNavigation({ router: "select" });
  try {
    const shown = ref(true);
    const nav = mount(() => (shown.value ? h(J3SidebarNav, { groups, scrollKey: "select/close", onSelect: () => { shown.value = !closing; } }) : null), { attachTo: document.body });
    let closing = false;
    const click = async (name: string) => {
      await nav.findAll(".j3-sidebar-nav-item").find((row) => row.get(".j3-sidebar-nav-label").text() === name)!.trigger("click");
      await settled();
    };
    await settled();
    await click("Overview");
    closing = true;
    await click("Releases");
    expect(nav.find("nav").exists()).toBe(false);
    shown.value = true;
    await settled();
    expect(nav.get('[aria-current="page"]').text()).toContain("Releases");
    nav.unmount();
  } finally {
    navHost.cleanup();
  }
});

// Review a4 of #585. The page changes only after the nav is gone, as with a fragment link or an app's own pushState.
it.each([["closes", false], ["is replaced by another layout", true]])("leaves the page's own item to Back when an unbound nav %s on select", async (_, swap) => {
  const navHost = stubNavigation({ router: "a" });
  try {
    const layout = ref<number | null>(0);
    let leaving = false;
    const onSelect = () => {
      if (!leaving) return;
      layout.value = swap ? 1 : null;
      void nextTick(() => navHost.push({ router: "b" }, "#releases"));
    };
    const nav = mount(() => (layout.value === null ? null : h(J3SidebarNav, { key: layout.value, groups, scrollKey: "select/back", onSelect })), { attachTo: document.body });
    const click = async (name: string) => {
      await nav.findAll(".j3-sidebar-nav-item").find((row) => row.get(".j3-sidebar-nav-label").text() === name)!.trigger("click");
      await settled();
    };
    const current = () => nav.get('[aria-current="page"]').text();
    await settled();
    await click("Overview");
    leaving = true;
    await click("Releases");
    expect(nav.find("nav").exists()).toBe(swap);
    if (swap) expect(current()).toContain("Releases");
    navHost.back();
    layout.value = 1;
    await settled();
    expect(current()).toBe("Overview");
    navHost.forward();
    await settled();
    expect(current()).toContain("Releases");
    nav.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("drops a choice when Back comes before its page", async () => {
  const navHost = stubNavigation({ router: "a" });
  try {
    const make = () => mount(J3SidebarNav, { props: { groups, scrollKey: "select/early" }, attachTo: document.body });
    const choose = (nav: ReturnType<typeof make>, name: string) =>
      nav.findAll(".j3-sidebar-nav-item").find((row) => row.get(".j3-sidebar-nav-label").text() === name)!.trigger("click");
    const nav = make();
    await settled();
    await choose(nav, "Overview");
    await settled();
    navHost.push({ router: "b" });
    await settled();
    await choose(nav, "Releases");
    nav.unmount();
    navHost.back();
    await settled();
    const again = make();
    await settled();
    expect(again.get('[aria-current="page"]').text()).toBe("Overview");
    again.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("applies no record on a popstate that stays on the same entry", async () => {
  const navHost = stubNavigation({ router: "same" }, "#profile");
  try {
    const nav = mount(J3SidebarNav, { props: { groups, scrollKey: "same/entry" }, attachTo: document.body });
    await settled();
    await nav.findAll(".j3-sidebar-nav-item").find((row) => row.text().startsWith("Overview"))!.trigger("click");
    window.dispatchEvent(new PopStateEvent("popstate", { state: history.state }));
    await settled();
    expect(nav.get('[aria-current="page"]').text()).toContain("Overview");
    nav.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("opens the current item's group when the record has never seen it, or when the item moves to another group", async () => {
  const navHost = stubNavigation({ router: "late" });
  try {
    const extra: J3SidebarNavGroup = { id: "extra", label: "Extra", items: ["Help"] };
    const archive = (items: string[]): J3SidebarNavGroup => ({ id: "archive", label: "Archive", open: false, items });
    const make = (all: J3SidebarNavGroup[]) => mount(J3SidebarNav, { props: { groups: all, scrollKey: "late/group", modelValue: "2024" }, attachTo: document.body });
    const first = make([extra]);
    await settled();
    first.unmount();
    const again = make([extra]);
    await settled();
    await again.setProps({ groups: [extra, archive(["2024"])] });
    await settled();
    expect(expanded(again, "Archive")).toBe("true");
    again.unmount();
    // Known and closed by the reader: it stays closed until the app moves the item elsewhere.
    const third = make([extra, archive(["2024"])]);
    await settled();
    await titleOf(third, "Archive").trigger("click");
    third.unmount();
    const other = (items: string[]): J3SidebarNavGroup => ({ id: "other", label: "Other", open: false, items });
    const last = make([extra, archive(["2024"]), other(["2023"])]);
    await settled();
    expect(expanded(last, "Archive")).toBe("false");
    await last.setProps({ groups: [extra, archive(["2022"]), other(["2023", "2024"])] });
    await settled();
    expect(expanded(last, "Other")).toBe("true");
    // Moved while the nav was away, into a group the record knows as closed (A234).
    await titleOf(last, "Other").trigger("click");
    last.unmount();
    const moved = make([extra, archive(["2024"]), other(["2023"])]);
    await settled();
    expect([expanded(moved, "Archive"), expanded(moved, "Other")]).toEqual(["true", "false"]);
    moved.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("keeps the record when the app empties the groups just before the drawer closes", async () => {
  const navHost = stubNavigation({ router: "empty" });
  try {
    const make = (all: J3SidebarNavGroup[]) => mount(J3SidebarNav, { props: { groups: all, scrollKey: "empty/close", modelValue: "overview" }, attachTo: document.body });
    const nav = make(groups);
    await settled();
    const before = JSON.stringify(navHost.own());
    expect(before).toContain('"current":"overview"');
    await nav.setProps({ groups: [], modelValue: "other" });
    nav.unmount();
    await settled();
    expect(JSON.stringify(navHost.own())).toBe(before);
  } finally {
    navHost.cleanup();
  }
});
