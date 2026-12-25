<script setup lang="ts">
import { ref } from "vue";
import { J3Checkbox, J3Fieldset, J3TextField } from "@j3w1/ui";

const tag = ref("v5.0.0");
const verified = ref(false);
</script>

<template>
  <!-- Setting disabled on the fieldset disables every control inside it. -->
  <J3Fieldset legend="Release target">
    <J3TextField v-model="tag" label="Tag" />
    <J3Checkbox v-model="verified" label="Verified" />
  </J3Fieldset>
</template>
