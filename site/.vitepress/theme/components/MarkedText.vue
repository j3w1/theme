<script setup lang="ts">
import { computed } from "vue";
import { J3Kbd } from "@j3w1/ui";
import { splitMarks } from "../../../lib/marks.mjs";

/* One line of page text with its **words** and `code` marks drawn. A marked key name is drawn as a keycap. */
const props = defineProps<{ text: string }>();

const KEYS = new Set(["Tab", "Enter", "Escape", "Space", "Shift", "Ctrl"]);
const parts = computed(() => splitMarks(props.text));
</script>

<template>
  <template v-for="(part, index) in parts" :key="index">
    <strong v-if="part.tag === 'b'">{{ part.text }}</strong>
    <J3Kbd v-else-if="part.tag === 'code' && KEYS.has(part.text)">{{ part.text }}</J3Kbd>
    <code v-else-if="part.tag === 'code'">{{ part.text }}</code>
    <a v-else-if="part.tag === 'a'" :href="part.href">{{ part.text }}</a>
    <template v-else>{{ part.text }}</template>
  </template>
</template>
