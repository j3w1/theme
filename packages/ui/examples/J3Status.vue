<script setup lang="ts">
import { J3Status, J3Table, type J3StatusState } from "@j3w1/ui";

const presence: J3StatusState[] = ["online", "away", "busy", "offline"];
const states: J3StatusState[] = [
  "online", "away", "busy", "working", "needs-you", "waiting", "review", "merged", "queued", "ok", "success", "failed", "error",
  "idle", "unknown", "absent", "warning", "info", "offline",
];
const variants = [
  { name: "tinted", title: "Tinted" },
  { name: "plain", title: "Plain" },
  { name: "boxed", title: "Boxed" },
  { name: "solid", title: "Solid" },
] as const;
const sizes = [{ value: undefined, title: "Regular" }, { value: "sm", title: "Small" }] as const;

const columns = [
  { key: "id", label: "Order" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "boxes", label: "Boxes", numeric: true },
];
const dispatches: { id: string; city: string; state: J3StatusState; boxes: number }[] = [
  { id: "R14", city: "Arequipa", state: "working", boxes: 18 },
  { id: "R15", city: "Lima", state: "review", boxes: 6 },
  { id: "R16", city: "Cusco", state: "failed", boxes: 25 },
];
</script>

<template>
  <div class="sample">
    <div class="row">
      <J3Status v-for="state in presence" :key="state" :state="state" :live="state === 'online'" />
    </div>
    <div class="row card">
      <strong>Dispatch queue</strong>
      <J3Status state="working" label="Packing" live variant="boxed" />
      <J3Status state="failed" variant="solid" :count="3" />
    </div>
    <div v-for="variant in variants" :key="variant.name" class="variant">
      <h4>{{ variant.title }}</h4>
      <div v-for="size in sizes" :key="size.title" class="line">
        <small>{{ size.title }}</small>
        <div class="row">
          <J3Status
            v-for="(state, index) in states" :key="state" :state="state" :size="size.value" :variant="variant.name"
            :count="variant.name === 'solid' ? index + 1 : undefined"
          />
        </div>
      </div>
    </div>
    <h4 class="table-title">Dispatches</h4>
    <J3Table :rows="dispatches" :columns="columns" label="Dispatches">
      <template #cell="{ column, row, value }">
        <J3Status v-if="typeof column !== 'string' && column.key === 'state'" size="sm" :state="(row as (typeof dispatches)[number]).state" />
        <template v-else>{{ value }}</template>
      </template>
    </J3Table>
  </div>
</template>

<style scoped>
.sample {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-16);
  min-width: 0;
  font-size: var(--v5-type-font-ui);
  line-height: 1.5;
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--v5-size-space-6);
}

.card {
  padding: var(--v5-size-space-12);
  background: var(--color-v5-raised);
}

.card strong {
  margin-right: auto;
  color: var(--color-v5-heading);
}

.variant {
  display: grid;
  gap: var(--v5-size-space-8);
}

h4 {
  margin: 0;
  color: var(--color-v5-heading);
  font-size: var(--v5-type-font-h4);
  line-height: var(--v5-type-leading-heading);
}

.table-title {
  margin-bottom: -10px;
}

.line {
  display: grid;
  grid-template-columns: 7ch 1fr;
  gap: var(--v5-size-space-12);
}

.line small {
  color: var(--color-v5-subtle);
  font-size: var(--v5-type-font-caption);
}

@media (max-width: 760px) {
  .line {
    grid-template-columns: 1fr;
    gap: var(--v5-size-space-4);
  }
}
</style>
