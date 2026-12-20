<script lang="ts">
import { defineComponent, h, onMounted, warn, type PropType } from "vue";
import J3Button from "./J3Button.vue";
import type { J3Selectable } from "../config";
import { iconButtonDefaults, type J3IconButtonProps } from "../metadata/icon-button";
import type { J3ButtonVariant } from "../metadata/button";

export type { J3IconButtonProps } from "../metadata/icon-button";

// v1.38's J3IconButton (actions.js): a J3Button with no label, named by aria-label. Its levels, icon sizes, busy arc,
// disabled look, focus ring and row look are J3Button's own; only the aria-pressed lift is drawn here.
// A render function, as J3Button's, so the server markup has no comments for unset parts.
export default /* @__PURE__ */ defineComponent({
  name: "J3IconButton",
  props: {
    label: { type: String, required: true },
    icon: { type: String, default: iconButtonDefaults.icon },
    variant: { type: String as PropType<J3ButtonVariant>, default: iconButtonDefaults.variant },
    type: { type: String as PropType<NonNullable<J3IconButtonProps["type"]>>, default: iconButtonDefaults.type },
    disabled: { type: Boolean, default: iconButtonDefaults.disabled },
    loading: { type: Boolean, default: iconButtonDefaults.loading },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: iconButtonDefaults.selectable },
  },
  emits: { click: (event: MouseEvent) => event instanceof Event },
  methods: {
    /** Focuses the native button. */
    focus(): void {
      (this.$el as HTMLButtonElement | null)?.focus();
    },
  },
  setup(props, { slots, emit, attrs }) {
    onMounted(() => {
      if (!props.label?.trim() && !attrs["aria-labelledby"]) {
        warn("J3IconButton: an icon-only button needs a label for its accessible name. Set label, or aria-labelledby.");
      }
    });
    return () => h(J3Button, {
      class: "j3-icon-button",
      variant: props.variant,
      type: props.type,
      disabled: props.disabled,
      loading: props.loading,
      icon: props.icon,
      selectable: props.selectable,
      "aria-label": props.label || undefined,
      onClick: (event: MouseEvent) => emit("click", event),
    }, slots.icon ? { icon: slots.icon } : undefined);
  },
});
</script>
