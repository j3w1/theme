<script setup lang="ts">
import { ref } from "vue";
import { J3ImageViewer, type J3ImageViewerItem } from "@j3w1/ui";

const drawing = (path: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"><path d="${path}" fill="none" stroke="white" stroke-width="2"/></svg>`)}`;

const images: J3ImageViewerItem[] = [
  {
    title: "Carton lot HL-14 · Bay 4 intake",
    src: drawing("M120 140 320 68 520 140 320 212ZM120 140V304L320 376V212M520 140V304L320 376"),
    alt: "Outline of carton lot HL-14",
    meta: { Dimensions: "640 × 420 px", Format: "SVG", Source: "North Pier Bay 4" },
  },
  {
    title: "Receipt R12 · Bank credit slip",
    src: drawing("M120 60H520V360H120ZM160 120H480M160 180H480M160 240H360"),
    alt: "Outline of a bank credit slip",
    meta: { Dimensions: "640 × 420 px", Format: "SVG", Source: "Coralbay Sample Bank" },
  },
];
const shown = ref(0);
</script>

<template>
  <J3ImageViewer v-model="shown" :items="images" />
</template>
