<script setup lang="ts">
import { onUnmounted, ref } from "vue";
import { J3LoadingIndicator, J3Wizard } from "@j3w1/ui";

const step = ref(0);
const busy = ref(false);
const status = ref("");
let timer: ReturnType<typeof setTimeout> | undefined;

function submit(): void {
  clearTimeout(timer);
  busy.value = true;
  timer = setTimeout(() => {
    busy.value = false;
    status.value = "Submitted locally";
  }, 800);
}
onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <J3Wizard v-model="step" :steps="['Prepare', 'Verify', 'Publish']" :disabled="busy" @finish="submit" />
  <J3LoadingIndicator v-if="busy" label="Verifying" />
  <small v-if="status" role="status">{{ status }}</small>
</template>
