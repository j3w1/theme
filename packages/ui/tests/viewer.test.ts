import { mount } from "@vue/test-utils";
import { defineComponent, h, KeepAlive, nextTick, ref } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import { pushOverlayLayer } from "../src/primitives/interaction";
import { useViewerFullscreen } from "../src/primitives/viewer";

const Viewer = defineComponent({
  setup() {
    const full = ref(false);
    const root = ref<HTMLElement | null>(null);
    useViewerFullscreen(full, root, () => { full.value = false; });
    return () => h("section", { ref: root, "data-full": String(full.value) }, [
      h("button", { class: "first", onClick: () => { full.value = !full.value; } }, "Full screen"),
      h("button", { class: "last" }, "Last"),
    ]);
  },
});

const press = (key: string, shiftKey = false) => {
  const event = new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true });
  (document.activeElement ?? document.body).dispatchEvent(event);
  return event;
};

async function open() {
  const wrapper = mount(Viewer, { attachTo: document.body });
  const first = wrapper.get<HTMLElement>(".first");
  first.element.focus();
  await first.trigger("click");
  await nextTick();
  return { wrapper, first: first.element, last: wrapper.get<HTMLElement>(".last").element };
}

afterEach(() => { document.body.innerHTML = ""; });

describe("useViewerFullscreen", () => {
  it("keeps Tab inside, locks page scroll, and returns focus to the opener on Escape", async () => {
    const { wrapper, first, last } = await open();
    expect(document.activeElement).toBe(wrapper.element);
    expect(document.documentElement.style.getPropertyValue("overflow")).toBe("hidden");
    last.focus();
    expect(press("Tab").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
    expect(press("Tab", true).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(last);
    expect(press("Escape").defaultPrevented).toBe(true);
    await nextTick();
    expect(wrapper.attributes("data-full")).toBe("false");
    expect(document.activeElement).toBe(first);
    expect(document.documentElement.style.getPropertyValue("overflow")).toBe("");
    wrapper.unmount();
  });

  it("leaves full screen when its KeepAlive page is hidden, so the next page scrolls and tabs", async () => {
    const Pages = defineComponent({ props: { show: Boolean }, setup: (p) => () => h("main", [
      h(KeepAlive, null, { default: () => (p.show ? h(Viewer) : null) }), h("button", { class: "next" }, "Next page")]) });
    const wrapper = mount(Pages, { attachTo: document.body, props: { show: true } });
    await wrapper.get(".first").trigger("click");
    await nextTick();
    expect(document.documentElement.style.getPropertyValue("overflow")).toBe("hidden");
    await wrapper.setProps({ show: false });
    await nextTick();
    expect(document.documentElement.style.getPropertyValue("overflow")).toBe("");
    wrapper.get<HTMLElement>(".next").element.focus();
    expect(press("Tab").defaultPrevented).toBe(false);
    await wrapper.setProps({ show: true });
    expect(wrapper.get("section").attributes("data-full")).toBe("false");
    wrapper.unmount();
  });

  it("leaves Escape to a layer above it and releases the page when unmounted open", async () => {
    const { wrapper } = await open();
    const above = pushOverlayLayer(ref(document.body.appendChild(document.createElement("div"))), undefined, true);
    expect(press("Escape").defaultPrevented).toBe(false);
    expect(wrapper.attributes("data-full")).toBe("true");
    above.remove();
    wrapper.unmount();
    expect(document.documentElement.style.getPropertyValue("overflow")).toBe("");
    expect(press("Escape").defaultPrevented).toBe(false);
  });
});
