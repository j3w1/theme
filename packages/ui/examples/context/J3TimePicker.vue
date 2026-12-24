<script setup lang="ts">
import { ref } from "vue";
import { J3TimePicker } from "@j3w1/ui";

const quietStart = ref("22:00");
const quietEnd = ref("07:00");
const quietDays = ref([1, 2, 3, 4, 5]);
const breakDuration = ref("1 h");
</script>

<template>
  <div class="docs-time-group">
    <small>Quiet hours — circular 32 px day chips &amp; midnight range (“next day”)</small>
    <J3TimePicker
      v-model:start="quietStart"
      v-model:end="quietEnd"
      v-model:days="quietDays"
      mode="range"
      label="Quiet hours"
    />
  </div>
  <div class="docs-time-group">
    <small>Duration select — same scrollable popup with right-end ✓</small>
    <J3TimePicker v-model="breakDuration" mode="duration" label="Break reminder" />
  </div>
</template>

<style scoped>
.docs-time-group {
  min-width: 0;
  font-size: var(--v5-type-font-panel);
  line-height: 1.6;
}

.docs-time-group > small {
  color: var(--color-v5-subtle);
  font-size: var(--v5-type-font-caption);
  line-height: calc(1.230769rem * 0.8125);
}
</style>
