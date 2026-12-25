import "../../../../fonts/fonts.css";
import { createApp, h } from "vue";
import UI, { J3Button, J3Provider } from "../../src/index";

// The J3 CJK face (#595, Analyst A220): the same Chinese line in the Hack and Inter stacks, and a locale zh page.
document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "cjk";
const LINE = "你好世界中文字体测试";
// 20 px, so the face's 110 % is a whole 22 px: Chromium on Linux rounds each character to whole pixels.
const line = (id: string, family: string) => h("div", null, h("span", { id, style: { fontFamily: family, fontSize: "20px", whiteSpace: "nowrap" } }, LINE));
createApp(() => [
  h(J3Provider, { locale: "en" }, () => [
    line("hack", "var(--v5-type-mono)"),
    line("inter", "var(--v5-type-font-sans)"),
    h("p", { id: "en-text" }, "Plain text"),
    h("p", { id: "marked", lang: "zh" }, LINE),
  ]),
  h(J3Provider, { locale: "zh-CN" }, () => [
    h("p", { id: "zh-text" }, LINE),
    h("p", { id: "zh-parent", style: { fontSize: "10px" } }, [h("small", { id: "zh-small" }, LINE)]),
    h("p", null, [h("small", { id: "zh-small-body" }, LINE)]),
    h(J3Button, { id: "zh-button" }, () => LINE),
  ]),
]).use(UI).mount(target);
