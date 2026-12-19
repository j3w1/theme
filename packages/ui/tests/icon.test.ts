import { createHash } from "node:crypto";
import { mount } from "@vue/test-utils";
import { computed, defineComponent, h, ref, withDirectives } from "vue";
import { expect, it } from "vitest";
import UI, { J3Icon, J3Provider, useJ3Config, useSelectable, vJ3Selectable } from "../src/index";

it("renders decorative icons in currentColor with density sizing, brand class and explicit pixel overrides", async () => {
  const wrapper = mount(J3Icon, { props: { name: "incoming" } });
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Icon");
  expect(wrapper.attributes("aria-hidden")).toBe("true");
  expect(wrapper.attributes("data-j3-selectable")).toBe("false");
  expect(wrapper.classes()).toEqual(["j3-icon"]);
  expect(wrapper.attributes("style")).toBeUndefined();
  expect(wrapper.get("svg").attributes("focusable")).toBe("false");
  expect(wrapper.get("svg").attributes("stroke")).toBe("currentColor");
  // Presentation fallback for pages without styles.css; the --icon-stroke rule overrides it.
  expect(wrapper.get("svg").attributes("stroke-width")).toBe("1.8");
  expect(wrapper.get("svg").attributes("viewBox")).toBe("0 0 24 24");
  expect(wrapper.get("path").attributes("d")).toBeTruthy();
  for (const brand of [true, false]) {
    await wrapper.setProps({ brand, size: 18 });
    expect(wrapper.classes()).toEqual(brand ? ["j3-icon", "j3-icon-brand"] : ["j3-icon"]);
    expect(wrapper.element.style.color).toBe("");
    expect(wrapper.element.style.width).toBe("18px");
    expect(wrapper.element.style.height).toBe("18px");
  }
  await wrapper.setProps({ size: -1 });
  expect(wrapper.element.style.width).toBe("");
  wrapper.unmount();
});

it("loads the frozen unmodified mark and ignores unknown or inherited property names", async () => {
  const wrapper = mount(J3Icon, { props: { name: "j3w1" } });
  const data = wrapper.get("img").attributes("src")!;
  expect(data).toMatch(/^data:image\/svg\+xml,/);
  const bytes = decodeURIComponent(data.slice(data.indexOf(",") + 1));
  expect(createHash("sha256").update(bytes).digest("hex")).toBe("bd800ecf4cc5d47ac4a21cc53639d10eac761003218beb196c215a6b2cf45cfc");
  for (const name of ["constructor", "__proto__", "unknown"]) {
    await wrapper.setProps({ name });
    expect(wrapper.find(".j3-icon").exists()).toBe(false);
  }
  wrapper.unmount();
});

it("propagates locale, time zone, motion and icon overrides through nested scopes", async () => {
  const Save = () => h("svg", { "data-source": "provider" });
  const Reader = defineComponent({
    setup() {
      const config = useJ3Config();
      return () => h("output", config.value.locale + " " + config.value.timeZone);
    },
  });
  const wrapper = mount(J3Provider, {
    props: { locale: "es", timeZone: "America/Lima", motion: "reduce", icons: { save: Save }, selectable: false },
    slots: { default: () => h(J3Provider, { selectable: true }, () => [
      h(Reader), h(J3Icon, { name: "save" }), h(J3Icon, { name: "credit", selectable: "all" }),
    ]) },
  });
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Provider");
  expect(wrapper.attributes("data-j3-selectable")).toBe("false");
  expect(wrapper.get("output").text()).toBe("es America/Lima");
  expect(wrapper.get(".j3-provider .j3-provider").attributes("data-j3-motion")).toBe("reduce");
  expect(wrapper.get("[data-source]").attributes("data-source")).toBe("provider");
  expect(wrapper.findAll(".j3-icon").map(icon => icon.attributes("data-j3-selectable"))).toEqual(["true", "all"]);
  await wrapper.setProps({ icons: {}, timeZone: "Asia/Shanghai" });
  expect(wrapper.find("[data-source]").exists()).toBe(false);
  expect(wrapper.get("path").attributes("d")).toBeTruthy();
  expect(wrapper.get("output").text()).toBe("es Asia/Shanghai");
  wrapper.unmount();
});

it("keeps role defaults unless a selection preference is supplied", () => {
  const Reader = defineComponent({
    setup() {
      const content = useSelectable();
      const chrome = useSelectable("chrome");
      return () => h("p", String(content.value) + "/" + String(chrome.value));
    },
  });
  const unscoped = mount(Reader, { global: { plugins: [[UI, { locale: "es" }]] } });
  expect(unscoped.text()).toBe("true/false");
  unscoped.unmount();
  const scoped = mount(Reader, { global: { plugins: [[UI, { selectable: "all" }]] } });
  expect(scoped.text()).toBe("all/all");
  scoped.unmount();
});

it("updates directive selection on a live element", async () => {
  const value = ref(false);
  const wrapper = mount(defineComponent({
    setup() {
      const mode = computed(() => value.value ? "all" as const : false);
      return () => withDirectives(h("code"), [[vJ3Selectable, mode.value]]);
    },
  }));
  expect(wrapper.attributes("data-j3-selectable")).toBe("false");
  value.value = true;
  await wrapper.vm.$nextTick();
  expect(wrapper.attributes("data-j3-selectable")).toBe("all");
  wrapper.unmount();
});

it("scopes a bare selection directive without replacing the consumer class", () => {
  const wrapper = mount(defineComponent({
    setup: () => () => withDirectives(h("code", { class: "example" }), [[vJ3Selectable]]),
  }));
  expect(wrapper.classes()).toEqual(["example", "j3-selectable"]);
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  wrapper.unmount();
});

it("emits the same selection class and attribute as server rendering", () => {
  const wrapper = mount(defineComponent({
    setup: () => () => withDirectives(h("code", "123"), [[vJ3Selectable, "all"]]),
  }));
  expect(wrapper.element.outerHTML).toBe('<code class="j3-selectable" data-j3-selectable="all">123</code>');
  wrapper.unmount();
});
