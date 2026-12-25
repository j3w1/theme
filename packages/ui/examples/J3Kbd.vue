<script setup lang="ts">
import { J3Cluster, J3Kbd, J3Stack, J3Text } from "@j3w1/ui";
</script>

<template>
  <J3Stack :gap="12">
    <J3Cluster :gap="16">
      <J3Cluster><J3Kbd>Ctrl</J3Kbd> + <J3Kbd>K</J3Kbd></J3Cluster>
      <J3Cluster><J3Kbd>Shift</J3Kbd> + <J3Kbd>Alt</J3Kbd> + <J3Kbd>F</J3Kbd></J3Cluster>
      <J3Cluster><J3Kbd v-for="key in ['Esc', 'Enter', '↑', '↓']" :key="key">{{ key }}</J3Kbd></J3Cluster>
    </J3Cluster>
    <J3Cluster><J3Kbd>K</J3Kbd><J3Text kind="small" text="Rest · black face and rose legend" /></J3Cluster>
    <J3Cluster><J3Kbd pressed>K</J3Kbd><J3Text kind="small" text="Pressed · 1 px sink and bright legend" /></J3Cluster>
    <J3Cluster><J3Kbd variant="lit">K</J3Kbd><J3Text kind="small" text="Optional backlight" /></J3Cluster>
  </J3Stack>
</template>
