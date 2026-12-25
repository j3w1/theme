<script setup lang="ts">
import { ref } from "vue";
import { J3ActivityRow, J3Button } from "@j3w1/ui";

const state = ref<"failed" | "ok">("failed");
</script>

<template>
  <J3ActivityRow
    title="Packing list"
    meta="Last sync"
    time="14:25"
    :state="state"
  >
    <template #actions>
      <J3Button v-if="state === 'failed'" @click="state = 'ok'">Retry</J3Button>
    </template>
  </J3ActivityRow>
</template>
