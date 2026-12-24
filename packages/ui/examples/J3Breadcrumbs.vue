<script setup lang="ts">
import { ref } from "vue";
import { J3Breadcrumbs, type J3BreadcrumbItem } from "@j3w1/ui";

// The full trail renders: every level stays visible.
const trail: J3BreadcrumbItem[] = [
  { label: "Library", href: "#usage" },
  { label: "Gallery", href: "#examples" },
  { label: "Workboard" },
];
const picked = ref("");
</script>

<template>
  <J3Breadcrumbs :items="trail" @select="picked = typeof $event === 'string' ? $event : $event.label ?? ''" />
  <p>{{ picked ? `Opened ${picked}` : "Press a level to open it" }}</p>
</template>
