// @vitest-environment node
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h } from "vue";
import { expect, it } from "vitest";
import UI, { J3WorkspaceSwitcher } from "../src/index";

it("renders the closed switcher on the server without window access", async () => {
  expect(typeof window).toBe("undefined");
  const html = await renderToString(createSSRApp(() => h(J3WorkspaceSwitcher, {
    items: [{ id: "work", label: "Workboard" }, { id: "trade", label: "Trade" }], modelValue: "trade",
  })).use(UI));
  expect(html).toContain("j3-workspace-switcher");
  expect(html).toContain('aria-label="Workspace Trade"');
  expect(html).toContain('aria-expanded="false"');
  expect(html).not.toContain('role="listbox"');
});
