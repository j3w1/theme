import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createApp, createSSRApp, defineComponent, h, nextTick, ref, withDirectives } from "vue";
import { expect, it } from "vitest";
import UI, { vJ3Scroll } from "../src/index";

it("is registered as v-j3-scroll by the plugin", () => {
  const app = createApp({ render: () => null });
  app.use(UI);
  expect(app.directive("j3-scroll")).toBe(vJ3Scroll);
});

it("renders nothing extra on the server, so a page without JavaScript keeps the browser's bar", async () => {
  const app = createSSRApp(() => withDirectives(h("div", { style: "overflow: auto" }, "Log"), [[vJ3Scroll]]));
  app.use(UI);
  const html = await renderToString(app);
  expect(html).toBe('<div style="overflow:auto;">Log</div>');
});

it("adds the overlay beside its element, wraps nothing and removes it on unmount", async () => {
  const shown = ref(true);
  const Fixture = defineComponent(() => () => h("div", { class: "row" }, [
    shown.value ? withDirectives(h("div", { class: "log", style: "overflow: auto" }, "Log"), [[vJ3Scroll]]) : null,
    h("p", "After"),
  ]));
  const wrapper = mount(Fixture, { attachTo: document.body, global: { plugins: [UI] } });
  const row = wrapper.get(".row").element;
  const log = wrapper.get(".log").element;
  expect(log.parentElement).toBe(row);
  expect(log.classList.contains("j3-scroll")).toBe(true);
  expect(log.nextElementSibling?.className).toBe("j3-scroll-overlay");
  expect(log.nextElementSibling?.getAttribute("aria-hidden")).toBe("true");
  expect([...row.children].map((child) => child.tagName)).toEqual(["DIV", "DIV", "P"]);
  shown.value = false;
  await nextTick();
  expect([...row.children].map((child) => child.tagName)).toEqual(["P"]);
  wrapper.unmount();
});
