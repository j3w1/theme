<script setup lang="ts">
import { J3HoverCard, J3Stack, J3Text } from "@j3w1/ui";
</script>

<template>
  <J3HoverCard label="Token accent" data-j3-component="J3HoverCard" data-j3-state="rest">
    <a href="/theme/tokens/">--accent</a>
    <template #card>
      <J3Stack :gap="4">
        <J3Text kind="strong" text="--accent" />
        <J3Text text="#f73f35 · primary action and open arrows" />
      </J3Stack>
    </template>
  </J3HoverCard>
</template>
