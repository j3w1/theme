<script setup lang="ts">
import { J3DosAndDonts } from "@j3w1/ui/docs";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle>
    <div class="docs-state-unit">
      <small>Paired guidance</small>
      <div class="docs-state-render">
        <J3DosAndDonts
          good="Give a precise ETA and the time of the last update."
          bad="Avoid reporting an estimate as a confirmed arrival."
          data-j3-component="J3DosAndDonts" data-j3-state="paired-guidance"
        />
      </div>
    </div>
  </StateGrid>
</template>
