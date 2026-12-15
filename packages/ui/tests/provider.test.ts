import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";
import J3w1UI, { J3Provider, useJ3Config } from "../src/index";

const ConfigReader = defineComponent({
  setup() {
    const config = useJ3Config();
    return () => h("output", JSON.stringify(config.value));
  },
});

describe("J3Provider and plugin", () => {
  it("provides defaults and supports nested overrides", () => {
    const wrapper = mount(J3Provider, {
      props: { locale: "es", motion: "reduce", selectable: false },
      slots: { default: () => h(ConfigReader) },
    });

    expect(wrapper.get(".j3-provider").attributes("data-j3-motion")).toBe("reduce");
    expect(wrapper.get(".j3-provider").attributes("lang")).toBe("es");
    expect(JSON.parse(wrapper.get("output").text())).toEqual({
      selectable: false,
      motion: "reduce",
      locale: "es",
      dev: false,
    });
  });

  it("registers exported components via Vue plugin install", () => {
    const registered: string[] = [];
    const fakeApp = {
      component(name: string) {
        registered.push(name);
      },
    };
    J3w1UI.install?.(fakeApp as never);
    expect(registered).toContain("J3Button");
    expect(registered).toContain("J3Provider");
  });
});
