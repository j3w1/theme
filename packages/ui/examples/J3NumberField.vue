<script setup lang="ts">
import { ref } from "vue";
import { J3Field, J3NumberField } from "@j3w1/ui";

const workers = ref(5);
const retries = ref(10);
const valid = ref(true);
</script>

<template>
  <!-- Alone, the number field draws its own label; the − fades at min and the + at max. -->
  <J3NumberField v-model="workers" label="Workers" :min="0" :max="10" />
  <!-- Inside a J3Field the field's label and help name and describe the input; a bad draft shows the range message. -->
  <J3Field label="Retries" hint="Steps of 5; Shift steps by 50." required>
    <J3NumberField v-model="retries" :min="0" :max="100" :step="5" @validity="(ok: boolean) => (valid = ok)" />
  </J3Field>
</template>
