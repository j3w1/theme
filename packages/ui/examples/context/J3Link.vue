<script setup lang="ts">
import { J3Cluster, J3Link, J3Stack } from "@j3w1/ui";
</script>

<template>
  <J3Stack :gap="16">
    <p>Check the <J3Link label="colour contrast table" href="../../contrast/" /> before changing the palette.</p>
    <nav aria-label="Section navigation">
      <J3Cluster :gap="16">
        <J3Link variant="navigation" href="../../introduction/" label="Introduction" aria-current="page" />
        <J3Link variant="navigation" href="../../tokens/" label="Tokens" />
        <J3Link variant="navigation" href="../../contrast/" label="Contrast" />
        <J3Link variant="navigation" href="../../changelog/" label="Changelog" />
      </J3Cluster>
    </nav>
  </J3Stack>
</template>

<style scoped>
p {
  max-width: 100%;
  margin: 0;
  line-height: calc(1.538462rem * 0.8125);
}
</style>
