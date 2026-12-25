<script setup lang="ts">
import { J3Stack, J3Status, J3VirtualList } from "@j3w1/ui";

const events = Array.from({ length: 10000 }, (_, i) => `#${String(i + 1).padStart(5, "0")}  event.tokens.verified`);
</script>

<template>
  <J3Stack>
    <small style="font-size: var(--v5-type-font-caption); line-height: calc(1.230769rem * 0.8125)">10,000 rows · 26 px per row</small>
    <J3VirtualList :items="events" label="Token events" :height="182" :item-height="26">
      <template #item="{ item }">
        <div style="display: flex; justify-content: space-between; gap: 8px; width: 100%; min-width: 0">
          <span style="min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{ item }}</span>
          <J3Status state="ok" label="OK" />
        </div>
      </template>
    </J3VirtualList>
  </J3Stack>
</template>
