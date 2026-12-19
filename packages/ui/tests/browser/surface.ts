import { createApp, createSSRApp, h, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Button, J3Card, J3Panel, J3Provider } from "../../src/index";

// Every inventory state of J3Panel (C2 row 3) and J3Card (C2 row 5), outside any docs-page container (A15).
const inlineLog = ref("Carton 1 packed");
const textLog = ref("Carton 1 packed");
const words = Array.from({ length: 120 }, (_, index) => `carton${index + 1}`).join(" ");
// The browser spec grows and shrinks these logs in place.
Object.assign(window, {
  surfaceLogs: (grow: boolean) => { inlineLog.value = grow ? words : "Carton 1 packed"; textLog.value = grow ? words : "Carton 1 packed"; },
});
const lines = (count: number) => Array.from({ length: count }, (_, index) => h("p", { style: "margin: 0" }, `Carton ${index + 1} packed`));
const parts = (label: string) => ({
  header: () => h("h2", { style: "margin: 0" }, label),
  default: () => h("p", { style: "margin: 0" }, "Review completed."),
  footer: () => h("button", { type: "button" }, "Review"),
});

const target = document.body.appendChild(document.createElement("section"));
target.id = "surfaces";
target.style.cssText = "display: grid; gap: 16px; padding: 16px; max-width: 480px";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => [
  h(J3Panel, { id: "panel" }, parts("Packing list")),
  h(J3Panel, { id: "panel-compact", compact: true }, parts("Packing list")),
  h(J3Panel, { id: "panel-keyed", height: 120, label: "Keyed log", scrollKey: "surface-log" }, () => lines(40)),
  h(J3Panel, { id: "panel-unkeyed", height: 120, label: "Unkeyed log" }, () => lines(40)),
  h(J3Panel, { id: "panel-nested" }, () => [h(J3Card, { id: "card-in-panel" }, () => "Inside a panel")]),
  h(J3Card, { id: "card-static" }, parts("Build")),
  h(J3Card, { id: "card-link", href: "#shipments" }, { header: () => h("h2", { style: "margin: 0" }, "Clickable card"), default: () => "Open the shipments" }),
  h(J3Card, { id: "card-loading", loading: true }, parts("Delivery")),
  h(J3Card, { id: "card-compact", compact: true }, () => "Compact"),
  // v1.38's header props: a level 2 J3PageHeader with its title line, the description and the actions slot.
  h(J3Panel, { id: "panel-titled", title: "Packing list", description: "2 rows" }, {
    default: () => h("p", { style: "margin: 0" }, "Labels"), actions: () => h(J3Button, null, () => "Refresh"),
  }),
  h(J3Card, { id: "card-titled", title: "Build" }, () => "Review completed."),
  h(J3Card, { id: "card-titled-link", title: "Clickable card", href: "#components" }, () => "Open the Components index"),
  // The loading skeleton replaces the content; empty content without loading draws nothing.
  h(J3Card, { id: "card-skeleton", title: "Delivery", loading: true }, {
    default: () => "Delivered", actions: () => h(J3Button, null, () => "Show result"),
  }),
  h(J3Card, { id: "card-empty", title: "Empty" }),
  h(J3Provider, { motion: "reduce" }, () => h(J3Card, { id: "card-skeleton-reduce", title: "Delivery", loading: true })),
  // Tab order, as J3ScrollArea's viewport: only content that overflows is a tab stop, even with a control inside it.
  // Content that grows inside a text node or an inline child, with no element or child list change.
  h(J3Panel, { id: "panel-inline", height: 80, label: "Inline log" }, () => [h("span", inlineLog.value), " ", h("a", { href: "#inline" }, "link")]),
  h(J3Panel, { id: "panel-text", height: 80, label: "Text log" }, () => textLog.value),
  h(J3Panel, { id: "panel-fits", height: 120, label: "Short log" }, () => lines(2)),
  h(J3Panel, { id: "panel-overflows", height: 80, label: "Long log" }, () => [
    ...lines(20), h("button", { type: "button", id: "panel-overflows-button" }, "Retry"),
  ]),
]).use(UI).mount(target);

// The same scrolling panel as the server sends it: one copy left as it arrives (a page without JavaScript)
// and one hydrated.
const tree = () => h(J3Panel, { height: 80, label: "Server log" }, () => lines(20));
const html = await renderToString(createSSRApp(tree).use(UI));
const plain = document.body.appendChild(document.createElement("section"));
plain.id = "ssr-plain";
plain.style.cssText = "width: 320px; padding: 16px";
plain.innerHTML = html;
const hydrated = document.body.appendChild(document.createElement("section"));
hydrated.id = "ssr-hydrated";
hydrated.style.cssText = "width: 320px; padding: 16px";
hydrated.innerHTML = html;
createSSRApp(tree).use(UI).mount(hydrated);
(window as unknown as { surfacesReady: boolean }).surfacesReady = true;
