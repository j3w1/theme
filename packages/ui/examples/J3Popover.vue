<script setup lang="ts">
import { ref } from "vue";
import { J3Checkbox, J3Popover, J3Stack } from "@j3w1/ui";

const breaking = ref(false);
const deprecated = ref(false);
</script>

<template>
  <J3Popover label="Filter options">
    <J3Stack>
      <J3Checkbox v-model="breaking" label="Only breaking changes" />
      <J3Checkbox v-model="deprecated" label="Include deprecated" />
    </J3Stack>
  </J3Popover>
</template>
