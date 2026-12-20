<script setup lang="ts">
import { J3Stack, J3WaitState } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <J3WaitState
      state="waiting"
      title="Awaiting confirmation"
      message="Lin is reviewing the shipment."
    />
  </J3Stack>
</template>
