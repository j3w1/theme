import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import UI, { J3IconButton, J3Provider } from "../src/index";
import { iconButtonDefaults, iconButtonMetadata } from "../src/metadata/icon-button";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const css = readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "src/styles/index.css"), "utf8");

describe("J3IconButton", () => {
  it("is a J3Button with no label, named by label, on the tertiary level by default (v1.38's ghost)", async () => {
    const wrapper = mount(J3IconButton, { props: { label: "Refresh", icon: "reset" } });
    const button = wrapper.get("button");
    expect(button.classes()).toEqual(expect.arrayContaining(["j3-button", "j3-button--tertiary", "j3-button--icon-only", "j3-icon-button"]));
    expect(button.attributes("aria-label")).toBe("Refresh");
    expect(button.attributes("type")).toBe("button");
    expect(button.text()).toBe("");
    // J3Button's icon-only size: 18 px, 20 px on primary.
    expect(button.get(".j3-icon").attributes("style")).toContain("width: 18px");
    await wrapper.setProps({ variant: "primary" });
    expect(wrapper.get(".j3-icon").attributes("style")).toContain("width: 20px");
    await button.trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
    expect(wrapper.emitted("click")![0][0]).toBeInstanceOf(Event);
  });

  it("takes J3Button's levels and type, and an icon slot in place of icon", () => {
    for (const variant of ["primary", "secondary", "tertiary", "danger"] as const) {
      expect(mount(J3IconButton, { props: { label: "Save", icon: "save", variant } }).classes()).toContain(`j3-button--${variant}`);
    }
    const submit = mount(J3IconButton, { props: { label: "Send", icon: "send", type: "submit" } });
    expect(submit.attributes("type")).toBe("submit");
    const slotted = mount(J3IconButton, { props: { label: "Mark" }, slots: { icon: () => h("svg", { class: "own" }) } });
    expect(slotted.find("svg.own").exists()).toBe(true);
    expect(slotted.classes()).toContain("j3-button--icon-only");
  });

  it("ignores clicks when disabled or busy, and says so with aria-disabled and aria-busy", async () => {
    const disabled = mount(J3IconButton, { props: { label: "Add", icon: "plus", disabled: true } });
    expect(disabled.attributes()).toMatchObject({ disabled: "", "aria-disabled": "true" });
    await disabled.trigger("click");
    expect(disabled.emitted("click")).toBeUndefined();
    const busy = mount(J3IconButton, { props: { label: "Saving", icon: "save", loading: true } });
    expect(busy.attributes()).toMatchObject({ "aria-busy": "true", "aria-disabled": "true" });
    expect(busy.attributes("disabled")).toBeUndefined();
    expect(busy.find("svg.j3-button-arc").exists()).toBe(true);
    await busy.trigger("click");
    expect(busy.emitted("click")).toBeUndefined();
  });

  it("passes aria-pressed and other attributes to the button, so it can be a toggle", () => {
    const wrapper = mount(J3IconButton, { props: { label: "Pin panel", icon: "pin" }, attrs: { "aria-pressed": "true", id: "pin" } });
    expect(wrapper.get("button").attributes()).toMatchObject({ "aria-pressed": "true", id: "pin", "aria-label": "Pin panel" });
  });

  it("warns in development when it has no accessible name", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mount(J3IconButton, { props: { label: " ", icon: "reset" } });
    expect(warn.mock.calls.some(([text]) => String(text).includes("J3IconButton: an icon-only button needs a label"))).toBe(true);
    warn.mockClear();
    mount(J3IconButton, { props: { label: "", icon: "reset" }, attrs: { "aria-labelledby": "title" } });
    expect(warn.mock.calls.some(([text]) => String(text).includes("J3IconButton:"))).toBe(false);
    mount(J3IconButton, { props: { label: "Refresh", icon: "reset" } });
    expect(warn).not.toHaveBeenCalled();
  });

  it("exposes focus()", () => {
    const wrapper = mount(J3IconButton, { props: { label: "Refresh", icon: "reset" }, attachTo: document.body });
    (wrapper.vm as unknown as { focus(): void }).focus();
    expect(document.activeElement).toBe(wrapper.get("button").element);
    wrapper.unmount();
  });

  it("follows the provider's selection and a component override", () => {
    const wrapper = mount(() => h(J3Provider, { selectable: false }, () => [
      h(J3IconButton, { label: "One", icon: "reset" }),
      h(J3IconButton, { label: "Two", icon: "reset", selectable: "all" }),
    ]));
    expect(wrapper.findAll("button").map(button => button.attributes("data-j3-selectable"))).toEqual(["false", "all"]);
  });

  it("renders on the server with no comments and hydrates without mismatch warnings", async () => {
    const tree = () => h("div", [
      h(J3IconButton, { label: "Refresh", icon: "reset" }),
      h(J3IconButton, { label: "Saving", icon: "save", variant: "secondary", loading: true }),
      h(J3IconButton, { label: "Add", icon: "plus", disabled: true }),
    ]);
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    const html = await renderToString(createSSRApp(tree).use(UI));
    vi.unstubAllGlobals();
    expect(html).not.toContain("<!--");
    expect(html.match(/<button /g)).toHaveLength(3);
    expect(html).toContain('aria-label="Refresh"');
    expect(html).toContain('aria-busy="true"');
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = html;
    const app = createSSRApp(tree).use(UI);
    app.mount(host);
    expect(warn.mock.calls.map(args => String(args[0])).filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
    expect([...host.querySelectorAll("button")].map(button => button.getAttribute("aria-label"))).toEqual(["Refresh", "Saving", "Add"]);
    app.unmount();
    host.remove();
  });

  it("declares the same defaults in the runtime and the metadata record", () => {
    expect(iconButtonMetadata.props.variant.default).toBe(iconButtonDefaults.variant);
    expect(iconButtonMetadata.props.label.required).toBe(true);
    const props = (J3IconButton as unknown as { props: Record<string, { default?: unknown; required?: boolean }> }).props;
    expect(props.variant.default).toBe("tertiary");
    expect(props.label.required).toBe(true);
  });

  it("draws the toggled lift from v5 roles and sets no text size of its own", () => {
    const rules = [...css.matchAll(/\n  [^{\n]*\.j3-icon-button[^{]*\{([^}]*)\}/g)].map(match => match[1]);
    expect(rules.length).toBeGreaterThan(0);
    for (const body of rules) {
      expect(body).not.toMatch(/(?:font|font-size|line-height):/);
      for (const value of body.match(/:\s*[^;]+;/g) ?? []) expect(value).toMatch(/var\(--color-v5-|: transparent;/);
    }
  });
});
