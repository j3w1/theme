<script setup lang="ts">
import { ref } from "vue";
import { J3ErrorState, J3Status } from "@j3w1/ui";

const failed = ref(true);
</script>

<template>
  <J3ErrorState v-if="failed" inline title="Refresh failed" retry @retry="failed = false" />
  <J3Status v-else label="Refreshed" state="ok" />
</template>
