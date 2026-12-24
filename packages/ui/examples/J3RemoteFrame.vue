<script setup lang="ts">
import { ref } from "vue";
import { J3RemoteFrame, J3Segmented, J3Stack, type J3RemoteFrameState } from "@j3w1/ui";
import phone from "./assets/screen-phone.svg";

const state = ref<J3RemoteFrameState>("connected");
const states = [
  "connected",
  "connecting",
  { label: "failed", value: "lost" },
  "paused",
  "disconnected",
];
</script>

<template>
  <J3Stack>
    <J3Segmented :model-value="state" label="State" :items="states" @update:model-value="state = $event as J3RemoteFrameState" />
    <J3RemoteFrame
      device="phone"
      :state="state"
      label="Pixel 8 · Warehouse"
      :src="phone"
      quality="good"
      :latency="42"
      resolution="1,080 × 2,340"
      step="Starting the stream"
      reason="The device stopped answering 12 s ago."
      @connect="state = 'connecting'"
      @reconnect="state = 'connecting'"
      @pause="state = 'paused'"
    />
  </J3Stack>
</template>
