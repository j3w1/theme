<script setup lang="ts">
import { computed, onDeactivated, onMounted, ref, useSlots, useTemplateRef, warn, watch } from "vue";
import { useSelectable } from "../config";
import { usePopup } from "../primitives/popup";
import J3Button from "./J3Button.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import { popoverDefaults, type J3PopoverEvents, type J3PopoverProps, type J3PopoverSlots } from "../metadata/popover";

export type { J3PopoverProps } from "../metadata/popover";

const props = withDefaults(defineProps<J3PopoverProps>(), popoverDefaults);
const emit = defineEmits<J3PopoverEvents>();
defineSlots<J3PopoverSlots>();
const selectable = useSelectable("content", () => props.selectable);
const trigger = useTemplateRef<HTMLElement>("trigger");
const panel = useTemplateRef<HTMLElement>("panel");

// Unset open leaves the state here; a bound open (v-model:open) owns it.
const own = ref(false);
const isOpen = computed(() => !props.disabled && (props.open ?? own.value));
function set(value: boolean) {
  if (value === isOpen.value || (value && props.disabled)) return;
  own.value = value;
  emit("update:open", value);
}
const { id, refocus } = usePopup(isOpen, trigger, panel, () => set(false));
// Disabling closes it for good: an uncontrolled popover stays closed when re-enabled, and a bound open hears
// that it closed.
watch(() => props.disabled, (disabled, was) => {
  if (!disabled || was || !(props.open ?? own.value)) return;
  own.value = false;
  emit("update:open", false);
});
// A kept-alive popover leaves the top layer when its page is hidden, so it closes rather than come back
// half open.
onDeactivated(() => set(false));
const slots = useSlots();
onMounted(() => {
  if (!slots.trigger && !props.label) warn("J3Popover: the default trigger needs a label to have an accessible name. Set label, or pass a trigger slot.");
});
const toggle = () => set(!isOpen.value);
// The panel's own close returns focus to the trigger, as Escape does (on a coarse pointer, not to an input, which
// would raise the on-screen keyboard); an outside press leaves focus where it went.
function close() {
  set(false);
  refocus();
}

// Vue's DOM types predate the popover attribute.
const manual: Record<string, string> = { popover: "manual" };
// The sheet's scrim, which usePopup finds by its marker and shows just under the panel.
const scrim: Record<string, string> = { ...manual, "data-j3-scrim": "" };
</script>

<template>
  <div class="j3-popover" data-j3-cmp="J3Popover">
    <div ref="trigger" class="j3-popover-trigger">
      <slot name="trigger" :toggle="toggle" :open="isOpen">
        <J3Button :disabled="disabled" :aria-expanded="String(isOpen)" :aria-controls="id" @click="toggle">
          {{ label }}<svg class="j3-popover-chevron" width="8" height="5" viewBox="0 0 8 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M.75 .75 4 4.25 7.25 .75" /></svg>
        </J3Button>
      </slot>
    </div>
    <Transition name="j3-popover">
      <div
        v-if="isOpen"
        :id="id"
        ref="panel"
        v-bind="manual"
        class="j3-popover-panel"
        role="group"
        :aria-label="label"
        tabindex="-1"
        :data-j3-selectable="String(selectable)"
      >
        <J3ScrollArea :label="label || 'Details'"><slot :close="close" /></J3ScrollArea>
        <div v-bind="scrim" class="j3-popover-scrim" aria-hidden="true" />
      </div>
    </Transition>
  </div>
</template>
