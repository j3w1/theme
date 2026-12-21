<script setup lang="ts">
import { ref } from "vue";
import { J3Breadcrumbs, type J3BreadcrumbItem } from "@j3w1/ui";

// Collapsed middle levels are held and arrive with J3Menu (C2-12); until then the full trail renders.
const trail: J3BreadcrumbItem[] = [
  { label: "Library", href: "#library" },
  { label: "Gallery", href: "#gallery" },
  { label: "Workboard" },
];
const picked = ref("");
</script>

<template>
  <J3Breadcrumbs :items="trail" @select="picked = typeof $event === 'string' ? $event : $event.label ?? ''" />
  <p>{{ picked ? `Opened ${picked}` : "Press a level to open it" }}</p>
</template>
