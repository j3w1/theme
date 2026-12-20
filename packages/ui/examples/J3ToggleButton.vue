<script setup lang="ts">
import { ref } from "vue";
import { J3ToggleButton } from "@j3w1/ui";

const checked = ref(false);
</script>

<template>
  <J3ToggleButton v-model="checked" label="Check" />
</template>
