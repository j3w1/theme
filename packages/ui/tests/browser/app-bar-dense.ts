import "../../../../fonts/fonts.css";
import { createApp, defineComponent, h, provide, ref } from "vue";
import UI, { J3AppBar, J3Button, J3Dialog, J3Menu, J3Multiselect, J3Popover, J3Provider, J3Select, J3Switch, J3Tabs } from "../../src/index";

// J3AppBar's dense steps (#448): one bar with an inline menu, which steps to dense, and one without, which steps to
// fallback-dense. "overlay" holds a filled multiselect and a popover with its own controls. Two more hold a picker without its own label, and no picker. "picker-button" has a button as its picker's own trigger. The same controls stand alone under "defaults", with no hook set.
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
const bar = (id: string, children: () => unknown) =>
  h("div", { "data-id": id, style: `width: ${width.value}px` }, [children() as never]);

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
    h("div", { "data-id": "defaults", style: "display: grid; justify-items: start; gap: 8px" }, [
      strictSwitch(), environmentSelect(), tabs(), h(J3Button, { variant: "danger" }, () => "Stop"),
    ]),
  ]),
).use(UI).mount(target);
