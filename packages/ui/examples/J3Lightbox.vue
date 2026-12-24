<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3Lightbox } from "@j3w1/ui";
import labelSheet from "./assets/label-sheet.svg";
import parcel from "./assets/parcel.svg";
import reviewPlan from "./assets/review-plan.svg";

const images = [
  { alt: "Whiteboard review plan", src: reviewPlan },
  { alt: "Parcel outline", src: parcel },
  { alt: "Label sheet", src: labelSheet },
];
const open = ref(false);
const at = ref(0);
const neighbours = computed(() => [images[at.value - 1]?.src, images[at.value + 1]?.src].filter((src) => src !== undefined));
</script>

<template>
  <J3Button @click="open = true">Open preview</J3Button>
  <J3Lightbox
    v-model:open="open"
    title="Picture viewer"
    :src="images[at]?.src"
    :alt="images[at]?.alt"
    :index="at"
    :total="images.length"
    :preload="neighbours"
    @previous="at -= 1"
    @next="at += 1"
  />
</template>
