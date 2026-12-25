<script setup lang="ts">
import { J3Checkbox, J3Fieldset, J3TextField } from "@j3w1/ui";
</script>

<template>
  <J3Fieldset legend="Archived release (locked)" disabled>
    <J3TextField label="Tag" model-value="v3.2.0" disabled />
    <J3Checkbox label="Immutable release" :model-value="true" disabled />
  </J3Fieldset>
</template>
