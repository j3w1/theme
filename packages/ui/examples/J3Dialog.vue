<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3Dialog, J3Status, type J3StatusState } from "@j3w1/ui";

const visible = ref(false);
const short = ref(true);
const confirmed = ref(false);

const dispatches: { id: string; city: string; state: J3StatusState; boxes: number }[] = [
  { id: "R14", city: "Arequipa", state: "working", boxes: 18 },
  { id: "R15", city: "Lima", state: "review", boxes: 6 },
  { id: "R16", city: "Cusco", state: "failed", boxes: 25 },
  { id: "R17", city: "Piura", state: "ok", boxes: 12 },
  { id: "R18", city: "Tacna", state: "queued", boxes: 4 },
  { id: "R19", city: "Iquitos", state: "idle", boxes: 16 },
  { id: "R20", city: "Trujillo", state: "working", boxes: 9 },
  { id: "R21", city: "Chiclayo", state: "ok", boxes: 21 },
];

function open(confirmation: boolean): void {
  short.value = confirmation;
  visible.value = true;
}
function confirm(): void {
  confirmed.value = true;
  visible.value = false;
}
</script>

<template>
  <div class="sample">
    <J3Cluster>
      <J3Button @click="open(true)">Open confirmation</J3Button>
      <J3Button @click="open(false)">Review dispatches</J3Button>
      <J3Status v-if="confirmed" state="ok" label="Confirmed" />
    </J3Cluster>
    <J3Dialog v-model:open="visible" :title="short ? 'Print labels?' : 'Review dispatches'">
      <template v-if="short">Send 18 shipping labels to the warehouse printer.</template>
      <div v-else class="list">
        <div v-for="row in dispatches" :key="row.id">
          <strong>{{ row.city }}</strong>
          <J3Status :state="row.state" size="sm" />
          <small>{{ row.id }} · {{ row.boxes }} boxes</small>
        </div>
      </div>
      <template #footer>
        <J3Button @click="visible = false">Cancel</J3Button>
        <J3Button variant="primary" @click="confirm">{{ short ? "Print labels" : "Confirm" }}</J3Button>
      </template>
    </J3Dialog>
    <p>Scroll through the dispatches. The footer line fades when the last row comes into view.</p>
  </div>
</template>

<style scoped>
.sample {
  display: grid;
  gap: var(--v5-size-space-16);
}

.list {
  display: grid;
  gap: var(--v5-size-space-16);
}

.list > div {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: var(--v5-size-space-4);
}

.list small {
  grid-column: 1 / -1;
  color: var(--color-v5-subtle);
}

p {
  margin: 0;
  font-size: var(--v5-type-font-reading);
  line-height: 1.6;
}
</style>
