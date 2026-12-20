<script setup lang="ts">
import { ref } from "vue";
import { J3Field, J3RangeSlider } from "@j3w1/ui";

const replyDelay = ref<[number, number]>([20, 45]);
const windowRange = ref<[number, number]>([30, 70]);
</script>

<template>
  <!-- Alone, J3RangeSlider draws its own label and two handles that may meet but never cross. -->
  <J3RangeSlider v-model="replyDelay" label="Reply delay" :min="0" :max="100" :step="5" unit="s" />
  <!-- Inside a J3Field, the field's label names both handles as "<label> minimum" and "<label> maximum". -->
  <J3Field label="Working window" hint="Each handle stops at the other handle's value.">
    <J3RangeSlider v-model="windowRange" :min="0" :max="100" :step="5" unit="s" />
  </J3Field>
</template>
