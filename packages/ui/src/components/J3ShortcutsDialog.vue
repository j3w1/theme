<script setup lang="ts">
import {
  shortcutsDialogDefaults,
  type J3ShortcutsDialogEvents,
  type J3ShortcutsDialogProps,
} from "../metadata/shortcuts-dialog";
import J3Dialog from "./J3Dialog.vue";

export type { J3Shortcut, J3ShortcutsDialogEvents, J3ShortcutsDialogProps } from "../metadata/shortcuts-dialog";

withDefaults(defineProps<J3ShortcutsDialogProps>(), shortcutsDialogDefaults);
const emit = defineEmits<J3ShortcutsDialogEvents>();
defineSlots<Record<never, never>>();
</script>

<template>
  <J3Dialog :open="open" @update:open="emit('update:open', $event)" />
</template>
