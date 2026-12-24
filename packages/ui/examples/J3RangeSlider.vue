<script setup lang="ts">
import { ref } from "vue";
import { J3RangeSlider } from "@j3w1/ui";

const replyDelay = ref<[number, number]>([20, 45]);
</script>

<template>
  <!-- The two handles may meet but never cross. -->
  <J3RangeSlider v-model="replyDelay" label="Reply delay (s)" />
</template>
