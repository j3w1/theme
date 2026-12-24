<script setup lang="ts">
import { J3Icon, J3List, J3ListRow } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Clickable hover (#0d0707 lift)</small>
      <div class="docs-state-render docs-state-render--hover">
        <J3List :items="[{ label: 'extended' }]">
          <template #item>
            <J3ListRow title="extended" interactive>
              <template #leading><J3Icon name="file" /></template>
            </J3ListRow>
          </template>
        </J3List>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Current / selected</small>
      <div class="docs-state-render">
        <J3List :items="[{ label: 'default' }]" data-j3-component="J3List" data-j3-state="active">
          <template #item>
            <J3ListRow title="default" interactive active>
              <template #leading><J3Icon name="file" /></template>
            </J3ListRow>
          </template>
        </J3List>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3List :items="[{ label: 'print (locked)' }]">
          <template #item>
            <J3ListRow title="print (locked)" interactive disabled>
              <template #leading><J3Icon name="lock" /></template>
            </J3ListRow>
          </template>
        </J3List>
      </div>
    </div>
  </StateGrid>
</template>
