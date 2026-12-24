import type { Theme } from "vitepress";
import "../../../fonts/fonts.css";
import "../../../exports/tokens.css";
import "@j3w1/ui/styles.css";
import "@j3w1/ui/code";
import "./docs-chrome.css";
import J3w1UI from "@j3w1/ui";
import Layout from "./Layout.vue";
import { playground } from "./playground";

export default {
  Layout,
  // The full icon set and the brand marks draw only in an app that installs the kit (A278).
  enhanceApp({ app }) {
    app.use(J3w1UI);
    app.config.globalProperties.$playground = playground;
  },
} satisfies Theme;
