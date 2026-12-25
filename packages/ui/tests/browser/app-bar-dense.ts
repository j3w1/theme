import "../../../../fonts/fonts.css";
import { createApp, defineComponent, h, provide, ref } from "vue";
import UI, { J3AppBar, J3Button, J3Cluster, J3Dialog, J3IconButton, J3Menu, J3Multiselect, J3Popover, J3Provider, J3Select, J3Switch, J3Tabs, J3ToggleButton } from "../../src/index";

// J3AppBar's dense steps (#448): one bar with an inline menu, which steps to dense, and one without, which steps to
// fallback-dense. "overlay" holds a filled multiselect and a popover with its own controls. Two more hold a picker without its own label, and no picker. "picker-button" has a button as its picker's own trigger. "gallery" holds v1.38's full sample and "wrapped-tabs" inline tabs with a wide end group. "one-button" and "wrapped-tabs" can open a dialog from their slots. The same controls stand alone under "defaults", with no hook set.
const host = window as unknown as { setDenseWidth: (px: number) => void; setOverlayOpen: (open: boolean) => void };

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "app-bar-dense-fixture";
target.style.cssText = "padding: 24px; display: grid; gap: 20px";

// An inline J3Dialog, as the docs draw it, so the page stays usable around it.
const Specimen = defineComponent({
  setup(_, { slots }) {
    provide("j3-specimen", true);
    return () => slots.default?.();
  },
});

const width = ref(1000);
host.setDenseWidth = (px: number) => { width.value = px; };
const overlayOpen = ref(false);
host.setOverlayOpen = (open: boolean) => { overlayOpen.value = open; };
const barDialog = ref("");
Object.assign(window, { setBarDialog: (id: string) => { barDialog.value = id; } });
const strict = ref(false);
const environment = ref("Production");

const strictSwitch = () =>
  h(J3Switch, {
    label: "Strict mode",
    modelValue: strict.value,
    "onUpdate:modelValue": (value: boolean) => { strict.value = value; },
  });
const environmentSelect = () =>
  h(J3Select<string>, {
    label: "Environment",
    options: ["Production", "Staging"],
    modelValue: environment.value,
    "onUpdate:modelValue": (value: string) => { environment.value = value; },
  });
const tabs = () => h(J3Tabs, { label: "Sections", items: ["Work", "Logs"], modelValue: "Logs" });
// Reduced motion gives this holder a transition too, and its new width would then reach the bar a frame late.
// A dialog in the bar's own slot: one button alone in its body, and two in a cluster.
const dialogIn = (id: string) =>
  h(J3Dialog, { open: barDialog.value === id, title: "Details", "onUpdate:open": () => { barDialog.value = ""; } }, () => [
    h("div", null, [h(J3Button, { "data-id": "alone" }, () => "Copy")]),
    h(J3Cluster, { gap: 8 }, () => [h(J3Button, null, () => "Back"), h(J3Button, { "data-id": "paired" }, () => "Next")]),
  ]);
const bar = (id: string, children: () => unknown) =>
  h("div", { "data-id": id, style: `width: ${width.value}px; transition: none` }, [children() as never]);

