<script setup lang="ts">
import { J3ErrorState, J3Stack } from "@j3w1/ui";

function onRetry(): void {}
</script>

<template>
  <J3Stack>
    <J3ErrorState
      title="Request failed"
      message="Check the connection."
      details="504 Gateway Timeout"
      retry
      @retry="onRetry"
    />
    <J3ErrorState
      title="Could not load metrics"
      inline
      retry
      @retry="onRetry"
    />
  </J3Stack>
</template>
