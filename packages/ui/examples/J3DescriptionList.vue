<script setup lang="ts">
import { J3DescriptionList } from "@j3w1/ui";

const facts = {
  Reference: "R14",
  Commit: "cd721daf",
  Supplier: "Lin",
  Contents: "18 red labels",
};
</script>

<template>
  <J3DescriptionList :items="facts" selectable="all" />
</template>
