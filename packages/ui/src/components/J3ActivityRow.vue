<script setup lang="ts">
import { getCurrentInstance } from "vue";
import {
  rowDefaults,
  type J3ActivityRowEvents,
  type J3ActivityRowProps,
  type J3ActivityRowSlots,
} from "../metadata/lists";
import RowCore from "./RowCore.vue";

export type { J3ActivityRowEvents, J3ActivityRowProps, J3ActivityRowSlots } from "../metadata/lists";

const props = withDefaults(defineProps<J3ActivityRowProps>(), rowDefaults);
const emit = defineEmits<J3ActivityRowEvents>();
defineSlots<J3ActivityRowSlots>();

const instance = getCurrentInstance();
function hasActivate(): boolean {
  const handler = instance?.vnode.props?.onActivate;
  return Array.isArray(handler) ? handler.length > 0 : typeof handler === "function";
}
</script>

<template>
  <RowCore
    v-bind="props"
    kind="activity"
    :has-activate="hasActivate()"
    @activate="emit('activate', $event)"
    @select="emit('select')"
  >
    <template v-if="$slots.leading" #leading><slot name="leading" /></template>
    <template v-if="$slots.default" #default><slot /></template>
    <template v-if="$slots.meta" #meta><slot name="meta" /></template>
    <template v-if="$slots.trailing" #trailing><slot name="trailing" /></template>
    <template v-if="$slots.actions" #actions><slot name="actions" /></template>
  </RowCore>
</template>
