import { mount } from "@vue/test-utils";
import { afterEach, expect, it } from "vitest";
import { J3Popover } from "../src/index";

// J3Popover's icon prop (v1.38 navigation.js J3Popover): the default trigger, a J3Button, draws the icon before the
// label through J3Button's icon and leaves out the chevron. popover.test.ts covers the rest, unchanged.
afterEach(() => document.body.replaceChildren());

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
