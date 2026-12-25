<script setup lang="ts">
import { J3Field, J3TextField } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>With help</small>
      <div class="docs-state-render">
        <J3Field label="Branch" hint="Protected default." data-j3-component="J3Field" data-j3-state="help">
          <J3TextField label="Branch" model-value="main" />
        </J3Field>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Invalid</small>
      <div class="docs-state-render">
        <J3Field label="Branch" error="No spaces allowed.">
          <J3TextField label="Branch" model-value="my branch" />
        </J3Field>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3Field label="Branch" hint="Locked by policy." disabled>
          <J3TextField label="Branch" model-value="main" />
        </J3Field>
      </div>
    </div>
  </StateGrid>
</template>
