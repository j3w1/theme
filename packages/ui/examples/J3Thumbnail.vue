<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3Lightbox, J3Thumbnail } from "@j3w1/ui";
import parcel from "./assets/parcel.svg";

const open = ref(false);
</script>

<template>
  <J3Cluster>
    <figure>
      <J3Thumbnail class="picture" :src="parcel" alt="Parcel" @zoom="open = true" />
      <figcaption>Parcel</figcaption>
    </figure>
    <figure>
      <J3Thumbnail class="picture" state="loading" />
      <figcaption>Loading</figcaption>
    </figure>
    <figure>
      <J3Thumbnail class="picture" state="failed" />
      <figcaption>Unavailable</figcaption>
    </figure>
    <figure>
      <J3Thumbnail class="picture" />
      <figcaption>Missing</figcaption>
    </figure>
    <J3Lightbox v-model:open="open" :src="parcel" title="Parcel" />
  </J3Cluster>
</template>

<style scoped>
figure {
  position: relative;
  width: 84px;
  margin: 0;
}

.picture {
  width: 84px;
  height: 84px;
}

figcaption {
  padding: 4px;
  font-size: 11px;
  line-height: 16px;
  text-align: center;
  white-space: nowrap;
}

@media (max-width: 800px) {
  figcaption {
    overflow-wrap: anywhere;
    white-space: normal;
  }
}

figure:first-child figcaption {
  margin-top: 4px;
}
</style>
