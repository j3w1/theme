<script setup lang="ts">
import { J3Cluster, J3Money } from "@j3w1/ui";
</script>

<template>
  <J3Cluster>
    <J3Money :amount="1240" signed />
    <J3Money :amount="-318.5" signed />
    <J3Money :amount="0" signed />
  </J3Cluster>
</template>
