<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3Progress, J3Terminal, type J3TerminalLine } from "@j3w1/ui";

const transcript: J3TerminalLine[] = [
  "$ cd packages/ui",
  "$ pnpm build",
  { level: "info", text: "Reading the theme palette" },
  { level: "ok", text: "Built the component bundle" },
  { level: "warning", text: "One preview is out of date" },
  "$ pnpm test",
  { level: "error", text: "Missing an accessible name on a close button" },
  "  Dialog.vue · close control",
  "$ pnpm test --filter dialog",
  { level: "ok", text: "The close button has a name" },
];
const at = ref(4);
const shown = computed(() => transcript.slice(0, at.value));
</script>

<template>
  <J3Terminal :lines="shown" />
  <J3Progress label="Commands" :value="at" :max="transcript.length" :unit="` / ${transcript.length}`" />
  <J3Button :disabled="at === transcript.length" @click="at += 1">Next line</J3Button>
</template>
