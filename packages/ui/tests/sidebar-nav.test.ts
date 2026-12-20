import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3SidebarNav, type J3SidebarNavGroup } from "../src/index";
import { safeUrl } from "../src/primitives/url";

afterEach(() => {
  history.replaceState(null, "");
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

it("keeps the open groups and the scroll position per history entry only under a scrollKey", async () => {
  history.replaceState({ router: 1 }, "");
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
  history.replaceState({ router: 2 }, "");
  const keyless = mount(J3SidebarNav, { props: { groups, modelValue: "overview" }, attachTo: document.body });
  await nextTick();
  await titleOf(keyless, "Settings").trigger("click");
  keyless.get("nav").element.scrollTop = 25;
  await keyless.get("nav").trigger("scroll");
  expect(history.state).toEqual({ router: 2 });
  keyless.unmount();
});

it("writes every J3SidebarNav text size and line height as v1.38's rem times 0.8125 (D-061)", () => {
  const css = readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "src/styles/index.css"), "utf8");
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
