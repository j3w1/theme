/* Pure standalone @j3w1/ui mount for A61 docs-CSS leak checks.
   Loads ONLY fonts/fonts.css, @j3w1/ui/styles.css, @j3w1/ui/code and J3w1UI
   inside J3Provider — zero vitepress.css, zero docs-chrome.css, zero VitePress,
   zero J3DocsLayout, zero J3Prose, zero J3ExampleFrame. */
import "../../fonts/fonts.css";
import "@j3w1/ui/styles.css";
import "@j3w1/ui/code";
import { createApp, defineComponent, h, nextTick, type App, type Component } from "vue";
import J3w1UI, { J3Provider } from "@j3w1/ui";

interface ExampleModule {
  default: Component;
}

const exampleLoaders = import.meta.glob<ExampleModule>("../../packages/ui/examples/*.vue");
const loadersByName: Record<string, () => Promise<ExampleModule>> = {};
for (const [filePath, load] of Object.entries(exampleLoaders)) {
  const match = filePath.match(/\/([A-Za-z0-9]+)\.vue$/);
  if (match) loadersByName[match[1]] = load;
}

let activeApp: App | null = null;

declare global {
  interface Window {
    __mountStandaloneExample: (
      name: string,
      props?: Record<string, unknown>,
      widthPx?: number | null,
    ) => Promise<void>;
    __unmountStandaloneExample: () => void;
  }
}

window.__unmountStandaloneExample = () => {
  if (activeApp) {
    activeApp.unmount();
    activeApp = null;
  }
  const root = document.getElementById("app");
  if (root) root.innerHTML = "";
};

window.__mountStandaloneExample = async (name, props = {}, widthPx = null) => {
  window.__unmountStandaloneExample();
  const load = loadersByName[name];
  if (!load) {
    throw new Error(`No standalone example module found for ${name}`);
  }
  const mod = await load();
  const Example = mod.default;
  const stageStyle =
    typeof widthPx === "number" && Number.isFinite(widthPx) && widthPx > 0
      ? `width: ${widthPx}px; max-width: 100%;`
      : "max-width: 100%;";

  const Wrapper = defineComponent({
    name: "StandaloneLeakWrapper",
    render() {
      return h(
        J3Provider,
        { motion: "reduce" },
        {
          default: () => h("div", { id: "leak-stage", style: stageStyle }, [h(Example, props)]),
        },
      );
    },
  });

  activeApp = createApp(Wrapper);
  activeApp.use(J3w1UI);
  activeApp.mount("#app");
  await nextTick();
  await document.fonts.ready;
  // Let ResizeObserver and useButtonRow's rAF measurement settle before reading computed styles.
  for (let i = 0; i < 4; i += 1) {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    await nextTick();
  }
};
