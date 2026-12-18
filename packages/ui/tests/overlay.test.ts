import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref, Teleport, useTemplateRef } from "vue";
import { expect, it, vi } from "vitest";
import { useOverlay } from "../src/primitives/interaction";

it("removes listeners when an open overlay unmounts", () => {
  const close = vi.fn();
  const popup = mount(defineComponent({
    setup() {
      useOverlay(ref(true), ref(null), useTemplateRef("panel"), close);
      return () => h("div", { ref: "panel" });
    },
  }), { attachTo: document.body });
  popup.unmount();
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  expect(close).not.toHaveBeenCalled();
});

const NestedPopup = defineComponent({
  setup(_, { slots }) {
    const open = ref(true);
    useOverlay(open, useTemplateRef("trigger"), useTemplateRef("panel"), () => { open.value = false; });
    return () => h("div", [
      h("button", { ref: "trigger" }),
      open.value && h("aside", { ref: "panel" }, slots.default?.() ?? [h("input")]),
    ]);
  },
});

function escapeInside(input: HTMLElement) {
  input.focus();
  input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true, cancelable: true }));
  return nextTick();
}

it("dismisses an initially open child before its parent", async () => {
  const wrapper = mount(NestedPopup, { attachTo: document.body, slots: { default: () => h(NestedPopup) } });
  try {
    await escapeInside(wrapper.get("input").element);
    expect(wrapper.findAll("aside")).toHaveLength(1);
    expect(document.activeElement).toBe(wrapper.get("aside button").element);
  } finally {
    wrapper.unmount();
  }
});

it("returns focus within a shadow root", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const shadow = host.attachShadow({ mode: "open" });
  const wrapper = mount(NestedPopup, { attachTo: shadow.appendChild(document.createElement("div")) });
  try {
    await escapeInside(wrapper.get("input").element);
    expect(wrapper.find("aside").exists()).toBe(false);
    expect(shadow.activeElement).toBe(wrapper.get("button").element);
  } finally {
    wrapper.unmount();
    host.remove();
  }
});

it("keeps a Vue descendant outside the newer panel independent", async () => {
  const open = ref(false);
  const wrapper = mount(defineComponent({
    setup() {
      useOverlay(open, useTemplateRef("trigger"), useTemplateRef("panel"), () => { open.value = false; });
      return () => h("div", [
        h(NestedPopup),
        h("button", { ref: "trigger" }),
        open.value && h("aside", { ref: "panel" }, [h("input", { name: "newer" })]),
      ]);
    },
  }), { attachTo: document.body });
  try {
    open.value = true;
    await nextTick();
    await escapeInside(wrapper.get<HTMLInputElement>('input[name="newer"]').element);
    expect(open.value).toBe(false);
    expect(wrapper.find("aside input").exists()).toBe(true);
  } finally {
    wrapper.unmount();
  }
});

function mountShadowPopup(mode: ShadowRootMode) {
  const host = document.createElement("div");
  const root = host.attachShadow({ mode });
  const wrapper = mount(NestedPopup, {
    attachTo: document.body,
    slots: {
      default: () => [
        h("div", { onVnodeBeforeMount: node => node.el!.appendChild(host) }),
        h(Teleport, { to: root }, [h(NestedPopup)]),
      ],
    },
  });
  return { host, root, wrapper };
}

it.each(["open", "closed"] as const)("dismisses the initially open child first when its shadow root is %s", async mode => {
  const { host, root, wrapper } = mountShadowPopup(mode);
  try {
    expect(wrapper.get("aside").element.contains(host)).toBe(true);
    const input = root.querySelector("input")!;
    expect(input.isConnected).toBe(true);
    await escapeInside(input);
    expect(wrapper.find("aside").exists()).toBe(true);
    expect(root.querySelector("aside")).toBeNull();
    expect(root.activeElement).toBe(root.querySelector("button"));
  } finally {
    wrapper.unmount();
  }
});

