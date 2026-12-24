import type { Theme } from "vitepress";
import "../../../fonts/fonts.css";
import "../../../exports/tokens.css";
import "@j3w1/ui/styles.css";
import "@j3w1/ui/code";
import "./docs-chrome.css";
import J3w1UI from "@j3w1/ui";
import Layout from "./Layout.vue";
import { loadDocPage } from "./pages";
import { playground } from "./playground";

export default {
  Layout,
  // The full icon set and the brand marks draw only in an app that installs the kit (A278).
  enhanceApp({ app, router }) {
    app.use(J3w1UI);
    app.config.globalProperties.$playground = playground;
    // Not for the first page: it is already in the HTML, and its content starts on its own.
    router.onBeforePageLoad = async (to) => {
      if (router.route.component) await loadDocPage(to);
    };
  },
} satisfies Theme;
