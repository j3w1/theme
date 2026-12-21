import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3DocumentCard, J3DocumentGallery, J3Provider } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };

const App = {
  setup() {
    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-doc-wrap", style: "display: grid; gap: 12px" }, [
          h(J3DocumentCard, {
            id: "doc-w12",
            "data-test": "ssr-doc-card",
            type: "PDF",
            title: "W12 · SWIFT transfer acknowledgment",
            parties: "Alderstone Sample Bank",
            date: "Dec 14",
            account: "•••• 4812",
            amount: 18400,
            currency: "USD",
            status: "ok",
            statusLabel: "Matched · R12",
            redacted: true,
          }),
          h(J3DocumentGallery, {
            id: "ssr-doc-gallery",
            items: [
              {
                id: "doc-w12",
                type: "PDF",
                title: "W12 · SWIFT transfer acknowledgment",
                amount: 18400,
                currency: "USD",
                status: "ok",
              },
            ],
            selected: ["doc-w12"],
            height: 280,
          }),
        ]),
      );
  },
};

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "document-gallery-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
