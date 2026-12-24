<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3IconButton, J3Tooltip } from "@j3w1/ui";

// A toolbar of icon actions: each needs a label, which names it for assistive technology. The pin is a toggle
// through aria-pressed; the parent sets saving while the save runs.
defineProps<{ saving?: boolean }>();
const emit = defineEmits<{ refresh: []; copy: []; close: []; save: [] }>();
const pinned = ref(false);
</script>

<template>
  <J3Cluster :gap="8">
    <J3IconButton label="Refresh" icon="reset" @click="emit('refresh')" />
    <J3IconButton label="Copy link" icon="copy" variant="secondary" @click="emit('copy')" />
    <J3Tooltip text="Pin panel" shortcut="P">
      <J3IconButton label="Pin panel" icon="pin" :aria-pressed="pinned" @click="pinned = !pinned" />
    </J3Tooltip>
    <J3IconButton label="Save" icon="save" :loading="saving" @click="emit('save')" />
    <J3IconButton label="Close" icon="close" @click="emit('close')" />
    <J3IconButton label="Add" icon="plus" disabled />
  </J3Cluster>
</template>
