<script setup lang="ts">
import { ref } from "vue";
import { J3Breadcrumbs, type J3BreadcrumbItem } from "@j3w1/ui";

const trail: J3BreadcrumbItem[] = [
  { label: "Library", href: "#library" },
  { label: "Gallery", href: "#gallery" },
  { label: "Workboard" },
];
// The middle levels of a deep path collapse into one button; the collapsed levels' menu arrives with J3Menu.
const deep: J3BreadcrumbItem[] = [
  { label: "Theme", href: "#theme" },
  { hidden: [{ label: "Components", href: "#components" }, { label: "Inputs", href: "#inputs" }] },
  { label: "Forms", href: "#forms" },
  { label: "J3TimePicker" },
];
const picked = ref("");
</script>

<template>
  <J3Breadcrumbs :items="trail" @select="picked = typeof $event === 'string' ? $event : $event.label ?? ''" />
  <J3Breadcrumbs :items="deep" />
  <p>{{ picked ? `Opened ${picked}` : "Press a level to open it" }}</p>
</template>
