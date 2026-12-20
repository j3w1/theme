<script lang="ts">
import { computed, defineComponent, h, onMounted, type PropType } from "vue";
import { useSelectable, type J3Selectable } from "../config";
import { linkDefaults } from "../metadata/link";
import { trackScreenPixel } from "../primitives/screen-pixel";
import { isExternal, safeUrl } from "../primitives/url";

export type { J3LinkProps } from "../metadata/link";

// v1.38's J3Link (layout.js): the label sits in an ink span that carries the hairline underline, so the underline
// stops at the text; an external link ends in a ↗ mark (hidden from assistive technology) and a hidden
// "(opens in a new tab)". A refused destination renders the label as plain text. A render function, so the server
// markup has no comments for unset parts.
export default /* @__PURE__ */ defineComponent({
  name: "J3Link",
  props: {
    href: { type: String, default: linkDefaults.href },
    label: { type: String, default: linkDefaults.label },
    external: { type: Boolean, default: linkDefaults.external },
    disabled: { type: Boolean, default: linkDefaults.disabled },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: linkDefaults.selectable },
  },
  emits: { click: (event: MouseEvent) => event instanceof Event },
  setup(props, { slots, emit }) {
    const selectable = useSelectable("content", () => props.selectable);
    const href = computed(() => safeUrl(props.href));
    // The underline is one screen pixel at every pixel ratio (spec link.text, v1.38 --hair).
    onMounted(trackScreenPixel);

    function onClick(event: MouseEvent): void {
      if (props.disabled) {
        event.preventDefault();
        return;
      }
      emit("click", event);
    }

    return () => {
      const text = slots.default?.() ?? props.label ?? "";
      const flag = String(selectable.value);
      if (!href.value && !props.disabled) return h("span", { class: "j3-link j3-link--plain", "data-j3-selectable": flag }, text);
      const external = !!href.value && (props.external || isExternal(href.value));
      const children = [
        h("span", { class: "j3-link-label" }, [h("span", { class: "j3-link-ink" }, text)]),
        external ? h("span", { class: "j3-link-out", "aria-hidden": "true" }) : null,
        external ? h("span", { class: "j3-link-sr" }, " (opens in a new tab)") : null,
      ].filter(child => child != null);
      // A disabled link keeps its place and look but has no destination, so it takes no focus and does nothing.
      return h("a", {
        class: ["j3-link", { "j3-link--external": external, "j3-link--disabled": props.disabled }],
        "data-j3-selectable": flag,
        href: props.disabled ? undefined : href.value,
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
