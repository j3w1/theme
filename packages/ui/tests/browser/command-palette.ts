import { createApp, defineComponent, h, provide, ref } from "vue";
import UI, {
  J3Button,
  J3CommandPalette,
  J3Provider,
  type J3CommandPaletteItem,
} from "../../src/index";

const ITEMS: J3CommandPaletteItem[] = [
  { label: "Open tokens", group: "Foundations", icon: "arrow", details: "Foundations › Tokens", shortcut: ["↵"] },
  { label: "Colour roles", group: "Foundations", icon: "arrow", details: "Tokens › Colour", shortcut: ["G", "C"] },
  { label: "Scrollbar spec", group: "Foundations", icon: "arrow", details: "Tokens › Scroll", shortcut: ["G", "S"] },
  { label: "Copy link", group: "Actions", icon: "copy", shortcut: ["Ctrl", "C"] },
  ...Array.from({ length: 18 }, (_, i) => ({
    label: `Command ${i + 1}`,
    group: "More",
    icon: "file",
    details: `Utility action ${i + 1}`,
  })),
];

const DOCS_ITEMS: J3CommandPaletteItem[] = [
  { label: "Alert box", group: "Feedback", details: "token info" },
  { label: "Token guide", group: "Foundations", details: "overview" },
  { label: "Badge token", group: "Feedback", details: "inline" },
];

const state = window as unknown as {
  selected: string[];
  openState: boolean;
  setOpen: (v: boolean) => void;
};
state.selected = [];
state.openState = false;

const InlineStage = defineComponent({
  setup(_, { slots }) {
    provide("j3-specimen", true);
    return () => h("div", { style: "width: 359px" }, slots.default?.());
  },
});

const target = document.body.appendChild(document.createElement("section"));
target.id = "command-palette-fixture";
target.style.cssText = "padding: 24px; display: grid; gap: 24px";
document.getElementById("app")?.setAttribute("hidden", "");

const open = ref(false);
const docsOpen = ref(false);
const reducedOpen = ref(false);
state.setOpen = (v: boolean) => { open.value = v; state.openState = v; };

createApp(() => [
  h(J3Provider, null, () => [
    h("div", { id: "live-controls", style: "display: flex; gap: 8px" }, [
      h(J3Button, {
        id: "open-palette",
        onClick: () => { open.value = true; state.openState = true; },
      }, () => "Open commands"),
      h(J3Button, {
        id: "open-docs-palette",
        onClick: () => { docsOpen.value = true; },
      }, () => "Open docs search"),
      h(J3Button, {
        id: "open-reduced-palette",
        onClick: () => { reducedOpen.value = true; },
      }, () => "Open reduced motion"),
    ]),
    h(J3CommandPalette, {
      id: "live-palette",
      open: open.value,
      title: "Open an order",
      items: ITEMS,
      "onUpdate:open": (v: boolean) => { open.value = v; state.openState = v; },
      onSelect: (item: J3CommandPaletteItem) => {
        state.selected.push(typeof item === "object" ? (item.label ?? "") : String(item));
      },
    }),
    h(J3CommandPalette, {
      id: "docs-palette",
      open: docsOpen.value,
      title: "Search docs",
      items: DOCS_ITEMS,
      "onUpdate:open": (v: boolean) => { docsOpen.value = v; },
      onSelect: (item: J3CommandPaletteItem) => {
        state.selected.push(typeof item === "object" ? (item.label ?? "") : String(item));
      },
    }),
    h(InlineStage, null, {
      default: () => h(J3CommandPalette, {
        id: "specimen-active",
        open: true,
        title: "Commands",
        items: [ITEMS[0]!],
      }),
    }),
    h(InlineStage, null, {
      default: () => h(J3CommandPalette, { id: "specimen-closed", open: false, title: "Commands", items: [ITEMS[0]!] }),
    }),
    h(InlineStage, null, {
      default: () => h(J3CommandPalette, {
        id: "specimen-empty",
        open: true,
        title: "Commands",
        items: [],
      }),
    }),
    h(InlineStage, null, {
      default: () => h(J3CommandPalette, {
        id: "specimen-nonselectable",
        open: true,
        title: "Commands",
        items: [ITEMS[0]!],
        selectable: false,
      }),
    }),
  ]),
  h(J3Provider, { id: "reduced-provider", motion: "reduce", locale: "es-ES" }, () =>
    h(J3CommandPalette, {
      id: "reduced-palette",
      open: reducedOpen.value,
      title: "Comandos",
      items: ITEMS,
      "onUpdate:open": (v: boolean) => { reducedOpen.value = v; },
    }),
  ),
]).use(UI).mount(target);
