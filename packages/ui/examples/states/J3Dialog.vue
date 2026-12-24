<script setup lang="ts">
import { J3Button, J3Dialog } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid :min="310">
    <div class="docs-state-unit">
      <small>Standard (400 px)</small>
      <div class="docs-state-render">
        <Stage>
          <J3Dialog open title="Save draft?" data-j3-component="J3Dialog" data-j3-state="standard">
            Review the draft before saving.
            <template #footer>
              <J3Button>Cancel</J3Button>
              <J3Button variant="primary">Save</J3Button>
            </template>
          </J3Dialog>
        </Stage>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Submitting (busy)</small>
      <div class="docs-state-render">
        <Stage>
          <J3Dialog open title="Publishing release">
            Uploading j3w1-ui-5.0.0.tgz.
            <template #footer>
              <J3Button disabled>Cancel</J3Button>
              <J3Button variant="primary" loading>Publish</J3Button>
            </template>
          </J3Dialog>
        </Stage>
      </div>
    </div>
  </StateGrid>
</template>
