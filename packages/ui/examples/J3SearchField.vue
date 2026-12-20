<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Field, J3SearchField } from "@j3w1/ui";

const tokens = ["color.v5.active", "color.v5.edge", "color.v5.focus", "size.control-height"];
const query = ref("focus");
const searched = ref("");
const results = computed(() => tokens.filter(token => token.includes(query.value)));
</script>

<template>
  <!-- The label is read by screen readers; the lens and the placeholder show the purpose. -->
  <J3SearchField v-model="query" label="Search tokens" placeholder="Find a token" :count="results.length" @search="(value: string) => (searched = value)" />
  <!-- Inside a J3Field the field's visible label names the input; loading shows the 12 px arc. -->
  <J3Field label="Filter components">
    <J3SearchField model-value="table" :loading="searched === ''" />
  </J3Field>
</template>
