import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, { J3Pagination, J3Provider, components } from "../src/index";

function mockPointer(coarse: boolean) {
  let matches = coarse;
  const listeners = new Set<() => void>();
  const mql = {
    get matches() {
      return matches;
    },
    media: "(pointer: coarse)",
    addEventListener: vi.fn((_event: string, fn: () => void) => {
      listeners.add(fn);
    }),
    removeEventListener: vi.fn((_event: string, fn: () => void) => {
      listeners.delete(fn);
    }),
  };
  const spy = vi.spyOn(window, "matchMedia").mockReturnValue(mql as unknown as MediaQueryList);
  return {
    mql,
    setCoarse(next: boolean) {
      matches = next;
      for (const fn of listeners) fn();
    },
    restore() {
      spy.mockRestore();
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("J3Pagination", () => {
  it("exports J3Pagination and registers it globally", () => {
    expect(J3Pagination).toBeDefined();
    expect(components.J3Pagination).toBe(J3Pagination);
    const Host = defineComponent({
      template: '<J3Pagination :pages="5" :model-value="1" />',
    });
    const wrapper = mount(Host, { global: { plugins: [UI] } });
    expect(wrapper.find('nav.j3-pagination[data-j3-cmp="J3Pagination"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it("renders At first page (Prev 38%) with real J3Buttons, disabled Previous, and exact v1.38 page window", () => {
    const wrapper = mount(J3Pagination, { props: { pages: 5, modelValue: 1 } });
    const nav = wrapper.get("nav.j3-pagination");
    expect(nav.attributes("aria-label")).toBe("Pagination");
    expect(nav.attributes("data-j3-selectable")).toBe("false");

    const prev = nav.get("button.j3-pagination-prev");
    const next = nav.get("button.j3-pagination-next");
    expect(prev.classes()).toContain("j3-button");
    expect(prev.classes()).toContain("j3-button--secondary");
    expect(prev.text()).toBe("Previous");
    expect(prev.attributes("disabled")).toBeDefined();
    expect(prev.attributes("aria-disabled")).toBe("true");
    expect(prev.find(".j3-button-label").text()).toBe("Previous");

    expect(next.classes()).toContain("j3-button");
    expect(next.classes()).toContain("j3-button--secondary");
    expect(next.text()).toBe("Next");
    expect(next.attributes("disabled")).toBeUndefined();

    const pagesWrap = nav.get(".j3-pagination-pages");
    const pageButtons = pagesWrap.findAll("button.j3-pagination-page");
    expect(pageButtons.map((b) => b.text())).toEqual(["1", "2", "5"]);
    expect(pageButtons.every((b) => b.classes().includes("j3-button") && b.classes().includes("j3-button--tertiary"))).toBe(true);
    expect(pageButtons[0].attributes("aria-label")).toBe("Page 1");
    expect(pageButtons[0].attributes("aria-current")).toBe("page");
    expect(pageButtons[1].attributes("aria-current")).toBeUndefined();
    expect(pageButtons[2].attributes("aria-label")).toBe("Page 5");

    const ellipsis = pagesWrap.findAll(".j3-pagination-ellipsis");
    expect(ellipsis).toHaveLength(1);
    expect(ellipsis[0].text()).toBe("…");
    expect(ellipsis[0].attributes("aria-hidden")).toBe("true");
    wrapper.unmount();
  });

  it("renders At last page (Next 38%) with disabled Next and current page on the final page", () => {
    const wrapper = mount(J3Pagination, { props: { pages: 5, modelValue: 5 } });
    const prev = wrapper.get("button.j3-pagination-prev");
    const next = wrapper.get("button.j3-pagination-next");
    expect(prev.attributes("disabled")).toBeUndefined();
    expect(next.attributes("disabled")).toBeDefined();
    expect(next.attributes("aria-disabled")).toBe("true");

    const pageButtons = wrapper.findAll("button.j3-pagination-page");
    expect(pageButtons.map((b) => b.text())).toEqual(["1", "4", "5"]);
    expect(pageButtons[2].attributes("aria-current")).toBe("page");
    expect(wrapper.findAll(".j3-pagination-ellipsis")).toHaveLength(1);
    wrapper.unmount();
  });

  it.each([
    { pages: 1, current: 1, labels: ["1"], ellipses: 0, prevDisabled: true, nextDisabled: true },
    { pages: 5, current: 2, labels: ["1", "2", "3", "5"], ellipses: 1, prevDisabled: false, nextDisabled: false },
    { pages: 5, current: 3, labels: ["1", "2", "3", "4", "5"], ellipses: 0, prevDisabled: false, nextDisabled: false },
    { pages: 5, current: 4, labels: ["1", "3", "4", "5"], ellipses: 1, prevDisabled: false, nextDisabled: false },
    { pages: 6, current: 2, labels: ["1", "2", "3", "6"], ellipses: 1, prevDisabled: false, nextDisabled: false },
    { pages: 10, current: 5, labels: ["1", "4", "5", "6", "10"], ellipses: 2, prevDisabled: false, nextDisabled: false },
  ])("computes v1.38 page window for page $current of $pages", ({ pages, current, labels, ellipses, prevDisabled, nextDisabled }) => {
    const wrapper = mount(J3Pagination, { props: { pages, modelValue: current } });
    expect(wrapper.findAll("button.j3-pagination-page").map((b) => b.text())).toEqual(labels);
    expect(wrapper.findAll(".j3-pagination-ellipsis")).toHaveLength(ellipses);
    expect(wrapper.get("button.j3-pagination-prev").attributes("disabled") !== undefined).toBe(prevDisabled);
    expect(wrapper.get("button.j3-pagination-next").attributes("disabled") !== undefined).toBe(nextDisabled);
    expect(wrapper.get('button.j3-pagination-page[aria-current="page"]').text()).toBe(String(current));
    wrapper.unmount();
  });

  it("emits update:modelValue on Previous, Next, and page clicks and ignores disabled boundary clicks", async () => {
    const wrapper = mount(J3Pagination, { props: { pages: 5, modelValue: 1 } });
    await wrapper.get("button.j3-pagination-prev").trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();

    await wrapper.get("button.j3-pagination-next").trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([[2]]);

    await wrapper.findAll("button.j3-pagination-page")[2].trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([[2], [5]]);

    await wrapper.setProps({ modelValue: 5 });
    await wrapper.get("button.j3-pagination-next").trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([[2], [5]]);

    await wrapper.get("button.j3-pagination-prev").trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([[2], [5], [4]]);
    wrapper.unmount();
  });

  it("supports explicit more mode (Show more) emitting more only and disabling at last page", async () => {
    const wrapper = mount(J3Pagination, { props: { pages: 5, modelValue: 2, more: true } });
    expect(wrapper.find(".j3-pagination-pages").exists()).toBe(false);
    expect(wrapper.find("button.j3-pagination-prev").exists()).toBe(false);
    const btn = wrapper.get("button.j3-pagination-more");
    expect(btn.classes()).toContain("j3-button");
    expect(btn.text()).toBe("Show more");
    expect(btn.attributes("disabled")).toBeUndefined();

    await btn.trigger("click");
    expect(wrapper.emitted("more")).toEqual([[]]);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();

    await wrapper.setProps({ modelValue: 5 });
    expect(btn.attributes("disabled")).toBeDefined();
    await btn.trigger("click");
    expect(wrapper.emitted("more")).toEqual([[]]);
    wrapper.unmount();
  });

  it("switches to Load more on coarse pointers, emits update:modelValue and more, and cleans up media listener", async () => {
    const pointer = mockPointer(true);
    const wrapper = mount(J3Pagination, { props: { pages: 5, modelValue: 2 } });
    await nextTick();
    const btn = wrapper.get("button.j3-pagination-more");
    expect(btn.text()).toBe("Load more");
    await btn.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([[3]]);
    expect(wrapper.emitted("more")).toEqual([[]]);

    pointer.setCoarse(false);
    await nextTick();
    expect(wrapper.find(".j3-pagination-pages").exists()).toBe(true);
    wrapper.unmount();
    expect(pointer.mql.removeEventListener).toHaveBeenCalledTimes(1);
    pointer.restore();
  });

  it("honours custom aria-label, aria-labelledby, and selectable override", () => {
    const wrapper = mount(J3Pagination, {
      props: { pages: 3, modelValue: 2, selectable: true },
      attrs: { "aria-labelledby": "results-heading", "data-test": "pager" },
    });
    const nav = wrapper.get("nav.j3-pagination");
    expect(nav.attributes("aria-labelledby")).toBe("results-heading");
    expect(nav.attributes("aria-label")).toBeUndefined();
    expect(nav.attributes("data-j3-selectable")).toBe("true");
    expect(nav.attributes("data-test")).toBe("pager");
    wrapper.unmount();
  });

  it("moves back into range when the model lies outside the pages", async () => {
    for (const [modelValue, pages, control, target] of [
      [9, 5, "prev", 5], [-3, 5, "next", 1], [0, 5, "next", 1], [3, 0, "prev", 1],
    ] as const) {
      const wrapper = mount(J3Pagination, { props: { modelValue, pages } });
      await wrapper.get(`button.j3-pagination-${control}`).trigger("click");
      expect(wrapper.emitted("update:modelValue"), `${modelValue} of ${pages}`).toEqual([[target]]);
      wrapper.unmount();
    }
  });

  it.each([[undefined, "false"], [false, "false"], [true, "true"], ["all", "all"]] as const)("passes selectable %s to every button", (selectable, expected) => {
    for (const more of [false, true]) {
      const wrapper = mount(J3Pagination, { props: { pages: 5, modelValue: 2, more, selectable } });
      const values = wrapper.findAll("button").map((b) => b.attributes("data-j3-selectable"));
      expect(values.length).toBeGreaterThan(0);
      expect(new Set(values)).toEqual(new Set([expected]));
      wrapper.unmount();
    }
  });

  it("server-renders and hydrates cleanly without warnings or mismatches", async () => {
    const warnings: string[] = [];
    const App = defineComponent({
      setup() {
        const page = ref(1);
        return () =>
          h(J3Provider, null, () =>
            h(J3Pagination, {
              pages: 5,
              modelValue: page.value,
              "onUpdate:modelValue": (next: number) => {
                page.value = next;
              },
            }),
          );
      },
    });
    const serverApp = createSSRApp(App);
    const html = await renderToString(serverApp);
    expect(html).toContain('class="j3-pagination"');
    expect(html).toContain('aria-label="Pagination"');
    expect(html).toContain('aria-current="page"');

    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    const clientApp = createSSRApp(App);
    clientApp.config.warnHandler = (msg) => warnings.push(msg);
    clientApp.mount(host);
    await nextTick();
    expect(warnings).toEqual([]);

    const nextButton = host.querySelector<HTMLButtonElement>("button.j3-pagination-next")!;
    nextButton.click();
    await nextTick();
    expect(host.querySelector('button[aria-current="page"]')?.textContent).toBe("2");

    clientApp.unmount();
    host.remove();
  });
});
