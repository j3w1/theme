<script setup lang="ts">
import { computed, useAttrs, useSlots, useTemplateRef } from "vue";
import {
  drawerDefaults,
  type J3DrawerEvents,
  type J3DrawerMethods,
  type J3DrawerProps,
  type J3DrawerSlots,
} from "../metadata/drawer";
import J3Dialog from "./J3Dialog.vue";

export type {
  J3DrawerEvents,
  J3DrawerMethods,
  J3DrawerProps,
  J3DrawerSide,
  J3DrawerSlots,
} from "../metadata/drawer";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<J3DrawerProps>(), drawerDefaults);
const emit = defineEmits<J3DrawerEvents>();
defineSlots<J3DrawerSlots>();

const attrs = useAttrs();
const slots = useSlots();
const dialog = useTemplateRef<InstanceType<typeof J3Dialog>>("dialog");

const resolvedTitle = computed(() => props.title || "Details");
const resolvedSide = computed(() => (props.side === "left" ? "left" : "right"));
const forwardedAttrs = computed(() => {
  const { class: _cls, ...rest } = attrs;
  return {
    ...rest,
    "data-j3-cmp": "J3Drawer",
    "data-j3-side": resolvedSide.value,
  };
});

function openDrawer(): void {
  dialog.value?.open();
}

function closeDrawer(): void {
  dialog.value?.close();
}

defineExpose<J3DrawerMethods>({ open: openDrawer, close: closeDrawer });
</script>

<template>
  <J3Dialog
    ref="dialog"
    v-bind="forwardedAttrs"
    :class="['j3-drawer', { 'j3-drawer--start': resolvedSide === 'left' }, attrs.class]"
    :open="open"
    :title="resolvedTitle"
    :width="width"
    :persistent="persistent"
    :busy="busy"
    :selectable="selectable"
    @update:open="emit('update:open', $event)"
  >
    <template v-if="slots['header-actions']" #header-actions="scope">
      <slot name="header-actions" v-bind="scope" />
    </template>
    <slot />
    <template v-if="slots.footer" #footer="scope">
      <slot name="footer" v-bind="scope" />
    </template>
  </J3Dialog>
</template>
