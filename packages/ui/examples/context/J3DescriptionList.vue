<script setup lang="ts">
import { J3CopyButton, J3DescriptionList } from "@j3w1/ui";
</script>

<template>
  <J3DescriptionList :items="{ Reference: 'R14', Supplier: 'Lin' }">
    <template #value="{ item }"><J3CopyButton :value="String(item.value)" /></template>
  </J3DescriptionList>
</template>
