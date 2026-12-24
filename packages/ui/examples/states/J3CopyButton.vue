<script setup lang="ts">
import { J3CopyButton } from "@j3w1/ui";
import HeldNote from "../parts/HeldNote.vue";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Icon-only · rest</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3CopyButton text="var(--color-action-bg)" label="Copy token" data-j3-component="J3CopyButton" data-j3-state="icon-rest" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Icon-only · hover</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--hover">
        <J3CopyButton text="var(--color-action-bg)" label="Copy token" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Icon-only · keyboard focus</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--focus">
        <J3CopyButton text="var(--color-action-bg)" label="Copy token" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Icon-only · copied</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3CopyButton text="var(--color-action-bg)" label="Copy token" state="copied" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Icon-only · failed</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3CopyButton text="var(--color-action-bg)" label="Copy token" state="error" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Icon-only · disabled (38%)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3CopyButton text="var(--color-action-bg)" label="Copy token" disabled />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Labelled · rest</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3CopyButton text="# Page" label="Copy page as Markdown" show-label />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Labelled · hover</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--hover">
        <J3CopyButton text="# Page" label="Copy page as Markdown" show-label />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Labelled · keyboard focus</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--focus">
        <J3CopyButton text="# Page" label="Copy page as Markdown" show-label />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Labelled · copied (no tooltip)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3CopyButton text="# Page" label="Copy page as Markdown" show-label state="copied" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Labelled · failed</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3CopyButton text="# Page" label="Copy page as Markdown" show-label state="error" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Labelled · disabled (38%)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3CopyButton text="# Page" label="Copy page as Markdown" show-label disabled />
      </div>
    </div>
  </StateGrid>
  <HeldNote />
</template>
