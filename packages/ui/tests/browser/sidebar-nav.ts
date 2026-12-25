import { createApp, h, ref } from "vue";
import UI, { J3Provider, J3ScrollArea, J3SidebarNav, type J3SidebarNavGroup } from "../../src/index";

// J3SidebarNav's states from the C2 inventory (row 11) with v1.38's own specimens (A15: outside the docs page's
// containers): the States card's three flat lists (Active row, Hover, Disabled), the Examples list, the Usage list of
// groups (Usage.vue) at the width its usage cell gives it (127 px inside the 8 px cell padding), a nested group as
// on v1.38's docs sidebar (227 px), a list of groups that scrolls, and a keyboard journey. The scrolling case reads its scrollKey and current item from
// the query, so a reload mounts the same nav.
const usage: J3SidebarNavGroup[] = [
  {
    id: "Workspace", label: "Workspace", icon: "folder", items: [
      { caption: "Reports" }, "Overview", { label: "Releases", count: 3 }, { label: "Billing", disabled: true },
    ],
  },
  { id: "Settings", label: "Settings", open: false, items: ["Profile", "Members"] },
];
const docs: J3SidebarNavGroup[] = [{
  id: "components", label: "Components", icon: "folder", count: 153, items: [
    { label: "Overview", href: "#overview" },
    { id: "layout", label: "Layout", count: 10, items: [{ caption: "Page" }, { label: "J3Page", href: "#j3page" }, { caption: "Arrange" }, { label: "J3Stack", href: "#j3stack" }] },
    { id: "text", label: "Text and content", count: 7, items: [{ caption: "Text" }, { label: "J3Text", href: "#j3text" }] },
  ],
}];
const many: J3SidebarNavGroup[] = Array.from({ length: 4 }, (_, g) => ({
  id: `g${g}`, label: `Group ${g + 1}`, count: 12,
  items: Array.from({ length: 12 }, (_, i) => ({ label: `Page ${g + 1}.${i + 1}`, value: `p${g}-${i}` })),
}));

const newTab = [
  { label: "Guide", href: "https://example.com/guide", count: 12 },
  { label: "Guide here", href: "#guide", count: 12 },
  { label: "Guide to every long name that wraps", href: "https://example.com/long", count: 12 },
  { label: "Guide locked", href: "https://example.com/locked", disabled: true },
];
const newTabGroups: J3SidebarNavGroup[] = [{ id: "guides", label: "Guides", items: newTab }];
const slot = { item: ({ item }: { item: unknown }) => h("em", (item as { label: string }).label) };

const query = new URLSearchParams(location.search);
// The memory cases (#452): links has native fragment links, shut starts the last group closed.
if (query.has("links")) for (const group of many) for (const item of group.items as unknown as { href?: string; value: string }[]) item.href = `#${item.value}`;
if (query.has("shut")) many[3].open = false;
// moved puts the first item into the last group, few starts without the other groups.
if (query.has("moved")) (many[3].items as unknown[]).push((many[0].items as unknown[]).shift());
const groups = ref(query.has("few") ? many.slice(0, 1) : many);
const shown = ref(true);
const close = ref(false);
const scrollKey = query.get("key") || undefined;
// ?area: the nav inside a scroll area, alone or below other content. The area takes the scrollKey then.
const area = query.get("area");
const page = ref<string | undefined>(query.has("late") ? undefined : query.get("current") || "p3-6");
// The app's router names the item some time after a reload or popstate.
const late = Number(query.get("late"));
const route = () => { page.value = new URLSearchParams(location.search).get("current") ?? "p3-6"; };
if (query.has("late")) {
  setTimeout(route, late);
  window.addEventListener("popstate", () => setTimeout(route, late));
}
const pick = ref<string | number>("Labels");
(window as unknown as { sidebarCases: unknown }).sidebarCases = { page, pick, shown, all: () => { groups.value = many; }, close };

// A router that resolves at once: it listened for popstate before the nav mounted.
if (query.has("router")) window.addEventListener("popstate", () => { page.value = new URLSearchParams(location.search).get("current") ?? "p3-6"; });

const target = document.body.appendChild(document.createElement("section"));
target.id = "sidebar";
document.getElementById("app")?.setAttribute("hidden", "");
const cell = (id: string, child: unknown, style = "") => h("div", { id, style: `padding: 8px; ${style}` }, child == null || child === false ? [] : [child as never]);
createApp(() => h(J3Provider, null, () => [
  h("div", { id: "states", style: "display: flex; gap: 24px; align-items: start" }, [
    cell("state-active", h(J3SidebarNav, { label: "Views", items: [{ label: "Overview" }, "Tasks"], modelValue: "Overview" })),
    cell("state-hover", h(J3SidebarNav, { label: "Views", items: [{ label: "Overview" }, "Tasks"], modelValue: "Tasks" })),
    cell("state-disabled", h(J3SidebarNav, { label: "Views", items: [{ label: "Overview", disabled: true }, "Tasks"], modelValue: "Tasks" })),
  ]),
  cell("examples", h(J3SidebarNav, { label: "Project", items: ["Labels", "Orders", "Receipts"], modelValue: pick.value, "onUpdate:modelValue": (v: string | number) => (pick.value = v) })),
  cell("counts", h(J3SidebarNav, { label: "Counts", items: ["Overview", { label: "Releases", count: 3 }, { label: "Archive", count: 1234 }], modelValue: "Archive" })),
  cell("usage", h(J3SidebarNav, { label: "Workspace", groups: usage, modelValue: "Overview" }), "width: 143px"),
  cell("docs", h(J3SidebarNav, { label: "Pages", groups: docs, modelValue: "J3Page" }), "width: 243px"),
  cell("scroll", shown.value && h(J3SidebarNav, {
    label: "Long", groups: groups.value, ...(query.has("own") ? {} : { modelValue: page.value }), scrollKey: area ? undefined : scrollKey, style: "height: 200px",
    "onUpdate:modelValue": (v: string | number) => (page.value = String(v)),
    // A phone drawer closes as soon as the reader chooses.
    onSelect: () => { if (close.value) shown.value = false; },
  }), "width: 240px"),
  cell("new-tab-flat", h(J3SidebarNav, { label: "New tab flat", items: newTab })),
  cell("new-tab-ring", h(J3SidebarNav, { label: "New tab ring", items: newTab, modelValue: "Guide" })),
  cell("new-tab-groups", h(J3SidebarNav, { label: "New tab groups", groups: newTabGroups }), "width: 216px"),
  cell("new-tab-slot", h(J3SidebarNav, { label: "New tab slot", groups: newTabGroups }, slot), "width: 416px"),
  h("div", { id: "journey", style: "padding: 8px; width: 240px" }, [
    h("button", { id: "before", type: "button" }, "Before"),
    h(J3SidebarNav, { label: "Journey", groups: usage, modelValue: "Overview" }),
    h(J3SidebarNav, { label: "Flat", items: ["One", { label: "Two", disabled: true }, { label: "Three", href: "#three" }] }),
    h("button", { id: "after", type: "button" }, "After"),
  ]),
  area && cell("area", h(J3ScrollArea, { label: "Area", scrollKey, style: "height: 200px" }, () => [
    area === "shared" && h("p", "Shared with this text"),
    h(J3SidebarNav, { label: "In an area", groups: many, modelValue: page.value }),
  ]), "width: 240px"),
])).use(UI).mount(target);
