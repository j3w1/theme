import { renderToString } from "@vue/server-renderer";
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import J3w1UI, { J3Provider, useJ3Config } from "../src/index";

const ConfigReader = defineComponent({
  setup() {
    const config = useJ3Config();
    return () => h("output", JSON.stringify(config.value));
  },
});

describe("J3Provider and plugin", () => {
  it("uses DEFAULT_J3_CONFIG when props are omitted and renders data-j3-selectable=true", () => {
    const wrapper = mount(J3Provider, {
      slots: { default: () => h(ConfigReader) },
    });

    const root = wrapper.get(".j3-provider");
    expect(root.attributes("data-j3-selectable")).toBe("true");
    expect(root.attributes("data-j3-motion")).toBeUndefined();
    expect(root.attributes("lang")).toBe("en");
    expect(JSON.parse(wrapper.get("output").text())).toEqual({
      selectable: true,
      motion: "auto",
      locale: "en",
      dev: false,
    });
  });

  it("provides explicit overrides and lets nested providers inherit omitted boolean-like props", () => {
    const wrapper = mount(J3Provider, {
      props: { locale: "es", motion: "reduce", selectable: false, dev: true },
      slots: { default: () => h(ConfigReader) },
    });

    expect(wrapper.get(".j3-provider").attributes("data-j3-motion")).toBe("reduce");
    expect(wrapper.get(".j3-provider").attributes("data-j3-selectable")).toBe("false");
    expect(wrapper.get(".j3-provider").attributes("lang")).toBe("es");
    expect(JSON.parse(wrapper.get("output").text())).toEqual({
      selectable: false,
      motion: "reduce",
      locale: "es",
      dev: true,
    });

    // Nested provider omitting selectable and dev must inherit parent's true values
    // (Vue Boolean prop casting must not clobber omitted props to false).
    const nested = mount(J3Provider, {
      props: { selectable: true, dev: true, locale: "en" },
      slots: {
        default: () =>
          h(
            J3Provider,
            { locale: "es", motion: "reduce" },
            { default: () => h(ConfigReader) },
          ),
      },
    });

    const providers = nested.findAll(".j3-provider");
    expect(providers).toHaveLength(2);
    expect(providers[0].attributes("data-j3-selectable")).toBe("true");
    expect(providers[1].attributes("data-j3-selectable")).toBe("true");
    expect(providers[1].attributes("data-j3-motion")).toBe("reduce");
    expect(providers[1].attributes("lang")).toBe("es");
    expect(JSON.parse(nested.get("output").text())).toEqual({
      selectable: true,
      motion: "reduce",
      locale: "es",
      dev: true,
    });

    // Explicit selectable=true inside a selectable=false parent restores data-j3-selectable="true".
    const reenabled = mount(J3Provider, {
      props: { selectable: false },
      slots: {
        default: () =>
          h(
            J3Provider,
            { selectable: true },
            { default: () => h(ConfigReader) },
          ),
      },
    });
    const nestedProviders = reenabled.findAll(".j3-provider");
    expect(nestedProviders[0].attributes("data-j3-selectable")).toBe("false");
    expect(nestedProviders[1].attributes("data-j3-selectable")).toBe("true");
    expect(JSON.parse(reenabled.get("output").text()).selectable).toBe(true);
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

  it("initialises data-window-inactive from document.hasFocus(), updates on window blur/focus, and cleans up listeners", async () => {
    const hasFocusSpy = vi.spyOn(document, "hasFocus").mockReturnValue(true);
    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");

    try {
      const focusedWrapper = mount(J3Provider);
      expect(focusedWrapper.get(".j3-provider").attributes("data-window-inactive")).toBeUndefined();

      window.dispatchEvent(new Event("blur"));
      await nextTick();
      expect(focusedWrapper.get(".j3-provider").attributes("data-window-inactive")).toBe("");

      window.dispatchEvent(new Event("focus"));
      await nextTick();
      expect(focusedWrapper.get(".j3-provider").attributes("data-window-inactive")).toBeUndefined();

      const blurListener = addSpy.mock.calls.find(([type]) => type === "blur")?.[1];
      const focusListener = addSpy.mock.calls.find(([type]) => type === "focus")?.[1];
      expect(blurListener).toBeTypeOf("function");
      expect(focusListener).toBeTypeOf("function");

      focusedWrapper.unmount();
      expect(removeSpy).toHaveBeenCalledWith("blur", blurListener);
      expect(removeSpy).toHaveBeenCalledWith("focus", focusListener);

      hasFocusSpy.mockReturnValue(false);
      const unfocusedWrapper = mount(J3Provider);
      expect(unfocusedWrapper.get(".j3-provider").attributes("data-window-inactive")).toBe("");

      window.dispatchEvent(new Event("focus"));
      await nextTick();
      expect(unfocusedWrapper.get(".j3-provider").attributes("data-window-inactive")).toBeUndefined();

      window.dispatchEvent(new Event("blur"));
      await nextTick();
      expect(unfocusedWrapper.get(".j3-provider").attributes("data-window-inactive")).toBe("");

      unfocusedWrapper.unmount();
    } finally {
      hasFocusSpy.mockRestore();
      addSpy.mockRestore();
      removeSpy.mockRestore();
    }
  });
});

describe("J3Provider on a served page", () => {
  /** Serves one provider, takes it over with other props, and records every attribute write on its root. */
  async function takeOver(served: Record<string, unknown>, client = served) {
    const props = ref(client);
    const host = document.createElement("div");
    host.innerHTML = await renderToString(createSSRApp(() => h(J3Provider, served, () => h("p", "Text"))));
    const root = host.querySelector(".j3-provider")!;
    const records: MutationRecord[] = [];
    const observer = new MutationObserver((seen) => records.push(...seen));
    observer.observe(root, { attributes: true });
    const app = createSSRApp(() => h(J3Provider, props.value, () => h("p", "Text")));
    app.mount(host);
    await nextTick();
    records.push(...observer.takeRecords());
    const written = records.map((record) => record.attributeName).filter((name) => name !== "data-window-inactive");
    expect(host.querySelector(".j3-provider")).toBe(root);
    return { app, props, root, written };
  }

  it("does not write an unchanged lang again, which would restyle the whole page, and still follows a new one (#941)", async () => {
    const { app, props, root, written } = await takeOver({ locale: "es", motion: "reduce" });
    expect(written).toEqual([]);
    expect(root.getAttribute("lang")).toBe("es");

    props.value = { locale: "en", motion: "auto", selectable: false };
    await nextTick();
    expect(root.getAttribute("lang")).toBe("en");
    expect(root.hasAttribute("data-j3-motion")).toBe(false);
    expect(root.getAttribute("data-j3-selectable")).toBe("false");
    app.unmount();
  });

  it("corrects what the server rendered differently and keeps a lang the app sets itself", async () => {
    const changed = await takeOver({ locale: "en", motion: "reduce" }, { locale: "es", selectable: false });
    expect(changed.written).toContain("lang");
    expect(changed.root.getAttribute("lang")).toBe("es");
    expect(changed.root.hasAttribute("data-j3-motion")).toBe(false);
    expect(changed.root.getAttribute("data-j3-selectable")).toBe("false");
    changed.app.unmount();

    const own = await takeOver({ locale: "en", lang: "zh" });
    expect(own.root.getAttribute("lang")).toBe("zh");
    own.app.unmount();
  });
});
