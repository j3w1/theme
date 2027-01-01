<script setup lang="ts">
import type { J3Selectable } from "../config";
import J3Button from "../components/J3Button.vue";
import J3Checkbox from "../components/J3Checkbox.vue";

defineOptions({ name: "J3SelectionBar" });

defineProps<{
  /** Whether the selection bar is currently visible (in selection mode). */
  open: boolean;
  /** Human-readable count label, e.g. `"3 selected"`. */
  countLabel: string;
  /** Polite screen-reader live announcement (always mounted when multiSelect is on). */
  announcement: string;
  /** Whether all visible enabled rows are selected. */
  allSelected: boolean;
  /** Whether some (but not all) visible enabled rows are selected. */
  someSelected: boolean;
  /** True when there are no enabled rows to select. */
  empty?: boolean;
  /** Show the built-in Select all checkbox inside the bar (false when the table header already has one). */
  showSelectAll?: boolean;
  /** Label for the exit button (default `"Done"`). */
  doneLabel?: string;
  selectable?: J3Selectable;
}>();

const emit = defineEmits<{
  toggleAll: [checked: boolean];
  done: [];
}>();
</script>

<template>
  <span class="j3-ms-sr" role="status" aria-live="polite" aria-atomic="true">{{ announcement }}</span>
  <div v-if="open" class="j3-ms-bar" role="toolbar" aria-label="Selection actions">
    <J3Checkbox
      v-if="showSelectAll !== false"
      class="j3-ms-bar-all"
      :model-value="allSelected"
      :indeterminate="someSelected"
      :disabled="empty"
      label="Select all"
      :selectable="selectable"
      @update:model-value="emit('toggleAll', $event)"
    />
    <span class="j3-ms-bar-count">{{ countLabel }}</span>
    <span v-if="$slots.default" class="j3-ms-bar-actions">
      <slot />
    </span>
    <J3Button
      class="j3-ms-bar-done"
      variant="tertiary"
      :selectable="selectable"
      @click="emit('done')"
    >{{ doneLabel || "Done" }}</J3Button>
  </div>
</template>
