<script setup lang="ts">
import { J3DescriptionList } from "@j3w1/ui";

const facts = {
  Package: "@j3w1/ui · 5.0.0 proposal",
  Tarball: "j3w1-ui-5.0.0.tgz",
  Format: "Vue 3.5 components",
  Dependencies: "Vue ^3.5 peer",
};
</script>

<template>
  <J3DescriptionList :items="facts" selectable />
</template>
