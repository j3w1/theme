<script setup lang="ts">
import { J3Card, J3Grid } from "@j3w1/ui";
</script>

<template>
  <J3Grid :min="200">
    <J3Card title="Static card (no hover)">Holds grouped information or a J3Stat strip without pretending to be clickable.</J3Card>
    <J3Card title="Clickable card" href="/theme/components/">Open the Components index</J3Card>
  </J3Grid>
</template>
