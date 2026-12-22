<script setup lang="ts">
import { ref } from "vue";
import { J3Pagination, J3Provider } from "@j3w1/ui";

const page = ref(2);
</script>

<template>
  <J3Provider>
    <J3Pagination v-model="page" :pages="6" />
  </J3Provider>
</template>
