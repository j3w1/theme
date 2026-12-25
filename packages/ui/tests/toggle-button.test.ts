import { mount } from "@vue/test-utils";
import { createSSRApp, h, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { expect, it, vi } from "vitest";
import { J3Button, J3ButtonGroup, J3Provider, J3ToggleButton } from "../src/index";
import type { Component } from "vue";
import { readUiStyles } from "./helpers/styles";

// The published example imports the package by name; vitest.config.ts maps that name to the source. Loading it by a
// computed path keeps this project's type check from resolving the name, which needs the built package.
const exampleFile = "../examples/J3ToggleButton.vue";
const loadExample = async () => ((await import(/* @vite-ignore */ exampleFile)) as { default: Component }).default;

it("reports the next pressed value before click and lets the parent control it", async () => {
  const events: unknown[] = [];
  const toggle = mount(J3ToggleButton, { props: {
    label: "Check",
    "onUpdate:modelValue": (value: boolean) => events.push(value),
    onClick: (event: MouseEvent) => events.push(event),
  } });
  const button = toggle.get("button");
  expect(button.text()).toBe("Check");
  expect(button.attributes("aria-pressed")).toBe("false");
  expect(button.attributes("aria-checked")).toBeUndefined();
  await button.trigger("click");
  expect(events).toEqual([true, expect.any(MouseEvent)]);
  expect(button.attributes("aria-pressed")).toBe("false");
  await toggle.setProps({ modelValue: true });
  expect(button.attributes("aria-pressed")).toBe("true");
  await button.trigger("click");
  expect(events[2]).toBe(false);
});

it("binds v-model and prefers the slot, retaining J3Button levels and icon sizing", async () => {
  const on = ref(false);
  const wrapper = mount(() => h(J3Provider, { selectable: "all" }, () =>
    h(J3ToggleButton, { modelValue: on.value, "onUpdate:modelValue": (value: boolean) => { on.value = value; },
      label: "Fallback", variant: "danger", icon: "trash" }, () => "Discard")));
  const button = wrapper.get("button");
  expect(button.classes()).toContain("j3-button--danger");
  expect(button.text()).toBe("Discard");
  expect(button.attributes("data-j3-selectable")).toBe("all");
  expect(button.get(".j3-icon").attributes("style")).toContain("16px");
  await button.trigger("click");
  expect(on.value).toBe(true);
  expect(button.attributes("aria-pressed")).toBe("true");
  const only = mount(J3ToggleButton, { props: { icon: "save", "aria-label": "Save" } });
  expect(only.get("button").classes()).toContain("j3-button--icon-only");
  expect(only.get("button").attributes("aria-label")).toBe("Save");
  expect(only.get(".j3-icon").attributes("style")).toContain("18px");
});

it("updates a pre-existing polite status outside the loading toggle in the published example", async () => {
  const example = mount(await loadExample());
  const status = example.get('[role="status"]');
  expect(status.attributes("aria-live")).toBe("polite");
  expect(status.text()).toBe("");
  await example.setProps({ saving: true });
  expect(example.get("button").attributes("aria-busy")).toBe("true");
  expect(example.get('[role="status"]').element).toBe(status.element);
  expect(status.element.closest('[aria-busy="true"]')).toBeNull();
  expect(status.text()).toBe("Saving selection");
  await example.setProps({ saving: false });
  expect(status.text()).toBe("");
});

it.each(["disabled", "loading"])("suppresses both events when %s", async state => {
  const toggle = mount(J3ToggleButton, { props: { label: "Check", [state]: true, modelValue: true } });
  const button = toggle.get("button");
  expect(button.attributes("aria-disabled")).toBe("true");
  expect(button.attributes("aria-busy")).toBe(state === "loading" ? "true" : undefined);
  expect(button.findAll(".j3-button-arc")).toHaveLength(state === "loading" ? 1 : 0);
  button.element.dispatchEvent(new MouseEvent("click", { cancelable: true }));
  expect(toggle.emitted("update:modelValue")).toBeUndefined();
  expect(toggle.emitted("click")).toBeUndefined();
});

it("hydrates a pressed toggle in a named group with disabled and busy members", async () => {
  const render = () => h(J3ButtonGroup, { label: "History", selectable: false }, () => [
    h(J3ToggleButton, { label: "Pin", modelValue: true }),
    h(J3Button, { disabled: true }, () => "Back"),
    h(J3Button, { loading: true }, () => "Next"),
  ]);
  const host = document.createElement("div");
  host.innerHTML = await renderToString(createSSRApp({ render }));
  const group = host.querySelector('[role="group"]')!;
  expect(group.getAttribute("aria-label")).toBe("History");
  expect(group.getAttribute("data-j3-selectable")).toBe("false");
  expect(group.querySelector('[aria-pressed="true"]')?.textContent).toBe("Pin");
  expect(group.querySelector(":disabled")?.textContent).toBe("Back");
  expect(group.querySelector('[aria-busy="true"]')?.textContent).toBe("Next");
  const warn = vi.spyOn(console, "warn");
  const error = vi.spyOn(console, "error");
  const app = createSSRApp({ render });
  try {
    const html = group.outerHTML;
    const before = [...host.childNodes];
    app.mount(host);
    expect(host.firstElementChild).toBe(group);
    expect(group.outerHTML).toBe(html);
    // The kit bar's host is the only node that hydration adds, directly after the group (#734).
    const overlay = group.nextElementSibling!;
    expect(overlay.className).toBe("j3-scroll-overlay");
    expect([...host.childNodes].filter((node) => node !== overlay)).toEqual(before);
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  } finally {
    app.unmount();
    warn.mockRestore();
    error.mockRestore();
  }
});

it("keeps toggle and group text scalable, including inherited button rules (D-056, D-061)", () => {
  const css = readUiStyles();
  for (const name of ["toggle-button", "button-group", "button"]) {
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selector]) => selector.includes(".j3-" + name));
    expect(rules.length).toBeGreaterThan(0);
    for (const [, body] of rules) expect(body).not.toMatch(/(?:font|font-size|line-height)\s*:[^;]*\dpx/);
  }
});
