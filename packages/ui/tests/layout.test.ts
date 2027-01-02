import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, withDirectives } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Cluster, J3Grid, J3Provider, J3Stack, vJ3Selectable } from "../src/index";

afterEach(() => vi.restoreAllMocks());

const layouts = [[J3Stack, "J3Stack", "j3-stack"], [J3Cluster, "J3Cluster", "j3-cluster"], [J3Grid, "J3Grid", "j3-grid"]] as const;

it("renders each layout as one plain element with its marker, content selection and no role", () => {
  for (const [component, name, className] of layouts) {
    const wrapper = mount(component, { slots: { default: () => [h("p", "One"), h("p", "Two")] } });
    expect(wrapper.element.tagName).toBe("DIV");
    expect(wrapper.classes()).toEqual([className]);
    expect(wrapper.attributes("data-j3-cmp")).toBe(name);
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
    expect(wrapper.attributes("role")).toBeUndefined();
    expect(wrapper.attributes("tabindex")).toBeUndefined();
    expect(wrapper.findAll("p").map(p => p.text())).toEqual(["One", "Two"]);
    wrapper.unmount();
  }
});

it("leaves the token gap in place unless a valid pixel length is given", async () => {
  for (const [component] of layouts) {
    const wrapper = mount(component);
    expect(wrapper.element.style.gap).toBe("");
    expect(wrapper.element.style.padding).toBe("");
    await wrapper.setProps({ gap: 4, padding: 12, align: "center", justify: "space-between" });
    expect(wrapper.element.style.gap).toBe("4px");
    expect(wrapper.element.style.padding).toBe("12px");
    expect(wrapper.element.style.alignItems).toBe("center");
    expect(wrapper.element.style.justifyContent).toBe("space-between");
    await wrapper.setProps({ gap: 0 });
    expect(wrapper.element.style.gap).toBe("0px");
    for (const gap of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      await wrapper.setProps({ gap, padding: gap });
      expect(wrapper.element.style.gap).toBe("");
      expect(wrapper.element.style.padding).toBe("");
    }
    wrapper.unmount();
  }
});

it("builds grid columns from a count, a template or a minimum width", async () => {
  const wrapper = mount(J3Grid);
  const columns = () => wrapper.element.style.gridTemplateColumns;
  expect(columns()).toBe("repeat(2, minmax(0, 1fr))");
  await wrapper.setProps({ columns: 3 });
  expect(columns()).toBe("repeat(3, minmax(0, 1fr))");
  for (const invalid of [0, -2, 1.5, Number.NaN]) {
    await wrapper.setProps({ columns: invalid });
    expect(columns()).toBe("repeat(2, minmax(0, 1fr))");
  }
  await wrapper.setProps({ columns: "200px 1fr" });
  expect(columns()).toBe("200px 1fr");
  await wrapper.setProps({ columns: " " });
  expect(columns()).toBe("repeat(2, minmax(0, 1fr))");
  await wrapper.setProps({ columns: 4, min: 160 });
  expect(columns()).toBe("repeat(auto-fit, minmax(min(100%, 160px), 1fr))");
  await wrapper.setProps({ min: -1 });
  expect(columns()).toBe("repeat(4, minmax(0, 1fr))");
  await wrapper.setProps({ min: 0 });
  expect(columns()).toBe("repeat(4, minmax(0, 1fr))");
  await wrapper.setProps({ min: undefined, columns: "3" });
  expect(columns()).toBe("repeat(3, minmax(0, 1fr))");
  await wrapper.setProps({ columns: " 5 " });
  expect(columns()).toBe("repeat(5, minmax(0, 1fr))");
  await wrapper.setProps({ columns: "0" });
  expect(columns()).toBe("repeat(2, minmax(0, 1fr))");
  wrapper.unmount();
});

it("toggles J3Cluster flex-wrap via the wrap prop (true by default)", async () => {
  const wrapper = mount(J3Cluster, { slots: { default: () => [h("span", "One"), h("span", "Two")] } });
  expect(wrapper.element.style.flexWrap).toBe("");
  expect(wrapper.attributes("wrap")).toBeUndefined();
  await wrapper.setProps({ wrap: false });
  expect(wrapper.element.style.flexWrap).toBe("nowrap");
  await wrapper.setProps({ wrap: true });
  expect(wrapper.element.style.flexWrap).toBe("");
  wrapper.unmount();
});

it("follows the provider scope and an explicit selection preference", () => {
  const wrapper = mount(J3Provider, {
    props: { selectable: false },
    slots: { default: () => [h(J3Stack), h(J3Cluster, { selectable: "all" }), h(J3Grid, { selectable: true })] },
  });
  expect(wrapper.findAll("[data-j3-cmp]").slice(1).map(node => node.attributes("data-j3-selectable")))
    .toEqual(["false", "all", "true"]);
  wrapper.unmount();
});

it("hydrates layouts and the selection directive on a classed element without mismatches", async () => {
  const tree = () => h(J3Provider, () => [
    h(J3Stack, { gap: 4 }, () => [
      h(J3Cluster, { justify: "end" }, () => [h("span", "A"), h("span", "B")]),
      h(J3Grid, { min: 120 }, () => [h("p", "Cell")]),
      withDirectives(h("code", { class: "example" }, "123"), [[vJ3Selectable, "all"]]),
    ]),
  ]);
  const server = createSSRApp(tree).use(UI);
  const html = await renderToString(server);
  expect(html).toContain('<code class="example j3-selectable" data-j3-selectable="all">123</code>');
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const client = createSSRApp(tree).use(UI);
  client.mount(host);
  const messages = [...warn.mock.calls, ...error.mock.calls].map(args => args.map(String).join(" "));
  expect(messages.filter(text => /hydration/i.test(text))).toEqual([]);
  expect(host.innerHTML).toBe(html);
  client.unmount();
  host.remove();
});
