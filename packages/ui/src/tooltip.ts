import { defineComponent, h, provide, render, shallowRef, type ObjectDirective, type ShallowRef } from "vue";
import J3Tooltip from "./components/J3Tooltip.vue";
import { TOOLTIP_TARGET, type J3TooltipProps } from "./metadata/tooltip";

export type J3TooltipValue = string | Pick<J3TooltipProps, "text" | "shortcut" | "open"> | undefined;

interface Host { node: HTMLElement; value: ShallowRef<J3TooltipValue> }
const hosts = new WeakMap<HTMLElement, Host>();
let count = 0;

/** Where the hint's node goes: the provider for its reduced motion, else the dialog, shadow root or page. */
function homeOf(el: HTMLElement): Node {
  const root = el.getRootNode();
  return el.closest(".j3-provider, dialog") ?? ("host" in root ? root : el.ownerDocument.body);
}

/**
 * v-j3-tooltip: J3Tooltip on an element, with no wrapper. The value is the hint, or an object with text, shortcut and
 * open. The hint's node goes at the end of the enclosing provider, dialog or page, so no selector on the element's own
 * siblings sees it, and it takes no room there.
 */
export const vJ3Tooltip: ObjectDirective<HTMLElement, J3TooltipValue> = {
  mounted(el, binding) {
    // A component whose root already has a hint: the outer value wins, and one hint shows.
    const known = hosts.get(el);
    if (known) {
      known.value.value = binding.value;
      return;
    }
    const node = el.ownerDocument.createElement("div");
    Object.assign(node.style, { position: "fixed", top: "0", left: "0" });
    homeOf(el).appendChild(node);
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
    const home = homeOf(el);
    if (el.isConnected && host.node.parentNode !== home) home.appendChild(host.node);
  },
  unmounted(el) {
    const host = hosts.get(el);
    if (!host) return;
    hosts.delete(el);
    render(null, host.node);
    host.node.remove();
  },
};
