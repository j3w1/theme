<script setup lang="ts">
import { ref } from "vue";
import { J3MessageBubble, J3Stack } from "@j3w1/ui";

const state = ref<"failed" | "sending">("failed");
</script>

<template>
  <J3Stack :gap="8">
    <J3MessageBubble sender="Ana" text="Please confirm the carton count." time="15:20" />
    <J3MessageBubble text="Confirmed, 14 cartons." own state="read" time="15:21" />
    <J3MessageBubble
      text="Uploading build"
      :state="state"
      own
      time="15:22"
      error="Network timeout"
      @retry="state = 'sending'"
    />
  </J3Stack>
</template>
