<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3Provider, J3Toolbar } from "@j3w1/ui";

const view = ref<string | number>("List");
const busy = ref(false);
const items = ["List", "Grid", "Whitespace"];
</script>

<template>
  <J3Provider>
    <J3Cluster>
      <J3Toolbar v-model="view" label="View tools" :items="items" />
      <J3Button :loading="busy" @click="busy = !busy">Save</J3Button>
    </J3Cluster>
  </J3Provider>
</template>
