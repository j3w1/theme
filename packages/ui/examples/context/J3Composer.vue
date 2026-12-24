<script setup lang="ts">
import { ref } from "vue";
import { J3Chip, J3Composer } from "@j3w1/ui";

const attached = ref(true);
const draft = ref("");
const note = ref("");
</script>

<template>
  <J3Chip v-if="attached" removable label="Proof.png" @remove="attached = false" />
  <J3Composer v-model="draft" attach @attach="attached = true" @send="note = `Local preview · ${$event}`" />
  <small v-if="note" role="status">{{ note }}</small>
</template>
