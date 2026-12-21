import type { Theme } from "vitepress";
import "../../../exports/tokens.css";
import "@j3w1/ui/styles.css";
import "./docs-chrome.css";
import Layout from "./Layout.vue";

export default {
  Layout,
} satisfies Theme;
