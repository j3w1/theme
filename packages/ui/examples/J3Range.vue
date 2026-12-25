<script setup lang="ts">
import { ref } from "vue";
import { J3Range } from "@j3w1/ui";

const volume = ref(40);
</script>

<template>
  <J3Range v-model="volume" label="Preview volume" />
</template>
