<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3Toolbar } from "@j3w1/ui";

const view = ref<string | number>("List");
const busy = ref(false);
</script>

<template>
  <J3Cluster :gap="8">
    <J3Toolbar v-model="view" label="View tools" :items="['List', 'Grid', 'Whitespace']" />
    <J3Button :loading="busy" @click="busy = !busy">Save</J3Button>
  </J3Cluster>
</template>
