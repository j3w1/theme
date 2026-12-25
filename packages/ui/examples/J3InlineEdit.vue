<script setup lang="ts">
import { ref } from "vue";
import { J3InlineEdit } from "@j3w1/ui";

const name = ref("theme-renovation");
</script>

<template>
  <!-- Enter saves a valid value; Escape restores the original. -->
  <J3InlineEdit v-model="name" label="Product name" origin="Workspace" :max-length="40" lang="en" required />
</template>
