<script setup lang="ts">
import { ref } from "vue";
import { J3Stack, J3TimePicker } from "@j3w1/ui";

const startTime = ref("09:30");
const breakDuration = ref("1 h");
const quietStart = ref("22:00");
const quietEnd = ref("07:00");
const quietDays = ref([1, 2, 3, 4, 5]);
</script>

<template>
  <J3Stack :gap="16">
    <J3TimePicker v-model="startTime" label="Start time" :minute-step="30" />
    <J3TimePicker v-model="breakDuration" mode="duration" label="Break reminder" />
    <J3TimePicker
      v-model:start="quietStart"
      v-model:end="quietEnd"
      v-model:days="quietDays"
      mode="range"
      label="Quiet hours"
    />
  </J3Stack>
</template>
