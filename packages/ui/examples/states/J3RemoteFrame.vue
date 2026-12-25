<script setup lang="ts">
import { J3RemoteFrame } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import phone from "../assets/screen-phone.svg";
</script>

<template>
  <StateGrid subtle :min="236" fill>
    <div class="docs-state-unit">
      <small>Connected · good · 42 ms</small>
      <div class="docs-state-render">
        <J3RemoteFrame device="phone" state="connected" label="Pixel 8" :src="phone" quality="good" :latency="42" data-j3-component="J3RemoteFrame" data-j3-state="connected" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Connecting</small>
      <div class="docs-state-render">
        <J3RemoteFrame device="phone" state="connecting" label="Store tablet" step="Waiting for the device" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Connection lost</small>
      <div class="docs-state-render">
        <J3RemoteFrame device="phone" state="lost" label="Cayma phone" :src="phone" reason="No frames for 12 s" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Paused</small>
      <div class="docs-state-render">
        <J3RemoteFrame device="phone" state="paused" label="Pixel 8" :src="phone" quality="fair" :latency="120" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disconnected</small>
      <div class="docs-state-render">
        <J3RemoteFrame state="disconnected" label="Office PC" device="desktop" />
      </div>
    </div>
  </StateGrid>
</template>
