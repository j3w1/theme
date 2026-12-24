<script setup lang="ts">
import { J3SplitButton } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const options = ["From a date", "Full history"];
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Rest: a 1 px structure frame around both halves; primary and danger halves are filled, outline halves sit on the canvas</small>
      <div class="docs-state-render">
        <J3SplitButton label="Sync now" icon="refresh" :options="options" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Hover on either half: that half brightens (primary to active red, danger to its hover red, outline to the selected fill)</small>
      <div class="docs-state-render docs-state-render--hover">
        <J3SplitButton label="Sync now" icon="refresh" :options="options" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Pressed on either half</small>
      <div class="docs-state-render docs-state-render--pressed">
        <J3SplitButton label="Sync now" icon="refresh" :options="options" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Menu open: the frame turns control red, the chevron turns over, and alternatives open in J3Menu (bottom sheet on coarse pointers)</small>
      <div class="docs-state-render">
        <J3SplitButton label="Sync now" icon="refresh" :options="options" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Primary, danger and outline variants. The chevron is heading white on the primary and danger fills in every enabled state; the rose chevron that brightens on hover and turns active red while open (decision 223) is the outline split button's</small>
      <div class="docs-state-render docs-state-render--hover">
        <J3SplitButton label="Sync now" icon="refresh" :options="options" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%) and loading: the trigger is disabled and the menu closes</small>
      <div class="docs-state-render">
        <J3SplitButton label="Sync now" icon="refresh" :options="options" disabled loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Keyboard focus on either half: a 1 px focus ring 1 px inside the half</small>
      <div class="docs-state-render docs-state-render--focus">
        <J3SplitButton label="Sync now" icon="refresh" :options="options" />
      </div>
    </div>
  </StateGrid>
</template>
