<script setup lang="ts">
import { J3Page, J3Status } from "@j3w1/ui";
</script>

<template>
  <J3Page title="Batch review" description="5 orders awaiting sign-off" compact role="region">
    <J3Status state="review" label="Review in progress" />
  </J3Page>
</template>
