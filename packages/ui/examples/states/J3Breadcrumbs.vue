<script setup lang="ts">
import { J3Breadcrumbs, type J3BreadcrumbItem } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const trail: J3BreadcrumbItem[] = [{ label: "Home", href: "/theme/" }, "Projects", "Theme"];
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default trail</small>
      <div class="docs-state-render">
        <J3Breadcrumbs :items="trail" data-j3-component="J3Breadcrumbs" data-j3-state="rest" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Focused link</small>
      <div class="docs-state-render docs-state-render--focus">
        <J3Breadcrumbs :items="trail" />
      </div>
    </div>
  </StateGrid>
</template>
