<script setup lang="ts">
import { ref } from "vue";
import { J3Grid, J3SearchField } from "@j3w1/ui";

const token = ref("focus.ring");
const component = ref("");
</script>

<template>
  <!-- The label is read by screen readers; the lens and the placeholder show the purpose. -->
  <J3Grid :min="180">
    <J3SearchField v-model="token" label="Search tokens" :count="12" />
    <J3SearchField v-model="component" label="Filter components" placeholder="Filter components" />
    <J3SearchField label="Locked filter" placeholder="Locked filter" disabled />
  </J3Grid>
</template>
