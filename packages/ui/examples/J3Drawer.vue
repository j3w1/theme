<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Checkbox, J3Drawer, J3Stack } from "@j3w1/ui";

const visible = ref(false);
const showFinished = ref(false);
const showIdle = ref(false);
const message = ref("");

function reset(): void {
  showFinished.value = false;
  showIdle.value = false;
}
function apply(): void {
  visible.value = false;
  message.value = "Filters applied";
}
</script>

<template>
  <J3Stack>
    <J3Button style="justify-self: start" @click="visible = true">Open filters</J3Button>
    <J3Drawer v-model:open="visible" title="Filters">
      <J3Checkbox v-model="showFinished" label="Show finished" />
      <J3Checkbox v-model="showIdle" label="Show idle" />
      <template #footer>
        <J3Button variant="tertiary" @click="reset">Reset</J3Button>
        <J3Button variant="primary" @click="apply">Apply</J3Button>
      </template>
    </J3Drawer>
    <small role="status">{{ message }}</small>
  </J3Stack>
</template>
