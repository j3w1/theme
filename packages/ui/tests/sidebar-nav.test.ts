import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import UI, { J3SidebarNav, type J3SidebarNavGroup } from "../src/index";
import { safeUrl } from "../src/primitives/url";

const nativeReplaceState = Object.getPrototypeOf(history).replaceState as typeof history.replaceState;
let testClock = 100_000;

beforeEach(() => {
  testClock += 60_000;
  vi.spyOn(performance, "now").mockImplementation(() => testClock);
});

afterEach(() => {
  nativeReplaceState.call(history, null, "", "/");
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// v1.38's usage specimen (Usage.vue J3SidebarNav) and a nested group as on its docs sidebar.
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
function stubNavigation(initialKey = "nav-1", initialState: unknown = null, initialUrl?: string) {
  let seq = 0;
  const startUrl = initialUrl ?? location.pathname + location.search + location.hash;
  if (initialUrl) nativeReplaceState.call(history, null, "", initialUrl);
  const entries: Array<{ key: string; state: unknown; url: string }> = [
    { key: initialKey, state: structuredClone(initialState), url: startUrl },
  ];
  let index = 0;
  const nav = Object.assign(new EventTarget(), { currentEntry: { key: initialKey } });
  vi.stubGlobal("navigation", nav);
  const origState = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(history), "state");
  Object.defineProperty(history, "state", { configurable: true, get: () => entries[index].state });
  vi.spyOn(history, "replaceState").mockImplementation((data: unknown, _unused: string, url?: string | URL | null) => {
    entries[index].state = structuredClone(data);
    if (url != null && url !== "") {
      entries[index].url = String(url);
      nativeReplaceState.call(history, null, "", entries[index].url);
    }
  });
  const push = (state: unknown, key = `nav-p-${++seq}`, url?: string) => {
    const from = nav.currentEntry;
    const nextUrl = url ?? entries[index].url;
    entries.splice(index + 1);
    entries.push({ key, state: structuredClone(state), url: nextUrl });
    index = entries.length - 1;
    if (url) nativeReplaceState.call(history, null, "", nextUrl);
    nav.currentEntry = { key };
    nav.dispatchEvent(Object.assign(new Event("currententrychange"), { from, navigationType: "push" }));
    return key;
  };
  const go = (delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= entries.length) throw new Error(`Invalid traversal ${delta}`);
    const from = nav.currentEntry;
    index = target;
    nativeReplaceState.call(history, null, "", entries[index].url);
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

it("is a nav landmark named by its label, with the current item marked aria-current page", () => {
  const wrapper = mount(J3SidebarNav, { props: { label: "Views", items: [{ label: "Overview", disabled: true }, "Tasks"], modelValue: "Tasks" } });
  const nav = wrapper.get("nav");
  expect(nav.attributes()).toMatchObject({ "aria-label": "Views", "data-j3-cmp": "J3SidebarNav", "data-j3-selectable": "false" });
  expect(nav.classes()).toEqual(["j3-sidebar-nav"]);
  const rows = wrapper.findAll("nav > .j3-sidebar-nav-item");
  expect(rows.map((row) => row.element.tagName)).toEqual(["BUTTON", "BUTTON"]);
  expect(rows.map((row) => row.attributes("type"))).toEqual(["button", "button"]);
  expect(rows.map((row) => row.attributes("aria-current"))).toEqual([undefined, "page"]);
  expect(rows[0].attributes()).toMatchObject({ disabled: "", "aria-disabled": "true" });
  expect(rows[1].attributes("disabled")).toBeUndefined();
  expect(rows.map((row) => row.text())).toEqual(["Overview", "Tasks"]);
  // Unnamed, it is "Pages", as v1.38.
  expect(mount(J3SidebarNav, { props: { items: ["A"] } }).get("nav").attributes("aria-label")).toBe("Pages");
});

it("updates the model, then emits select with the original item; a disabled item does nothing", async () => {
  const order: string[] = [];
  const tasks = { label: "Tasks", value: 7 };
  const wrapper = mount(J3SidebarNav, {
    props: {
      items: ["Overview", tasks, { label: "Billing", disabled: true }],
      "onUpdate:modelValue": () => order.push("model"),
      onSelect: () => order.push("select"),
    },
  });
  const rows = wrapper.findAll("nav > .j3-sidebar-nav-item");
  await rows[1].trigger("click");
  expect(order).toEqual(["model", "select"]);
  expect(wrapper.emitted("update:modelValue")).toEqual([[7]]);
  expect(wrapper.emitted("select")![0][0]).toBe(tasks);
  // Unbound, the nav keeps its own current item.
  expect(rows[1].attributes("aria-current")).toBe("page");
  await rows[2].trigger("click");
  expect(wrapper.emitted("select")).toHaveLength(1);
  // Bound, the parent owns it.
  await wrapper.setProps({ modelValue: "Overview" });
  expect(wrapper.findAll("[aria-current]").map((row) => row.text())).toEqual(["Overview"]);
});

it("renders links for safe hrefs, buttons for refused ones, and leaves modified link clicks native", async () => {
  const wrapper = mount(J3SidebarNav, {
    props: {
      items: [
        { label: "Docs", href: "/docs" },
        { label: "Site", href: "https://example.com/x" },
        { label: "Script", href: "javascript:alert(1)" },
        { label: "Locked", href: "/locked", disabled: true },
      ],
    },
  });
  const [docs, site, script, locked] = wrapper.findAll("nav > .j3-sidebar-nav-item");
  expect(docs.element.tagName).toBe("A");
  expect(docs.attributes()).toMatchObject({ href: "/docs" });
  expect(docs.attributes("type")).toBeUndefined();
  expect(docs.attributes("target")).toBeUndefined();
  expect(site.attributes()).toMatchObject({ href: "https://example.com/x", target: "_blank", rel: "noopener noreferrer" });
  expect(script.element.tagName).toBe("BUTTON");
  expect(script.attributes("href")).toBeUndefined();
  expect(locked.element.tagName).toBe("BUTTON");
  await docs.trigger("click", { ctrlKey: true });
  await docs.trigger("click", { button: 1 });
  expect(wrapper.emitted("select")).toBeUndefined();
  await docs.trigger("click");
  expect(wrapper.emitted("update:modelValue")).toEqual([["Docs"]]);
  for (const refused of ["javascript:x", " data:text/html,x", "//host/x", "\\\\host", "vbscript:x", "file:///x", "mailto:", "http:/x"]) {
    expect(safeUrl(refused), refused).toBeNull();
  }
  for (const allowed of ["#a", "?q=1", "/x", "./x", "../x", "a/b.md", "mailto:a@b.c", "https://a.b/c"]) expect(safeUrl(allowed)).toBe(allowed);
});

it("draws groups as disclosures: top-level open, nested closed, the current branch open, with captions, icons and counts", () => {
  const wrapper = mount(J3SidebarNav, { props: { label: "Workspace", groups, modelValue: "y2024" } });
  const nav = wrapper.get("nav");
  expect(nav.classes()).toEqual(["j3-sidebar-nav", "j3-sidebar-nav--groups"]);
  const workspace = titleOf(wrapper, "Workspace");
  const archive = titleOf(wrapper, "Archive");
  const settings = titleOf(wrapper, "Settings");
  for (const title of [workspace, archive, settings]) {
    expect(title.element.tagName).toBe("BUTTON");
    expect(title.attributes("type")).toBe("button");
    const rows = document.getElementById(title.attributes("aria-controls")!) ?? wrapper.find(`#${CSS.escape(title.attributes("aria-controls")!)}`).element;
    expect(rows).toBeTruthy();
  }
  // The current item sits in the nested Archive group, which therefore opens.
  expect([workspace, archive, settings].map((title) => title.attributes("aria-expanded"))).toEqual(["true", "true", "true"]);
  const current = wrapper.get('[aria-current="page"]');
  expect(current.element.tagName).toBe("A");
  expect(current.text()).toBe("2024");
  expect(wrapper.get(".j3-sidebar-nav-group--nested").classes()).toContain("j3-sidebar-nav-group--holds");
  // The top-level title: icon, label, count, then the arrow; the nested title starts with its arrow.
  expect(workspace.element.children[0].getAttribute("data-j3-cmp")).toBe("J3Icon");
  expect([...archive.element.children].map((child) => child.className)).toEqual(["j3-sidebar-nav-arrow", "j3-sidebar-nav-label", "j3-sidebar-nav-meta"]);
  expect(archive.get(".j3-sidebar-nav-count").text()).toBe("1,234");
  expect(workspace.element.lastElementChild!.className).toBe("j3-sidebar-nav-arrow");
  expect(wrapper.findAll(".j3-sidebar-nav-caption").map((caption) => caption.text())).toEqual(["Reports", "Past"]);
  const releases = wrapper.findAll(".j3-sidebar-nav-item").find((row) => row.text().startsWith("Releases"))!;
  expect(releases.get(".j3-sidebar-nav-count").text()).toBe("3");
  // Without a current item in it, a nested group starts closed and its rows are hidden.
  const plain = mount(J3SidebarNav, { props: { groups, modelValue: "overview" } });
  const closed = titleOf(plain, "Archive");
  expect(closed.attributes("aria-expanded")).toBe("false");
  expect(plain.get(".j3-sidebar-nav-group--nested > .j3-sidebar-nav-rows").attributes("hidden")).toBeDefined();
  // open overrides the defaults.
  const overridden = mount(J3SidebarNav, { props: { groups: [{ ...groups[0], open: false }, groups[1]] } });
  expect(titleOf(overridden, "Workspace").attributes("aria-expanded")).toBe("false");
});

it("leaves a flat list's count out until J3Badge lands, and draws each item's icon", () => {
  const wrapper = mount(J3SidebarNav, { props: { items: [{ label: "Releases", count: 3, icon: "folder" }] } });
  expect(wrapper.find(".j3-sidebar-nav-count").exists()).toBe(false);
  expect(wrapper.get(".j3-sidebar-nav-item").text()).toBe("Releases");
  expect(wrapper.find('.j3-sidebar-nav-item > [data-j3-cmp="J3Icon"]').exists()).toBe(true);
});

it("opens and closes a group from its title, and Escape inside it closes it and returns focus to the title", async () => {
  const wrapper = mount(J3SidebarNav, { props: { groups, modelValue: "overview" }, attachTo: document.body });
  const settings = titleOf(wrapper, "Settings");
  const rows = () => wrapper.get(`#${CSS.escape(settings.attributes("aria-controls")!)}`);
  await settings.trigger("click");
  expect(settings.attributes("aria-expanded")).toBe("false");
  expect(rows().attributes("hidden")).toBeDefined();
  expect(document.activeElement).toBe(settings.element);
  await settings.trigger("click");
  expect(settings.attributes("aria-expanded")).toBe("true");
  expect(rows().attributes("hidden")).toBeUndefined();
  const profile = rows().get("button");
  (profile.element as HTMLElement).focus();
  await profile.trigger("keydown", { key: "Escape" });
  expect(settings.attributes("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(settings.element);
  // Other keys do nothing.
  await settings.trigger("click");
  await rows().get("button").trigger("keydown", { key: "Enter" });
  expect(settings.attributes("aria-expanded")).toBe("true");
  // A disabled group title cannot be toggled.
  const locked = mount(J3SidebarNav, { props: { groups: [{ id: "x", label: "Locked", disabled: true, items: ["A"] }] } });
  expect(locked.get(".j3-sidebar-nav-title").attributes("disabled")).toBeDefined();
  wrapper.unmount();
});

it("replaces an item's content with the item slot", () => {
  const wrapper = mount(J3SidebarNav, {
    props: { items: ["Alpha", { label: "Beta" }] },
    slots: { item: ({ item }: { item: string | { label: string } }) => h("em", typeof item === "string" ? item : item.label.toUpperCase()) },
  });
  expect(wrapper.findAll(".j3-sidebar-nav-item").map((row) => row.html())).toEqual([
    expect.stringContaining("<em>Alpha</em>"), expect.stringContaining("<em>BETA</em>"),
  ]);
});

it("renders the same markup on the server and hydrates without mismatch warnings", async () => {
  const tree = () => h("div", [
    h(J3SidebarNav, { label: "Workspace", groups, modelValue: "y2024", scrollKey: "ssr/sidebar" }),
    h(J3SidebarNav, { label: "Views", items: ["Overview", { label: "Tasks", disabled: true }], modelValue: "Overview" }),
  ]);
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(await renderToString(createSSRApp(tree).use(UI))).toBe(html);
  vi.unstubAllGlobals();
  expect(html).toContain('aria-current="page"');
  const controls = Array.from(html.matchAll(/aria-controls="([^"]+)"/g), (match) => match[1]);
  expect(controls).toHaveLength(3);
  for (const id of controls) expect(html).toContain(`id="${id}"`);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  await nextTick();
  expect(warn.mock.calls.map((args) => String(args[0])).filter((text) => /hydration|mismatch/i.test(text))).toEqual([]);
  expect([...host.querySelectorAll(".j3-sidebar-nav-title")].map((title) => title.getAttribute("aria-controls"))).toEqual(controls);
  app.unmount();
});

it("keeps the open groups and the scroll position per history entry only under a scrollKey on Navigation API hosts", async () => {
  const navHost = stubNavigation("key-1", { router: 1 });
  try {
    const first = mount(J3SidebarNav, { props: { groups, modelValue: "overview", scrollKey: "app/sidebar" }, attachTo: document.body });
    await nextTick();
    await titleOf(first, "Settings").trigger("click");
    expect(history.state.router).toBe(1);
    expect(history.state["j3:sidebar:app/sidebar"]).toEqual({ groups: ["/workspace"], current: "overview", top: 0 });
    const nav = first.get("nav");
    nav.element.scrollTop = 40;
    await nav.trigger("scroll");
    expect(history.state["j3:scroll:app/sidebar"]).toEqual({ top: 40, left: 0 });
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
    navHost.push({ router: 2 }, "key-2");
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

it("writes every J3SidebarNav text size and line height as v1.38's rem times 0.8125 (D-061)", () => {
  const css = readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "src/styles/components/j3sidebarnav.css"), "utf8");
  const rules = [...css.matchAll(/\n {2,4}([^{}\n]*\.j3-sidebar-nav[^{}\n]*)\{([^}]*)\}/g)].map((match) => match[2]);
  expect(rules.length).toBeGreaterThan(10);
  const text = rules.flatMap((body) => body.match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThan(5);
  for (const declaration of text) {
    expect(declaration, declaration).not.toMatch(/\d(?:\.\d+)?px/);
    // A literal size is only ever v1.38's rem kept as the product, never rounded (D-061); the rest are type roles.
    expect(declaration.replace(/calc\(\d+\.\d{6}rem \* 0\.8125\)/g, ""), declaration).not.toMatch(/\d(?:\.\d+)?rem/);
  }
  expect(text.filter((declaration) => declaration.includes("rem * 0.8125")).length).toBe(6);
});

it("preserves destination disclosures on Back when the router updates modelValue after popstate on Navigation API hosts", async () => {
  const navHost = stubNavigation("back-a", { router: "a" });
  try {
    const wrapper = mount(J3SidebarNav, { props: { groups, modelValue: "overview", scrollKey: "app/back" }, attachTo: document.body });
    await nextTick();
    // On Entry A (overview): close Settings AND deliberately close the active Workspace group.
    await titleOf(wrapper, "Settings").trigger("click");
    await titleOf(wrapper, "Workspace").trigger("click");
    expect(titleOf(wrapper, "Settings").attributes("aria-expanded")).toBe("false");
    expect(titleOf(wrapper, "Workspace").attributes("aria-expanded")).toBe("false");
    expect(history.state["j3:sidebar:app/back"]).toEqual({ groups: [], current: "overview", top: 0 });

    // Navigate forward to Entry B (profile): Settings opens, Entry B records it.
    navHost.push({ router: "b" }, "back-b");
    await wrapper.setProps({ modelValue: "profile" });
    await nextTick();
    expect(titleOf(wrapper, "Settings").attributes("aria-expanded")).toBe("true");
    expect(history.state["j3:sidebar:app/back"]).toEqual({ groups: ["/settings"], current: "profile", top: 0 });

    // Press Back: popstate fires BEFORE the router updates modelValue back to "overview".
    navHost.back();
    await nextTick();
    // Router now updates modelValue on the next tick.
    await wrapper.setProps({ modelValue: "overview" });
    await nextTick();
    expect(titleOf(wrapper, "Settings").attributes("aria-expanded")).toBe("false");
    expect(titleOf(wrapper, "Workspace").attributes("aria-expanded")).toBe("false");
    expect(history.state["j3:sidebar:app/back"]).toEqual({ groups: [], current: "overview", top: 0 });
    wrapper.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("restores valid snapshots with no current item and restores the saved current item in uncontrolled mode on Navigation API hosts", async () => {
  const navHost = stubNavigation("u1", { router: "u1" });
  try {
    // Case A: uncontrolled nav with no selected item (current: null) keeps closed groups across remount.
    const noCurrent = mount(J3SidebarNav, { props: { groups, scrollKey: "uncontrolled/null" }, attachTo: document.body });
    await nextTick();
    await titleOf(noCurrent, "Settings").trigger("click");
    await titleOf(noCurrent, "Workspace").trigger("click");
    expect(history.state["j3:sidebar:uncontrolled/null"]).toEqual({ groups: [], current: null, top: 0 });
    noCurrent.unmount();

    const remountNull = mount(J3SidebarNav, { props: { groups, scrollKey: "uncontrolled/null" }, attachTo: document.body });
    await nextTick();
    expect(titleOf(remountNull, "Settings").attributes("aria-expanded")).toBe("false");
    expect(titleOf(remountNull, "Workspace").attributes("aria-expanded")).toBe("false");
    expect(remountNull.findAll('[aria-current="page"]')).toHaveLength(0);
    remountNull.unmount();

    // Case B: uncontrolled nav restores the saved current item AND disclosures on remount.
    navHost.push({ router: "u2" }, "u2");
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
  const navHost = stubNavigation("t1", { router: "t1" });
  try {
    const typedGroups: J3SidebarNavGroup[] = [
      { id: "work", label: "Work", items: [{ label: "Num One", value: 1 }, { label: "Str One", value: "1" }] },
      { id: "other", label: "Other", items: [{ label: "Two", value: 2 }] },
    ];
    const first = mount(J3SidebarNav, { props: { groups: typedGroups, modelValue: 1, scrollKey: "typed/current" }, attachTo: document.body });
    await nextTick();
    await titleOf(first, "Other").trigger("click");
    expect(history.state["j3:sidebar:typed/current"].current).toBe(1);
    expect(typeof history.state["j3:sidebar:typed/current"].current).toBe("number");
    const savedForNumber = structuredClone(history.state);
    first.unmount();

    // String "1" must NOT match the numeric 1 snapshot: Other starts at its default (open).
    const asString = mount(J3SidebarNav, { props: { groups: typedGroups, modelValue: "1", scrollKey: "typed/current" }, attachTo: document.body });
    await nextTick();
    expect(titleOf(asString, "Other").attributes("aria-expanded")).toBe("true");
    expect(history.state["j3:sidebar:typed/current"].current).toBe("1");
    expect(typeof history.state["j3:sidebar:typed/current"].current).toBe("string");
    asString.unmount();

    // Numeric 1 restores the numeric 1 snapshot cleanly.
    history.replaceState(savedForNumber, "");
    const asNumber = mount(J3SidebarNav, { props: { groups: typedGroups, modelValue: 1, scrollKey: "typed/current" }, attachTo: document.body });
    await nextTick();
    expect(titleOf(asNumber, "Other").attributes("aria-expanded")).toBe("false");
    asNumber.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("starts from defaults and the active branch when switching to an unused scrollKey on Navigation API hosts", async () => {
  const navHost = stubNavigation("k1", { router: "k1" });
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

it("keeps a deliberately closed active group closed on equal groups rerender, but opens newly available active branches", async () => {
  const wrapper = mount(J3SidebarNav, { props: { groups: structuredClone(groups), modelValue: "overview" }, attachTo: document.body });
  await titleOf(wrapper, "Workspace").trigger("click");
  expect(titleOf(wrapper, "Workspace").attributes("aria-expanded")).toBe("false");

  // Parent rerenders with a fresh equal groups array: deliberately closed active group stays closed.
  await wrapper.setProps({ groups: structuredClone(groups) });
  await nextTick();
  expect(titleOf(wrapper, "Workspace").attributes("aria-expanded")).toBe("false");
  wrapper.unmount();

  // Newly available data: groups starts empty, then arrives with the active item in nested Archive.
  const asyncNav = mount(J3SidebarNav, { props: { groups: [], modelValue: "y2024" }, attachTo: document.body });
  await asyncNav.setProps({ groups: structuredClone(groups) });
  await nextTick();
  expect(titleOf(asyncNav, "Workspace").attributes("aria-expanded")).toBe("true");
  expect(titleOf(asyncNav, "Archive").attributes("aria-expanded")).toBe("true");
  asyncNav.unmount();
});

it("snapshots the latest scroll position before unmount without a scroll event, while keeping clamp protections on Navigation API hosts", async () => {
  const navHost = stubNavigation("s1", { router: "s1" });
  try {
    const drawer = mount(J3SidebarNav, { props: { groups, modelValue: "overview", scrollKey: "drawer/rapid" }, attachTo: document.body });
    await nextTick();
    await nextTick();
    // Same-task scroll and close (no scroll event dispatched before unmount).
    drawer.get("nav").element.scrollTop = 480;
    drawer.unmount();
    expect(history.state["j3:scroll:drawer/rapid"]).toEqual({ top: 480, left: 0 });

    const reopened = mount(J3SidebarNav, { props: { groups, modelValue: "overview", scrollKey: "drawer/rapid" }, attachTo: document.body });
    await nextTick();
    await nextTick();
    expect(reopened.get("nav").element.scrollTop).toBe(480);
    reopened.unmount();

    // Clamp protection: a smaller pane clamped at 100 must not overwrite stored 900/500 on unmount,
    // and scrolling one axis before unmount preserves the other clamped axis.
    navHost.push({ "j3:scroll:drawer/clamped": { top: 900, left: 500 } }, "s2");
    const clamped = mount(J3SidebarNav, { props: { groups, modelValue: "overview" }, attachTo: document.body });
    const el = clamped.get("nav").element;
    for (const axis of ["scrollTop", "scrollLeft"] as const) {
      let applied = 0;
      Object.defineProperty(el, axis, {
        get: () => applied,
        set: (value: number) => { applied = Math.min(value, 100); },
        configurable: true,
      });
    }
    await clamped.setProps({ scrollKey: "drawer/clamped" });
    await nextTick();
    await nextTick();
    expect(el.scrollTop).toBe(100);
    expect(el.scrollLeft).toBe(100);
    clamped.unmount();
    expect(history.state["j3:scroll:drawer/clamped"]).toEqual({ top: 900, left: 500 });

    // Scrolling top to 45 before unmount without a scroll event saves top: 45 while keeping clamped left: 500.
    const partial = mount(J3SidebarNav, { props: { groups, modelValue: "overview" }, attachTo: document.body });
    const pel = partial.get("nav").element;
    for (const axis of ["scrollTop", "scrollLeft"] as const) {
      let applied = 0;
      Object.defineProperty(pel, axis, {
        get: () => applied,
        set: (value: number) => { applied = Math.min(value, 100); },
        configurable: true,
      });
    }
    await partial.setProps({ scrollKey: "drawer/clamped" });
    await nextTick();
    await nextTick();
    pel.scrollTop = 45;
    partial.unmount();
    expect(history.state["j3:scroll:drawer/clamped"]).toEqual({ top: 45, left: 500 });
  } finally {
    navHost.cleanup();
  }
});

it("keeps a disabled disclosure inert on Escape and delegates to the nearest eligible ancestor", async () => {
  // Top-level disabled open group: Escape does nothing and keeps focus on the visible row.
  const topLocked = mount(J3SidebarNav, {
    props: { groups: [{ id: "locked", label: "Locked", disabled: true, open: true, items: ["Alpha"] }] },
    attachTo: document.body,
  });
  const alpha = topLocked.get(".j3-sidebar-nav-item");
  (alpha.element as HTMLElement).focus();
  await alpha.trigger("keydown", { key: "Escape" });
  expect(titleOf(topLocked, "Locked").attributes("aria-expanded")).toBe("true");
  expect(topLocked.get(".j3-sidebar-nav-rows").attributes("hidden")).toBeUndefined();
  expect(document.activeElement).toBe(alpha.element);
  topLocked.unmount();

  // Disabled nested open group inside an enabled parent: Escape collapses the enabled parent and focuses its title.
  const nestedLocked = mount(J3SidebarNav, {
    props: {
      groups: [{
        id: "outer", label: "Outer", open: true, items: [
          { id: "inner", label: "Inner", disabled: true, open: true, items: ["Beta"] },
        ],
      }],
    },
    attachTo: document.body,
  });
  const beta = nestedLocked.get(".j3-sidebar-nav-item");
  (beta.element as HTMLElement).focus();
  await beta.trigger("keydown", { key: "Escape" });
  expect(titleOf(nestedLocked, "Inner").attributes("aria-expanded")).toBe("true");
  expect(titleOf(nestedLocked, "Outer").attributes("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(titleOf(nestedLocked, "Outer").element);
  nestedLocked.unmount();
});

it("marks only the first matching destination aria-current page in a flat nav", () => {
  const wrapper = mount(J3SidebarNav, {
    props: {
      items: [{ id: "dup", label: "First" }, { id: "other", label: "Other" }, { id: "dup", label: "Second" }],
      modelValue: "dup",
    },
  });
  const current = wrapper.findAll('[aria-current="page"]');
  expect(current).toHaveLength(1);
  expect(current[0].text()).toBe("First");
});

it("clears the current item when a bound v-model is cleared instead of falling back to the last click", async () => {
  const selected = ref<string | number | undefined>("Overview");
  const Host = defineComponent({
    setup: () => () => h(J3SidebarNav, {
      items: ["Overview", "Tasks"],
      modelValue: selected.value,
      "onUpdate:modelValue": (value: string | number) => { selected.value = value; },
    }),
  });
  const wrapper = mount(Host);
  const rows = wrapper.findAll(".j3-sidebar-nav-item");
  await rows[1].trigger("click");
  expect(selected.value).toBe("Tasks");
  expect(wrapper.findAll('[aria-current="page"]').map((row) => row.text())).toEqual(["Tasks"]);

  selected.value = undefined;
  await nextTick();
  expect(wrapper.findAll('[aria-current="page"]')).toHaveLength(0);

  // A bound empty model whose parent does not update stays empty on click.
  const emptyBound = mount(J3SidebarNav, { props: { items: ["Overview", "Tasks"], modelValue: undefined } });
  await emptyBound.findAll(".j3-sidebar-nav-item")[1].trigger("click");
  expect(emptyBound.findAll('[aria-current="page"]')).toHaveLength(0);
  expect(emptyBound.emitted("update:modelValue")).toEqual([["Tasks"]]);
});

it("supports vue-router to items when $router is present, renders safe string to as a native anchor without a router, and gives href precedence", async () => {
  const push = vi.fn();
  const resolve = vi.fn((to: string | Record<string, unknown>) => ({
    href: typeof to === "string" ? `/app${to}` : `/named/${String(to.name)}`,
  }));
  const $router = { resolve, push };
  const wrapper = mount(J3SidebarNav, {
    props: {
      items: [
        { label: "Releases", to: "/releases" },
        { label: "Named", to: { name: "audit" } },
        { label: "Both", to: "/ignored", href: "/explicit" },
        { label: "Locked", to: "/locked", disabled: true },
      ],
    },
    global: { config: { globalProperties: { $router } } },
  });
  const [releases, named, both, locked] = wrapper.findAll(".j3-sidebar-nav-item");
  expect(releases.element.tagName).toBe("A");
  expect(releases.attributes("href")).toBe("/app/releases");
  expect(named.element.tagName).toBe("A");
  expect(named.attributes("href")).toBe("/named/audit");
  expect(both.element.tagName).toBe("A");
  expect(both.attributes("href")).toBe("/explicit");
  expect(locked.element.tagName).toBe("BUTTON");

  // Modified click stays native: no router.push, no select/model update.
  await releases.trigger("click", { ctrlKey: true });
  await releases.trigger("click", { metaKey: true });
  await releases.trigger("click", { button: 1 });
  expect(push).not.toHaveBeenCalled();
  expect(wrapper.emitted("select")).toBeUndefined();

  // Plain left click prevents default, calls router.push(to), and updates model/select.
  const plain = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
  releases.element.dispatchEvent(plain);
  await nextTick();
  expect(plain.defaultPrevented).toBe(true);
  expect(push).toHaveBeenCalledWith("/releases");
  expect(wrapper.emitted("update:modelValue")).toEqual([["Releases"]]);

  // Object route also calls router.push with the original object.
  const objClick = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
  named.element.dispatchEvent(objClick);
  await nextTick();
  expect(objClick.defaultPrevented).toBe(true);
  expect(push).toHaveBeenLastCalledWith({ name: "audit" });

  // href wins: clicking Both does NOT call router.push.
  push.mockClear();
  await both.trigger("click");
  expect(push).not.toHaveBeenCalled();

  // Without $router: a safe string to renders a native anchor without warning; an unsafe string or object to renders
  // a button (object warns in dev); href still wins.
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const noRouter = mount(J3SidebarNav, {
    props: {
      items: [
        { label: "RouteOnly", to: "/releases" },
        { label: "ExternalTo", to: "https://example.com/r" },
        { label: "UnsafeTo", to: "javascript:alert(1)" },
        { label: "NamedNoRouter", to: { name: "audit" } },
        { label: "HrefWins", to: "/ignored", href: "/explicit" },
      ],
    },
  });
  const [routeOnly, externalTo, unsafeTo, namedNoRouter, hrefWins] = noRouter.findAll(".j3-sidebar-nav-item");
  expect(routeOnly.element.tagName).toBe("A");
  expect(routeOnly.attributes("href")).toBe("/releases");
  expect(routeOnly.attributes("target")).toBeUndefined();
  expect(externalTo.element.tagName).toBe("A");
  expect(externalTo.attributes()).toMatchObject({ href: "https://example.com/r", target: "_blank", rel: "noopener noreferrer" });
  expect(unsafeTo.element.tagName).toBe("BUTTON");
  expect(unsafeTo.attributes("type")).toBe("button");
  expect(unsafeTo.attributes("href")).toBeUndefined();
  expect(namedNoRouter.element.tagName).toBe("BUTTON");
  expect(namedNoRouter.attributes("type")).toBe("button");
  expect(hrefWins.element.tagName).toBe("A");
  expect(hrefWins.attributes("href")).toBe("/explicit");
  expect(warn.mock.calls.some((args) => /router/i.test(String(args[0])))).toBe(true);
});

it("keeps the source entry snapshot intact while a guarded router.push is pending, then restores it on Back on Navigation API hosts", async () => {
  const navHost = stubNavigation("guard-c-a", { current: "/overview" }, "/overview");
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
          navHost.push({ current: path }, "guard-c-b", path);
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
    expect(history.state["j3:sidebar:router/guarded-bound"]).toEqual({ groups: ["/settings"], current: "overview", top: 0 });

    // Click Account: router.push is pending in beforeEach guard.
    const accountRow = bound.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Account")!;
    accountRow.element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    await nextTick();
    // Source history entry (Overview) MUST NOT be overwritten while navigation is pending.
    expect(boundCurrent.value).toBe("overview");
    expect(history.state.current).toBe("/overview");
    expect(history.state["j3:sidebar:router/guarded-bound"]).toEqual({ groups: ["/settings"], current: "overview", top: 0 });

    // Abort once: source entry stays intact and model stays on overview.
    releaseGuard!(false);
    await Promise.resolve();
    await nextTick();
    expect(boundCurrent.value).toBe("overview");
    expect(history.state["j3:sidebar:router/guarded-bound"]).toEqual({ groups: ["/settings"], current: "overview", top: 0 });

    // Click Account again and release the guard to commit navigation.
    accountRow.element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    await nextTick();
    expect(history.state["j3:sidebar:router/guarded-bound"]).toEqual({ groups: ["/settings"], current: "overview", top: 0 });
    releaseGuard!(true);
    await Promise.resolve();
    await nextTick();
    expect(boundCurrent.value).toBe("account");
    expect(history.state.current).toBe("/account");
    expect(history.state["j3:sidebar:router/guarded-bound"]).toEqual({ groups: ["/settings"], current: "account", top: 0 });

    // Go Back to Overview: Work stays closed and Overview's original closed snapshot is preserved.
    navHost.back();
    boundCurrent.value = "overview";
    await nextTick();
    expect(titleOf(bound, "Work").attributes("aria-expanded")).toBe("false");
    expect(history.state["j3:sidebar:router/guarded-bound"]).toEqual({ groups: ["/settings"], current: "overview", top: 0 });
    bound.unmount();

    // Unbound mode with a guarded push and Back.
    navHost.push({ current: "/overview-u" }, "guard-u-a", "/overview-u");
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
          navHost.push({ current: path }, "guard-u-b", path);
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
    expect(history.state["j3:sidebar:router/guarded-unbound"]).toEqual({ groups: ["/settings"], current: null, top: 0 });

    const uAccount = unbound.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Account")!;
    uAccount.element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    await nextTick();
    expect(history.state["j3:sidebar:router/guarded-unbound"]).toEqual({ groups: ["/settings"], current: null, top: 0 });
    releaseUnbound!(true);
    await Promise.resolve();
    await nextTick();
    expect(history.state["j3:sidebar:router/guarded-unbound"]).toEqual({ groups: ["/settings"], current: "account", top: 0 });

    navHost.back();
    await nextTick();
    expect(titleOf(unbound, "Work").attributes("aria-expanded")).toBe("false");
    expect(history.state["j3:sidebar:router/guarded-unbound"]).toEqual({ groups: ["/settings"], current: null, top: 0 });
    unbound.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("keeps saved disclosure intent across a delayed-data remount in both controlled and unbound modes on Navigation API hosts", async () => {
  const navHost = stubNavigation("delayed-c", { router: "delayed-c" });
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
    expect(history.state["j3:sidebar:delayed/controlled"]).toEqual({ groups: ["/work"], current: "overview", top: 0 });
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
    expect(history.state["j3:sidebar:delayed/controlled"]).toEqual({ groups: ["/work"], current: "overview", top: 0 });
    c2.unmount();

    // Controlled mode with even the active Work group closed: delayed groups must not reopen Work either.
    navHost.push({ router: "delayed-c2" }, "delayed-c2");
    const c3 = mount(J3SidebarNav, {
      props: { groups: twoGroups, modelValue: "overview", scrollKey: "delayed/controlled-all-closed" },
      attachTo: document.body,
    });
    await nextTick();
    await titleOf(c3, "Settings").trigger("click");
    await titleOf(c3, "Work").trigger("click");
    expect(history.state["j3:sidebar:delayed/controlled-all-closed"]).toEqual({ groups: [], current: "overview", top: 0 });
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
    expect(history.state["j3:sidebar:delayed/controlled-all-closed"]).toEqual({ groups: [], current: "overview", top: 0 });
    c4.unmount();

    // Unbound mode (with current item selected): close Settings, unmount, remount with groups: [], then supply groups.
    navHost.push({ router: "delayed-u" }, "delayed-u");
    const u1 = mount(J3SidebarNav, {
      props: { groups: twoGroups, scrollKey: "delayed/unbound" },
      attachTo: document.body,
    });
    await nextTick();
    await u1.findAll(".j3-sidebar-nav-item").find((row) => row.text() === "Overview")!.trigger("click");
    await titleOf(u1, "Settings").trigger("click");
    expect(history.state["j3:sidebar:delayed/unbound"]).toEqual({ groups: ["/work"], current: "overview", top: 0 });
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
    expect(history.state["j3:sidebar:delayed/unbound"]).toEqual({ groups: ["/work"], current: "overview", top: 0 });
    u2.unmount();

    // Unbound mode (no current item): close Settings, unmount, remount with groups: [], then supply groups.
    navHost.push({ router: "delayed-unull" }, "delayed-unull");
    const u3 = mount(J3SidebarNav, {
      props: { groups: twoGroups, scrollKey: "delayed/unbound-null" },
      attachTo: document.body,
    });
    await nextTick();
    await titleOf(u3, "Settings").trigger("click");
    expect(history.state["j3:sidebar:delayed/unbound-null"]).toEqual({ groups: ["/work"], current: null, top: 0 });
    u3.unmount();

    const u4 = mount(J3SidebarNav, {
      props: { groups: [], scrollKey: "delayed/unbound-null" },
      attachTo: document.body,
    });
    await nextTick();
    await u4.setProps({ groups: twoGroups });
    await nextTick();
    expect(titleOf(u4, "Settings").attributes("aria-expanded")).toBe("false");
    expect(history.state["j3:sidebar:delayed/unbound-null"]).toEqual({ groups: ["/work"], current: null, top: 0 });
    u4.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("binds the pre-release scroll snapshot to the departing entry on traversal plus unmount in the same update on Navigation API hosts", async () => {
  const navHost = stubNavigation("a5-3-overview", { page: "overview" });
  try {
    // Listener registered AFTER mount (unmounts after useSidebarScrollMemory's popstate queues post-flush restore).
    const nav1 = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview", scrollKey: "traverse/unmount-after" },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    nav1.get("nav").element.scrollTop = 80;
    await nav1.get("nav").trigger("scroll");
    await nextTick();
    expect(history.state["j3:scroll:traverse/unmount-after"]).toEqual({ top: 80, left: 0 });

    navHost.push({ page: "account" }, "a5-3-account");
    await nextTick();
    await nextTick();
    nav1.get("nav").element.scrollTop = 140;
    await nav1.get("nav").trigger("scroll");
    await nextTick();
    expect(history.state["j3:scroll:traverse/unmount-after"]).toEqual({ top: 140, left: 0 });

    // Move Account's DOM scrollTop to 150 without firing a scroll event, then traverse back and unmount in popstate.
    nav1.get("nav").element.scrollTop = 150;
    window.addEventListener("popstate", () => { nav1.unmount(); }, { once: true });
    navHost.back();
    await nextTick();
    expect(history.state["j3:scroll:traverse/unmount-after"]).toEqual({ top: 80, left: 0 });

    // Remounting on Overview restores 80, and traversing forward to Account restores 150.
    const verify1 = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview", scrollKey: "traverse/unmount-after" },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    expect(verify1.get("nav").element.scrollTop).toBe(80);
    navHost.forward();
    await nextTick();
    await nextTick();
    expect(verify1.get("nav").element.scrollTop).toBe(150);
    verify1.unmount();

    // Listener registered BEFORE mount (unmounts before useSidebarScrollMemory's popstate even runs).
    navHost.push({ page: "overview2" }, "a5-3-overview-2");
    let unmountBefore: (() => void) | null = null;
    const onPop = () => {
      if (!unmountBefore) return;
      window.removeEventListener("popstate", onPop);
      unmountBefore();
    };
    window.addEventListener("popstate", onPop);
    const nav2 = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview", scrollKey: "traverse/unmount-before" },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    nav2.get("nav").element.scrollTop = 80;
    await nav2.get("nav").trigger("scroll");
    await nextTick();

    navHost.push({ page: "account2" }, "a5-3-account-2");
    await nextTick();
    await nextTick();
    nav2.get("nav").element.scrollTop = 140;
    await nav2.get("nav").trigger("scroll");
    await nextTick();
    nav2.get("nav").element.scrollTop = 150;
    unmountBefore = () => nav2.unmount();
    navHost.back();
    await nextTick();
    expect(history.state["j3:scroll:traverse/unmount-before"]).not.toEqual({ top: 150, left: 0 });
    const verify2 = mount(J3SidebarNav, {
      props: { groups, modelValue: "overview", scrollKey: "traverse/unmount-before" },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    expect(verify2.get("nav").element.scrollTop).toBe(80);
    navHost.forward();
    await nextTick();
    await nextTick();
    expect(verify2.get("nav").element.scrollTop).toBe(150);
    verify2.unmount();
  } finally {
    navHost.cleanup();
  }
});
