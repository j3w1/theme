<script setup lang="ts">
import { J3ListRow, J3ScrollArea } from "@j3w1/ui";
</script>

<template>
  <J3ScrollArea label="Order queue" :selectable="false" class="queue">
    <J3ListRow v-for="n in 20" :key="n" :title="`Batch ${n}`" meta="Awaiting review" />
  </J3ScrollArea>
</template>

<style scoped>
.queue {
  height: 156px;
}
</style>
