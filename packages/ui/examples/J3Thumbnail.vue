<script setup lang="ts">
import { ref } from "vue";
import { J3Thumbnail } from "@j3w1/ui";

// A tiny grey image as a data URL; use your own image URL in an app.
const receipt = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAAAAADbboAnAAAADklEQVR42mNYAAUMpDAAKmMeAdTuzdEAAAAASUVORK5CYII=";
const opened = ref("");
</script>

<template>
  <p>
    <J3Thumbnail :src="receipt" alt="Receipt 4471" @zoom="opened = $event" />
    <J3Thumbnail :src="receipt" alt="Receipt 4471, whole" fit="contain" />
    <J3Thumbnail empty="No scan yet" />
    <J3Thumbnail :src="receipt" state="failed" />
    <J3Thumbnail state="loading" />
  </p>
  <p>{{ opened ? "Opened the receipt" : "Press a thumbnail to open it" }}</p>
</template>
