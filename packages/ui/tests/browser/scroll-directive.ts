import { createApp, h, ref, withDirectives } from "vue";
import UI, { vJ3Scroll } from "../../src/index";
import ScrollDirectiveCases from "./ScrollDirectiveCases.vue";

declare global {
  interface Window {
    directiveShown: { value: boolean };
    directiveCases: { shown: boolean; shifted: boolean; items: string[]; fixed: boolean };
  }
}

const target = document.body.appendChild(document.createElement("section"));
target.id = "scroll-directive";
const rows = (n: number) => Array.from({ length: n }, (_, i) => h("div", { style: "height: 26px" }, "Row " + (i + 1)));
const shown = ref(true);
window.directiveShown = shown;
const box = "height: 200px; width: 200px; overflow: auto; padding: 4px; border: 3px solid transparent";
// The same row twice, with and without the directive, so its layout can be compared.
const row = (id: string, scroll: boolean) => h("div", { id: id + "-row", style: "display: flex; gap: 8px; width: 420px; margin: 8px 0" }, [
  shown.value || !scroll ? (scroll ? withDirectives(h("div", { id }, rows(40)), [[vJ3Scroll]]) : h("div", { id }, rows(40))) : null,
  h("div", { id: id + "-after", style: "width: 100px" }, "After"),
]);
createApp(() => [
  h("style", `#log, #plain { ${box} }`),
  row("log", true),
  row("plain", false),
  withDirectives(h("pre", { id: "wide", style: "width: 300px; overflow-x: auto; margin: 0" }, "x".repeat(400)), [[vJ3Scroll]]),
  withDirectives(h("div", { id: "short", style: "height: 100px; width: 200px; overflow: auto" }, rows(3)), [[vJ3Scroll]]),
  // Fractional size and border, so the overlay must follow the padding box to the layout unit.
  withDirectives(h("div", { id: "odd", style: "height: 150.4px; width: 210.3px; overflow: auto; border: 1.5px solid transparent; margin-left: 3.3px" }, rows(20)), [[vJ3Scroll]]),
  // As wide as the page.
  withDirectives(h("pre", { id: "full", style: "overflow-x: auto; margin: 0" }, "x".repeat(400)), [[vJ3Scroll]]),
  // As wide as its pane, whose fractional width reads as a smaller whole number.
  h("div", { id: "pane", style: "position: relative; width: 33.35vw; border: 3px solid" }, [
    withDirectives(h("pre", { id: "held", style: "overflow-x: auto; margin: 0" }, "x".repeat(400)), [[vJ3Scroll]]),
  ]),
  h("div", { style: "height: 2000px" }, "Page continues"),
]).use(UI).mount(target);

// The compiled-template cases, mounted as their own app with the plugin's global v-j3-scroll.
const cases = document.body.appendChild(document.createElement("section"));
cases.id = "scroll-directive-cases";
window.directiveCases = createApp(ScrollDirectiveCases).use(UI).mount(cases) as unknown as Window["directiveCases"];
