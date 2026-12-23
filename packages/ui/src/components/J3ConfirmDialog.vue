<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from "vue";
import {
  confirmDialogDefaults,
  type J3ConfirmDialogEvents,
  type J3ConfirmDialogMethods,
  type J3ConfirmDialogProps,
  type J3ConfirmDialogSlots,
} from "../metadata/confirm-dialog";
import J3Button from "./J3Button.vue";
import J3Dialog from "./J3Dialog.vue";

export type {
  J3ConfirmDialogEvents,
  J3ConfirmDialogMethods,
  J3ConfirmDialogProps,
  J3ConfirmDialogSlots,
} from "../metadata/confirm-dialog";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<J3ConfirmDialogProps>(), confirmDialogDefaults);
const emit = defineEmits<J3ConfirmDialogEvents>();
defineSlots<J3ConfirmDialogSlots>();

const attrs = useAttrs();
const dialog = useTemplateRef<InstanceType<typeof J3Dialog>>("dialog");
const forwardedAttrs = computed(() => ({ ...attrs, class: undefined, "data-j3-cmp": "J3ConfirmDialog" }));

// J3Dialog decides whether a close is allowed (never while busy), so cancel is reported only with a close it accepts.
let cancelling = false;
function onCancel(close: () => void): void {
  cancelling = true;
  close();
  cancelling = false;
}

let reportedOpen: boolean | undefined;
function onUpdateOpen(open: boolean): void {
  // Cleared first: a cancel handler may call close() itself, or throw.
  const cancelled = cancelling;
  cancelling = false;
  if (cancelled) {
    reportedOpen = undefined;
    emit("cancel");
    // The handler's own close() already reported this change.
    if (reportedOpen === open) return;
  }
  reportedOpen = open;
  emit("update:open", open);
}

defineExpose<J3ConfirmDialogMethods>({ open: () => dialog.value?.open(), close: () => dialog.value?.close() });
</script>

<template>
  <J3Dialog
    ref="dialog"
    v-bind="forwardedAttrs"
    :class="['j3-confirm-dialog', attrs.class]"
    :open="open"
    :title="props.title?.trim() || 'Confirm'"
    :width="width"
    :persistent="persistent"
    :busy="loading"
    :selectable="selectable"
    @update:open="onUpdateOpen"
  >
    <slot>{{ message }}</slot>
    <template #footer="{ close }">
      <J3Button :aria-disabled="loading ? 'true' : undefined" @click="onCancel(close)">{{ props.cancel?.trim() || "Cancel" }}</J3Button>
      <J3Button :variant="danger ? 'danger' : 'primary'" :loading="loading" @click="emit('confirm')">{{ props.confirm?.trim() || "Confirm" }}</J3Button>
    </template>
  </J3Dialog>
</template>
