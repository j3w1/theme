<script setup lang="ts">
import { ref } from "vue";
import { J3Field, J3InlineEdit } from "@j3w1/ui";

const name = ref("Release");
const branch = ref("main");
</script>

<template>
  <!-- Alone with origin chip, required validation and a character limit. -->
  <J3InlineEdit v-model="name" label="Product name" origin="Agent guess" :max-length="24" required />
  <!-- Inside a J3Field, the field's label and help wire directly to the control. -->
  <J3Field label="Release branch" hint="Press Enter to save or Escape to revert.">
    <J3InlineEdit v-model="branch" required />
  </J3Field>
</template>
