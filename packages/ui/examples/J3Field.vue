<script setup lang="ts">
import { ref } from "vue";
import { J3Field, J3TextField } from "@j3w1/ui";

const slug = ref("theme-renovation");
</script>

<template>
  <!-- The field's label and help line name and describe the text field inside it. -->
  <J3Field label="Task slug" required hint="Used in worktree paths and branch names." :count="slug.length" :max="40">
    <J3TextField v-model="slug" maxlength="40" />
  </J3Field>
</template>
