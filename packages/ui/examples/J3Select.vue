<script setup lang="ts">
import { ref } from "vue";
import { J3Select, type J3SelectOption } from "@j3w1/ui";

const supplier = ref(1);
const open = ref(false);
const options: J3SelectOption<number>[] = [
  { label: "Lin", value: 1 },
  { label: "Chen", value: 2, disabled: true },
  { label: "Yu", value: 3 },
];
</script>

<template>
  <J3Select v-model="supplier" v-model:open="open" label="Supplier" :options="options" searchable />
</template>
