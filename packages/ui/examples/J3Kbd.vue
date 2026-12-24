<script setup lang="ts">
import { J3Cluster, J3Kbd, J3Stack } from "@j3w1/ui";
</script>

<template>
  <J3Stack :gap="12">
    <J3Cluster :gap="16">
      <J3Cluster><J3Kbd>Ctrl</J3Kbd> + <J3Kbd>K</J3Kbd></J3Cluster>
      <J3Cluster><J3Kbd>Shift</J3Kbd> + <J3Kbd>Alt</J3Kbd> + <J3Kbd>F</J3Kbd></J3Cluster>
      <J3Cluster><J3Kbd v-for="key in ['Esc', 'Enter', '↑', '↓']" :key="key">{{ key }}</J3Kbd></J3Cluster>
    </J3Cluster>
    <J3Cluster><J3Kbd>K</J3Kbd><small>Rest · black face and rose legend</small></J3Cluster>
    <J3Cluster><J3Kbd pressed>K</J3Kbd><small>Pressed · 1 px sink and bright legend</small></J3Cluster>
    <J3Cluster><J3Kbd variant="lit">K</J3Kbd><small>Optional backlight</small></J3Cluster>
  </J3Stack>
</template>
