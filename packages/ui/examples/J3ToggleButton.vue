<script setup lang="ts">
import { ref } from "vue";
import { J3ToggleButton } from "@j3w1/ui";

// The parent sets saving while it persists the selection.
defineProps<{ saving?: boolean }>();
const emit = defineEmits<{ save: [value: boolean] }>();
const checked = ref(false);
</script>

<template>
  <!-- One root keeps the empty status line from taking space. -->
  <div>
    <J3ToggleButton v-model="checked" label="Check" :loading="saving" @update:model-value="emit('save', $event)" />
    <span role="status" aria-live="polite">{{ saving ? "Saving selection" : "" }}</span>
  </div>
</template>
