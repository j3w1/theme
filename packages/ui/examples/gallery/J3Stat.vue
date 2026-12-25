<script setup lang="ts">
import { J3Grid, J3Stat } from "@j3w1/ui";
</script>

<template>
  <J3Grid :min="132">
    <J3Stat label="Passed" status="ok" :value="24" />
    <J3Stat label="Waiting" status="warn" :value="3" />
    <J3Stat label="Failed" status="fail" :value="1" />
    <J3Stat label="Active" status="working" :value="6" />
  </J3Grid>
</template>
