<script setup lang="ts">
import { J3Button, J3Cluster, J3Toolbar } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default</small>
      <div class="docs-state-render">
        <J3Cluster :gap="8">
          <J3Toolbar label="Layout" :items="['List', 'Grid']" model-value="List" data-j3-component="J3Toolbar" data-j3-state="default" />
          <J3Button>Save</J3Button>
        </J3Cluster>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Busy action (0 px shift)</small>
      <div class="docs-state-render">
        <J3Cluster :gap="8">
          <J3Toolbar label="Layout" :items="['List', 'Grid']" model-value="List" />
          <J3Button loading>Save</J3Button>
        </J3Cluster>
      </div>
    </div>
  </StateGrid>
</template>
