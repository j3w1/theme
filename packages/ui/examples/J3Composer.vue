<script setup lang="ts">
import { ref } from "vue";
import { J3Composer } from "@j3w1/ui";

const reply = ref("");
const sent = ref<string[]>([]);

function onSend(text: string): void {
  sent.value.push(text);
  reply.value = "";
}
</script>

<template>
  <J3Composer
    v-model="reply"
    label="Reply"
    state="draft"
    attach
    @send="onSend"
  />
</template>
