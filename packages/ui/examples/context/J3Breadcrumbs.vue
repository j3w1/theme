<script setup lang="ts">
import { ref } from "vue";
import { J3Breadcrumbs, type J3BreadcrumbItem } from "@j3w1/ui";

const path: J3BreadcrumbItem[] = [
  { label: "Theme", href: "/theme/components/" },
  { label: "Components", href: "/theme/components/" },
  { label: "Navigation", href: "/theme/gallery-shell/" },
  { label: "Forms", href: "/theme/forms/" },
  { label: "J3TimePicker" },
];
const status = ref("");

function note(item: J3BreadcrumbItem): void {
  status.value = typeof item === "string" ? item : item.label ?? "";
}
</script>

<template>
  <J3Breadcrumbs :items="path" @select="note" />
  <small v-if="status" role="status">{{ status }}</small>
</template>
