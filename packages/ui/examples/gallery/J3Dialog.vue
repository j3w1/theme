<script setup lang="ts">
import { ref } from "vue";
import { J3Badge, J3Button, J3Dialog, J3ListRow } from "@j3w1/ui";

const visible = ref(false);
</script>

<template>
  <J3Button @click="visible = true">Open dialog</J3Button>
  <!-- A long list scrolls inside the dialog while the header and its action stay in place. -->
  <J3Dialog v-model:open="visible" title="Review orders">
    <template #header-actions>
      <J3Badge label="24" />
      <J3Button variant="primary" @click="visible = false">Confirm</J3Button>
    </template>
    <J3ListRow v-for="order in 24" :key="order" :title="`Order ${order}`" meta="Ready for review" />
  </J3Dialog>
</template>
