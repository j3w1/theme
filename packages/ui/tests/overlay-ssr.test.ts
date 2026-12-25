// @vitest-environment node
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, ref } from "vue";
import { expect, it } from "vitest";
import { useOverlay } from "../src/primitives/interaction";

it("allocates distinct, stable overlay IDs during concurrent server renders", async () => {
  const Popup = defineComponent({
    setup() {
      const id = useOverlay(ref(true), ref(null), ref(null), () => {});
      return () => h("aside", { id });
    },
  });
  const render = () => renderToString(createSSRApp(() => h("div", [h(Popup), h(Popup)])));
  const [first, second] = await Promise.all([render(), render()]);
  expect(first).toBe(second);
  expect(new Set(Array.from(first.matchAll(/id="([^"]+)"/g), match => match[1])).size).toBe(2);
});
