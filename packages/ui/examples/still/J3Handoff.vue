<script setup lang="ts">
import { J3Handoff } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
</script>

<template>
  <Stage class="docs-stage--flush docs-stage--desktop">
    <J3Handoff
      label="Release relay"
      :stages="[
        { id: 'plan', label: 'Planner', role: 'Coordinator', state: 'ok', time: '14:00' },
        { id: 'build', label: 'Builder', role: 'Worker', state: 'ok', time: '14:08' },
        { id: 'review', label: 'Reviewer', role: 'Verifier', state: 'working' },
      ]"
      :handoffs="[
        {
          id: 'h1',
          from: 'plan',
          to: 'build',
          time: '14:02',
          items: [
            { label: 'Task brief', status: 'passed', value: 'Issue #1183' },
            { label: 'Old scratch notes', status: 'dropped', reason: 'Trimmed at context cap' },
          ],
        },
        {
          id: 'h2',
          from: 'build',
          to: 'review',
          time: '14:10',
          items: [
            { label: 'Committed diff', status: 'passed', value: '8 files' },
            { label: 'Gzip budget', status: 'flagged', value: '21.4 KiB', reason: 'Needs CI measurement' },
          ],
        },
      ]"
      model-value="h1"
    />
  </Stage>
</template>
