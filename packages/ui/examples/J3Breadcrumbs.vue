<script setup lang="ts">
import { J3Breadcrumbs, type J3BreadcrumbItem } from "@j3w1/ui";

// The full trail renders: every level stays visible.
const trail: J3BreadcrumbItem[] = [
  { label: "Library", href: "/theme/components/" },
  { label: "Gallery", href: "/theme/gallery-shell/" },
  { label: "Workboard" },
];
</script>

<template>
  <J3Breadcrumbs :items="trail" />
</template>
