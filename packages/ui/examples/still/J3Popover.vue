<script setup lang="ts">
import { J3Checkbox, J3Popover, J3Stack } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
</script>

<template>
  <Stage class="docs-stage--flush">
    <J3Popover label="Filter options" open>
      <J3Stack>
        <J3Checkbox label="Only breaking changes" />
        <J3Checkbox label="Include deprecated" />
      </J3Stack>
    </J3Popover>
  </Stage>
</template>
