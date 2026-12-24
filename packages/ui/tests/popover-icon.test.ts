import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { afterEach, expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import UI, { J3Popover } from "../src/index";

// J3Popover's icon prop (v1.38 navigation.js J3Popover): the default trigger, a J3Button, draws the icon before the
// label through J3Button's icon and leaves out the chevron. popover.test.ts covers the rest, unchanged.
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

it("draws the icon in the default trigger through J3Button's icon, in place of the chevron", () => {
  const wrapper = mount(J3Popover, { props: { label: "Downloads", icon: "download" }, attachTo: document.body });
  const button = wrapper.get(".j3-popover-trigger > button.j3-button");
  // J3Button draws its icon inside the label span (A78, #430).
  const icon = button.get(":scope > .j3-button-label > .j3-icon");
  expect(icon.attributes("style")).toContain("width: 16px");
  expect(button.get(":scope > .j3-button-label").element.firstElementChild).toBe(icon.element);
  expect(button.text()).toBe("Downloads");
  expect(button.find("svg.j3-popover-chevron").exists()).toBe(false);
  expect(button.classes()).not.toContain("j3-button--icon-only");
  wrapper.unmount();
});

it("keeps the chevron and no icon when icon is unset", () => {
  const wrapper = mount(J3Popover, { props: { label: "Shipment" }, attachTo: document.body });
  const button = wrapper.get("button.j3-button");
  expect(button.find(".j3-icon").exists()).toBe(false);
  expect(button.find("svg.j3-popover-chevron").exists()).toBe(true);
  wrapper.unmount();
});

it("draws icon and count badge together without a chevron, and renders cleanly on the server", async () => {
  const wrapper = mount(J3Popover, { props: { label: "Downloads", icon: "download", count: 4 }, attachTo: document.body });
  const button = wrapper.get(".j3-popover-trigger > button.j3-button");
  expect(button.find(":scope > .j3-button-label > .j3-icon").exists()).toBe(true);
  expect(button.find(".j3-badge").text()).toBe("4");
  expect(button.find("svg.j3-popover-chevron").exists()).toBe(false);
  wrapper.unmount();

  vi.stubGlobal("window", undefined);
  vi.stubGlobal("document", undefined);
  const html = await renderToString(createSSRApp(() => h(J3Popover, { label: "Downloads", icon: "download", count: 2 })).use(UI));
  const iconOnlyHtml = await renderToString(createSSRApp(() => h(J3Popover, { label: "Downloads", icon: "download" })).use(UI));
  vi.unstubAllGlobals();
  expect(html).toContain("j3-icon");
  expect(html).toContain("j3-badge");
  expect(html).not.toContain("j3-popover-chevron");
  expect(iconOnlyHtml).toContain("j3-icon");
  expect(iconOnlyHtml).not.toContain("j3-popover-chevron");
  // The button label itself carries no v-if comment when icon is set without count.
  expect(iconOnlyHtml.match(/<span class="j3-button-label">.*?<\/span><\/button>/)?.[0] ?? "").not.toContain("<!--v-if-->");
});
