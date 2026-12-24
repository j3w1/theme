import { defineComponent, h, provide, render, shallowRef, type ObjectDirective, type ShallowRef } from "vue";
import J3Tooltip from "./components/J3Tooltip.vue";
import { TOOLTIP_TARGET, type J3TooltipProps } from "./metadata/tooltip";

export type J3TooltipValue = string | Pick<J3TooltipProps, "text" | "shortcut" | "open"> | undefined;

interface Host { node: HTMLElement; value: ShallowRef<J3TooltipValue> }
const hosts = new WeakMap<HTMLElement, Host>();
let count = 0;

/**
 * v-j3-tooltip: J3Tooltip on an element, with no wrapper. The value is the hint, or an object with text, shortcut and
 * open. The hint is drawn from a node after the element that takes no room in the layout.
 */
export const vJ3Tooltip: ObjectDirective<HTMLElement, J3TooltipValue> = {
  mounted(el, binding) {
    const node = el.ownerDocument.createElement("div");
    node.style.position = "absolute";
    el.after(node);
    const value = shallowRef(binding.value);
    const id = `j3-hint-${++count}`;
    const vnode = h(defineComponent(() => {
      provide(TOOLTIP_TARGET, { el, id });
      return () => h(J3Tooltip, typeof value.value === "object" ? value.value : { text: value.value });
    }));
    vnode.appContext = binding.instance?.$.appContext ?? null;
    render(vnode, node);
    hosts.set(el, { node, value });
  },
  updated(el, binding) {
    const host = hosts.get(el);
    if (!host) return;
    host.value.value = binding.value;
    // A move takes only the element; an ID names the hint only within the same tree.
    if (host.node.parentNode !== el.parentNode) el.after(host.node);
  },
  // After the patch: during it Vue may use the node, the element's next sibling, as an insert anchor.
  unmounted(el) {
    const host = hosts.get(el);
    if (!host) return;
    hosts.delete(el);
    render(null, host.node);
    host.node.remove();
  },
};
