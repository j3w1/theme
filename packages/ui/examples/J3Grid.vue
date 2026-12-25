<script setup lang="ts">
import { J3Grid, J3Stat } from "@j3w1/ui";
</script>

<template>
  <!-- A fixed count suits short cells; :min="160" wraps the columns instead. -->
  <J3Grid :columns="2" :gap="12">
    <J3Stat label="Open" :value="18" />
    <J3Stat label="Closed" :value="42" />
    <J3Stat label="Review" :value="4" />
  </J3Grid>
</template>
