<script setup lang="ts">
import { ref } from "vue";
import { J3Stack, J3Toast } from "@j3w1/ui";

const showSaved = ref(true);
function onRetry(): void {}
</script>

<template>
  <J3Stack>
    <J3Toast
      v-if="showSaved"
      state="ok"
      title="Settings saved."
      closable
      @close="showSaved = false"
    />
    <J3Toast
      state="busy"
      title="Uploading tarball"
      :progress="68"
    />
    <J3Toast
      state="error"
      title="Upload timed out."
      retry
      @retry="onRetry"
    />
  </J3Stack>
</template>
