<script setup lang="ts">
import { ref } from "vue";
import { J3ImageViewer, type J3ImageViewerItem } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import cartons from "../assets/carton-photo.svg";
import cover from "../assets/document-pdf.svg";
import receipt from "../assets/document-receipt.svg";

const shown = ref(0);
const images: J3ImageViewerItem[] = [
  {
    id: "img-1",
    title: "Carton lot HL-14 · Bay 4 intake",
    src: cartons,
    alt: "Warehouse carton lot HL-14 outline with 42 cartons tag",
    meta: {
      Dimensions: "1,920 × 1,260 px", Size: "318 KB", Format: "JPG (simulated)",
      Captured: "Dec 14 · 14:02", Source: "North Pier Bay 4", Redaction: "None required",
    },
  },
  {
    id: "img-2",
    title: "Receipt R12 · Bank credit slip",
    src: receipt,
    alt: "Incoming bank credit slip preview for Bramblequay Freight Ltd",
    meta: {
      Dimensions: "1,600 × 1,000 px", Size: "214 KB", Format: "PNG (simulated)",
      Captured: "Dec 14 · 14:08", Source: "Coralbay Sample Bank", Redaction: "Account masked •••• 9034",
    },
  },
  {
    id: "img-3",
    title: "Settlement summary · Cover page",
    src: cover,
    alt: "Settlement summary cover page preview",
    meta: {
      Dimensions: "1,240 × 1,754 px", Size: "186 KB", Format: "PNG preview",
      Captured: "Dec 14 · 13:55", Source: "Case HL-2026-14", Redaction: "Safe preview",
    },
  },
];
</script>

<template>
  <StateGrid subtle single style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Gallery · fit mode</small>
      <div class="docs-state-render">
        <J3ImageViewer v-model="shown" :items="images" data-j3-component="J3ImageViewer" data-j3-state="gallery" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3ImageViewer loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3ImageViewer error="Image failed to decode." />
      </div>
    </div>
  </StateGrid>
</template>
