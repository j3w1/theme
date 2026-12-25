<script setup lang="ts">
import { ref } from "vue";
import { J3PageActions } from "@j3w1/ui/docs";

const markdown = ref(false);
const text = "# Track parcels\n\nChoose an open shipment.";
</script>

<template>
  <J3PageActions
    :text="text"
    :markdown="markdown"
    edit-href="https://github.com/j3w1/theme/edit/v5/README.md"
    playground="#main"
    @toggle="(next) => { markdown = next; }"
  />
</template>
