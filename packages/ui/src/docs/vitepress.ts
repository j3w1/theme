// The docs kit's VitePress theme (@j3w1/ui/docs/vitepress, #703). Its own entry keeps @j3w1/ui/docs free of VitePress.
import type { Theme } from "vitepress";
import "@j3w1/ui/styles.css";
import "@j3w1/ui/docs/vitepress.css";
import J3Callout from "../components/J3Callout.vue";
import J3w1UI from "../index";
import Layout from "./VitePressLayout.vue";

export { Layout };
export type { J3DocsPage, J3DocsThemeConfig } from "./vitepress-types";

export default {
  Layout,
  // The full icon set and the brand marks draw only in an app that installs the kit (A278).
  enhanceApp({ app }) {
    app.use(J3w1UI);
    // The notes of Markdown pages. J3Callout is not in the core entry.
    app.component("J3Callout", J3Callout);
  },
} satisfies Theme;