it.each(["open", "closed"] as const)("restores focus for a slotted input in a shadow panel with mode %s", async mode => {
  const host = document.body.appendChild(document.createElement("div"));
  const root = host.attachShadow({ mode });
  const input = host.appendChild(document.createElement("input"));
  const popup = mount(NestedPopup, {
    attachTo: root.appendChild(document.createElement("div")),
    slots: { default: () => h("slot") },
  });
  try {
    expect(root.querySelector("slot")!.assignedElements()).toContain(input);
    await escapeInside(input);
    expect(popup.find("aside").exists()).toBe(false);
    expect(root.activeElement).toBe(popup.get("button").element);
  } finally {
    popup.unmount();
    host.remove();
  }
});

it("does not steal outside focus or dismiss for consumed or composing Escape", async () => {
  const other = document.body.appendChild(document.createElement("button"));
  const popup = mount(NestedPopup, { attachTo: document.body });
  try {
    other.focus();
    const dispatch = (event: KeyboardEvent) => other.dispatchEvent(event);
    const consumed = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    consumed.preventDefault();
    dispatch(consumed);
    dispatch(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, isComposing: true }));
    dispatch(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    await nextTick();
    expect(popup.find("aside").exists()).toBe(true);
    await escapeInside(other);
    expect(popup.find("aside").exists()).toBe(false);
    expect(document.activeElement).toBe(other);
  } finally {
    popup.unmount();
    other.remove();
  }
});

it("orders a teleported panel by its trigger inside the parent", async () => {
  const destination = document.body.appendChild(document.createElement("div"));
  const Child = defineComponent({
    setup() {
      const open = ref(true);
      useOverlay(open, useTemplateRef("trigger"), useTemplateRef("panel"), () => { open.value = false; });
      return () => [
        h("button", { ref: "trigger" }),
        h(Teleport, { to: destination }, open.value ? [h("aside", { ref: "panel" }, [h("input")])] : []),
      ];
    },
  });
  const popup = mount(NestedPopup, { attachTo: document.body, slots: { default: () => h(Child) } });
  try {
    await escapeInside(destination.querySelector("input")!);
    expect(destination.querySelector("aside")).toBeNull();
    expect(popup.find("aside").exists()).toBe(true);
    expect(document.activeElement).toBe(popup.get("aside button").element);
  } finally {
    popup.unmount();
    destination.remove();
  }
});

it("keeps the closed-root child open for a retargeted press and dismisses it outside", async () => {
  const { host, root, wrapper } = mountShadowPopup("closed");
  try {
    const input = root.querySelector("input")!;
    const press = new PointerEvent("pointerdown", { bubbles: true, composed: true });
    // Happy DOM exposes closed internals. Supply the path a document listener sees.
    const path = press.composedPath.bind(press);
    vi.spyOn(press, "composedPath").mockImplementation(() => {
      const nodes = path();
      return nodes.slice(nodes.indexOf(host));
    });
    input.dispatchEvent(press);
    await nextTick();
    expect(root.querySelector("input")).toBe(input);
    await wrapper.get("aside").trigger("pointerdown");
    expect(root.querySelector("aside")).toBeNull();
    expect(wrapper.find("aside").exists()).toBe(true);
  } finally {
    wrapper.unmount();
  }
});

it("keeps panel and trigger presses inside and dismisses only the top layer outside", async () => {
  const first = mount(NestedPopup, { attachTo: document.body });
  const second = mount(NestedPopup, { attachTo: document.body });
  try {
    await second.get("button").trigger("pointerdown");
    await second.get("input").trigger("pointerdown");
    expect(second.find("aside").exists()).toBe(true);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await nextTick();
    expect(second.find("aside").exists()).toBe(false);
    expect(first.find("aside").exists()).toBe(true);
  } finally {
    second.unmount();
    first.unmount();
  }
});
