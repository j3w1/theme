<script setup lang="ts">
import { J3Button, J3Tooltip } from "@j3w1/ui";

// The refresh icon is in the full icon set, which draws in an app that installs the kit: app.use(J3w1UI).
</script>

<template>
  <J3Tooltip text="Reload keeps the current layout (R)">
    <J3Button icon="refresh">Reload</J3Button>
  </J3Tooltip>
</template>
