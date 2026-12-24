<script setup lang="ts">
import { J3Button, J3ButtonGroup } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default group</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3ButtonGroup label="History" data-j3-component="J3ButtonGroup" data-j3-state="default">
          <J3Button>Back</J3Button>
          <J3Button>Next</J3Button>
        </J3ButtonGroup>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled member (38%)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3ButtonGroup label="History">
          <J3Button>Back</J3Button>
          <J3Button disabled>Next</J3Button>
        </J3ButtonGroup>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Busy member (12 px arc)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3ButtonGroup label="History">
          <J3Button>Back</J3Button>
          <J3Button loading>Next</J3Button>
        </J3ButtonGroup>
      </div>
    </div>
  </StateGrid>
</template>
