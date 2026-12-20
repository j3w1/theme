<script setup lang="ts">
import { provide } from "vue";
import { useSelectable } from "../config";
import { buttonGroupKey } from "../primitives/button-row";
import { groupDefaults, type J3ButtonGroupProps } from "../metadata/toggle-button";

export type { J3ButtonGroupProps } from "../metadata/toggle-button";

const props = withDefaults(defineProps<J3ButtonGroupProps>(), groupDefaults);
defineSlots<{ default?(): unknown }>();
const selectable = useSelectable("chrome", () => props.selectable);
provide(buttonGroupKey, true);
</script>

<template>
  <!-- v1.38 layout.js keeps independent Tab stops. J3Button detects this row itself (A18 B1). -->
  <div class="j3-button-group" data-j3-cmp="J3ButtonGroup" role="group" :aria-label="label" :data-j3-selectable="String(selectable)">
    <slot />
  </div>
</template>
