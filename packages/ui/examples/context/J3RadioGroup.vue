<script setup lang="ts">
import { ref } from "vue";
import { J3RadioGroup, type J3ChoiceValue } from "@j3w1/ui";

const layout = ref<J3ChoiceValue>("Compact");
</script>

<template>
  <J3RadioGroup
    v-model="layout"
    label="One-row layout (2–3 short options, 16 px apart)"
    orientation="horizontal"
    :items="['Compact', 'Split', 'Raw']"
  />
</template>
