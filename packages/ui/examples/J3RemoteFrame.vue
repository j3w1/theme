<script setup lang="ts">
import { ref } from "vue";
import { J3RemoteFrame, type J3RemoteFrameState } from "@j3w1/ui";

const state = ref<J3RemoteFrameState>("connected");
</script>

<template>
  <J3RemoteFrame
    device="phone"
    :state="state"
    label="Pixel 8"
    quality="good"
    :latency="42"
    :status="['16:18', '5G 87 %']"
    @connect="state = 'connected'"
    @reconnect="state = 'connected'"
    @pause="state = 'paused'"
  >
    Simulated screen
  </J3RemoteFrame>
</template>
