<script setup lang="ts">
import { J3Cluster, J3RelativeTime } from "@j3w1/ui";

// Fixed instants from your data, the same on the server and the client, so hydration matches.
const published = Date.UTC(2026, 11, 19, 20, 42);
const archived = Date.UTC(2026, 11, 19, 16, 45);
const tagged = Date.UTC(2026, 10, 9, 20, 45);
</script>

<template>
  <J3Cluster>
    <J3RelativeTime :time="published" />
    <J3RelativeTime :time="archived" />
    <J3RelativeTime :time="tagged" />
  </J3Cluster>
</template>
