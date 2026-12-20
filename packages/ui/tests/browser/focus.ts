import { createApp, h } from "vue";
import UI, {
  J3Button, J3Cluster, J3Grid, J3Icon, J3Kbd, J3Match, J3Popover, J3Provider, J3ScrollArea, J3Stack, J3Status,
  J3Thumbnail, J3Tooltip, J3VirtualList,
} from "../../src/index";
// C1 components: one import statement each (C1 coordinator).
import { J3Field, J3Fieldset } from "../../src/index";
import { J3Checkbox, J3Switch } from "../../src/index";
// C2 components: one import statement each (C2 coordinator).
import { J3RelativeTime, J3Text } from "../../src/index";
// C3 components: one import statement each (C3 coordinator).
import { J3Avatar, J3Badge, J3Chip } from "../../src/index";
import { J3LoadingIndicator, J3Progress, J3RouteProgress, J3Skeleton } from "../../src/index";
// C4 components: one import statement each (C4 coordinator).
import { J3MessageBubble, J3MessageList } from "../../src/index";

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
  box("J3Checkbox", h(J3Checkbox, { label: "Wrap long lines" })),
  box("J3Switch", h(J3Switch, { label: "Auto-save", modelValue: true })),
  // C2 components (C2 coordinator).
  box("J3Text", h(J3Text, { text: "Packed in Lyon" })),
  box("J3RelativeTime", h(J3RelativeTime, { time: Date.now() - 180000 })),
  // C3 components (C3 coordinator).
  box("J3Badge", [h(J3Badge, { label: "Alerts", pressed: false }), h(J3Badge, { label: "Draft", removable: true, style: "margin-left: 16px" })]),
  box("J3Chip", [h(J3Chip, { label: "Forms", pressed: false }), h(J3Chip, { label: "Peru", removable: true, style: "margin-left: 16px" })]),
  box("J3Avatar", h(J3Avatar, { name: "Ana", size: 28, presence: "online" })),
  box("J3Skeleton", h(J3Skeleton, { lines: 3 })),
  box("J3LoadingIndicator", h(J3LoadingIndicator, { label: "Checking status" })),
  box("J3Progress", h(J3Progress, { label: "uploaded", items: [{ id: "failed-1", label: "tokens.css", state: "failed" }] })),
  box("J3RouteProgress", h("div", { style: "position: relative; height: 8px" }, [h(J3RouteProgress, { inline: true, progress: 54 })])),
  // C4 components (C4 coordinator).
  box("J3MessageBubble", h(J3MessageBubble, {
    sender: "Ana",
    text: "Uploading build",
    time: "09:18",
    state: "failed",
    error: "Network timeout",
    quote: { sender: "Lin", text: "Ships today." },
    image,
    alt: "Receipt",
    link: { url: "https://j3w1.github.io/theme/", title: "Theme guide", description: "Tokens and components" },
    forward: true,
    reactions: ["✓ 2"],
    onZoom: () => {},
  })),
  box("J3MessageList", h(J3MessageList, {
    height: 120,
    hasMore: true,
    selection: true,
    unreadCount: 2,
    messages: Array.from({ length: 8 }, (_, index) => ({
      id: index + 1,
      sender: index % 2 === 0 ? "Ana" : "Lin",
      text: `Message ${index + 1} in the thread.`,
      time: `09:0${index + 1}`,
    })),
  })),
]).use(UI).mount(target);
