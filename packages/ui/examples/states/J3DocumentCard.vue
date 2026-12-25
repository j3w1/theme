<script setup lang="ts">
import { J3DocumentCard } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import { documentCards } from "../parts/document-samples";
</script>

<template>
  <StateGrid subtle :min="316" style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Redacted default · matched</small>
      <div class="docs-state-render">
        <J3DocumentCard v-bind="documentCards[0]" data-j3-component="J3DocumentCard" data-j3-state="redacted-default" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Selected · awaiting</small>
      <div class="docs-state-render">
        <J3DocumentCard v-bind="documentCards[2]" selected />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Superseded version</small>
      <div class="docs-state-render">
        <J3DocumentCard v-bind="documentCards[4]" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>List layout</small>
      <div class="docs-state-render">
        <J3DocumentCard v-bind="documentCards[5]" view="list" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3DocumentCard loading />
      </div>
    </div>
  </StateGrid>
</template>
