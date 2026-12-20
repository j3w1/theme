<script setup lang="ts">
import {
  rowDefaults,
  type J3ListRowEvents,
  type J3ListRowProps,
  type J3ListRowSlots,
} from "../metadata/lists";
import { useHasActivateListener } from "../primitives/row";
import RowCore from "./RowCore.vue";

export type { J3ListRowEvents, J3ListRowProps, J3ListRowSlots } from "../metadata/lists";

const props = withDefaults(defineProps<J3ListRowProps>(), rowDefaults);
const emit = defineEmits<J3ListRowEvents>();
defineSlots<J3ListRowSlots>();

const hasActivate = useHasActivateListener();
</script>

<template>
  <RowCore
    v-bind="props"
    kind="list"
    :has-activate="hasActivate"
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
