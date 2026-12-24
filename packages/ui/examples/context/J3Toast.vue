<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3Stack, J3Toast } from "@j3w1/ui";

const messages = ref(["Copied token name", "3 checks queued"]);
let updates = 0;

function add() {
  updates += 1;
  messages.value.push(`Update ${updates}`);
}
</script>

<template>
  <J3Button @click="add">Add toast</J3Button>
  <J3Stack>
    <J3Toast
      v-for="message in messages"
      :key="message"
      :title="message"
      :state="message === '3 checks queued' ? 'info' : 'ok'"
      closable
      @close="messages = messages.filter((other) => other !== message)"
    />
  </J3Stack>
  <h4>Message states</h4>
  <J3Cluster>
    <J3Toast state="info" title="Read only" />
    <J3Toast state="warning" title="Check the address" />
    <J3Toast state="error" title="Save failed" />
    <J3Toast state="ok" title="Draft saved" />
  </J3Cluster>
</template>
