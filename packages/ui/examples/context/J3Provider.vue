<script setup lang="ts">
import { J3Provider, J3Text } from "@j3w1/ui";
</script>

<template>
  <J3Provider :selectable="false">
    <div class="provider-outer">
      <small>Outer J3Provider: selectable="false" · motion="auto"</small>
      <J3Text text="Static toolbar · app chrome" />
      <J3Provider selectable="all">
        <div class="provider-inner">
          <small>Inner J3Provider: selectable="all" (log panel)</small>
          <J3Text text="Selectable diagnostic output inside non-selectable app chrome." />
          <J3Text kind="code" text="release/jobs/14" />
        </div>
      </J3Provider>
    </div>
  </J3Provider>
</template>

<style scoped>
.provider-outer,
.provider-inner {
  display: grid;
  gap: var(--v5-size-space-8);
  border: 1px solid var(--color-v5-line);
  padding: var(--v5-size-space-10) var(--v5-size-space-12);
  line-height: 1.6;
}

.provider-outer {
  max-width: 460px;
}

.provider-outer small,
.provider-inner small {
  color: var(--color-v5-muted);
  font-size: var(--v5-type-font-caption);
  line-height: calc(16 / 11);
}
</style>
