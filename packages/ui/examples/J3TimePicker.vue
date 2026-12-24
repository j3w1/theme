<script setup lang="ts">
import { ref } from "vue";
import { J3TimePicker } from "@j3w1/ui";

const startTime = ref("09:30");
</script>

<template>
  <J3TimePicker v-model="startTime" label="Start time" :minute-step="30" />
</template>
