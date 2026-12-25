<script setup lang="ts">
import { inject, type ObjectDirective } from "vue";
import J3Button from "./J3Button.vue";
import { useSelectable } from "../config";
import { buttonGroupKey } from "../primitives/button-row";
import { toggleDefaults, type J3ToggleButtonProps, type J3ToggleButtonEvents } from "../metadata/toggle-button";

export type { J3ToggleButtonProps } from "../metadata/toggle-button";

const props = withDefaults(defineProps<J3ToggleButtonProps>(), toggleDefaults);
const emit = defineEmits<J3ToggleButtonEvents>();
defineSlots<{ default?(): unknown }>();
const selectable = useSelectable("chrome", () => props.selectable);
const grouped = inject(buttonGroupKey, false);

// Measure the slot's actual text without mounting its contents twice. Plain labels also reserve space during SSR.
function reserve(el: HTMLElement) {
  const text = el.textContent ?? "";
  if (el.dataset.text !== text) el.dataset.text = text;
}
// A component in the slot can change its own text without this toggle updating, so watch slotted text. A plain label
// (the directive's value) only changes with an update and needs no observer.
const observers = new WeakMap<HTMLElement, MutationObserver>();
function watchText(el: HTMLElement, label: string | undefined) {
  reserve(el);
  if (label != null) {
    observers.get(el)?.disconnect();
    observers.delete(el);
  } else if (!observers.has(el)) {
    const observer = new MutationObserver(() => reserve(el));
    observer.observe(el, { characterData: true, childList: true, subtree: true });
    observers.set(el, observer);
  }
}
const vReserve: ObjectDirective<HTMLElement, string | undefined> = {
  mounted: (el, { value }) => watchText(el, value),
  updated: (el, { value }) => watchText(el, value),
  beforeUnmount: el => observers.get(el)?.disconnect(),
  getSSRProps: ({ value }) => value == null ? {} : { "data-text": value },
};

// v1.38 actions.js delegates disabled and busy suppression to J3Button.
function toggle(event: MouseEvent) {
  emit("update:modelValue", !props.modelValue);
  emit("click", event);
}
</script>

<template>
  <J3Button
    class="j3-toggle-button" data-j3-cmp="J3ToggleButton"
    :variant="variant" :disabled="disabled" :loading="loading" :icon="icon"
    :selectable="selectable" :aria-pressed="modelValue" @click="toggle"
  >
    <template v-if="$slots.default || label != null" #default>
      <span v-if="grouped" v-reserve="$slots.default ? undefined : label" class="j3-toggle-label"><slot>{{ label }}</slot></span>
      <slot v-else>{{ label }}</slot>
    </template>
  </J3Button>
</template>
