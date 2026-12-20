<script setup lang="ts">
import { ref } from "vue";
import { J3Field, J3TagInput } from "@j3w1/ui";

const labels = ref(["Review", "Draft"]);
const projectTags = ref(["tokens", "theme"]);
const suggestions = ["tokens", "tools", "theme", "Vue", "docs", "mobile"];
</script>

<template>
  <!-- Alone, the tag input draws its own label and optional filtered suggestions. -->
  <J3TagInput v-model="labels" label="Labels" placeholder="Add a label" :suggestions="suggestions" />
  <!-- Inside a J3Field, the field's label and help name and describe the input. -->
  <J3Field label="Project tags" hint="Press Enter or comma to add a label.">
    <J3TagInput v-model="projectTags" placeholder="Add a tag" />
  </J3Field>
</template>
