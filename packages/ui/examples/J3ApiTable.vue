<script setup lang="ts">
import { J3ApiTable, type J3ApiTableRow } from "@j3w1/ui/docs";

const rows: readonly J3ApiTableRow[] = [
  ["reference", "string", "Public shipment reference."],
  ["includeStops", "boolean · true", "Include scheduled stops."],
  ["@refresh", "event", "Request the latest estimate."],
];
</script>

<template>
  <J3ApiTable name="Shipment" :rows="rows" />
</template>
