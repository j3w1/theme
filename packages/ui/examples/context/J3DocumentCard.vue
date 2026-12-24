<script setup lang="ts">
import { J3DocumentCard, J3Grid } from "@j3w1/ui";
import { documentCards } from "../parts/document-samples";
import ExampleGroup from "../parts/ExampleGroup.vue";
</script>

<template>
  <ExampleGroup caption="Redacted by default (press-and-hold eye to reveal), selected &amp; superseded cards">
    <J3Grid :min="220" :gap="10">
      <J3DocumentCard v-bind="documentCards[0]" />
      <J3DocumentCard v-bind="documentCards[2]" selected />
      <J3DocumentCard v-bind="documentCards[4]" />
    </J3Grid>
  </ExampleGroup>
</template>
