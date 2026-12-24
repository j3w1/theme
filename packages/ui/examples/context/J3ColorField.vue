<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3ColorField } from "@j3w1/ui";

const accent = ref<string | undefined>("#f73f35");
const rose = ref<string | undefined>("#ffa2a7");
const success = ref<string | undefined>("#7ee3a8");
</script>

<template>
  <J3Cluster>
    <J3ColorField v-model="accent" label="Accent" />
    <J3ColorField v-model="rose" label="Rose" />
    <J3ColorField v-model="success" label="Success" />
  </J3Cluster>
</template>
