<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Popover } from "@j3w1/ui";

const open = ref(false);
</script>

<template>
  <div>
    <J3Popover label="Shipment">
      <template #default="{ close }">
        <p>Carton 4 of 6 shipped on 12 March.</p>
        <J3Button @click="close">Done</J3Button>
      </template>
    </J3Popover>
    <J3Popover label="Downloads" icon="download">
      <p>Invoice 4471 and its packing list are ready.</p>
    </J3Popover>
    <J3Popover v-model:open="open" label="Filters">
      <template #trigger="{ toggle, open: shown }">
        <J3Button variant="tertiary" :aria-expanded="shown" @click="toggle">Filters</J3Button>
      </template>
      <p>Show only unpaid invoices.</p>
    </J3Popover>
  </div>
</template>
