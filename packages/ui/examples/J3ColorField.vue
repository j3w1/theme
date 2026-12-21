<script setup lang="ts">
import { ref } from "vue";
import { J3ColorField } from "@j3w1/ui";

const selection = ref<string | undefined>("#ffa2a7");
</script>

<template>
  <J3ColorField v-model="selection" label="Series colour" />
</template>
