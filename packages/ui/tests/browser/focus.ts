import { createApp, h } from "vue";
import UI, {
  J3Button, J3Cluster, J3Grid, J3Icon, J3Kbd, J3Match, J3Popover, J3Provider, J3ScrollArea, J3Stack, J3Status,
  J3Thumbnail, J3Tooltip, J3VirtualList,
} from "../../src/index";
// C1 components: one import statement each (C1 coordinator).
import { J3Field, J3Fieldset } from "../../src/index";
// C2 components: one import statement each (C2 coordinator).
import { J3RelativeTime, J3Text } from "../../src/index";
import { J3Breadcrumbs, J3SkipLink } from "../../src/index";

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
  // C2 components (C2 coordinator).
  box("J3Text", h(J3Text, { text: "Packed in Lyon" })),
  box("J3RelativeTime", h(J3RelativeTime, { time: Date.now() - 180000 })),
  // The skip link is hidden and takes no pointer until it has focus, so the shared mouse-press step could never press it.
  // This box alone keeps it in its focused look at rest (setup only; the keyboard ring is the component's own), so the
  // press lands: it moves focus to the target, and the link shows no ring.
  box("J3SkipLink", [
    h("style", ".j3-skip-link-pressable .j3-skip-link:not(:focus) { clip-path: none; pointer-events: auto; }"),
    h("div", { class: "j3-skip-link-pressable", style: "position: relative; height: 32px" }, [h(J3SkipLink, { href: "#focus-skip-target" })]),
    h("p", { id: "focus-skip-target", style: "margin: 0" }, "Main content"),
  ]),
  // One level link and the collapse button: the walk names a stop by its part, so a second link would read as a repeat.
  box("J3Breadcrumbs", h(J3Breadcrumbs, { items: [
    { label: "Theme", href: "#focus-crumb-theme" },
    { hidden: [{ label: "Components", href: "#focus-crumb-components" }] },
    { label: "J3TimePicker" },
  ] })),
]).use(UI).mount(target);
