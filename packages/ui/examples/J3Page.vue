<script setup lang="ts">
import { J3Button, J3Page, J3Status } from "@j3w1/ui";
</script>

<template>
  <J3Page title="Batch review" description="5 orders awaiting sign-off">
    <template #actions>
      <J3Button>Export</J3Button>
    </template>
    <J3Status state="review" label="Review in progress" />
    <template #footer>
      <J3Button variant="primary">Sign off</J3Button>
    </template>
  </J3Page>
</template>
