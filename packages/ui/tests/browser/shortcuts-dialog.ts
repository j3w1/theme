import { createApp, defineComponent, h, provide, ref } from "vue";
import UI, { J3Button, J3Provider, J3ShortcutsDialog, type J3Shortcut } from "../../src/index";

const GROUPED: J3Shortcut[] = [
  { label: "Search", keys: ["/"] },
  { label: "Save", keys: ["Ctrl", "S"] },
  { label: "Dismiss", keys: ["Esc"] },
];
const LONG: J3Shortcut[] = [
  { label: "Move the selected shipment lines to the next open delivery window and keep the packing notes", keys: ["Ctrl", "D"] },
  { label: "Restore", keys: ["Ctrl", "Shift", "Alt", "Meta", "PageDown", "Backspace", "Enter", "Home"] },
  { label: "Unbroken".repeat(12), keys: ["Esc"] },
  ...Array.from({ length: 40 }, (_, index) => ({ label: `Go to order ${index + 1}`, keys: ["G", String(index % 10)] })),
];

const openShort = ref(false);
const openLong = ref(false);

// The two inventory states as v1.38's docs page draws them: open inline copies in a 300 px box.
const Specimens = defineComponent({
  setup() {
    provide("j3-specimen", true);
    return () => h("div", { style: "display: grid; gap: 16px; width: 300px; max-width: 100%" }, [
      h(J3ShortcutsDialog, { id: "specimen-grouped", open: true, title: "Shortcuts", items: GROUPED }),
      h(J3ShortcutsDialog, { id: "specimen-filtered", open: true, title: "Shortcuts · “save”", items: [GROUPED[1]!] }),
    ]);
  },
});

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "shortcuts-dialog-fixture";
target.style.cssText = "padding: 16px";
createApp(() => h(J3Provider, null, () => [
  h(J3Button, { id: "open-short", onClick: () => { openShort.value = true; } }, () => "Keyboard shortcuts"),
  h(J3Button, { id: "open-long", onClick: () => { openLong.value = true; } }, () => "All shortcuts"),
  h(Specimens),
  h(J3ShortcutsDialog, { id: "live-short", items: GROUPED, open: openShort.value, "onUpdate:open": (v: boolean) => { openShort.value = v; } }),
  h(J3ShortcutsDialog, { id: "live-long", items: LONG, open: openLong.value, "onUpdate:open": (v: boolean) => { openLong.value = v; } }),
])).use(UI).mount(target);
