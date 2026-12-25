<script setup lang="ts">
import { J3Cluster, J3SplitButton } from "@j3w1/ui";
</script>

<template>
  <J3Cluster>
    <J3SplitButton label="Sync now" :options="['From a date', 'Full history']" />
    <J3SplitButton label="Refresh" icon="refresh" icon-only variant="outline" :options="['Reload', 'Full history']" />
    <J3SplitButton label="Study" variant="outline" :options="['Study new', 'Re-study']" />
  </J3Cluster>
</template>
