<script setup lang="ts">
import { J3FollowUpPicker } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
</script>

<template>
  <Stage class="docs-stage--date docs-stage--flush docs-stage--desktop">
    <J3FollowUpPicker
      label="Follow-up"
      :now="{ date: '2026-01-01', time: '10:30' }"
      :model-value="{ date: '2026-01-02', time: '09:00' }"
    />
  </Stage>
</template>
