<script setup lang="ts">
import { ref } from "vue";
import { J3SidebarNav } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const active = ref<string | number>("Overview");
const hovered = ref<string | number>("Tasks");
const beside = ref<string | number>("Tasks");
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Active row</small>
      <div class="docs-state-render">
        <J3SidebarNav v-model="active" label="Views" :items="['Overview', 'Tasks']" data-j3-component="J3SidebarNav" data-j3-state="active-row" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Hover (#0d0707 lift)</small>
      <div class="docs-state-render docs-state-render--hover">
        <J3SidebarNav v-model="hovered" label="Views" :items="['Overview', 'Tasks']" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3SidebarNav v-model="beside" label="Views" :items="[{ label: 'Overview', disabled: true }, 'Tasks']" />
      </div>
    </div>
  </StateGrid>
</template>
