<script setup lang="ts">
import { ref } from "vue";
import { J3DatePicker } from "@j3w1/ui";

const collection = ref("2026-12-12");
</script>

<template>
  <!-- A date outside the window shows the range message under the field. -->
  <J3DatePicker v-model="collection" label="Collection" min="2026-12-01" max="2026-12-31" />
</template>