// The value is 5ch wide, so the kit's font must be in place before the first render on every host.
await Promise.all([...document.fonts].filter(face => face.family.includes("Hack")).map(face => face.load()));
createApp(() =>
  h(J3Provider, null, () => [
    bar("dense", () =>
      h(J3AppBar, { brand: "app" }, {
        default: () => [strictSwitch(), environmentSelect(), h(J3Button, { variant: "danger" }, () => "Stop")],
        agents: () => [
          h(J3Menu, { label: "More", items: [{ label: "Reload", value: "reload" }] }),
          h(J3Switch, { label: "Follow the newest entries", modelValue: true }),
        ],
      })),
    bar("fallback-dense", () =>
      h(J3AppBar, { brand: "app" }, {
        default: () => [tabs(), environmentSelect(), h(J3Switch, { label: "Live", modelValue: true })],
      })),
    bar("overlay", () =>
      h(J3AppBar, { brand: "app" }, {
        default: () => [
          h(J3Multiselect<string>, { "aria-label": "Regions", options: ["Production", "Staging"], modelValue: ["Production"] }),
          h(J3Popover, { label: "Settings", open: overlayOpen.value, "onUpdate:open": (open: boolean) => { overlayOpen.value = open; } }, {
            default: () => [strictSwitch(), environmentSelect(), tabs()],
          }),
        ],
        agents: () => [
          h(J3Menu, { label: "More", items: [{ label: "Reload", value: "reload" }] }),
          h(J3Switch, { label: "Follow the newest entries", modelValue: true }),
        ],
      })),
    bar("in-dialog", () =>
      h(Specimen, null, () =>
        h(J3Dialog, { open: true, title: "Bar in a dialog" }, {
          default: () => [h(J3AppBar, { brand: "app" }, { default: () => [environmentSelect()] })],
        }))),
    bar("unlabelled", () =>
      h(J3AppBar, { brand: "app" }, {
        default: () => [
          h(J3Select<string>, { "aria-label": "Environment", options: ["Production", "Staging"], modelValue: "Production" }),
          h(J3Switch, { label: "Strict mode", modelValue: true }),
        ],
      })),
    bar("no-picker", () =>
      h(J3AppBar, { brand: "app" }, { default: () => [h(J3Switch, { label: "Strict mode", modelValue: true })] })),
    bar("picker-button", () =>
      h(J3AppBar, { brand: "app" }, {
        default: () => h(J3Select<string>, { "aria-label": "Workspace", options: ["Overview", "Releases"], modelValue: "Overview" }, {
          trigger: ({ toggle }: { toggle: () => void }) => h(J3Button, { icon: "grid", "aria-label": "Workspace", onClick: toggle }),
        }),
        actions: () => h(J3Button, null, () => "Save"),
      })),
    bar("gallery", () =>
      h(J3AppBar, { brand: "app" }, {
        brand: () => h(J3Select<string>, { "aria-label": "Workspace", options: ["Overview", "Releases"], modelValue: "Overview" }, {
          trigger: ({ toggle }: { toggle: () => void }) =>
            h(J3Button, { icon: "grid", "aria-label": "Workspace", onClick: toggle }, () => h("span", { style: "display: block; width: 12px" })),
        }),
        actions: () => [
          h(J3Popover, { label: "0", icon: "grid" }, () => "No active agents"),
          h(J3Cluster, { gap: 8 }, () => [
            h(J3IconButton, { icon: "grid", label: "Inbox" }),
            h(J3Switch, { label: "Auto", modelValue: false }),
            h(J3ToggleButton, { label: "Stop", icon: "grid", variant: "danger", modelValue: false }),
            h(J3Menu, { label: "More", items: ["Activity", "Settings"] }, {
              default: ({ toggle }: { toggle: () => void }) => h(J3IconButton, { icon: "grid", label: "More", onClick: toggle }),
            }),
          ]),
        ],
      })),
    bar("wrapped-tabs", () =>
      h(J3AppBar, { brand: "app" }, {
        default: () => h(J3Tabs, { label: "Sections", items: ["Work", "Logs", "Reviews", "Releases"], modelValue: "Logs" }),
        agents: () => [
          h(J3Select<string>, { "aria-label": "Environment", options: ["Production", "Staging"], modelValue: "Production" }),
          h(J3Switch, { label: "Follow", modelValue: true }),
          h(J3Menu, { label: "More", items: ["Activity", "Settings"] }),
          dialogIn("wrapped-tabs"),
        ],
      })),
    bar("one-button", () =>
      h(J3AppBar, { brand: "app" }, {
        actions: () => [h(J3Button, { "data-id": "only", onClick: () => { barDialog.value = "one-button"; } }, () => "Details"), dialogIn("one-button")],
      })),
    h("div", { "data-id": "defaults", style: "display: grid; justify-items: start; gap: 8px" }, [
      strictSwitch(), environmentSelect(), tabs(), h(J3Button, { variant: "danger" }, () => "Stop"),
    ]),
  ]),
).use(UI).mount(target);
