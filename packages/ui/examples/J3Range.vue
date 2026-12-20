<script setup lang="ts">
import { ref } from "vue";
import { J3Field, J3Range } from "@j3w1/ui";

const volume = ref(40);
const threshold = ref(65);
</script>

<template>
  <!-- Alone, J3Range draws its own label beside the track and updates its readout while dragging. -->
  <J3Range v-model="volume" label="Preview volume" :min="0" :max="100" :step="5" />
  <!-- Inside a J3Field, the field's label and hint name and describe the slider handle. -->
  <J3Field label="Alert threshold" hint="Use arrows for 5 %, Page Up/Down for 50 %.">
    <J3Range v-model="threshold" :min="0" :max="100" :step="5" unit="%" />
  </J3Field>
</template>
