<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3Switch } from "@j3w1/ui";

// Settings that persist at once: the switch is busy until the save answers, and ignores presses meanwhile.
const strict = ref(true);
const verbose = ref(false);
const saving = ref(false);
async function save(value: boolean): Promise<void> {
  saving.value = true;
  await new Promise(done => setTimeout(done, 600));
  verbose.value = value;
  saving.value = false;
}
</script>

<template>
  <J3Cluster>
    <J3Switch v-model="strict" label="Strict dark-only check" />
    <J3Switch :model-value="verbose" :loading="saving" label="Verbose token log" @update:model-value="save" />
    <J3Switch :model-value="true" disabled label="Locked" />
  </J3Cluster>
</template>
