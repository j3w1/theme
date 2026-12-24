<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3ListRow, J3Panel } from "@j3w1/ui";

const last = ref("");
</script>

<template>
  <!-- One root keeps the empty status line from taking space. -->
  <div>
    <J3Panel title="Packing list" :count="5">
      <J3ListRow title="Labels" value="18" />
      <J3ListRow title="Receipts" value="8" />
      <template #footer><J3Button @click="last = 'Marked for review'">Review</J3Button></template>
    </J3Panel>
    <small role="status">{{ last }}</small>
  </div>
</template>
