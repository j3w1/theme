import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Provider, J3RemoteFrame } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="270" height="585"/>');

const App = {
  render: () =>
    h(J3Provider, null, () => [
      h(J3RemoteFrame, { id: "ssr-connected", device: "phone", state: "connected", label: "Pixel 8", src, quality: "good", latency: 42, status: ["10:42", "5G"] }),
      h(J3RemoteFrame, { id: "ssr-connecting", device: "phone", state: "connecting", label: "Store tablet" }),
      h(J3RemoteFrame, { id: "ssr-lost", device: "phone", state: "lost", label: "Cayma phone", src }),
      h(J3RemoteFrame, { id: "ssr-paused", state: "paused", label: "Pixel 8" }, { default: () => h("p", "Remote screen") }),
      h(J3RemoteFrame, { id: "ssr-disconnected", device: "desktop", label: "Office PC" }),
    ]),
};

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "remote-frame-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
