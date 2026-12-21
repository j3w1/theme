import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Alert, J3Banner, J3Provider, J3Toast } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const tree = () => h(J3Provider, null, () => h("div", { id: "ssr-messages" }, [
  h(J3Alert, { id: "ssr-alert", state: "warning", title: "Unsaved changes.", message: "Draft stays local.", details: "draft=local", retry: true, closable: true }),
  h(J3Banner, { id: "ssr-banner", state: "danger", title: "Save failed", message: "Check the connection.", details: "503", retry: true, closable: true }),
  h(J3Toast, { id: "ssr-toast-busy", state: "busy", title: "Uploading tarball", progress: 68, duration: 5000, closable: true }),
  h(J3Toast, { id: "ssr-toast-error", state: "error", title: "Upload timed out.", details: "ETIMEDOUT", retry: true, closable: true }),
]));

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "messages-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
