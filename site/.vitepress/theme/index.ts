import type { Theme } from "vitepress";
import "../../../fonts/fonts.css";
import "../../../exports/tokens.css";
import DocsTheme from "@j3w1/ui/docs/vitepress";
import "@j3w1/ui/code";
import "./docs-chrome.css";
import Layout from "./Layout.vue";

export default {
  extends: DocsTheme,
  Layout,
} satisfies Theme;
