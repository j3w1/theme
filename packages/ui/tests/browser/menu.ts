import { createApp, h, nextTick, ref } from "vue";
import UI, { J3Button, J3Cluster, J3Menu, J3Provider, type J3MenuEntry, type J3MenuItem } from "../../src/index";

const fullItems: J3MenuEntry[] = [
  { label: "New file", value: "new", icon: "plus", keys: ["N"] },
  { label: "Duplicate", value: "dup", icon: "copy", keys: ["D"] },
  { label: "Export as", value: "export", submenu: true },
  { divider: true },
  { label: "Archive (locked)", value: "archive", disabled: true },
  { label: "Delete", value: "delete", icon: "trash", danger: true },
];

const linkItems: J3MenuEntry[] = [
  { label: "Internal link", value: "internal", href: "#menu-target" },
  { label: "External link", value: "external", href: "https://example.com/docs" },
  { label: "Refused link", value: "refused", href: "javascript:alert(1)" },
  { label: "Disabled link", value: "disabled", href: "#locked", disabled: true },
];

const newTabItems: J3MenuEntry[] = [
  { label: "Guide", value: "guide", href: "https://example.com/guide", count: 12, keys: ["G"] },
  { label: "Guide here", value: "here", href: "#menu-target", count: 12, keys: ["H"] },
  { label: `Guide ${"to every long name ".repeat(20)}`.trim(), value: "long", href: "https://example.com/long", keys: ["L"] },
  { label: "Guide locked", value: "locked", href: "https://example.com/locked", disabled: true },
];

const plainItems: J3MenuEntry[] = ["Activity", "-", "Settings"];

const longItems: J3MenuEntry[] = Array.from({ length: 20 }, (_, i) => ({
  label: `Command ${i + 1}`,
  value: `cmd-${i + 1}`,
}));

const selected = ref("none");
const openControlled = ref(false);

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "menu-fixture";
target.style.cssText = "padding: 32px; display: grid; gap: 24px; justify-items: start";

createApp(() => h(J3Provider, null, () => [
  h("div", { id: "menu-status" }, selected.value),
  h(J3Cluster, { gap: 12 }, () => [
    h(J3Menu, {
      id: "menu-full",
      label: "File",
      items: fullItems,
      onSelect: (item: J3MenuItem) => { selected.value = `${item.value}:${item.label}`; },
    }),
    h(J3Button, { id: "after-full" }, () => "After"),
  ]),
  h(J3Menu, {
    id: "menu-plain",
    label: "Plain",
    items: plainItems,
    onSelect: (item: J3MenuItem) => { selected.value = `${item.value}:${item.label}`; },
  }),
  h(J3Menu, {
    id: "menu-links",
    label: "Links",
    items: linkItems,
    onSelect: (item: J3MenuItem) => { selected.value = `link:${item.value}`; },
  }),
  h(J3Menu, { id: "menu-new-tab", label: "New tab", items: newTabItems, searchable: true }),
  h(J3Menu, { id: "menu-new-tab-slot", label: "New tab slot", items: newTabItems }, {
    item: ({ item }: { item: J3MenuItem }) => h("em", item.label),
  }),
  h(J3Menu, {
    id: "menu-custom",
    label: "Overflow",
    items: [{ label: "Theme", value: "theme", checked: true, count: 1200 }, { label: "Components", value: "components" }],
    onSelect: (item: J3MenuItem) => { selected.value = `custom:${item.value}`; },
  }, {
    default: ({ toggle, open, controls }: { toggle: () => void; open: boolean; controls: string | undefined }) =>
      h(J3Button, {
        id: "custom-trigger",
        variant: "tertiary",
        "aria-haspopup": "menu",
        "aria-expanded": String(open),
        "aria-controls": controls,
        onClick: toggle,
      }, () => "More"),
  }),
  h(J3Menu, {
    id: "menu-long",
    label: "Long",
    items: longItems,
    onSelect: (item: J3MenuItem) => { selected.value = `long:${item.value}`; },
  }),
  h(J3Menu, {
    id: "menu-controlled",
    label: "Controlled",
    items: [{ label: "Rename", value: "rename", icon: "edit", keys: ["F2"] }],
    open: openControlled.value,
    "onUpdate:open": (v: boolean) => { openControlled.value = v; },
  }),
  h(J3Menu, {
    id: "menu-disabled",
    label: "Disabled",
    items: ["Never"],
    disabled: true,
  }),
])).use(UI).mount(target);

const button = (parent: Node, text: string) => {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = text;
  return parent.appendChild(el);
};

/**
 * Opens a menu inside a shadow root, blurs its item to nothing, moves focus to `to`, and reports what the menu did.
 * It runs in the page because a test cannot reach into a closed root.
 */
export async function lostFocusInShadow(mode: ShadowRootMode, triggerKind: "own" | "slotted" | "custom", to: "trigger" | "root" | "document") {
  const host = document.body.appendChild(document.createElement("div"));
  const shadow = host.attachShadow({ mode });
  const mountPoint = shadow.appendChild(document.createElement("div"));
  const outside = { root: button(shadow, "Beside the menu"), document: button(document.body, "In the document") };
  const updates: boolean[] = [];
  const open = ref(false);
  const app = createApp(() => h(J3Menu, {
    label: "Shadow",
    items: ["One", "Two"],
    open: open.value,
    "onUpdate:open": (next: boolean) => { updates.push(next); open.value = next; },
  }, triggerKind === "own" ? undefined : {
    // The span gives the slot a box: the popover closes when its anchor has none.
    default: () => (triggerKind === "slotted" ? h("span", h("slot", { name: "trigger" })) : h("x-menu-trigger")),
  }));
  let trigger: HTMLElement | null = null;
  if (triggerKind === "slotted") {
    trigger = button(host, "Slotted");
    trigger.slot = "trigger";
  }
  app.mount(mountPoint);
  if (triggerKind === "custom") trigger = button(shadow.querySelector("x-menu-trigger")!.attachShadow({ mode }), "Custom");
  trigger ??= shadow.querySelector<HTMLElement>(".j3-popover-trigger button");
  open.value = true;
  await nextTick();
  await nextTick();

  const item = shadow.querySelector<HTMLElement>('[role="menuitem"]')!;
  item.focus();
  const focused = shadow.activeElement === item;
  item.blur();
  await nextTick();
  const afterBlur = [...updates];
  const landing = to === "trigger" ? trigger! : outside[to];
  landing.focus();
  await nextTick();
  const landed = (landing.getRootNode() as Document | ShadowRoot).activeElement === landing;
  // A closing panel stays in the tree for its leave transition.
  const stillOpen = Boolean(shadow.querySelector(".j3-popover-panel:not(.j3-popover-leave-active)"));
  const result = { focused, afterBlur, landed, updates: [...updates], open: stillOpen };
  app.unmount();
  host.remove();
  outside.document.remove();
  return result;
}
