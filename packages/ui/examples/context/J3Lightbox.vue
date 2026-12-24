<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3Cluster, J3Lightbox } from "@j3w1/ui";
import labelSheet from "../assets/label-sheet.svg";
import parcel from "../assets/parcel.svg";
import reviewPlan from "../assets/review-plan.svg";

const images = [
  { alt: "Review plan", src: reviewPlan },
  { alt: "Parcel outline", src: parcel },
  { alt: "Label sheet", src: labelSheet },
];
const open = ref(false);
const at = ref(0);
const image = computed(() => images[at.value]);
</script>

<template>
  <J3Cluster>
    <J3Button v-for="(item, index) in images" :key="item.alt" :aria-pressed="at === index" @click="at = index; open = true">
      {{ index + 1 }} · {{ item.alt }}
    </J3Button>
  </J3Cluster>
  <J3Lightbox
    v-model:open="open"
    title="Picture viewer"
    :src="image?.src"
    :alt="image?.alt"
    :total="images.length"
    :index="at"
    @previous="at -= 1"
    @next="at += 1"
  />
</template>
