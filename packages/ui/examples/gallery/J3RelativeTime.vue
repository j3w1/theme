<script setup lang="ts">
import { onMounted, ref } from "vue";
import { J3Cluster, J3RelativeTime } from "@j3w1/ui";

const minute = 60_000;
const ages = [3 * minute, 4 * 60 * minute, 40 * 24 * 60 * minute];
// The server and the first client render show the same fixed instants, so hydration matches.
const times = ref([Date.UTC(2026, 11, 19, 20, 42), Date.UTC(2026, 11, 19, 16, 45), Date.UTC(2026, 10, 9, 20, 45)]);

// Once mounted, the sample counts back from the reader's clock.
onMounted(() => {
  const now = Date.now();
  times.value = ages.map((age) => now - age);
});
</script>

<template>
  <J3Cluster>
    <J3RelativeTime v-for="(time, index) in times" :key="index" :time="time" />
  </J3Cluster>
</template>
