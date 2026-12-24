<script lang="ts">
import { computed, defineComponent, h, inject, onMounted, ref, warn, type PropType, type VNodeChild } from "vue";
import J3Icon from "./J3Icon.vue";
import { usePress } from "../primitives/interaction";
import { buttonGroupKey, useButtonRow } from "../primitives/button-row";
import { useJ3Config, type J3Selectable } from "../config";
import type { J3ButtonProps, J3ButtonVariant } from "../metadata/button";

export type { J3ButtonProps, J3ButtonVariant } from "../metadata/button";

// v1.38's busy arc (ui.js J3Button): a quarter-open circle drawn in a 12-unit box.
const ARC = "M6 1.5A4.5 4.5 0 1 1 1.5 6";

// Omit absent parts without leaving v-if comments in server-rendered markup.
export default /* @__PURE__ */ defineComponent({
  name: "J3Button",
  // Literals, not buttonDefaults.x: a bundler keeps those reads, and the object, in imports that never use J3Button.
  // tests/metadata.test.ts checks that they equal the metadata defaults.
  props: {
    variant: { type: String as PropType<J3ButtonVariant>, default: "secondary" },
    type: { type: String as PropType<NonNullable<J3ButtonProps["type"]>>, default: "button" },
    disabled: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    icon: { type: String, default: undefined },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: { click: (event: MouseEvent) => event instanceof Event },
  methods: {
    /** Focuses the native button (v1.38's exposed focus()). */
    focus(): void {
      (this.$el as HTMLButtonElement | null)?.focus();
    },
  },
  setup(props, { slots, emit, attrs }) {
    const button = ref<HTMLButtonElement | null>(null);
    usePress(button);
    const inRow = useButtonRow(button);
    const grouped = inject(buttonGroupKey, false);
    const config = useJ3Config();
    const selectable = computed<J3Selectable>(() => props.selectable ?? config.value.selectable);
    const busy = computed(() => props.loading && !props.disabled);
    // An icon-only button has no text to name it; development builds say so, as J3Popover does for its trigger.
    onMounted(() => {
      const named = ["aria-label", "ariaLabel", "aria-labelledby", "ariaLabelledby", "title"].some(key => attrs[key] != null && attrs[key] !== "");
      if (!slots.default && !named) warn("J3Button: an icon-only button needs an accessible name. Set aria-label, aria-labelledby or title, or pass a label in the default slot.");
    });

    function onClick(event: MouseEvent): void {
      // A busy button keeps its focus but never acts; a busy submit button does not submit its form.
      if (props.disabled || props.loading) {
        event.preventDefault();
        return;
      }
      emit("click", event);
    }

    return () => {
      const iconOnly = !slots.default;
      const icon: VNodeChild = slots.icon?.()
        ?? (props.icon ? h(J3Icon, { name: props.icon, size: iconOnly ? (props.variant === "primary" ? 20 : 18) : 16 }) : null);
      const children = [
        // v1.38 centres the icon and slot as one label, separate from the busy arc and any joined-row divider.
        // In a joined row the text gets its own box, so it paints the ellipsis and wraps on focus while
        // the icon, of any renderer, stays a centred flex item with its gap (#430 reviews a3, a4).
        h("span", { class: "j3-button-label" }, [
          icon,
          grouped && slots.default ? h("span", { class: "j3-button-text" }, slots.default()) : slots.default?.(),
        ].filter(child => child != null)),
        busy.value ? h("svg", { class: "j3-button-arc", viewBox: "0 0 12 12", "aria-hidden": "true", focusable: "false" },
          h("path", { d: ARC, fill: "none", stroke: "currentColor", "stroke-width": 1.5, "stroke-linecap": "round" })) : null,
      ].filter(child => child != null);
      return h("button", {
        ref: button,
        type: props.type,
        disabled: props.disabled,
        class: ["j3-button", `j3-button--${props.variant}`, { "j3-button--icon-only": iconOnly, "j3-button--busy": busy.value }],
        "data-j3-selectable": String(selectable.value),
        "data-j3-in-row": inRow.value ? "" : undefined,
        "aria-disabled": props.disabled || props.loading ? "true" : undefined,
        "aria-busy": busy.value ? "true" : undefined,
        onClick,
      }, children);
    };
  },
});
</script>
