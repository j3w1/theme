import type { Theme } from "vitepress";
import "../../../fonts/fonts.css";
import "../../../exports/tokens.css";
import "@j3w1/ui/styles.css";
import "@j3w1/ui/code";
import "./docs-chrome.css";
import Layout from "./Layout.vue";

export default {
  Layout,
} satisfies Theme;
