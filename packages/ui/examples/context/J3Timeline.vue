<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3Cluster, J3Stack, J3Timeline } from "@j3w1/ui";

const names = ["Plan", "Build", "Review", "Ship"];
const steps = names.map((name) => ({ id: name, label: name }));
const at = ref(2);
const current = computed(() => names[at.value]);
</script>

<template>
  <J3Stack>
    <J3Timeline stepper :items="steps" :current="current" />
    <J3Cluster>
      <J3Button variant="tertiary" :disabled="at === 0" @click="at -= 1">Back</J3Button>
      <J3Button :disabled="at === names.length - 1" @click="at += 1">Next step</J3Button>
    </J3Cluster>
  </J3Stack>
</template>
