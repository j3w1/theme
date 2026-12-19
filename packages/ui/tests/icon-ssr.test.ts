// @vitest-environment node
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, withDirectives } from "vue";
import { expect, it } from "vitest";
import UI, { J3Icon, J3Provider, vJ3Selectable } from "../src/index";

it("keeps icon and selection scopes local to concurrent server renders", async () => {
  const render = (custom: boolean) => {
    const app = createSSRApp(() => h(J3Provider, { motion: "reduce" }, () => [
      h(J3Icon, { name: "save" }),
      withDirectives(h("code", "123"), [[vJ3Selectable, "all"]]),
    ]));
    app.use(UI, custom ? { icons: { save: () => h("svg", { id: "custom" }) }, selectable: true } : {});
    return renderToString(app);
  };
  const [first, second] = await Promise.all([render(true), render(false)]);
  expect(first).toBe(await render(true));
  expect(first).toContain('id="custom"');
  expect(second).not.toContain('id="custom"');
  expect(second).toContain("<path");
  expect(second).toContain('data-j3-selectable="false"');
  expect(second).toContain('data-j3-motion="reduce"');
  expect(second).toContain('<code class="j3-selectable" data-j3-selectable="all">123</code>');
});
