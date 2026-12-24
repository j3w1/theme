<script setup lang="ts">
import { J3DiffView } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Added (#0f2a17)</small>
      <div class="docs-state-render">
        <J3DiffView language="js" :lines="[{ kind: 'add', text: 'const count = 1' }]" data-j3-component="J3DiffView" data-j3-state="added" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Removed (#3a1110)</small>
      <div class="docs-state-render">
        <J3DiffView language="js" :lines="[{ kind: 'remove', text: 'const count = 2' }]" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Changed (#2a2210)</small>
      <div class="docs-state-render">
        <J3DiffView language="js" :lines="[{ kind: 'change', text: 'const count = 3' }]" />
      </div>
    </div>
  </StateGrid>
</template>
