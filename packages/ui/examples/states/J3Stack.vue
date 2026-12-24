<script setup lang="ts">
import { J3Stack, J3Text } from "@j3w1/ui";
import UsageBox from "../parts/UsageBox.vue";
</script>

<template>
  <UsageBox>
    <J3Stack :gap="8" align="center">
      <J3Text kind="strong" text="Packing list" />
      <J3Text text="2 cartons ready" />
    </J3Stack>
  </UsageBox>
</template>
