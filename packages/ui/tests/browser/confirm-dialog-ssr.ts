import { createSSRApp, h, provide } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3ConfirmDialog, J3Provider } from "../../src/index";

// Server-renders and hydrates every J3ConfirmDialog state, closed, and as an inline specimen, plus one live open dialog.
const states = [{ id: "standard" }, { id: "danger", danger: true }, { id: "busy", danger: true, loading: true }];
const text = { title: "Delete draft?", message: "Removes the draft permanently.", confirm: "Delete" };

const Specimens = {
  setup() {
    provide("j3-specimen", true);
    return () => h(J3Provider, null, () => states.map(({ id, ...state }) => h(J3ConfirmDialog, { ...text, ...state, id: `ssr-specimen-${id}`, open: true })));
  },
};
const Closed = () => h(J3Provider, null, () => states.map(({ id, ...state }) => h(J3ConfirmDialog, { ...text, ...state, id: `ssr-closed-${id}` })));
const Open = () => h(J3Provider, null, () => h(J3ConfirmDialog, { ...text, id: "ssr-open", danger: true, open: true }));

const target = window as unknown as { ssrHtml: string[]; hydrate: () => void };
document.getElementById("app")?.setAttribute("hidden", "");
const hosts = [Specimens, Closed, Open].map((root) => ({ root, host: document.body.appendChild(document.createElement("section")) }));
target.ssrHtml = await Promise.all(hosts.map(({ root }) => renderToString(createSSRApp(root).use(UI))));
hosts.forEach(({ host }, index) => { host.innerHTML = target.ssrHtml[index]!; });
target.hydrate = () => hosts.forEach(({ root, host }) => { createSSRApp(root).use(UI).mount(host); });
