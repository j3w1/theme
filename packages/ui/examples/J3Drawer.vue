<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Checkbox, J3Drawer } from "@j3w1/ui";

const visible = ref(false);
const showFinished = ref(true);
const showIdle = ref(false);
</script>

<template>
  <J3Button @click="visible = true">Open filters</J3Button>
  <J3Drawer v-model:open="visible" title="Filters">
    <J3Checkbox v-model="showFinished" label="Show finished" />
    <J3Checkbox v-model="showIdle" label="Show idle" />
    <template #footer>
      <J3Button variant="tertiary" @click="showFinished = false; showIdle = false">Reset</J3Button>
      <J3Button variant="primary" @click="visible = false">Apply</J3Button>
    </template>
  </J3Drawer>
</template>
