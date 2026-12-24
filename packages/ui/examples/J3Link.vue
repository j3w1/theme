<script setup lang="ts">
import { J3Cluster, J3Link } from "@j3w1/ui";
</script>

<template>
  <J3Cluster :gap="16">
    <J3Link href="#changelog" label="Read the changelog" />
    <J3Link to="/docs/tokens" label="Tokens route" />
    <J3Link href="https://github.com/j3w1/theme/releases" label="GitHub releases" />
    <J3Link href="/archive/2025" disabled>Archived link</J3Link>
  </J3Cluster>
  <p>Check the <J3Link href="#contrast">colour contrast table</J3Link> before changing the palette.</p>
</template>
