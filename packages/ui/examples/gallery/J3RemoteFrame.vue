<script setup lang="ts">
import { J3Grid, J3RemoteFrame, J3Stack, J3Text } from "@j3w1/ui";
import desktop from "../assets/screen-desktop.svg";
import phone from "../assets/screen-phone.svg";
import RemoteFrameExample from "../J3RemoteFrame.vue";
</script>

<template>
  <J3Stack>
    <RemoteFrameExample />
    <J3Grid :min="236">
      <J3RemoteFrame device="phone" state="connected" label="Fair link" :src="phone" quality="fair" :latency="148" />
      <J3RemoteFrame device="phone" state="connecting" label="Store tablet" :src="phone" step="Waiting for the device" />
      <J3RemoteFrame device="phone" state="lost" label="Cayma phone" :src="phone" reason="No frames for 12 s · last seen 10:41" />
    </J3Grid>
    <J3Grid :min="210">
      <J3RemoteFrame class="narrow" device="phone" state="connected" label="Fold 7" :status="['16:18', 'MQ']">
        <J3Text text="Simulated screen" />
      </J3RemoteFrame>
      <J3RemoteFrame class="narrow" state="connected" label="No bezel" :status="['16:18', 'MQ']">
        <J3Text text="Simulated screen" />
      </J3RemoteFrame>
    </J3Grid>
    <J3RemoteFrame
      state="connected"
      device="desktop"
      label="Office PC · VNC"
      :src="desktop"
      quality="poor"
      :latency="320"
      resolution="1,920 × 1,200"
    />
  </J3Stack>
</template>

<style scoped>
.narrow {
  max-width: 232px;
}
</style>
