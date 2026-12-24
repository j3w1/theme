<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3ListRow } from "@j3w1/ui";

const note = ref("");
</script>

<template>
  <J3ListRow title="Manifest PL-14" meta="Ready for review" interactive>
    <template #actions>
      <J3Button @click="note = 'Manifest saved'">Save</J3Button>
      <J3Button @click="note = 'Review requested'">Review</J3Button>
    </template>
  </J3ListRow>
  <small v-if="note" role="status">{{ note }}</small>
</template>
