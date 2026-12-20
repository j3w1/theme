<script setup lang="ts">
import { ref } from "vue";
import { J3Field, J3Textarea } from "@j3w1/ui";

const notes = ref("Plain notes.");
const summary = ref("");
const sent = ref("");
</script>

<template>
  <!-- Three lines show; longer text scrolls inside. Control or Command plus Enter submits. -->
  <J3Textarea v-model="notes" label="Notes" :rows="3" :max-length="500" @submit="sent = $event" />
  <J3Field label="Release summary" :error="summary ? '' : 'Summary required.'">
    <J3Textarea v-model="summary" placeholder="What changed and why" />
  </J3Field>
</template>
