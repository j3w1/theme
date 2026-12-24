<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3Lightbox, J3Thumbnail } from "@j3w1/ui";

// The sample picture, an SVG data URL; use your own image URL in an app.
const parcel = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzNjAiIGhlaWdodD0iMjcwIiB2aWV3Qm94PSIwIDAgMzYwIDI3MCI+PHJlY3Qgd2lkdGg9IjM2MCIgaGVpZ2h0PSIyNzAiIGZpbGw9IiMwZDA3MDciLz48ZyBmaWxsPSJub25lIiBzdHJva2U9IiNlOTk0OTkiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBkPSJNODAgOTIgMTgwIDQ4IDI4MCA5MiAxODAgMTM2WiIvPjxwYXRoIGQ9Ik04MCA5MlYxODhMMTgwIDIzMlYxMzYiLz48cGF0aCBkPSJNMjgwIDkyVjE4OEwxODAgMjMyIi8+PC9nPjxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2EzNjc2YiIgc3Ryb2tlLXdpZHRoPSIyIj48cGF0aCBkPSJNMTMwIDcwIDIzMCAxMTRWMTUwIi8+PHBhdGggZD0iTTk4IDE0NiAxNDggMTY4VjE5Nkw5OCAxNzRaIi8+PC9nPjwvc3ZnPg==";
const open = ref(false);
</script>

<template>
  <J3Cluster align="start">
    <figure>
      <J3Thumbnail :src="parcel" alt="Parcel" @zoom="open = true" />
      <figcaption>Parcel</figcaption>
    </figure>
    <figure>
      <J3Thumbnail state="loading" />
      <figcaption>Loading</figcaption>
    </figure>
    <figure>
      <J3Thumbnail state="failed" />
      <figcaption>Unavailable</figcaption>
    </figure>
    <figure>
      <J3Thumbnail />
      <figcaption>Missing</figcaption>
    </figure>
    <J3Lightbox v-model:open="open" :src="parcel" title="Parcel" />
  </J3Cluster>
</template>

<style scoped>
figure {
  width: 84px;
  margin: 0;
}

figure > :first-child {
  width: 84px;
  height: 84px;
  aspect-ratio: 1;
}

figcaption {
  font-size: var(--v5-type-font-caption);
  line-height: calc(1.230769rem * 0.8125);
  background: var(--color-v5-canvas);
  padding: var(--v5-size-space-4);
  text-align: center;
  white-space: nowrap;
}

/* Room under the picture, as in v1.38. */
figure:first-child figcaption {
  margin-top: var(--v5-size-space-4);
}

@media (max-width: 800px) {
  figcaption {
    white-space: normal;
    overflow-wrap: anywhere;
  }
}
</style>
