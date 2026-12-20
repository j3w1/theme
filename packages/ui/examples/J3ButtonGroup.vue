<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3ButtonGroup } from "@j3w1/ui";

const page = ref(1);
</script>

<template>
  <J3ButtonGroup label="Pages">
    <J3Button :disabled="page === 1" @click="page--">Back</J3Button>
    <J3Button @click="page++">Next</J3Button>
  </J3ButtonGroup>
  <output>Page {{ page }}</output>
</template>
