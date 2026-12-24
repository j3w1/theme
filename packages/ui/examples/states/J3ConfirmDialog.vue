<script setup lang="ts">
import { J3ConfirmDialog } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid :min="310">
    <div class="docs-state-unit">
      <small>Standard confirm</small>
      <div class="docs-state-render">
        <Stage>
          <J3ConfirmDialog
            open
            title="Publish v5.0.0?"
            message="Creates an immutable release tarball."
            confirm="Publish"
            data-j3-component="J3ConfirmDialog"
            data-j3-state="standard"
          />
        </Stage>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Danger filled confirm</small>
      <div class="docs-state-render">
        <Stage>
          <J3ConfirmDialog open danger title="Delete draft?" message="Removes the draft permanently." confirm="Delete" />
        </Stage>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Async busy confirm</small>
      <div class="docs-state-render">
        <Stage>
          <J3ConfirmDialog open danger loading title="Delete draft?" message="Removes the draft permanently." confirm="Delete" />
        </Stage>
      </div>
    </div>
  </StateGrid>
</template>
