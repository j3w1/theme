import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3PlatformMark, J3Provider, registerMarks } from "../../src/index";

const NORTH_MARK = {
  north: {
    svg: '<svg viewBox="0 0 16 16"><path d="M8 1 15 15 8 11 1 15Z"/></svg>',
    color: "#ffa2a7",
  },
};

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };

const App = {
  setup() {
    return () => h(J3Provider, null, () => h("div", { id: "ssr-marks-row" }, [
      h(J3PlatformMark, { id: "ssr-north", platform: "north" }),
      h(J3PlatformMark, { id: "ssr-aliwangwang", platform: "aliwangwang" }),
      h(J3PlatformMark, { id: "ssr-yape-1", platform: "yape" }),
      h(J3PlatformMark, { id: "ssr-yape-2", platform: "yape" }),
      h(J3PlatformMark, { id: "ssr-plin-mono-1", platform: "plin", brand: false }),
      h(J3PlatformMark, { id: "ssr-plin-mono-2", platform: "plin", brand: false }),
      h(J3PlatformMark, { id: "ssr-app-1", platform: "1688-app" }),
      h(J3PlatformMark, { id: "ssr-app-2", platform: "1688-app" }),
      h(J3PlatformMark, { id: "ssr-github", platform: "github", brand: false }),
      h(J3PlatformMark, { id: "ssr-unknown", platform: "mystery" }),
    ]));
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "marks-ssr";
const serverApp = createSSRApp(App).use(UI);
serverApp.runWithContext(() => registerMarks(NORTH_MARK));
host.innerHTML = state.ssrHtml = await renderToString(serverApp);
state.hydrate = () => {
  const clientApp = createSSRApp(App).use(UI);
  clientApp.runWithContext(() => registerMarks(NORTH_MARK));
  clientApp.mount(host);
  state.ssrHydrated = true;
};
