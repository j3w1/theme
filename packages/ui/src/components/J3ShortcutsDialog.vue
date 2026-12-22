<script setup lang="ts">
import {
  shortcutsDialogDefaults,
  type J3ShortcutsDialogEvents,
  type J3ShortcutsDialogProps,
} from "../metadata/shortcuts-dialog";
import J3Dialog from "./J3Dialog.vue";
import J3Kbd from "./J3Kbd.vue";

export type { J3Shortcut, J3ShortcutsDialogEvents, J3ShortcutsDialogProps } from "../metadata/shortcuts-dialog";

withDefaults(defineProps<J3ShortcutsDialogProps>(), shortcutsDialogDefaults);
const emit = defineEmits<J3ShortcutsDialogEvents>();
defineSlots<Record<never, never>>();
</script>

<template>
  <J3Dialog
    data-j3-cmp="J3ShortcutsDialog"
    class="j3-shortcuts-dialog"
    :open="open"
    :title="title || 'Keyboard shortcuts'"
    :width="width"
    :persistent="persistent"
    :selectable="selectable"
    @update:open="emit('update:open', $event)"
  >
    <div v-for="(item, index) in items" :key="index" class="j3-shortcuts-dialog-row">
      <span class="j3-shortcuts-dialog-label">{{ item.label }}</span>
      <span class="j3-shortcuts-dialog-keys"><J3Kbd v-for="(name, at) in item.keys" :key="at">{{ name }}</J3Kbd></span>
    </div>
  </J3Dialog>
</template>
