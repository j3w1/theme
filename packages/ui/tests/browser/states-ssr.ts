import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3EmptyState, J3ErrorState, J3Provider, J3WaitState } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const tree = () => h(J3Provider, null, () => h("div", { id: "ssr-states" }, [
  h(J3EmptyState, { id: "ssr-empty", title: "No documents", message: "Add a document to get started." }),
  h(J3EmptyState, { id: "ssr-empty-inline", title: "No documents", inline: true }),
  h(J3ErrorState, { id: "ssr-error", title: "Request failed", message: "Check the connection.", details: "504 Gateway Timeout", retry: true, closable: true }),
  h(J3ErrorState, { id: "ssr-error-inline", title: "Could not load metrics", inline: true, retry: true }),
  h(J3WaitState, { id: "ssr-wait", title: "Awaiting confirmation", message: "Lin is reviewing the shipment.", state: "waiting", details: "job_id=4471", retry: true, closable: true }),
]));

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "states-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
