<script setup lang="ts">
import { J3Card, J3Skeleton } from "@j3w1/ui";
</script>

<template>
  <J3Card title="Loading contact">
    <J3Skeleton :lines="3" avatar />
  </J3Card>
</template>
