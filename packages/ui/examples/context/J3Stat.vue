<script setup lang="ts">
import { J3Grid, J3Stat } from "@j3w1/ui";
</script>

<template>
  <J3Grid :min="155" class="strip">
    <J3Stat framed label="Passed checks" :value="126" detail="▲ 14 this week" />
    <J3Stat framed label="Failures" :value="0" detail="— unchanged" />
    <J3Stat framed label="Net change" :value="-42" currency="USD" detail="▼ 3.2%" />
  </J3Grid>
</template>

<style scoped>
.strip {
  max-width: 720px;
}
</style>
