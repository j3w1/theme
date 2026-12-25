<script setup lang="ts">
import { ref } from "vue";
import { J3NodeChip, J3Status } from "@j3w1/ui";

const selected = ref(false);
</script>

<template>
  <J3NodeChip density="compact" state="working" :selected="selected" @select="selected = !selected">
    <template #title>Documentation reviewer</template>
    <template #state><J3Status state="working" /></template>
    <template #time>14:15</template>
    <template #meta>Local preview · high</template>
    <template #counts>2 requests · 4 checks</template>
  </J3NodeChip>
</template>
