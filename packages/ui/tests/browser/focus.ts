import { createApp, h } from "vue";
import UI, {
  J3Button, J3Cluster, J3Grid, J3Icon, J3Kbd, J3Match, J3Popover, J3Provider, J3ScrollArea, J3Stack, J3Status,
  J3Thumbnail, J3Tooltip, J3VirtualList,
} from "../../src/index";
// C1 components: one import statement each (C1 coordinator).
import { J3Field, J3Fieldset } from "../../src/index";
import { J3Textarea, J3TextField } from "../../src/index";
import { J3NumberField, J3SearchField } from "../../src/index";
// C2 components: one import statement each (C2 coordinator).
import { J3RelativeTime, J3Text } from "../../src/index";

// One instance of every component in the focus table, each in a box named after it, so the check can find each part the focus
// table lists. A standalone J3Button is the reference for the popover's default trigger.
const image = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAABQCAAAAAC7NiHoAAAATklEQVR42u3OMQEAAAwCIPsnM5YlduyABKTPRVBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUPDSAEmsEkp0Z+95AAAAAElFTkSuQmCC";
const lines = Array.from({ length: 40 }, (_, index) => h("p", { style: "margin: 0" }, `Line ${index + 1}`));
const box = (name: string, child: unknown) => h("div", { "data-c0": name, style: "margin: 0 0 24px; width: 320px" }, [child as never]);

const target = document.body.appendChild(document.createElement("section"));
target.id = "focus-rings";
target.style.cssText = "padding: 24px";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => [
  box("J3Cluster", h(J3Cluster, null, () => [h("span", "One"), h("span", "Two")])),
  box("J3Grid", h(J3Grid, { columns: 2 }, () => [h("span", "One"), h("span", "Two")])),
  box("J3Icon", h(J3Icon, { name: "incoming" })),
  box("J3Kbd", h(J3Kbd, null, () => "K")),
  box("J3Match", h(J3Match, { text: "Carton four", query: "four" })),
  box("J3Provider", h(J3Provider, null, () => h("span", "Provided"))),
  box("J3Stack", h(J3Stack, null, () => [h("span", "One"), h("span", "Two")])),
  box("J3Status", h(J3Status, { state: "ok" })),
  box("J3Tooltip", h(J3Tooltip, { text: "Packed in Lyon" }, () => h("span", "Origin"))),
  box("J3ScrollArea", h(J3ScrollArea, { label: "Log", style: "height: 120px" }, () => lines)),
  box("J3VirtualList", h(J3VirtualList, { label: "Rows", height: 120, items: Array.from({ length: 200 }, (_, id) => ({ id, label: `Row ${id + 1}` })) })),
  box("J3Thumbnail", h(J3Thumbnail, { src: image, alt: "Receipt" })),
  // Enough content that the open panel's own scroll area scrolls, so its viewport is a tab stop.
  box("J3Popover", h(J3Popover, { label: "Shipment" }, { default: () => Array.from({ length: 60 }, (_, index) => h("p", { style: "margin: 0" }, `Carton ${index + 1} shipped.`)) })),
  box("J3Button", [h(J3Button, null, () => "Reference"), h(J3Button, { variant: "primary", style: "margin-left: 16px" }, () => "Primary")]),
  // C1 components (C1 coordinator).
  // Neither adds a tab stop of its own: the field holds a control that takes no focus, the fieldset only text.
  box("J3Field", h(J3Field, { label: "Branch", hint: "Protected default." }, { default: ({ id }: { id: string }) => h("output", { id }, "main") })),
  box("J3Fieldset", h(J3Fieldset, { legend: "Release target" }, () => h("span", "Deploy docs"))),
  // A field draws no ring: its frame turns red on any focus. The bound value stays, so the clear × stays after a press.
  box("J3TextField", h(J3TextField, { label: "Tag", modelValue: "v5.0.0", "onUpdate:modelValue": () => undefined, clearable: true })),
  box("J3Textarea", h(J3Textarea, { label: "Notes", modelValue: "Plain notes." })),
  // The number field's steppers sit outside the tab order; the search field's bound query keeps its clear × after a press.
  box("J3NumberField", h(J3NumberField, { label: "Workers", modelValue: 5, min: 0, max: 10 })),
  box("J3SearchField", h(J3SearchField, { label: "Search tokens", modelValue: "red", "onUpdate:modelValue": () => undefined })),
  // C2 components (C2 coordinator).
  box("J3Text", h(J3Text, { text: "Packed in Lyon" })),
  box("J3RelativeTime", h(J3RelativeTime, { time: Date.now() - 180000 })),
]).use(UI).mount(target);
