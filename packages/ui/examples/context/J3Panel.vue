<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3ListRow, J3Panel } from "@j3w1/ui";

const last = ref("");
</script>

<template>
  <J3Panel title="Packing list" :count="5" compact>
    <J3ListRow title="Labels" value="18" />
    <J3ListRow title="Receipts" value="8" />
    <template #footer>
      <J3Button @click="last = 'Marked for review'">Review</J3Button>
    </template>
  </J3Panel>
  <small v-if="last" role="status">{{ last }}</small>
</template>
