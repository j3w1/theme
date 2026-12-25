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

it("draws the arrow and says that an item opens a new tab, only on external links (#799)", () => {
  const said = " (opens in a new tab)";
  const items = [
    { label: "Site", href: "https://example.com/x", count: 3 },
    { label: "Docs", href: "/docs" },
    { label: "Script", href: "javascript:alert(1)" },
    { label: "Locked", href: "https://example.com/locked", disabled: true },
  ];
  const item = ({ item }: { item: unknown }) => h("b", (item as { label: string }).label);
  for (const props of [{ items }, { groups: [{ id: "g", label: "Group", items }] }]) {
    for (const slots of [{}, { item }]) {
      const wrapper = mount(J3SidebarNav, { props, slots });
      const rows = wrapper.findAll(".j3-sidebar-nav-item");
      expect(rows.map((row) => row.findAll("svg.j3-sidebar-nav-out").length)).toEqual([1, 0, 0, 0]);
      expect(rows.map((row) => row.findAll(".j3-sidebar-nav-sr").length)).toEqual([1, 0, 0, 0]);
      expect(rows[0]!.get(".j3-sidebar-nav-out").attributes("aria-hidden")).toBe("true");
      expect(rows[0]!.get(".j3-sidebar-nav-sr").element.textContent).toBe(said);
      const order = [...rows[0]!.element.children].map((el) => el.classList[0] ?? el.tagName);
      expect(order).toEqual([
        "item" in slots ? "B" : "j3-sidebar-nav-label", "j3-sidebar-nav-out", "j3-sidebar-nav-sr",
        ...("item" in slots ? [] : ["groups" in props ? "j3-sidebar-nav-meta" : "j3-sidebar-nav-count"]),
      ]);
      wrapper.unmount();
    }
  }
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

it("ends a flat row in its count, written as in a grouped list, and draws each item's icon", () => {
  const wrapper = mount(J3SidebarNav, { props: { items: [{ label: "Releases", count: 3, icon: "folder" }, { label: "Archive", count: 1234 }, { label: "Empty", count: 0 }, "Plain"] } });
  const rows = wrapper.findAll(".j3-sidebar-nav-item");
  expect(rows.map(row => row.find(".j3-sidebar-nav-item > small.j3-sidebar-nav-count").exists() && row.get(".j3-sidebar-nav-count").text())).toEqual(["3", "1,234", "0", false]);
  expect(rows[0]!.element.lastElementChild!.classList.contains("j3-sidebar-nav-count")).toBe(true);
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

it("draws the rows of a closed group when it first opens, and keeps them afterwards (A404)", async () => {
  const wrapper = mount(J3SidebarNav, { props: { groups, modelValue: "overview" }, attachTo: document.body });
  const archive = titleOf(wrapper, "Archive");
  const rows = wrapper.get(`#${CSS.escape(archive.attributes("aria-controls")!)}`);
  // The empty container stays for aria-controls; the title keeps its count.
  expect(rows.attributes("hidden")).toBeDefined();
  expect(rows.element.childElementCount).toBe(0);
  expect(archive.get(".j3-sidebar-nav-count").text()).toBe("1,234");
  await archive.trigger("click");
  expect(rows.attributes("hidden")).toBeUndefined();
  const link = rows.get("a");
  expect(link.text()).toBe("2024");
  (link.element as HTMLElement).focus();
  await link.trigger("keydown", { key: "Escape" });
  expect(archive.attributes("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(archive.element);
  expect(rows.get("a").element).toBe(link.element);
  await archive.trigger("click");
  expect(rows.get("a").element).toBe(link.element);
  wrapper.unmount();
});

it("draws the current item's group before it shows that item, also when the current item changes (A404)", async () => {
  const wrapper = mount(J3SidebarNav, { props: { groups, modelValue: "overview" } });
  expect(wrapper.text()).not.toContain("2024");
  await wrapper.setProps({ modelValue: "y2024" });
  expect(wrapper.get('[aria-current="page"]').text()).toBe("2024");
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
    h(J3SidebarNav, { label: "Sites", items: [{ label: "Site", href: "https://example.com/x" }] }),
    h(J3SidebarNav, { label: "Closed", groups: [{ id: "later", label: "Later", open: false, items: ["Not in the page yet"] }] }),
  ]);
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(await renderToString(createSSRApp(tree).use(UI))).toBe(html);
  vi.unstubAllGlobals();
  expect(html).toContain('aria-current="page"');
  expect(html).toContain('<span class="j3-sidebar-nav-sr"> (opens in a new tab)</span>');
  const controls = Array.from(html.matchAll(/aria-controls="([^"]+)"/g), (match) => match[1]);
  expect(controls).toHaveLength(4);
  expect(html).not.toContain("Not in the page yet");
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
  expect(text.filter((declaration) => declaration.includes("rem * 0.8125")).length).toBe(7);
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

it("keeps the scroll position under a scrollKey only, and never stores open groups", async () => {
  const navHost = stubNavigation("key-1", { router: 1 });
  try {
    const first = mount(J3SidebarNav, { props: { groups, modelValue: "overview", scrollKey: "app/sidebar" }, attachTo: document.body });
    await nextTick();
    await titleOf(first, "Settings").trigger("click");
    await titleOf(first, "Workspace").trigger("click");
    first.get("nav").element.scrollTop = 40;
    await first.get("nav").trigger("scroll");
    expect(history.state).toEqual({ router: 1, "j3:entry": "key-1", "j3:scroll:app/sidebar": { top: 40, left: 0 } });
    first.unmount();

    // A later mount keeps the position; its groups start from the defaults with the current branch open. Its rows are
    // there in the first render, before the position is set (A404).
    const again = mount(J3SidebarNav, { props: { groups, modelValue: "y2024", scrollKey: "app/sidebar" }, attachTo: document.body });
    expect(again.get('[aria-current="page"]').text()).toBe("2024");
    await nextTick();
    expect(again.get("nav").element.scrollTop).toBe(40);
    for (const label of ["Workspace", "Archive", "Settings"]) expect(titleOf(again, label).attributes("aria-expanded")).toBe("true");
    again.unmount();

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

/** A 100 px view over 300 px of rows, each 28 px tall at its given top. */
function stubLayout(rowTop: Record<string, number>) {
  const proto = HTMLElement.prototype;
  vi.spyOn(proto, "clientHeight", "get").mockReturnValue(100);
  vi.spyOn(proto, "scrollHeight", "get").mockReturnValue(300);
  vi.spyOn(proto, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
  vi.spyOn(proto, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains("j3-sidebar-nav")) return { top: 0, bottom: 100 } as DOMRect;
    const top = (rowTop[this.textContent ?? ""] ?? 0) - (this.closest(".j3-sidebar-nav")?.scrollTop ?? 0);
    return { top, bottom: top + 28 } as DOMRect;
  });
}

it("reveals the current item when no position is remembered, and keeps a position restored on Back when the model follows", async () => {
  const navHost = stubNavigation("reveal-a", { page: "a" }, "/a");
  stubLayout({ Overview: 20, Profile: 190 });
  try {
    const wrapper = mount(J3SidebarNav, { props: { groups, modelValue: "profile", scrollKey: "app/reveal" }, attachTo: document.body });
    const nav = wrapper.get("nav");
    await nextTick();
    await nextTick();
    expect(nav.element.scrollTop).toBe(118);
    // The reader scrolls the current item out of view, then opens another page.
    nav.element.scrollTop = 0;
    await nav.trigger("scroll");
    navHost.push({ page: "b" }, "reveal-b", "/b");
    await wrapper.setProps({ modelValue: "overview" });
    await nextTick();
    nav.element.scrollTop = 60;
    await nav.trigger("scroll");
    // Back: popstate first, then the router's model. The remembered position stays.
    navHost.back();
    await nextTick();
    await wrapper.setProps({ modelValue: "profile" });
    await nextTick();
    expect(nav.element.scrollTop).toBe(0);
    // A new page after that reveals its current item again.
    nav.element.scrollTop = 150;
    await nav.trigger("scroll");
    navHost.push({ page: "c" }, "reveal-c", "/c");
    await wrapper.setProps({ modelValue: "overview" });
    await nextTick();
    expect(nav.element.scrollTop).toBe(20);
    // An unused scrollKey has no position either.
    await wrapper.setProps({ modelValue: "profile" });
    await nextTick();
    nav.element.scrollTop = 0;
    await nav.trigger("scroll");
    await wrapper.setProps({ scrollKey: "app/unused" });
    await nextTick();
    await nextTick();
    expect(nav.element.scrollTop).toBe(118);
    wrapper.unmount();
  } finally {
    navHost.cleanup();
  }
});

it.each([true, false])("waits for a guarded router push before choosing an item, bound=%s", async (isBound) => {
  const routed: J3SidebarNavGroup[] = [
    { id: "work", label: "Work", items: [{ label: "Overview", value: "overview", to: "/overview" }] },
    { id: "settings", label: "Settings", items: [{ label: "Account", value: "account", to: "/account" }] },
  ];
  let settle: ((failure?: unknown) => void) | undefined;
  const $router = {
    resolve: (to: string) => ({ href: to }),
    push: (to: string) => new Promise<unknown>((resolve) => {
      settle = (failure) => {
        if (!failure) nativeReplaceState.call(history, null, "", to);
        resolve(failure);
      };
    }),
  };
  const model = ref<string | number>("overview");
  const selected: unknown[] = [];
  const Host = defineComponent({
    setup: () => () => h(J3SidebarNav, {
      groups: routed, onSelect: (item: unknown) => { selected.push(item); },
      ...(isBound ? { modelValue: model.value, "onUpdate:modelValue": (value: string | number) => { model.value = value; } } : {}),
    }),
  });
  const wrapper = mount(Host, { attachTo: document.body, global: { config: { globalProperties: { $router } } } });
  const current = () => wrapper.findAll('[aria-current="page"]').map((row) => row.text());
  const before = isBound ? ["Overview"] : [];
  const account = wrapper.findAll(".j3-sidebar-nav-item")[1];
  for (const failure of [{ type: 4 }, undefined]) {
    account.element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    await nextTick();
    expect(current()).toEqual(before);
    settle!(failure);
    await new Promise((resolve) => setTimeout(resolve));
    expect(current()).toEqual(failure ? before : ["Account"]);
    expect(selected).toHaveLength(failure ? 0 : 1);
  }
  wrapper.unmount();
});

it.each(["location", "currentRoute"])("lets a guarded redirect's own destination win, read from %s", async (source) => {
  const redirectGroups: J3SidebarNavGroup[] = [{
    id: "work", label: "Work", items: [
      { label: "Overview", value: "Overview", to: "/overview" }, { label: "Redirect", value: "Redirect", to: "/guarded" },
      { label: "Account", value: "Account", to: "/account" },
    ],
  }];
  nativeReplaceState.call(history, null, "", "/overview");
  const route = ref({ fullPath: "/overview", path: "/overview" });
  const model = ref<string | number>("Overview");
  const emitted: unknown[] = [];
  const $router = {
    ...(source === "currentRoute" ? { currentRoute: route } : {}),
    resolve: (to: string) => ({ href: to }),
    push: () => Promise.resolve().then(() => {
      if (source === "location") nativeReplaceState.call(history, null, "", "/account");
      else route.value = { fullPath: "/account", path: "/account" };
      model.value = "Account";
    }),
  };
  const Host = defineComponent({
    setup: () => () => h(J3SidebarNav, {
      groups: redirectGroups, modelValue: model.value,
      "onUpdate:modelValue": (value: string | number) => { emitted.push(value); model.value = value; },
      onSelect: (item: unknown) => { emitted.push(item); },
    }),
  });
  const wrapper = mount(Host, { attachTo: document.body, global: { config: { globalProperties: { $router } } } });
  wrapper.findAll(".j3-sidebar-nav-item")[1].element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
  await new Promise((resolve) => setTimeout(resolve));
  expect(model.value).toBe("Account");
  expect(emitted).toEqual([]);
  expect(wrapper.get('[aria-current="page"]').text()).toBe("Account");
  wrapper.unmount();
});

it.each(["app/late", undefined])("reveals a new page's current item once its late groups arrive, but not over a restored position, scrollKey=%s", async (scrollKey) => {
  const navHost = stubNavigation("late-a", { page: "a" }, "/a");
  stubLayout({ Overview: 20, Profile: 190 });
  try {
    const wrapper = mount(J3SidebarNav, { props: { groups: [groups[0]], modelValue: "overview", scrollKey }, attachTo: document.body });
    const nav = wrapper.get("nav");
    await nextTick();
    nav.element.scrollTop = 10;
    await nav.trigger("scroll");
    navHost.push({ page: "b" }, "late-b", "/b");
    await wrapper.setProps({ modelValue: "profile" });
    await nextTick();
    expect(nav.element.scrollTop).toBe(10);
    await wrapper.setProps({ groups });
    await nextTick();
    expect(nav.element.scrollTop).toBe(118);
    if (scrollKey) {
      nav.element.scrollTop = 0;
      await nav.trigger("scroll");
      wrapper.unmount();
      // A remount restores the reader's position, and late groups or a model cleared while loading leave it alone.
      const again = mount(J3SidebarNav, { props: { groups: [groups[0]], modelValue: "profile", scrollKey }, attachTo: document.body });
      await nextTick();
      await again.setProps({ groups });
      await nextTick();
      expect(again.get("nav").element.scrollTop).toBe(0);
      // Back to a, then Forward to b, where the router clears the model before it sets the page's own.
      navHost.back();
      await again.setProps({ modelValue: "overview" });
      navHost.forward();
      await again.setProps({ modelValue: undefined });
      await again.setProps({ modelValue: "profile" });
      await nextTick();
      expect(again.get("nav").element.scrollTop).toBe(0);
      again.unmount();
    } else wrapper.unmount();
  } finally {
    navHost.cleanup();
  }
});

it.each([undefined, "overview"])("keeps a restored position when the router sets the current item after mount, first value=%s", async (first) => {
  const navHost = stubNavigation("reload", { "j3:scroll:app/reload": { top: 5, left: 0 } }, "/b");
  stubLayout({ Overview: 20, Profile: 190 });
  try {
    const wrapper = mount(J3SidebarNav, { props: { groups, modelValue: first, scrollKey: "app/reload" }, attachTo: document.body });
    const nav = wrapper.get("nav");
    await nextTick();
    await wrapper.setProps({ modelValue: "profile" });
    await nextTick();
    expect(nav.element.scrollTop).toBe(5);
    // The next page is a new one: its current item is shown.
    navHost.push({}, "next", "/c");
    await wrapper.setProps({ modelValue: "overview" });
    nav.element.scrollTop = 0;
    await nav.trigger("scroll");
    navHost.push({}, "after", "/d");
    await wrapper.setProps({ modelValue: "profile" });
    await nextTick();
    expect(nav.element.scrollTop).toBe(118);
    wrapper.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("shows the router's current item after mount when nothing was restored, even after a first reveal was saved", async () => {
  const navHost = stubNavigation("fresh", {}, "/b");
  stubLayout({ Overview: 150, Profile: 190 });
  try {
    const wrapper = mount(J3SidebarNav, { props: { groups, modelValue: "overview", scrollKey: "app/fresh" }, attachTo: document.body });
    const nav = wrapper.get("nav");
    await nextTick();
    expect(nav.element.scrollTop).toBe(78);
    await nav.trigger("scroll");
    await wrapper.setProps({ modelValue: "profile" });
    await nextTick();
    expect(nav.element.scrollTop).toBe(118);
    wrapper.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("does not let late groups or a cleared filter scroll over a position the nav restored or the reader chose", async () => {
  const navHost = stubNavigation("key-late", { "j3:scroll:app/given": { top: 5, left: 0 } }, "/b");
  stubLayout({ Overview: 20, Profile: 190 });
  try {
    // The key arrives after mount and restores a position before the current item's group loads.
    const given = mount(J3SidebarNav, { props: { groups: [groups[0]], modelValue: "profile", scrollKey: undefined as string | undefined }, attachTo: document.body });
    await nextTick();
    await given.setProps({ scrollKey: "app/given" });
    await nextTick();
    await given.setProps({ groups });
    await nextTick();
    expect(given.get("nav").element.scrollTop).toBe(5);
    given.unmount();

    // The current item was already in view; a filter hides its group while the reader scrolls.
    const filtered = mount(J3SidebarNav, { props: { groups, modelValue: "overview", scrollKey: "app/filter" }, attachTo: document.body });
    const nav = filtered.get("nav");
    await nextTick();
    await filtered.setProps({ groups: [groups[1]] });
    nav.element.scrollTop = 60;
    await nav.trigger("scroll");
    await filtered.setProps({ groups });
    await nextTick();
    expect(nav.element.scrollTop).toBe(60);
    filtered.unmount();
  } finally {
    navHost.cleanup();
  }
});

it("marks a caption that starts a new part of a group with a line", () => {
  const items = [{ caption: "Text" }, "Heading", { caption: "Kits", divider: true }, "Finance"];
  const wrapper = mount(J3SidebarNav, { props: { groups: [{ id: "components", label: "Components", items }] } });
  const divided = wrapper.findAll(".j3-sidebar-nav-caption").filter((caption) => caption.classes("j3-sidebar-nav-caption--divider"));
  expect(divided.map((caption) => caption.text())).toEqual(["Kits"]);
});

// Review a27 of #491: when a restored position gives way to the current item.
const restoredVisit = async (modelValue: string | undefined, run: (host: ReturnType<typeof stubNavigation>, view: ReturnType<typeof mount>) => Promise<void>) => {
  const navHost = stubNavigation("visit", { "j3:scroll:app/visit": { top: 5, left: 0 } }, "/b");
  stubLayout({ Overview: 20, Profile: 190 });
  const view = mount(J3SidebarNav, { props: { groups, modelValue, scrollKey: "app/visit" }, attachTo: document.body });
  try {
    await nextTick();
    expect(view.get("nav").element.scrollTop).toBe(5);
    await run(navHost, view);
  } finally {
    view.unmount();
    navHost.cleanup();
  }
};
const topOf = (view: ReturnType<typeof mount>) => view.get("nav").element.scrollTop;

it("shows the current item on a new visit to the same URL, after a page the nav does not list (#452)", async () => {
  await restoredVisit("profile", async (navHost, view) => {
    navHost.push({}, "unlisted", "/c");
    await view.setProps({ modelValue: undefined });
    navHost.push({}, "visit-again", "/b");
    await view.setProps({ modelValue: "profile" });
    await nextTick();
    expect(topOf(view)).toBe(118);
  });
});

it("keeps the restored position when the router rewrites the URL of the same entry (#452)", async () => {
  await restoredVisit(undefined, async (navHost, view) => {
    history.replaceState(navHost.entries[0].state, "", "/b?ready");
    await view.setProps({ modelValue: "profile" });
    await nextTick();
    expect(topOf(view)).toBe(5);
  });
});

it("ends a restored visit when an item is chosen, or when its first current item is set (#452)", async () => {
  await restoredVisit(undefined, async (_, view) => {
    await titleOf(view, "Settings").trigger("click");
    await titleOf(view, "Settings").trigger("click");
    await view.findAll(".j3-sidebar-nav-item").find(item => item.text() === "Profile")!.trigger("click");
    await view.setProps({ modelValue: "profile" });
    await nextTick();
    expect(topOf(view)).toBe(118);
  });
  await restoredVisit(undefined, async (_, view) => {
    await view.setProps({ modelValue: "profile" });
    await nextTick();
    expect(topOf(view)).toBe(5);
    await view.setProps({ modelValue: "overview" });
    await view.setProps({ modelValue: "profile" });
    await nextTick();
    expect(topOf(view)).toBe(118);
  });
});

it("leaves the list alone on Back and Forward without a scrollKey until the current item changes (#452)", async () => {
  const navHost = stubNavigation("plain-a", {}, "/a");
  stubLayout({ Overview: 20, Profile: 190 });
  const view = mount(J3SidebarNav, { props: { groups, modelValue: "overview" }, attachTo: document.body });
  try {
    await nextTick();
    navHost.push({}, "plain-b", "/b");
    view.get("nav").element.scrollTop = 60;
    navHost.back();
    await nextTick();
    expect(topOf(view)).toBe(60);
    navHost.forward();
    await view.setProps({ modelValue: "profile" });
    await nextTick();
    expect(topOf(view)).toBe(118);
  } finally {
    view.unmount();
    navHost.cleanup();
  }
});
