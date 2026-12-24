<script setup lang="ts">
import { J3Stack } from "@j3w1/ui";
import { J3Callout } from "@j3w1/ui/docs";
</script>

<template>
  <J3Stack>
    <J3Callout kind="note" text="Departure times follow the port clock." />
    <J3Callout kind="warning" text="The cut-off moved forward." />
    <J3Callout kind="danger" text="Choose a valid route." />
  </J3Stack>
</template>
