import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3BarcodeLabel, J3Provider } from "../../src/index";
import { placeholderLogo } from "../../src/primitives/barcode";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const App = {
  setup() {
    return () => h(J3Provider, null, () => h("div", { id: "ssr-barcode-row" }, [
      h(J3BarcodeLabel, {
        id: "ssr-barcode-zh",
        kind: "barcode",
        code: "NP00012345A",
        name: "Taza de cerámica roja 350 ml",
        category: "陶瓷杯",
        language: "zh",
      }),
      h(J3BarcodeLabel, {
        id: "ssr-barcode-mark",
        kind: "mark",
        code: "NP00012345",
        name: "Taza de cerámica roja 350 ml",
        category: "陶瓷杯",
        language: "es",
      }),
      h(J3BarcodeLabel, {
        id: "ssr-barcode-error",
        kind: "barcode",
        code: "NP123",
        pattern: "[0-9]+",
        name: "Taza",
        language: "es",
      }),
      h(J3BarcodeLabel, {
        id: "ssr-barcode-src",
        src: placeholderLogo,
        label: "SSR print label",
      }),
    ]));
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "barcode-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
