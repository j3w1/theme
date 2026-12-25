<script setup lang="ts">
import { J3HoverCard, J3Stack, J3Text } from "@j3w1/ui";
import UsageBox from "../parts/UsageBox.vue";
</script>

<template>
  <UsageBox>
    <J3HoverCard label="Token accent" data-j3-component="J3HoverCard" data-j3-state="rest">
      <!-- The target keeps the docs site's router off this link, so a tap opens the card. -->
      <a href="/theme/tokens/" target="_self">--accent</a>
      <template #card>
        <J3Stack :gap="4">
          <J3Text kind="strong" text="--accent" />
          <J3Text text="#f73f35 · primary action and open arrows" />
        </J3Stack>
      </template>
    </J3HoverCard>
  </UsageBox>
</template>
