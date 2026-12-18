// @vitest-environment node
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, ref, useId } from "vue";
import { expect, it } from "vitest";
import UI, { J3Provider, useJ3Config } from "../src/index";
import { useIcon, usePress } from "../src/primitives/interaction";
import { useSidebarMemory, useScrollMemory } from "../src/primitives/memory";

it("renders isolated apps with stable IDs and no browser globals", async () => {
  const Child = defineComponent({
    setup() {
      const config = useJ3Config();
      const icon = useIcon(() => "save");
      const missing = useIcon(() => "constructor");
      const target = ref<HTMLElement>();
      const id = useId();
      const sidebar = useSidebarMemory("main");
      useScrollMemory("page", target);
      usePress(target);
      return () => h("div", { id }, [
        config.value.timeZone, config.value.locale, icon.value ? h(icon.value) : "none",
        missing.value ? "unexpected icon" : "", sidebar.state.value.current,
      ]);
    },
  });
  const render = (custom: boolean) => {
    const app = createSSRApp(() => h(J3Provider, { locale: "es" }, () => [h(Child), h(Child)]));
    app.use(UI, custom ? { icons: { save: () => h("i", "save") }, timeZone: "Asia/Shanghai" } : {});
    return renderToString(app);
  };
  const [first, second] = await Promise.all([render(true), render(false)]);
  expect(first).toBe(await render(true));
  expect(first).toContain("Asia/Shanghai");
  expect(first).toContain("<i>save</i>");
  expect(first).not.toContain("unexpected icon");
  expect(second).not.toContain("Asia/Shanghai");
  expect(second).toContain("none");
  expect(new Set(Array.from(first.matchAll(/id="([^"]+)"/g), m => m[1])).size).toBe(2);
});
