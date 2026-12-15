import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h } from "vue";
import { J3Button, J3Provider } from "../src/index";

describe("J3Button", () => {
  it("renders with j3-button classes and emits click when enabled", async () => {
    const wrapper = mount(J3Button, {
      props: { variant: "primary" },
      slots: { default: "Save changes" },
    });

    const button = wrapper.get("button");
    expect(button.classes()).toContain("j3-button");
    expect(button.classes()).toContain("j3-button--primary");
    expect(button.text()).toBe("Save changes");
    expect(button.attributes("type")).toBe("button");

    await button.trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
  });

  it("does not emit click when disabled", async () => {
    const wrapper = mount(J3Button, {
      props: { disabled: true },
      slots: { default: "Locked" },
    });

    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
  });

  it("inherits selectable from J3Provider (including default true) and allows component override", () => {
    const defaultProvider = mount(J3Provider, {
      slots: {
        default: () => h(J3Button, null, { default: () => "Default" }),
      },
    });
    expect(defaultProvider.get("button").attributes("data-j3-selectable")).toBe("true");

    const inherited = mount(J3Provider, {
      props: { selectable: false },
      slots: {
        default: () => h(J3Button, null, { default: () => "Inherited" }),
      },
    });
    expect(inherited.get("button").attributes("data-j3-selectable")).toBe("false");

    const overridden = mount(J3Provider, {
      props: { selectable: false },
      slots: {
        default: () => h(J3Button, { selectable: "all" }, { default: () => "Override" }),
      },
    });
    expect(overridden.get("button").attributes("data-j3-selectable")).toBe("all");

    const overriddenTrue = mount(J3Provider, {
      props: { selectable: false },
      slots: {
        default: () => h(J3Button, { selectable: true }, { default: () => "Selectable" }),
      },
    });
    expect(overriddenTrue.get("button").attributes("data-j3-selectable")).toBe("true");
  });
});
