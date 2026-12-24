<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3Lightbox } from "@j3w1/ui";

const drawing = (path: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="270"><path d="${path}" fill="none" stroke="white" stroke-width="2"/></svg>`)}`;

const images = [
  { alt: "Parcel outline", src: drawing("M80 92 180 48 280 92 180 136ZM80 92V188L180 232V136M280 92V188L180 232") },
  { alt: "Whiteboard review plan", src: drawing("M40 30H320V220H40ZM64 60H152V104H64ZM208 60H296V104H208Z") },
  { alt: "Packing list", src: drawing("M110 30H250V240H110ZM130 70H230M130 110H230M130 150H190") },
];
const open = ref(false);
const at = ref(1);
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
