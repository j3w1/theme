<script setup lang="ts">
import { ref } from "vue";
import { J3PageActions } from "@j3w1/ui/docs";

const markdown = ref(false);
const text = "# Welcome\n\nCopy or read this page as Markdown.";
</script>

<template>
  <J3PageActions
    :text="text"
    :markdown="markdown"
    edit-href="https://github.com/j3w1/theme/edit/v5/README.md"
    playground="playground-j3status"
    @toggle="(next) => { markdown = next; }"
  />
</template>
