import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Code, J3Provider } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };

const App = {
  setup() {
    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-code-wrap", style: "display: grid; gap: 12px" }, [
          h(J3Code, {
            id: "ssr-code-block",
            lang: "ts",
            language: "TypeScript",
            label: "dispatch.ts",
            text: "const count = 18;\nexport default count;",
            lineNumbers: true,
            highlights: [1],
          }),
          h(J3Code, {
            id: "ssr-code-tabs",
            lang: "vue",
            language: "Vue",
            label: "Pickup.vue",
            tabs: [
              { label: "Script", lang: "ts", text: "const count = 18;" },
              { label: "Style", lang: "css", text: ".pickup { display: flex; }" },
            ],
            lineNumbers: true,
          }),
          h(J3Code, {
            id: "ssr-code-inline",
            inline: true,
            text: "packages/ui/src/index.ts",
          }),
        ]),
      );
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "code-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
