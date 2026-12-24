import type { Theme } from "vitepress";
import "../../../fonts/fonts.css";
import "../../../exports/tokens.css";
import DocsTheme from "@j3w1/ui/docs/vitepress";
import "@j3w1/ui/code";
import "./docs-chrome.css";
import Layout from "./Layout.vue";
import { loadDocPage } from "./pages";
import { playground } from "./playground";

export default {
  extends: DocsTheme,
  Layout,
  enhanceApp({ app, router }) {
    app.config.globalProperties.$playground = playground;
    // Not for the first page: it is already in the HTML, and its content starts on its own.
    router.onBeforePageLoad = async (to) => {
      if (router.route.component) await loadDocPage(to);
    };
  },
} satisfies Theme;
