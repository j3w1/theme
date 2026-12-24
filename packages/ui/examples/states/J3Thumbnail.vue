<script setup lang="ts">
import { J3Thumbnail } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

// The sample picture, an SVG data URL; use your own image URL in an app.
const parcel = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzNjAiIGhlaWdodD0iMjcwIiB2aWV3Qm94PSIwIDAgMzYwIDI3MCI+PHJlY3Qgd2lkdGg9IjM2MCIgaGVpZ2h0PSIyNzAiIGZpbGw9IiMwZDA3MDciLz48ZyBmaWxsPSJub25lIiBzdHJva2U9IiNlOTk0OTkiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBkPSJNODAgOTIgMTgwIDQ4IDI4MCA5MiAxODAgMTM2WiIvPjxwYXRoIGQ9Ik04MCA5MlYxODhMMTgwIDIzMlYxMzYiLz48cGF0aCBkPSJNMjgwIDkyVjE4OEwxODAgMjMyIi8+PC9nPjxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2EzNjc2YiIgc3Ryb2tlLXdpZHRoPSIyIj48cGF0aCBkPSJNMTMwIDcwIDIzMCAxMTRWMTUwIi8+PHBhdGggZD0iTTk4IDE0NiAxNDggMTY4VjE5Nkw5OCAxNzRaIi8+PC9nPjwvc3ZnPg==";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Thumbnail :src="parcel" alt="Package" data-j3-component="J3Thumbnail" data-j3-state="rest" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Hover (border #e53935)</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--hover"><J3Thumbnail :src="parcel" alt="Package" /></div>
    </div>
    <div class="docs-state-unit">
      <small>Focus</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--focus"><J3Thumbnail :src="parcel" alt="Package" /></div>
    </div>
  </StateGrid>
</template>
