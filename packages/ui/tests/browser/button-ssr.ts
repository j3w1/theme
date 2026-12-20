import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Button, J3Cluster } from "../../src/index";

// A server-rendered row: it shows the standalone look until it hydrates, then takes the row look in place.
const state = window as unknown as { rowBefore: DOMRect[]; rowHydrated: boolean; rowServerHtml: string };
const tree = () => h(J3Cluster, { id: "ssr-row" }, () => [
  h(J3Button, { id: "ssr-first", icon: "save" }, () => "Save"),
  h(J3Button, { id: "ssr-second", variant: "tertiary" }, () => "Cancel"),
]);

const host = document.body.appendChild(document.createElement("section"));
host.id = "rows-ssr";
host.style.cssText = "padding: 24px";
state.rowServerHtml = await renderToString(createSSRApp(tree).use(UI));
host.innerHTML = state.rowServerHtml;
state.rowBefore = [...host.querySelectorAll("button")].map(button => button.getBoundingClientRect().toJSON());
createSSRApp(tree).use(UI).mount(host);
state.rowHydrated = true;
