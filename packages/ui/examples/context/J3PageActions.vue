<script setup lang="ts">
import { ref } from "vue";
import { J3PageActions } from "@j3w1/ui/docs";

const markdown = ref(false);
</script>

<template>
  <J3PageActions text="# First shipment" :markdown="markdown" @toggle="markdown = $event" />
</template>
