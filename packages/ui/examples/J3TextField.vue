<script setup lang="ts">
import { ref } from "vue";
import { J3TextField } from "@j3w1/ui";

const repository = ref("theme");
</script>

<template>
  <J3TextField v-model="repository" label="Repository name" clearable style="width: min(300px, 100%)" />
</template>
