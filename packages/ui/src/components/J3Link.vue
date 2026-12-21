<script lang="ts">
import { defineComponent, h, type PropType } from "vue";
import { useSelectable, type J3Selectable } from "../config";
import { externalLinkArrow } from "../primitives/external-link";
import { routeLink, type J3RouteLocation } from "../primitives/route-link";

export type { J3LinkProps, J3RouteLocation } from "../metadata/link";

// v1.38's J3Link (layout.js): the label sits in an ink span that carries the hairline underline, so the underline
// stops at the text; an external link ends in a ↗ mark (hidden from assistive technology) and a hidden
// "(opens in a new tab)". A refused destination renders the label as plain text. A render function, so the server
// markup has no comments for unset parts.
export default /* @__PURE__ */ defineComponent({
  name: "J3Link",
  props: {
    href: { type: String, default: undefined },
    to: { type: [String, Object] as PropType<J3RouteLocation>, default: undefined },
    label: { type: String, default: undefined },
    external: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: { click: (event: MouseEvent) => event instanceof Event },
  setup(props, { slots, emit, attrs }) {
    const selectable = useSelectable("content", () => props.selectable);

    return () => {
      // href wins over to; with $router on the app, to resolves through it and a plain left click calls router.push
      // (route-link.ts, shared with J3Breadcrumbs). Read in the render, where the instance's router is in reach.
      const link = routeLink(props.to, props.href);
      const text = slots.default?.() ?? props.label ?? "";
      const flag = String(selectable.value);
      if (!link && !props.disabled) return h("span", { class: "j3-link j3-link--plain", "data-j3-selectable": flag }, text);
      // Fallthrough attributes override the generated anchor attributes.
      const target = String(attrs.target ?? (props.external ? "_blank" : link?.target) ?? "").toLowerCase();
      const external = !!link && target === "_blank";
      const native = (target !== "" && target !== "_self") || attrs.download != null
        || String(attrs.rel ?? "").toLowerCase().split(/\s+/).includes("external");
      function onClick(event: MouseEvent): void {
        if (props.disabled) {
          event.preventDefault();
          return;
        }
        emit("click", event);
        if (!native) link?.onClick?.(event);
      }
      const children = [
        h("span", { class: "j3-link-label" }, [h("span", { class: "j3-link-ink" }, text)]),
        external ? externalLinkArrow("j3-link-out") : null,
        external ? h("span", { class: "j3-link-sr" }, " (opens in a new tab)") : null,
      ].filter(child => child != null);
      // A disabled link keeps its place and look but has no destination, so it takes no focus and does nothing.
      return h("a", {
        class: ["j3-link", { "j3-link--external": external, "j3-link--disabled": props.disabled }],
        "data-j3-selectable": flag,
        href: props.disabled ? undefined : link?.href,
        role: props.disabled ? "link" : undefined,
        "aria-disabled": props.disabled ? "true" : undefined,
        target: external && !props.disabled ? "_blank" : undefined,
        rel: external && !props.disabled ? "noopener noreferrer" : undefined,
        onClick,
      }, children);
    };
  },
});
</script>
