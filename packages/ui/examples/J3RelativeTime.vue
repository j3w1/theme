<script setup lang="ts">
import { J3Cluster, J3RelativeTime } from "@j3w1/ui";

// Fixed instants from your data, the same on the server and the client, so hydration matches.
const published = "2026-12-19T20:42:00Z";
const archived = "2026-12-19T16:45:00Z";
const tagged = "2026-11-09T20:45:00Z";
</script>

<template>
  <J3Cluster>
    <J3RelativeTime :time="published" />
    <J3RelativeTime :time="archived" />
    <J3RelativeTime :time="tagged" />
  </J3Cluster>
</template>
