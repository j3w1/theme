<script setup lang="ts">
import { J3ApiTable } from "@j3w1/ui/docs";
</script>

<template>
  <J3ApiTable
    name="Export"
    :rows="[
      ['includeStops', 'boolean · true', 'Include scheduled stops.'],
      ['@refresh', 'event', 'Request the latest estimate.'],
    ]"
  />
</template>
