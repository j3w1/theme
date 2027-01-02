<script setup lang="ts">
import { J3AgentGraph } from "@j3w1/ui";
</script>

<template>
  <J3AgentGraph
    label="Static agent graph"
    :controls="false"
    :agents="[
      { id: 'lead', name: 'Lead', role: 'Lead', state: 'working', updatedAt: '16:10' },
      { id: 'worker', name: 'Worker', role: 'Builder', state: 'ok', parentId: 'lead', updatedAt: '16:12' },
    ]"
    :tools="[
      { id: 'git', name: 'Git CLI', kind: 'cli', state: 'ok' },
    ]"
    :calls="[
      { id: 'c1', agentId: 'worker', toolId: 'git', label: 'commit', direction: 'answer', state: 'ok', durationMs: 65 },
    ]"
    :height="320"
  />
</template>
