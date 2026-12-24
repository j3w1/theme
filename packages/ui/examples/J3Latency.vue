<script setup lang="ts">
import { J3Latency } from "@j3w1/ui";
</script>

<template>
  <J3Latency
    label="Sync API"
    :value="148"
    :max="500"
    :items="[122, 135, 181, 115, 152, 142, 148]"
    style="width: fit-content"
  />
</template>
