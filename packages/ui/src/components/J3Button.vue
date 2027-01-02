<script lang="ts">
import { defineComponent, h, inject, onBeforeUnmount, onMounted, ref, warn, watch, type PropType, type VNodeChild } from "vue";
import J3Icon from "./J3Icon.vue";
import { usePress } from "../primitives/interaction";
import { buttonGroupKey, useButtonRow } from "../primitives/button-row";
import { useSelectable, type J3Selectable } from "../config";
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
    loadingDelay: { type: Number, default: 0 },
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
    const selectable = useSelectable("chrome", () => props.selectable);
    const showArc = ref(false);
    let delayTimer: ReturnType<typeof setTimeout> | undefined;
    watch(
      [() => props.loading, () => props.loadingDelay],
      ([isLoading, rawDelay]) => {
        clearTimeout(delayTimer);
        delayTimer = undefined;
        if (!isLoading) {
          showArc.value = false;
          return;
        }
        const delay = Number.isFinite(rawDelay) ? Math.max(0, rawDelay) : 0;
        if (delay === 0) {
          showArc.value = true;
        } else {
          showArc.value = false;
          if (typeof window !== "undefined") {
            delayTimer = setTimeout(() => {
              delayTimer = undefined;
              if (props.loading) showArc.value = true;
            }, delay);
          }
        }
      },
      { immediate: true, flush: "sync" },
    );
    onBeforeUnmount(() => { clearTimeout(delayTimer); });
    // An app's own aria-disabled looks and acts as disabled but keeps the button focusable. Read in the render and in the
    // click, as attrs is not reactive.
    const ariaDisabled = () => String(attrs["aria-disabled"] ?? attrs.ariaDisabled) === "true";
    // An icon-only button has no text to name it; development builds say so, as J3Popover does for its trigger.
    onMounted(() => {
      const named = ["aria-label", "ariaLabel", "aria-labelledby", "ariaLabelledby", "title"].some(key => attrs[key] != null && attrs[key] !== "");
      if (!slots.default && !named) warn("J3Button: an icon-only button needs an accessible name. Set aria-label, aria-labelledby or title, or pass a label in the default slot.");
    });

    function onClick(event: MouseEvent): void {
      // A busy button keeps its focus but never acts; a busy submit button does not submit its form.
      if (props.disabled || props.loading || ariaDisabled()) {
        event.preventDefault();
        return;
      }
      emit("click", event);
    }

    return () => {
      const iconOnly = !slots.default;
      const off = ariaDisabled();
      const busy = props.loading && !props.disabled && !off;
      const busyVisual = busy && showArc.value;
      const icon: VNodeChild = slots.icon?.()
        ?? (props.icon ? h(J3Icon, { name: props.icon, size: iconOnly ? (props.variant === "primary" ? 20 : 18) : 16 }) : null);
      const children = [
        // v1.38 centres the icon and slot as one label, separate from the busy arc and any joined-row divider.
        // In a joined row the text gets its own box, so it paints the ellipsis and wraps on focus while
        // the icon, of any renderer, stays a centred flex item with its gap (#430 reviews a3, a4).
        h("span", { class: "j3-button-label" }, [
          slots.mark?.(),
          icon,
          grouped && slots.default ? h("span", { class: "j3-button-text" }, slots.default()) : slots.default?.(),
        ].filter(child => child != null)),
        busyVisual ? h("svg", { class: "j3-button-arc", viewBox: "0 0 12 12", "aria-hidden": "true", focusable: "false" },
          h("path", { d: ARC, fill: "none", stroke: "currentColor", "stroke-width": 1.5, "stroke-linecap": "round" })) : null,
      ].filter(child => child != null);
      return h("button", {
        ref: button,
        type: props.type,
        disabled: props.disabled,
        class: ["j3-button", `j3-button--${props.variant}`, { "j3-button--icon-only": iconOnly, "j3-button--busy": busyVisual, "j3-button--disabled": off }],
        "data-j3-selectable": String(selectable.value),
        "data-j3-in-row": inRow.value ? "" : undefined,
        "aria-disabled": props.disabled || props.loading || off ? "true" : undefined,
        "aria-busy": busy ? "true" : undefined,
        onClick,
      }, children);
    };
  },
});
</script>
