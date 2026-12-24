<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from "vue";
import { J3ErrorState, J3Stack } from "@j3w1/ui";

const details = "GET /releases/v5.0.0 → 504 Gateway Timeout\nhost: registry.example.org · elapsed: 10,004 ms · attempt: 1 of 3";
const message = ref("");
const opened = useTemplateRef<HTMLElement>("opened");

// The second card starts with its details open, to show both views side by side.
onMounted(() => opened.value?.querySelector<HTMLButtonElement>("button[aria-expanded]")?.click());
</script>

<template>
  <J3Stack :gap="14" style="width: 100%; max-width: 580px">
    <J3ErrorState
      title="Could not load release list"
      message="The package registry did not answer within 10 s."
      :details="details"
      retry
      @retry="message = 'Retry requested · 1'"
    />
    <div ref="opened">
      <J3ErrorState
        title="Could not load release list"
        message="The package registry did not answer within 10 s."
        :details="details"
        retry
        @retry="message = 'Retry requested · 2'"
      />
    </div>
    <small v-if="message" role="status">{{ message }}</small>
  </J3Stack>
</template>
