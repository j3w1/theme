<script setup lang="ts">
import { ref } from "vue";
import { J3NumberField, J3Progress } from "@j3w1/ui";

const parts = ref(4);
</script>

<template>
  <J3Progress caption="j3w1-ui-5.0.0.tgz" label="Uploaded" :value="82" />
  <J3Progress caption="Uploaded parts" label="Uploaded parts" :value="parts" :max="8" unit=" / 8" />
  <J3NumberField v-model="parts" label="Uploaded parts" :min="0" :max="8" />
</template>
