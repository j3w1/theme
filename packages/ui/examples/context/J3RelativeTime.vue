<script setup lang="ts">
import { onMounted, ref } from "vue";
import { J3ActivityRow, J3RelativeTime } from "@j3w1/ui";

// A fixed time for the server render; the reader's clock takes over once mounted.
const now = ref(Date.UTC(2026, 11, 12, 11, 2));
onMounted(() => {
  now.value = Date.now();
});

const events = [
  { title: "v5.0.0 published", age: 600_000 },
  { title: "v4.2.1 archived", age: 86_400_000 * 2 },
  { title: "v4.2.0 tagged", age: 86_400_000 * 39 },
];
</script>

<template>
  <div class="time-feed">
    <J3ActivityRow v-for="event in events" :key="event.title" :title="event.title">
      <template #trailing>
        <J3RelativeTime :time="now - event.age" />
      </template>
    </J3ActivityRow>
  </div>
</template>

<style scoped>
.time-feed {
  display: grid;
  max-width: 420px;
}
</style>
