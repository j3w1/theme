<script setup lang="ts">
import { J3Cluster, J3Text } from "@j3w1/ui";
import UsageBox from "../parts/UsageBox.vue";
</script>

<template>
  <UsageBox>
    <J3Cluster>
      <J3Text text="Standard" data-j3-component="J3Text" data-j3-state="standard" />
      <J3Text tone="bright" text="Bright" />
      <J3Text tone="violet" text="Violet" />
    </J3Cluster>
  </UsageBox>
</template>
