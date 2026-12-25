<script setup lang="ts">
import { ref } from "vue";
import { J3Disclosure, J3Provider, J3Text } from "@j3w1/ui";

const visible = ref(true);
</script>

<template>
  <J3Provider>
    <J3Disclosure v-model:open="visible" label="Shipment details">
      <J3Text text="18 labels · 2 cartons" />
    </J3Disclosure>
  </J3Provider>
</template>
