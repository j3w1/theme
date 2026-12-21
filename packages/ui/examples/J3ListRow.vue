<script setup lang="ts">
import { ref } from "vue";
import { J3ListRow } from "@j3w1/ui";

const active = ref(false);
</script>

<template>
  <J3ListRow
    title="Order R14"
    meta="18 labels · Today"
    value="$84"
    interactive
    :active="active"
    @select="active = !active"
  />
</template>
