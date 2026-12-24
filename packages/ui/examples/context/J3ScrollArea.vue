<script setup lang="ts">
import { J3Cluster, J3ListRow, J3ScrollArea } from "@j3w1/ui";
</script>

<template>
  <J3ScrollArea label="Order queue" :selectable="false" class="queue">
    <J3ListRow v-for="n in 20" :key="n" :title="`Batch ${n}`" meta="Awaiting review" />
  </J3ScrollArea>
  <div class="memory-demo">
    <h3>Scroll memory</h3>
    <p>Scroll both areas, open <a href="../j3table/">J3Table</a>, then press Back or reload: each area and the page return to where you left them. Positions live in the history entry only (no web storage).</p>
    <J3Cluster align="start">
      <J3ScrollArea label="Remembered queue" scroll-key="scroll-memory-queue" class="remembered-queue">
        <J3ListRow v-for="k in 30" :key="k" :title="`Batch ${k}`" meta="Awaiting review" />
      </J3ScrollArea>
      <J3ScrollArea horizontal label="Remembered timeline" scroll-key="scroll-memory-timeline" class="remembered-timeline">
        <div class="memory-strip">
          <span v-for="k in 24" :key="k">{{ String(k).padStart(2, "0") }}:00</span>
        </div>
      </J3ScrollArea>
      <J3ScrollArea :restore="false" label="Not remembered" class="forgotten">
        <J3ListRow v-for="k in 30" :key="k" :title="`Draft ${k}`" meta=":restore=&quot;false&quot;" />
      </J3ScrollArea>
    </J3Cluster>
  </div>
</template>

<style scoped>
h3 {
  margin: 0;
}

p {
  max-width: 100%;
  margin: 0;
  line-height: calc(1.538462rem * 0.8125);
}

.queue {
  height: 156px;
}

.memory-demo {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-8);
  margin-top: var(--v5-size-space-20);
}

.remembered-queue {
  height: 160px;
  width: 260px;
}

.remembered-timeline {
  width: 260px;
  height: 48px;
}

.forgotten {
  height: 160px;
  width: 200px;
}

.memory-strip {
  display: flex;
  gap: var(--v5-size-space-16);
  padding: var(--v5-size-space-12) var(--v5-size-space-8);
  white-space: nowrap;
  width: max-content;
}

.memory-strip span {
  color: var(--color-v5-text);
}
</style>
