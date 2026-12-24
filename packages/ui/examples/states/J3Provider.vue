<script setup lang="ts">
import { J3LoadingIndicator, J3Provider, J3Text } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Chrome scope (false)</small>
      <div class="docs-state-render">
        <J3Provider :selectable="false" motion="auto"><J3Text text="Static label" /></J3Provider>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Content scope (true)</small>
      <div class="docs-state-render">
        <J3Provider :selectable="true" motion="auto"><J3Text text="Select this paragraph." /></J3Provider>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Reduced motion forced</small>
      <div class="docs-state-render">
        <J3Provider :selectable="true" motion="reduce"><J3LoadingIndicator label="Reduced motion" /></J3Provider>
      </div>
    </div>
  </StateGrid>
</template>
