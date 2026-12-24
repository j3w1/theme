<script setup lang="ts">
import { J3Cluster, J3Icon, J3Link } from "@j3w1/ui";
</script>

<template>
  <J3Cluster :gap="16">
    <J3Link href="#main"><J3Icon name="file" :size="12" style="margin-inline-end: 0.25em" />Read the changelog</J3Link>
    <J3Link href="https://github.com/j3w1/theme/releases" label="GitHub releases" external />
  </J3Cluster>
</template>
