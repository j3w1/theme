<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3Switch } from "@j3w1/ui";

const wrap = ref(false);
const autoSave = ref(true);
</script>

<template>
  <J3Cluster :gap="16">
    <J3Switch v-model="wrap" label="Wrap long lines" />
    <J3Switch v-model="autoSave" label="Auto-save" />
    <!-- loading: a saved setting still on its way. The switch ignores presses until it is done. -->
    <J3Switch :model-value="true" loading label="Syncing" />
    <J3Switch :model-value="true" disabled label="Locked" />
  </J3Cluster>
</template>
