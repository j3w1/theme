<script setup lang="ts">
import { J3CopyButton } from "@j3w1/ui";

defineProps<{ markdown: string }>();
</script>

<template>
  <J3CopyButton text="var(--color-v5-primary)" label="Copy token" />
  <J3CopyButton :text="markdown" label="Copy page as Markdown" show-label />
  <J3CopyButton value="pnpm run build" label="Copy build command" />
</template>
