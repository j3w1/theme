<script setup lang="ts">
import { J3Button, J3Popover, J3Stack, J3Text } from "@j3w1/ui";
</script>

<template>
  <J3Popover label="Needs you" :count="2">
    <template #default="{ close }">
      <J3Stack>
        <J3Text text="Two labels need review." />
        <J3Button @click="close">Close</J3Button>
      </J3Stack>
    </template>
  </J3Popover>
</template>
