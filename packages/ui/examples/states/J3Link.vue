<script setup lang="ts">
import { J3Link } from "@j3w1/ui";
import HeldNote from "../parts/HeldNote.vue";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Link href="../../tokens/" label="Tokens reference" data-j3-component="J3Link" data-j3-state="default-rest" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Hover</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--hover"><J3Link href="../../tokens/" label="Tokens reference" /></div>
    </div>
    <div class="docs-state-unit">
      <small>Focus-visible</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--focus"><J3Link href="../../tokens/" label="Tokens reference" /></div>
    </div>
    <div class="docs-state-unit">
      <small>External</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Link href="https://github.com/j3w1/theme/releases" label="Release notes" external />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render docs-state-render--hug"><J3Link href="../../tokens/" label="Archived link" disabled /></div>
    </div>
    <div class="docs-state-unit">
      <small>Navigation</small>
      <div class="docs-state-render docs-state-render--hug"><J3Link variant="navigation" href="../../tokens/" label="Tokens" /></div>
    </div>
    <div class="docs-state-unit">
      <small>Navigation (current)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Link variant="navigation" href="../../introduction/" label="Introduction" aria-current="page" />
      </div>
    </div>
  </StateGrid>
  <HeldNote />
</template>
