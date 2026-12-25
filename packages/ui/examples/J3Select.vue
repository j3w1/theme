<script setup lang="ts">
import { ref } from "vue";
import { J3Select } from "@j3w1/ui";

const workspace = ref("1: terminal");
</script>

<template>
  <!-- Without a visible label, aria-label names the control. It replaces the whole name, so it holds the choice too. -->
  <J3Select v-model="workspace" :aria-label="`Workspace ${workspace}`" :options="['1: terminal', '2: editor', '3: browser']" searchable />
</template>
