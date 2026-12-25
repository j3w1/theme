<script setup lang="ts">
import { J3Skeleton, J3Stack, J3Text } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <J3Text kind="small" text="Text lines (10 px pill · mixed widths 100 / 92 / 78 / 64 / 40%)" />
    <J3Skeleton :lines="5" label="Loading release notes" />
    <J3Text kind="small" text="Card with round avatar" />
    <J3Skeleton avatar label="Loading author card" />
    <J3Text kind="small" text="Table rows" />
    <J3Skeleton :lines="4" label="Loading table rows" />
  </J3Stack>
</template>
