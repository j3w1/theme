<script setup lang="ts">
import { ref } from "vue";
import { J3Composer, J3Stack } from "@j3w1/ui";

const states = ["draft", "proposed", "approved", "held"] as const;
const reply = ref("Confirm the packing list.");
const empty = ref("");
const lines = ref("First line of the draft\nSecond line\nThird line");
const long = ref(Array.from({ length: 14 }, (_, index) => `Line ${index + 1} of the draft`).join("\n"));
const message = ref("");
</script>

<template>
  <J3Stack class="composers">
    <J3Composer
      v-for="state in states"
      :key="state"
      v-model="reply"
      :state="state"
      label="Reply"
      attach
      @attach="message = 'Attachment selected locally'"
      @send="message = 'Simulated send'"
    />
    <J3Composer v-model="empty" label="Empty reply" attach />
    <J3Composer v-model="lines" label="Multi-line draft" attach />
    <J3Composer v-model="long" label="Long draft" attach />
    {{ message }}
  </J3Stack>
</template>

<style scoped>
.composers {
  width: min(100%, 480px);
  margin-inline: auto;
}
</style>
